"""Build a local HTML player from Canvas scenes, timeline settings, stills and ambience (WAV loops, m4a shows).

With --export, build instead the bare page tools/export.cjs drives to render a scene to video (--scene: only that one)."""
import argparse
from base64 import b64encode
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parent


def read(path):
    return (ROOT / path).read_text(encoding="utf-8")


def data(path):
    return b64encode((ROOT / path).read_bytes()).decode("ascii")


def asset(path, id_, mime=None):
    kind = f' data-type="{mime}"' if mime else ""
    return f'<script id="{id_}" type="application/octet-stream"{kind}>{data(path)}</script>'


def inline(source):
    return re.sub(r"</script", r"<\\/script", source, flags=re.IGNORECASE)


def js(value):
    return json.dumps(value, ensure_ascii=False)


# Shared helpers that scene files load with require(); keys are the paths as written in the scene files.
# Every file in lib/ must be listed here, after the modules it requires, or the built page cannot load it.
SHARED = {"../lib/paint.cjs": "lib/paint.cjs", "../lib/finish.cjs": "lib/finish.cjs", "../lib/stage.cjs": "lib/stage.cjs"}
# three.js from npm, bundled for the browser by esbuild; the key is the path the shared modules require.
THREE = "three/src/Three.js"


def three_bundle():
    esbuild = ROOT / "node_modules" / ".bin" / "esbuild"
    if not esbuild.exists():
        raise SystemExit("three.js is missing: run npm install first")
    run = subprocess.run(
        [str(esbuild), "--bundle", "--minify", "--format=iife", "--global-name=__three", "--log-level=error"],
        input=f"export * from {js(THREE)};", cwd=ROOT, capture_output=True, text=True,
    )
    if run.returncode != 0:
        raise SystemExit("esbuild could not bundle three.js:\n" + run.stderr)
    return run.stdout


def module(path):
    return (
        "(() => {\nconst module = { exports: {} };\n"
        "const require = name => {\n"
        "  if (!(name in sharedModules)) throw new Error('Unknown module ' + name);\n"
        "  return sharedModules[name];\n};\n"
        + read(path) + "\nreturn module.exports;\n})()"
    )


def build(output, export=False, only=None):
    timing = read("timeline.json")
    entries = json.loads(timing)["scenes"]
    if not entries:
        raise ValueError("No scenes")

    ids = set()
    sounds = set()
    assets = []
    base_modules = []
    for entry in entries:
        id_ = entry["id"]
        cycle = entry["cycleSeconds"]
        length = entry["durationSeconds"]
        sound = entry["sound"]
        if (
            not isinstance(id_, str) or not re.fullmatch(r"[0-9]{2,3}", id_) or id_ in ids
            or type(cycle) not in (int, float) or not 0.1 <= cycle < float("inf")
            or (length is not None and (type(length) not in (int, float) or not 0.1 <= length < float("inf")))
            or not re.fullmatch(r"[a-z-]+", sound)
        ):
            raise ValueError(f"Invalid settings for scene {id_}")
        ids.add(id_)
        if only is not None and id_ != only:
            continue
        base_modules.append(f"{js(id_)}: {module(f'sources/{id_}.cjs')}")

        if export:
            continue
        assets.append(asset(f"assets/stills/{id_}.jpg", f"still-{id_}"))
        if sound not in sounds:
            # Long shows ship as AAC; short loops stay WAV.
            long = ROOT / f"assets/audio/{sound}.m4a"
            path, mime = (long, "audio/mp4") if long.exists() else (ROOT / f"assets/audio/{sound}.wav", "audio/wav")
            assets.append(asset(path.relative_to(ROOT), f"audio-{sound}", mime))
            sounds.add(sound)

    if only is not None:
        if only not in ids:
            raise ValueError(f"No scene {only}")
        entries = [entry for entry in entries if entry["id"] == only]
    if export:
        # Only what the picture depends on, so tools/export.cjs, which reuses a drawn loop while the page is
        # unchanged, does not draw it again for a new sound label or offset.
        entries = [{key: entry[key] for key in ("id", "cycleSeconds", "sound", "finish") if key in entry} for entry in entries]
    script = "const sharedModules = {};\n"
    script += f"sharedModules[{js(THREE)}] = (() => {{\n{three_bundle()}\nreturn __three;\n}})();\n"
    script += "".join(
        f"sharedModules[{js(name)}] = {module(path)};\n" for name, path in SHARED.items()
    )
    script += "const baseScenes = {\n" + ",\n".join(base_modules) + "\n};\n"
    script += f"""const scenes = {js(entries)}.map(entry => {{
      const scene = baseScenes[entry.id];
      if (!scene || scene.sound !== entry.sound) throw new Error('Invalid scene: ' + entry.id);
      // Every scene ends with the shared finishing pass (lens, bloom, film base, vignette, pixel art).
      const createScene = sharedModules['../lib/finish.cjs'].finished(scene.createScene, {{
        amount: entry.finish ?? 1,
      }});
      return {{ ...entry, scene: {{ ...scene, createScene }} }};
    }});"""

    if export:
        document = read("web/export.html").replace("/* SCENES */", inline(script)).replace(
            "/* EXPORT */", inline(read("web/export.js")))
        output.parent.mkdir(parents=True, exist_ok=True)
        output.write_text(document, encoding="utf-8")
        return

    document = read("web/index.html")
    replacements = {
        "__DAWN_ICON__": "data:image/png;base64," + data("web/dawn.png"),
        "__SCENE_COUNT__": str(len(entries)),
        "/* STYLE */": read("web/style.css"),
        "<!-- ASSETS -->": "\n".join(assets),
        "/* SCENES */": inline(script),
        "/* PLAYER */": inline(read("web/player.js")),
    }
    for marker, replacement in replacements.items():
        document = document.replace(marker, replacement)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(document, encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", nargs="?", type=Path)
    parser.add_argument("--export", action="store_true", help="build the bare render page for tools/export.cjs")
    parser.add_argument("--scene", help="with --export, put only this scene in the page")
    args = parser.parse_args()
    if args.scene and not args.export:
        parser.error("--scene needs --export")
    build(args.output or ROOT / ("renders/export.html" if args.export else "my-dawn-preview.html"), args.export, args.scene)

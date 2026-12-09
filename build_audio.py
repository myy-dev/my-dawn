"""Regenerate the editable collection's looping stereo ambience.

Short loops are written as WAV. A sound whose scene loops for longer (the 30-minute fireworks show)
is encoded to AAC (.m4a) with ffmpeg, since half an hour of WAV would be 170 MB."""
import json
from pathlib import Path
import subprocess
import tempfile
import wave

import numpy as np

from ambience import LOOP_SECONDS as AUDIO_SECONDS, RATE, render


ROOT = Path(__file__).resolve().parent


def write_wav(path, samples, rate):
    with wave.open(str(path), "wb") as output:
        output.setnchannels(2)
        output.setsampwidth(2)
        output.setframerate(rate)
        output.writeframes(np.round(samples * 32767).astype("<i2").tobytes())


if __name__ == "__main__":
    timeline = json.loads((ROOT / "timeline.json").read_text(encoding="utf-8"))
    destination = ROOT / "assets" / "audio"
    destination.mkdir(parents=True, exist_ok=True)
    seconds = {}
    for entry in timeline["scenes"]:
        seconds[entry["sound"]] = max(seconds.get(entry["sound"], AUDIO_SECONDS), entry["cycleSeconds"])
    for label in sorted(seconds):
        samples, rate = render(label, seconds[label])
        # The ambience intentionally contains no high-frequency content, so half rate is enough.
        if rate == RATE:
            samples, rate = samples[::2], rate // 2
        if seconds[label] <= AUDIO_SECONDS:
            write_wav(destination / f"{label}.wav", samples, rate)
            continue
        with tempfile.TemporaryDirectory() as folder:
            wav = Path(folder) / "long.wav"
            write_wav(wav, samples, rate)
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-c:a", "aac", "-b:a", "96k",
                            str(destination / f"{label}.m4a")], check=True)
        (destination / f"{label}.wav").unlink(missing_ok=True)
        if label == "fireworks":
            # Fingerprint of the schedule the sound follows; tests/scenes.test.cjs checks it still matches.
            digest = subprocess.run(
                ["node", "-e", "const m = require(process.argv[1]); process.stdout.write(require('crypto')"
                 ".createHash('sha256').update(JSON.stringify({show: m.show, launchSeconds: m.launchSeconds}))"
                 ".digest('hex'))", str(ROOT / "sources" / "10.cjs")],
                check=True, capture_output=True, text=True).stdout
            (destination / "fireworks.show.sha256").write_text(digest + "\n")

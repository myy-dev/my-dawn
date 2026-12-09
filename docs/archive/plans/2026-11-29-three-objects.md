# 사물을 three.js 3D로 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Scene objects (buildings, furniture, vehicles, trees, terrain) are real three.js 3D, lit with cast shadows, under the existing 2D sky/particle layers and the 6px pixel finish.

**Architecture:** npm `three@0.187` is bundled by esbuild into the single preview HTML as `sharedModules['three']`; Node loads it natively (Node 25 `require(esm)`). A new shared module `lib/stage.cjs` owns the one WebGL renderer, a 3D camera that projects exactly like `paint.camera`, light presets and reusable shapes, and returns rendered frames as 2D canvases. Static 3D is rendered once into the plate; moving 3D renders per frame. In Node (no WebGL) `stage` returns blank canvases so the mock-canvas tests still run.

**Tech Stack:** CommonJS, three.js 0.187, esbuild, Canvas 2D, `node --test`, the in-browser lab (`tools/lab.js`).

**Spec:** `docs/superpowers/specs/2026-11-29-three-objects-design.md`

## Global Constraints
- three.js `0.187.x` from npm; `esbuild` as a dev dependency; `node_modules/` stays git-ignored (already in `.gitignore`).
- Preview stays one HTML file; scenes load three only through `lib/stage.cjs` (`require('../lib/stage.cjs')`, which does `require('three')`).
- Hybrid: objects 3D; sky, stars, clouds, rain, snow, smoke, glows, particles stay 2D.
- 6px pixel finish, 24 s loop, seeded determinism unchanged.
- New budgets: frame ≤ 250 ms, creation ≤ 5000 ms (`tools/lab.js` LIMITS). Seam/nondeterminism limits unchanged.
- One shared WebGL renderer for the whole page; scenes dispose their geometry/materials once rendered into the plate.
- A scene left 2D gets a one-line comment at the top saying why.
- Per batch: browser audit of all 100 → stills + sheet → show the user → commit and push to `main` only when the user says (`type: 한국어 내용`, `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`).

## Review Focus
1. 3D and 2D layers line up: a point projected by `stage.camera` lands within 1 px of `paint.camera` for the same parameters (otherwise smoke/glows float off the chimneys and windows).
2. The shared renderer's canvas is copied out before the next render — two scenes built in a row must not show each other's picture.
3. Static plates are rendered once; a scene re-created (second instance) draws the same image (lab nondeterminism check).
4. Node tests without WebGL still build every scene (blank 3D, no throw).
5. Per-frame 3D scenes stay seamless: anything moving in 3D uses whole turns per loop like the 2D rules.

---

### Task 1: three.js through npm and esbuild into the build

**Files:**
- Create: `package.json` (deps `three@^0.187.0`, devDeps `esbuild`), `package-lock.json`
- Modify: `build_preview.py` (bundle three; `SHARED` order), `README.md` (`npm install` before `python3 build_preview.py`)
- Test: `tests/build.test.cjs`

**Interfaces:**
- Produces: in the built page, `sharedModules['three']` is the three namespace; `require('three')` from any shared module or scene resolves to it. In Node, `require('three')` works from `lib/`.

- [ ] **Step 1: Write failing tests** in `tests/build.test.cjs`:
  - `require('three').REVISION === '187'` and `typeof require('three').WebGLRenderer === 'function'`.
  - Running `python3 build_preview.py <tmp>/out.html` succeeds and the output contains `sharedModules["three"]` before `sharedModules["../lib/paint.cjs"]`.
- [ ] **Step 2: Run** `node --test tests/build.test.cjs` — Expected: FAIL (`Cannot find module 'three'`).
- [ ] **Step 3: Implement.** `npm install three@0.187 && npm install -D esbuild`. In `build_preview.py`, a `three_bundle()` that runs `node_modules/.bin/esbuild --bundle --minify --format=iife --global-name=__three` on stdin `export * from 'three'` (cwd = ROOT) and returns its stdout; the script emits `sharedModules["three"] = (() => { <bundle>; return __three; })();` first. Fail with a clear message if `node_modules/.bin/esbuild` is missing ("run npm install").
- [ ] **Step 4: Run** `node --test tests/*.test.cjs` — Expected: all pass (44 old + new).

### Task 2: `lib/stage.cjs` — renderer, camera, lights, shapes

**Files:**
- Create: `lib/stage.cjs`
- Modify: `build_preview.py` (`SHARED` gains `"../lib/stage.cjs": "lib/stage.cjs"` after paint)
- Test: `tests/stage.test.cjs`

**Interfaces:**
- Consumes: `require('three')` (Task 1), `paint` (`W`, `H`, `camera`).
- Produces:
  - `stage.THREE` — the three namespace.
  - `stage.X(x) -> number` — the x mirror (`-x`); `stage.at(mesh, x, y, z, { cast = true, receive = true }) -> mesh` places in scene metres (`(X(x), y, -z)`).
  - `stage.camera({ x, y, z, yaw, pitch, focal, cx, cy, near = .1, far = 400 }) -> THREE.PerspectiveCamera` — same defaults and screen mapping as `paint.camera` (fov from `focal`, principal point offset via `setViewOffset` when `cx, cy` differ from centre).
  - `stage.toScreen(camera, [x, y, z]) -> [sx, sy]` — scene metres to 1920×1080 pixels.
  - `stage.lights(scene, { sky, ground, hemi, moon: { color, intensity, from: [x,y,z], to: [x,y,z], span } }) -> { moon }` — hemisphere + shadow-casting directional light (2048 map, bias −.0008).
  - `stage.lamp(scene, [x, y, z], { color = 0xffa850, intensity = 6, distance = 14, decay = 1.6 }) -> PointLight`.
  - `stage.mat(color, opts) -> MeshStandardMaterial` (roughness .85, metalness 0 by default).
  - `stage.render(make, scene, camera, { exposure = 1.15 } = {}) -> canvas` — renders with the shared renderer and returns a **new** W×H 2D canvas from `make` holding the picture; without WebGL (Node, or context creation fails) returns a blank `make(W, H)`.
  - `stage.dispose(scene) -> void` — disposes every geometry and material.
  - `stage.available() -> boolean` — whether WebGL rendering happens.
  - Shapes, moved from `review/three/three-05.cjs`: `stage.snowfield(scene, opts)`, `stage.logCabin(scene, rnd, opts) -> { windows, lantern, chimneyTop }`, `stage.conifers(scene, rnd, opts)`. Later tasks add shapes here only when a second scene needs them.

- [ ] **Step 1: Write failing tests** in `tests/stage.test.cjs`:
  - for 5 sample points and two camera setups (`{x:-2,y:1.7,z:0,yaw:.14,pitch:-.03,focal:1050}` and `{y:1.6,focal:1200,cy:600}`), `stage.toScreen(stage.camera(o), p)` equals `paint.camera(o).project(p).slice(0,2)` within 1 px.
  - in Node, `stage.available() === false` and `stage.render(createCanvas, new stage.THREE.Scene(), cam)` returns a 1920×1080 canvas without throwing.
  - `stage.logCabin` returns `windows`, `lantern`, `chimneyTop` as `Vector3`s with the chimney top above the ridge height.
  - `stage.dispose` calls `dispose` on every geometry and material in the scene (count them).
- [ ] **Step 2: Run** `node --test tests/stage.test.cjs` — Expected: FAIL (`Cannot find module '../lib/stage.cjs'`).
- [ ] **Step 3: Implement** from the pilot (`review/three/three-05.cjs`: `renderer`, `mat`, `place`, `snowfield`, `cabin`, `forest`, lighting). The shared renderer is created lazily with `document.createElement('canvas')`, settings as the pilot (PCFSoft shadows, sRGB, ACES). `render` copies `gl.domElement` into the fresh canvas immediately.
- [ ] **Step 4: Run** `node --test tests/*.test.cjs` — Expected: all pass.

### Task 3: Scene 05 in 3D; budgets updated

**Files:**
- Modify: `sources/05.cjs` (from the pilot, using `stage`), `tools/lab.js` (`LIMITS.frameMs = 250`, `LIMITS.createMs = 5000`)
- Test: `tests/scenes.test.cjs`

**Interfaces:**
- Consumes: `stage` (Task 2).

- [ ] **Step 1: Write failing test:** `scene 05 builds its objects through stage` — wrap `stage.render` to count calls while building 05 via `build()`; expect ≥ 1. Also add `'05'` to the seamless-loop list.
- [ ] **Step 2: Run** `node --test tests/scenes.test.cjs` — Expected: the new test FAILS (0 calls).
- [ ] **Step 3: Implement** 05 from the pilot; 2D sky/stars/moon behind, 3D plate, per-frame smoke, lantern, snowfall at `stage.toScreen` positions. Update LIMITS.
- [ ] **Step 4: Run** all Node tests — Expected: pass.
- [ ] **Step 5: Browser:** `python3 build_preview.py`; lab `audit(['05'])` and `audit()` for all 100 — Expected: no errors/seams/nondeterminism, within new budgets. Still for 05 into `assets/stills/05.jpg`; look at it full size.
- [ ] **Step 6:** Show the user 05 and the foundation; commit/push only on their word.

### Tasks 4–10: Batches

One task per batch, in this order, each with the same steps:

| Task | Batch | Scenes |
| --- | --- | --- |
| 4 | 실내 | 11–25 |
| 5 | 도시와 교통 | 71–85 |
| 6 | 기존 | 01–04, 06–10 |
| 7 | 숲과 정원 | 41–55 |
| 8 | 날씨와 전원 | 86–100 |
| 9 | 물가 | 26–40 |
| 10 | 밤하늘 | 56–70 |

**Files:** `sources/<id>.cjs` for the batch; `lib/stage.cjs` (+ `tests/stage.test.cjs`) for shapes a second scene needs; `tests/scenes.test.cjs`; `assets/stills/<id>.jpg`.

- [ ] **Step 1: Write failing tests:** add each converted scene id to a `through stage` list (the Task 3 test, parameterised) and to the seamless-loop list if it renders 3D per frame. Any new shared shape gets a `stage.test.cjs` test of its returned anchors (as `logCabin`).
- [ ] **Step 2: Run** Node tests — Expected: the new ids FAIL.
- [ ] **Step 3: Convert** scene by scene: keep the composition, camera (`stage.camera` with the scene's `paint.camera` parameters where it has one), palette and mood; objects become 3D meshes lit by `stage.lights`/`stage.lamp`; 2D overlays positioned with `stage.toScreen`. Scenes left 2D get the top comment with the reason and are not in the list.
- [ ] **Step 4: Run** Node tests — Expected: all pass.
- [ ] **Step 5: Browser:** rebuild; lab `audit()` all 100 — Expected: clean within budgets. `lab.stills(batch)` → `assets/stills/`; `lab.grid(batch, '<batch>', 5, 384)`; look at the sheet and at least three full-size frames.
- [ ] **Step 6:** Show the user the sheet; fix what they flag; commit/push only on their word.

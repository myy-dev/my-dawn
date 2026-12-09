# 도트(픽셀 아트) 화면 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every scene's final frame is shown as 6px pixel art (12 tone steps per channel, light ordered dither), with no mode switch.

**Architecture:** The pixel step is added to the end of the shared finishing pass in `lib/paint.cjs` (`finisher`, wrapped by `finished`, which `build_preview.py` already applies to every scene). The colour quantisation is a pure function over an RGBA buffer so it can be tested in Node; the canvas shrink/enlarge stays in the finisher.

**Tech Stack:** CommonJS, Canvas 2D, `node --test`, the in-browser lab (`tools/lab.js`).

**Spec:** `docs/superpowers/specs/2026-11-29-pixel-mode-design.md`

## Global Constraints
- Cell 6px → working grid 320×180; 12 levels per channel in square-root space; 4×4 Bayer dither at ±0.45 of a step (values from `review/spike-modes.js`).
- Film grain is removed; lens softness, bloom, film base and vignette stay.
- No scene file changes. No toggle, no ASCII.
- Frame ≤ 33 ms, creation ≤ 1000 ms; loop seam and determinism unchanged (browser audit).
- Commit only when the user asks; then commit to `main` and push (`type: 한국어 내용`).

## Review Focus
1. Pure black and pure white survive quantisation unchanged (0→0, 255→255) — no lifted blacks.
2. The dither pattern is fixed to grid position, not to time, so a still frame does not shimmer.
3. Alpha channel untouched (always 255).
4. The upscale uses `imageSmoothingEnabled = false` and the finisher restores context state afterwards.
5. Very dark gradients (night skies) keep more than 2 distinct steps after quantisation.

---

### Task 1: Pixel quantiser in paint.cjs

**Files:**
- Modify: `lib/paint.cjs` (new `quantizePixels`, export it)
- Test: `tests/paint.test.cjs`

**Interfaces:**
- Produces: `quantizePixels(data: Uint8ClampedArray, w: number, h: number, { levels = 12, dither = .45 } = {}) -> void` — in place.

- [ ] **Step 1: Write failing tests** — `quantizePixels` maps every channel into the set `{ round((k/(levels-1))² · 255) }`; keeps 0 and 255; leaves alpha 255; a 0→40 dark ramp of 64 px yields ≥ 3 distinct values; the same input twice gives identical output; a pixel's offset depends on `(x & 3, y & 3)` only.
- [ ] **Step 2: Run** `node --test tests/paint.test.cjs` — Expected: the new tests FAIL (`quantizePixels is not a function`).
- [ ] **Step 3: Implement** from the spike's `pixel()` inner loop (Bayer table, sqrt space, `Math.pow(.., 2)`).
- [ ] **Step 4: Run** the suite — Expected: all pass.

### Task 2: Pixel step in the finisher, grain removed

**Files:**
- Modify: `lib/paint.cjs` (`finisher`)
- Test: `tests/scenes.test.cjs` (recording canvas)

**Interfaces:**
- Consumes: `quantizePixels` (Task 1).

- [ ] **Step 1: Write failing test** — building any scene through `paint.finished` and drawing one frame on the recording canvas: the log contains a `drawImage` into a 320×180 canvas, a `getImageData(0,0,320,180)`, and a final `drawImage` to 1920×1080 issued while `imageSmoothingEnabled` was last set to `false`; and no `createPattern` call for grain.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement** — drop the grain block; after the vignette, shrink the frame to the 320×180 canvas (smoothing high), `quantizePixels`, `putImageData`, enlarge back with smoothing off, restore state.
- [ ] **Step 4: Run** both test files — Expected: all pass.

### Task 3: Verify all 100, refresh stills

- [ ] **Step 1:** `python3 build_preview.py`; in the lab: `lab.audit(all 100)` — Expected: no errors, seams, slow frames, slow creation, nondeterminism.
- [ ] **Step 2:** `lab.stills(all)`, copy into `assets/stills/`, `lab.grid(all, 'all-100', 10, 192)`; look at the sheet and a few full-size frames (10, 05, 71, 58).
- [ ] **Step 3:** Ask the user before committing.

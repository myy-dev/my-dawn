'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const paint = require('../lib/paint.cjs');
const finish = require('../lib/finish.cjs');

const square = [[0, 0], [100, 0], [100, 60], [0, 60]];

// Distance from a point to the segment a-b.
function toSegment([x, y], [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - (ax + t * dx), y - (ay + t * dy));
}
const toOutline = (p, pts) => Math.min(...pts.map((a, i) => toSegment(p, a, pts[(i + 1) % pts.length])));

test('seeded gives the same sequence for the same seed', () => {
  const a = paint.seeded(7), b = paint.seeded(7);
  const first = Array.from({ length: 5 }, a), second = Array.from({ length: 5 }, b);
  assert.deepStrictEqual(first, second);
  first.forEach(v => assert.ok(v >= 0 && v < 1));
});

test('seeded differs between seeds', () => {
  assert.notStrictEqual(paint.seeded(7)(), paint.seeded(8)());
});

test('wobble with zero amplitude keeps every point on the outline', () => {
  for (const p of paint.wobble(square, 0, 1)) assert.ok(toOutline(p, square) < 1e-9);
});

test('wobble subdivides each edge by step and stays within the amplitude', () => {
  const out = paint.wobble(square, 4, 1, 10);
  assert.strictEqual(out.length, 10 + 6 + 10 + 6);
  // edge() is bounded by 1, so no point moves further than the amplitude
  for (const p of out) assert.ok(toOutline(p, square) <= 4 + 1e-9);
});

test('wobble is deterministic per seed', () => {
  assert.deepStrictEqual(paint.wobble(square, 4, 3), paint.wobble(square, 4, 3));
  assert.notDeepStrictEqual(paint.wobble(square, 4, 3), paint.wobble(square, 4, 4));
});

test('paint.cjs never uses Math.random', () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'lib', 'paint.cjs'), 'utf8');
  assert.ok(!source.includes('Math.random'));
});

test('drawing tools are exported', () => {
  for (const name of ['pathOf', 'planks', 'shingles', 'bark', 'masonry']) {
    assert.strictEqual(typeof paint[name], 'function', name);
  }
});

// ---- 3D tools ----
const near = (a, b, eps = 1e-6) => Math.abs(a - b) < eps;

test('camera puts a point straight ahead at eye height on the horizon centre', () => {
  const cam = paint.camera({ x: 0, y: 1.6, z: 0, focal: 1200, cx: 960, cy: 540 });
  const [sx, sy] = cam.project([0, 1.6, 10]);
  assert.ok(near(sx, 960) && near(sy, 540));
});

test('camera: farther points of the same height sit closer to the horizon', () => {
  const cam = paint.camera({ x: 0, y: 1.6, z: 0, focal: 1200, cx: 960, cy: 540 });
  const a = cam.project([2, 0, 5]), b = cam.project([2, 0, 20]);
  assert.ok(a[1] > b[1] && b[1] > 540);
  assert.ok(a[0] > b[0] && b[0] > 960);
});

test('camera yaw turns the view: a point to the right comes to the centre', () => {
  const cam = paint.camera({ x: 0, y: 1.6, z: 0, yaw: Math.atan2(5, 10), focal: 1200, cx: 960, cy: 540 });
  const [sx] = cam.project([5, 1.6, 10]);
  assert.ok(near(sx, 960, 1e-6));
});

test('lambert is 1 facing the light, 0 facing away', () => {
  assert.ok(near(paint.lambert([0, 0, -1], [0, 0, -1]), 1));
  assert.strictEqual(paint.lambert([0, 0, 1], [0, 0, -1]), 0);
});

test('groundShadow drops a point along the light onto the ground', () => {
  // light coming down at 45 degrees toward +x: a point 2 m up lands 2 m further along x
  const p = paint.groundShadow([1, 2, 5], [1, -1, 0]);
  assert.ok(near(p[0], 3) && near(p[1], 0) && near(p[2], 5));
});

test('outline walks the border of a mapped surface', () => {
  const pts = paint.outline((u, v) => [u * 10, v * 20], 4);
  assert.strictEqual(pts.length, 16);
  assert.deepStrictEqual(pts[0], [0, 0]);
});

// A context that accepts every drawing call and does nothing: enough to run the surface tools end to end.
function stubContext() {
  const gradient = { addColorStop() {} };
  return new Proxy({}, {
    get: (_, key) => (key === 'createLinearGradient' || key === 'createRadialGradient' ? () => gradient : () => {}),
    set: () => true,
  });
}

test('planks and shingles run on a flat quad and on a mapped surface', () => {
  const quad = [[0, 0], [100, 0], [100, 60], [0, 60]];
  const mapped = (u, v) => [u * 100, v * 60 + Math.sin(u * 3) * 4];
  for (const target of [quad, mapped]) {
    assert.doesNotThrow(() => paint.planks(stubContext(), target, paint.seeded(1)));
    assert.doesNotThrow(() => paint.shingles(stubContext(), target, paint.seeded(1)));
    assert.doesNotThrow(() => paint.masonry(stubContext(), target, paint.seeded(1)));
  }
});

// ---- scene plumbing ----
test('v3 adds, scales, interpolates and normalises', () => {
  const { v3 } = paint;
  assert.deepStrictEqual(v3.add([1, 2, 3], [1, 1, 1], [0, 0, 1]), [2, 3, 5]);
  assert.deepStrictEqual(v3.mul([1, 2, 3], 2), [2, 4, 6]);
  assert.deepStrictEqual(v3.lerp([0, 0, 0], [2, 4, 6], .5), [1, 2, 3]);
  assert.ok(near(Math.hypot(...v3.unit([3, 4, 0])), 1));
});

test('falling particles return to where they started after one loop', () => {
  const rain = paint.particles(paint.seeded(4), 50, { kind: 'snow' });
  for (const p of rain.items) {
    const a = rain.at(p, 0), b = rain.at(p, 1);
    assert.ok(near(a[0], b[0], 1e-6) && near(a[1], b[1], 1e-6));
  }
});

test('particles move between phases', () => {
  const snow = paint.particles(paint.seeded(5), 20, { kind: 'rain' });
  const p = snow.items[0];
  assert.notDeepStrictEqual(snow.at(p, .1), snow.at(p, .2));
});

test('mirrorOf reflects a point through the water plane', () => {
  const cam = paint.camera({ x: 0, y: 2, z: 0, focal: 1000, cx: 0, cy: 0 });
  const m = paint.mirrorOf(cam, 0);
  assert.deepStrictEqual(m([1, 3, 10]).map(v => Math.round(v * 1e6) / 1e6), cam.project([1, -3, 10]).slice(0, 2).map(v => Math.round(v * 1e6) / 1e6));
});

test('ripple draws every band of the water', () => {
  let calls = 0;
  const ctx = { drawImage: (img, sx, sy, sw) => { if (sw === 1920) calls++; } };     // the main band draws, not the edge fills
  paint.ripple(ctx, {}, 680, .3, { bands: 4 });
  assert.strictEqual(calls, Math.ceil((1080 - 680) / 4));
});

test('box draws only the faces turned toward the camera', () => {
  const cam = paint.camera({ x: 0, y: 1.6, z: 0, focal: 1000, cx: 960, cy: 540 });
  const drawn = paint.box(stubContext(), cam, { at: [0, 0, 5], sa: .5, sb: .5, h: 1 }, () => '#000');
  assert.ok(drawn.front && drawn.top);
  assert.ok(!drawn.back && !drawn.bottom);
});

test('terrain paints rows far to near and passes each cell its normal', () => {
  const cam = paint.camera({ x: 0, y: 5, z: 0, pitch: .2, focal: 1000, cx: 960, cy: 540 });
  const seen = [];
  paint.terrain(stubContext(), cam, (x, z) => Math.sin(x) * .5, { x0: -10, x1: 10, z0: 2, z1: 40, cols: 8, rows: 6 }, (p, n) => { seen.push([p, n]); return '#000'; });
  assert.strictEqual(seen.length, 48);
  assert.ok(seen[0][0][2] > seen[seen.length - 1][0][2]);            // first cell is the farthest
  assert.ok(seen.every(([, n]) => n[1] > 0 && Math.abs(Math.hypot(...n) - 1) < 1e-9));
});

test('ripple covers the frame edges and never reads past the image', () => {
  const calls = [];
  const ctx = { drawImage: (img, sx, sy, sw, sh, dx, dy, dw, dh) => calls.push({ sy, sh, dx, dy, dw }) };
  paint.ripple(ctx, {}, 683, .37, { bands: 4, amp: 1.4 });
  assert.ok(calls.every(c => c.sy + c.sh <= 1080), 'a band reads below the image');
  const rows = new Map();
  for (const c of calls) rows.set(c.dy, [...(rows.get(c.dy) || []), [c.dx, c.dx + c.dw]]);
  for (const [y, spans] of rows) {
    spans.sort((p, q) => p[0] - q[0]);
    let reach = 0;
    for (const [a, b] of spans) { assert.ok(a <= reach + 1e-9, `gap at x=${reach} on row ${y}`); reach = Math.max(reach, b); }
    assert.ok(reach >= 1920, `row ${y} stops at x=${reach}`);
  }
});

test('groundShadow stays finite for light that does not come down', () => {
  for (const dir of [[1, 0, 0], [1, .2, 0]]) assert.ok(paint.groundShadow([1, 2, 5], dir).every(Number.isFinite));
});

test('box with a negative height draws the same faces as the equivalent positive box', () => {
  const cam = paint.camera({ x: 0, y: 1.6, z: 0, focal: 1000, cx: 960, cy: 540 });
  const up = paint.box(stubContext(), cam, { at: [0, -1, 5], sa: .5, sb: .5, h: 1 }, () => '#000');
  const down = paint.box(stubContext(), cam, { at: [0, 0, 5], sa: .5, sb: .5, h: -1 }, () => '#000');
  assert.deepStrictEqual(Object.keys(down).sort(), Object.keys(up).sort());
  for (const k of Object.keys(up)) assert.deepStrictEqual(down[k].map(p => p.map(v => Math.round(v * 1e6))), up[k].map(p => p.map(v => Math.round(v * 1e6))), k);
});

test('rain streaks wrap only after their whole length has left the frame', () => {
  const rain = paint.particles(paint.seeded(4), 200, { kind: 'rain', near: .5 });
  for (const p of rain.items) {
    const lowest = rain.at(p, ((1 - p.y) / p.turns) - 1e-9)[1];       // just before this streak wraps
    assert.ok(lowest - p.len >= 1080, `streak of length ${p.len} wraps with its tail at ${lowest - p.len}`);
  }
});

// ---- pixel art ----
test('quantizePixels keeps every channel on the 12 tone steps and leaves alpha alone', () => {
  const w = 8, h = 8, data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < data.length; i++) data[i] = (i * 37) % 256;
  for (let i = 3; i < data.length; i += 4) data[i] = 255;
  finish.quantizePixels(data, w, h);
  const steps = new Set(Array.from({ length: 12 }, (_, k) => Math.round(Math.pow(k / 11, 2) * 255)));
  for (let i = 0; i < data.length; i++) assert.ok(i % 4 === 3 ? data[i] === 255 : steps.has(data[i]), `index ${i} = ${data[i]}`);
});

test('quantizePixels keeps pure black and pure white', () => {
  const data = new Uint8ClampedArray([0, 0, 0, 255, 255, 255, 255, 255, 0, 0, 0, 255, 255, 255, 255, 255]);
  finish.quantizePixels(data, 2, 2);
  assert.deepStrictEqual(Array.from(data), [0, 0, 0, 255, 255, 255, 255, 255, 0, 0, 0, 255, 255, 255, 255, 255]);
});

test('quantizePixels keeps several steps in a dark night-sky ramp', () => {
  const w = 64, data = new Uint8ClampedArray(w * 4);
  for (let x = 0; x < w; x++) { data[x * 4] = data[x * 4 + 1] = data[x * 4 + 2] = Math.round(x / (w - 1) * 40); data[x * 4 + 3] = 255; }
  finish.quantizePixels(data, w, 1);
  assert.ok(new Set(Array.from(data).filter((_, i) => i % 4 === 0)).size >= 3);
});

test('quantizePixels dithers by grid position only, so repeated frames are identical', () => {
  const make = () => { const d = new Uint8ClampedArray(16 * 16 * 4); for (let i = 0; i < d.length; i++) d[i] = i % 4 === 3 ? 255 : 90; return d; };
  const a = make(), b = make();
  finish.quantizePixels(a, 16, 16); finish.quantizePixels(b, 16, 16);
  assert.deepStrictEqual(a, b);
  // the 4x4 pattern repeats: pixel (x, y) equals pixel (x + 4, y + 4)
  for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) assert.strictEqual(a[(y * 16 + x) * 4], a[((y + 4) * 16 + x + 4) * 4]);
});

// A canvas that records, per call: which canvas it was made on (its size and a serial number), the call, its
// arguments and the context's imageSmoothingEnabled, compositing, alpha, fill, filter and transform at that moment. save and
// restore keep a stack of that state, as a real context does.
function recordingCanvas() {
  const log = [];
  let serial = 0;
  const make = (w, h) => {
    const canvas = { width: w, height: h, id: serial++ };
    let state = { imageSmoothingEnabled: true, globalCompositeOperation: 'source-over', globalAlpha: 1, fillStyle: '#000', lineCap: 'butt', filter: 'none', transform: 'identity' };
    const stack = [];
    const ctx = new Proxy({ canvas }, {
      get(t, k) {
        if (k in t) return t[k];
        if (k in state) return state[k];
        if (k === 'save') return () => stack.push({ ...state });
        if (k === 'restore') return () => { if (stack.length) state = stack.pop(); };
        if (k === 'setTransform' || k === 'translate' || k === 'scale' || k === 'rotate' || k === 'transform') {
          return (...args) => { state.transform = k === 'setTransform' && args.join() === '1,0,0,1,0,0' ? 'identity' : 'moved'; log.push({ on: [w, h], id: canvas.id, call: k, args }); };
        }
        if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} });
        if (k === 'getImageData') return (x, y, gw, gh) => { log.push({ on: [w, h], id: canvas.id, call: k, args: [x, y, gw, gh] }); return { width: gw, height: gh, data: new Uint8ClampedArray(gw * gh * 4) }; };
        return (...args) => log.push({ on: [w, h], id: canvas.id, call: k, args: args.map(a => (a && a.width ? [a.width, a.height] : a)),
          smoothing: state.imageSmoothingEnabled, op: state.globalCompositeOperation, alpha: state.globalAlpha, fill: state.fillStyle,
          filter: state.filter, transform: state.transform });
      },
      set(t, k, v) { state[k] = v; return true; },
    });
    canvas.getContext = () => ctx;
    return canvas;
  };
  return { make, log };
}

test('the finish ends by turning the frame into 6px pixel art, with no film grain', () => {
  const { make, log } = recordingCanvas();
  const main = make(1920, 1080).getContext('2d');
  finish.finished(() => () => {})(make)(main, .3);
  const shrink = log.find(e => e.call === 'drawImage' && e.on[0] === 320 && e.on[1] === 180);
  assert.ok(shrink, 'the frame is drawn down into a 320x180 grid');
  assert.ok(log.some(e => e.call === 'getImageData' && e.on[0] === 320 && e.args.join() === '0,0,320,180'), 'the grid is read back for quantising');
  const last = log.filter(e => e.call === 'drawImage' && e.on[0] === 1920).pop();
  assert.deepStrictEqual(last.args.slice(-4), [0, 0, 1920, 1080]);
  assert.strictEqual(last.smoothing, false, 'the grid is enlarged without smoothing');
  assert.ok(!log.some(e => e.call === 'createPattern'), 'no grain pattern is laid over the frame');
});

test('every frame starts from an opaque black fill, so it does not depend on the frames drawn before it', () => {
  const { make, log } = recordingCanvas();
  const main = make(1920, 1080).getContext('2d');
  const frame = finish.finished(() => () => {})(make);
  for (const phase of [.3, .4]) {
    // whatever the caller left on the context, the fill covers the whole canvas
    main.translate(10, 0);
    main.filter = 'blur(2px)';
    log.length = 0;
    frame(main, phase);
    const first = log.find(e => e.id === 0 && e.call !== 'setTransform');
    assert.strictEqual(first.call, 'fillRect');
    assert.deepStrictEqual(first.args, [0, 0, 1920, 1080]);
    // an ordinary fill: 'copy' makes Chrome rasterise the following frame slightly differently now and then
    assert.strictEqual(first.op, 'source-over');
    assert.strictEqual(first.alpha, 1);
    assert.strictEqual(first.fill, '#000');
    assert.strictEqual(first.filter, 'none');
    assert.strictEqual(first.transform, 'identity', 'the whole canvas is covered, whatever transform the caller left');
  }
});

test('a finished frame leaves the context as it found it', () => {
  const { make } = recordingCanvas();
  const main = make(1920, 1080).getContext('2d');
  const before = { smoothing: main.imageSmoothingEnabled, op: main.globalCompositeOperation, alpha: main.globalAlpha, filter: main.filter, transform: main.transform };
  finish.finished(() => () => {})(make)(main, .3);
  assert.deepStrictEqual({ smoothing: main.imageSmoothingEnabled, op: main.globalCompositeOperation, alpha: main.globalAlpha, filter: main.filter, transform: main.transform }, before);
});

test('the finish\'s scratch canvases (lens blur, edges, threshold, the three blooms) replace their last copies', () => {
  const { make, log } = recordingCanvas();
  const main = make(1920, 1080).getContext('2d');
  finish.finished(() => () => {})(make)(main, .3);
  const scratch = [...new Set(log.filter(e => e.id !== 0 && e.call === 'drawImage' && e.on[0] !== 320).map(e => e.id))];
  assert.strictEqual(scratch.length, 6, 'half, edges, small and three bloom canvases');
  for (const id of scratch) {
    const firstDraw = log.find(e => e.id === id && e.call === 'drawImage');
    assert.strictEqual(firstDraw.op, 'copy', `canvas ${firstDraw.on.join('x')} #${id} is drawn with 'copy'`);
  }
});

test('each frame is the black fill and then the scene, once', () => {
  const { make, log } = recordingCanvas();
  const main = make(1920, 1080).getContext('2d');
  const phases = [];
  const frame = finish.finished(() => (ctx, phase) => { phases.push(phase); ctx.strokeRect(1, 2, 3, 4); })(make);
  for (const phase of [.3, .4]) {
    log.length = 0;
    frame(main, phase);
    const order = log.filter(e => e.id === 0 && (e.args.join() === '0,0,1920,1080' && e.call === 'fillRect' && e.fill === '#000' || e.call === 'strokeRect'))
      .map(e => (e.call === 'strokeRect' ? 'scene' : 'black'));
    assert.deepStrictEqual(order, ['black', 'scene']);
  }
  assert.deepStrictEqual(phases, [.3, .4]);
});

test('drawing state a scene leaves behind does not carry over into the next frame', () => {
  const { make } = recordingCanvas();
  const main = make(1920, 1080).getContext('2d');
  const seen = [];
  const frame = finish.finished(() => ctx => { seen.push([ctx.lineCap, ctx.globalAlpha]); ctx.lineCap = 'round'; ctx.globalAlpha = .5; })(make);
  frame(main, .3);
  frame(main, .4);
  assert.deepStrictEqual(seen, [['butt', 1], ['butt', 1]]);
  assert.strictEqual(main.lineCap, 'butt');
});

// ---- small helpers the scenes used to copy into their own files ----
function fakeContext() {
  const calls = [];
  const ctx = {
    calls,
    beginPath: () => calls.push(['beginPath']),
    moveTo: (x, y) => calls.push(['moveTo', x, y]),
    lineTo: (x, y) => calls.push(['lineTo', x, y]),
    closePath: () => calls.push(['closePath']),
    fill: () => calls.push(['fill', ctx.fillStyle]),
    createLinearGradient: (...a) => { calls.push(['linear', ...a]); return { addColorStop: (t, c) => calls.push(['stop', t, c]) }; },
  };
  return ctx;
}

test('fill traces the points and fills them with the given style', () => {
  const ctx = fakeContext();
  paint.fill(ctx, [[0, 0], [10, 0], [10, 5]], 'rgb(1,2,3)');
  assert.deepStrictEqual(ctx.calls, [
    ['beginPath'], ['moveTo', 0, 0], ['lineTo', 10, 0], ['lineTo', 10, 5], ['closePath'], ['fill', 'rgb(1,2,3)'],
  ]);
});

test('vertical makes a top-to-bottom gradient with every stop in order', () => {
  const ctx = fakeContext();
  const g = paint.vertical(ctx, 100, 400, [[0, '#000'], [.5, '#444'], [1, '#fff']]);
  assert.strictEqual(typeof g.addColorStop, 'function');
  assert.deepStrictEqual(ctx.calls, [['linear', 0, 100, 0, 400], ['stop', 0, '#000'], ['stop', .5, '#444'], ['stop', 1, '#fff']]);
});

test('screenOf gives the 2D screen point of a camera projection, without depth', () => {
  const cam = paint.camera({ x: 0, y: 1.6, z: 0, focal: 1200, cx: 960, cy: 540 });
  const P = paint.screenOf(cam);
  const full = cam.project([1, 2, 10]);
  assert.deepStrictEqual(P([1, 2, 10]), [full[0], full[1]]);
});

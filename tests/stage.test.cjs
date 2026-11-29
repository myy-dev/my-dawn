'use strict';

// The shared 3D stage: its camera must land points exactly where paint.camera puts them (2D life is drawn
// over the 3D at those positions), and without WebGL (Node) it must still hand back blank pictures.
const test = require('node:test');
const assert = require('node:assert');
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { createCanvas } = require('./mockcanvas.cjs');

const setups = [
  { x: -2, y: 1.7, z: 0, yaw: .14, pitch: -.03, focal: 1050 },
  { y: 1.6, focal: 1200, cy: 600 },
  { x: 3, y: 4, z: -5, yaw: -.6, pitch: .25, focal: 900, cx: 1000 },
];
const points = [[0, 0, 10], [-3, 2, 16], [5, .5, 30], [-20, 8, 60], [1, 1.6, 4]];

test('stage.camera projects like paint.camera to within 1 px', () => {
  for (const o of setups) {
    const flat = paint.camera(o), cam = stage.camera(o);
    for (const p of points) {
      const [ex, ey, depth] = flat.project(p);
      if (depth <= .2) continue;
      const [sx, sy] = stage.toScreen(cam, p);
      assert.ok(Math.abs(sx - ex) < 1 && Math.abs(sy - ey) < 1, `${JSON.stringify(o)} ${p}: ${[sx, sy]} vs ${[ex, ey]}`);
    }
  }
});

test('without WebGL the stage renders a blank full-size picture', () => {
  assert.strictEqual(stage.available(), false);
  const out = stage.render(createCanvas, new stage.THREE.Scene(), stage.camera({}));
  assert.strictEqual(out.width, 1920);
  assert.strictEqual(out.height, 1080);
});

test('the log cabin hands back its windows, lantern and chimney top', () => {
  const scene = new stage.THREE.Scene();
  const cabin = stage.logCabin(scene, paint.seeded(1), { x: 0, z: 16, w: 6, d: 4.4, wall: 2.6, ridge: 4.6 });
  assert.strictEqual(cabin.windows.length, 2);
  for (const v of [...cabin.windows, cabin.lantern, cabin.chimneyTop]) assert.ok(v.isVector3);
  assert.ok(cabin.chimneyTop.y > 4.6);
});

test('dispose releases every geometry and material', () => {
  const scene = new stage.THREE.Scene();
  stage.logCabin(scene, paint.seeded(2), { x: 0, z: 16, w: 6, d: 4.4, wall: 2.6, ridge: 4.6 });
  stage.conifers(scene, paint.seeded(3), [[0, 30, 8], [4, 40, 10]], { snow: true });
  const owned = new Set();
  scene.traverse(o => { if (o.geometry) owned.add(o.geometry); if (o.material) owned.add(o.material); });
  const released = new Set();                                              // shared materials may be released twice
  for (const thing of owned) thing.addEventListener('dispose', () => released.add(thing));
  stage.dispose(scene);
  assert.strictEqual(released.size, owned.size);
});

test('dispose also releases shadow maps and instance buffers', () => {
  const scene = new stage.THREE.Scene();
  const { moon } = stage.lights(scene);
  stage.conifers(scene, paint.seeded(4), [[0, 30, 8]], { snow: true });
  let shadows = 0;
  const original = moon.shadow.dispose.bind(moon.shadow);
  moon.shadow.dispose = () => { shadows++; original(); };
  const instanced = [];
  scene.traverse(o => { if (o.isInstancedMesh) instanced.push(o); });
  const released = new Set();
  for (const m of instanced) m.addEventListener('dispose', () => released.add(m));
  stage.dispose(scene);
  assert.strictEqual(shadows, 1);
  assert.strictEqual(released.size, instanced.length);
});

test('shadows use the PCF map with a soft radius (PCFSoft is gone in r187)', () => {
  assert.strictEqual(stage.SHADOW_MAP, stage.THREE.PCFShadowMap);
  const { moon } = stage.lights(new stage.THREE.Scene());
  assert.ok(moon.shadow.radius >= 2);
});

test('a page without WebGL warns once that objects will be missing', () => {
  const file = require.resolve('../lib/stage.cjs');
  delete require.cache[file];
  const warnings = [], warn = console.warn;
  global.document = { createElement: () => ({ getContext: () => null, addEventListener() {}, style: {} }) };
  console.warn = (...a) => warnings.push(a.join(' '));
  try {
    const fresh = require(file);
    assert.strictEqual(fresh.available(), false);
    fresh.render(createCanvas, new fresh.THREE.Scene(), fresh.camera({}));
    fresh.render(createCanvas, new fresh.THREE.Scene(), fresh.camera({}));
    assert.strictEqual(warnings.filter(w => /WebGL/.test(w)).length, 1);
  } finally { delete global.document; console.warn = warn; delete require.cache[file]; }
});

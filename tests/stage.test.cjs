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

// Building blocks: boxes and cylinders stand on the given point; rotations are given in scene terms.
const bounds = mesh => { mesh.updateMatrixWorld(true); return new stage.THREE.Box3().setFromObject(mesh); };
const toScene = v => [v.x, v.y, -v.z];
test('box and cylinder stand on their given point, in scene metres', () => {
  const scene = new stage.THREE.Scene();
  const b = bounds(stage.box(scene, [1, .5, 4], [2, 1, .5], stage.mat(0xffffff)));
  assert.deepStrictEqual(toScene(b.min).map(v => +v.toFixed(3)), [0, .5, 4.25]);
  assert.deepStrictEqual(toScene(b.max).map(v => +v.toFixed(3)), [2, 1.5, 3.75]);
  const c = bounds(stage.cyl(scene, [0, 0, 3], { r: .5, h: 2 }, stage.mat(0xffffff)));
  assert.ok(Math.abs(c.min.y) < 1e-9 && Math.abs(c.max.y - 2) < 1e-9);
  assert.ok(Math.abs((c.min.z + c.max.z) / 2 + 3) < 1e-9);
});

test('a box turned by yaw faces the way paint.camera faces at that yaw', () => {
  const scene = new stage.THREE.Scene();
  const m = stage.box(scene, [0, 0, 5], [2, .1, .1], stage.mat(0xffffff), { rot: [0, .5, 0] });
  m.updateMatrixWorld(true);
  const end = new stage.THREE.Vector3(1, .05, 0).applyMatrix4(m.matrixWorld);
  // paint.camera at yaw has its right-hand axis along (cos, 0, -sin): the box's +x end goes the same way
  const [x, , z] = toScene(end);
  assert.ok(Math.abs(x - Math.cos(.5)) < 1e-6 && Math.abs(z - (5 - Math.sin(.5))) < 1e-6, `${x} ${z}`);
});

test('a wall panel runs from a to b with its window holes cut out', () => {
  const scene = new stage.THREE.Scene();
  const wall = stage.panel(scene, [-2, 7], [4, 7], { bottom: 0, top: 3, thick: .1, holes: [[1, .5, 2, 2.5], [3, .5, 4, 2.5]] }, stage.mat(0xffffff));
  assert.strictEqual(wall.geometry.parameters.shapes.holes.length, 2);
  const b = bounds(wall), lo = toScene(b.min), hi = toScene(b.max);
  assert.ok(Math.abs(lo[0] + 2) < 1e-6 && Math.abs(hi[0] - 4) < 1e-6, 'spans x -2..4');
  assert.ok(Math.abs(hi[1] - 3) < 1e-6);
  const side = bounds(stage.panel(scene, [-7, 1], [-7, 7], { top: 3 }, stage.mat(0xffffff)));
  assert.ok(Math.abs(side.min.x + 7) < .2 && Math.abs(-side.max.z - 1) < .2 && Math.abs(-side.min.z - 7) < .2, 'side wall runs along z at x -7');
});

test('a spot light shines from one scene point at another', () => {
  const scene = new stage.THREE.Scene();
  const s = stage.spot(scene, [-.4, 2, 2.1], [-.3, .9, 1.9], { angle: .7 });
  assert.deepStrictEqual(toScene(s.position).map(v => +v.toFixed(3)), [-.4, 2, 2.1]);
  assert.deepStrictEqual(toScene(s.target.position).map(v => +v.toFixed(3)), [-.3, .9, 1.9]);
  assert.ok(s.castShadow && s.parent === scene && s.target.parent === scene);
});

test('rendering with a reflection environment still hands back a blank picture without WebGL', () => {
  const out = stage.render(createCanvas, new stage.THREE.Scene(), stage.camera({}), { environment: [[0xffd2a0, [-1, 2, 2], 3]] });
  assert.strictEqual(out.width, 1920);
});

test('render can draw into a canvas it is given, for 3D that moves every frame', () => {
  const into = createCanvas(1920, 1080);
  assert.strictEqual(stage.render(createCanvas, new stage.THREE.Scene(), stage.camera({}), { into }), into);
});

test('a painted texture is drawn on a canvas from make and tagged as sRGB colour', () => {
  let drawn = null;
  const t = stage.painted(createCanvas, 64, 32, (ctx, w, h) => { drawn = [w, h]; ctx.fillRect(0, 0, w, h); });
  assert.ok(t.isTexture);
  assert.deepStrictEqual(drawn, [64, 32]);
  assert.strictEqual(t.colorSpace, stage.THREE.SRGBColorSpace);
});

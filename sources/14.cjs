'use strict';

// 14 · 구리 주전자가 식는 부엌
// A farmhouse kitchen on a rainy night, the stove's work done. A copper kettle sits on the cast-iron range,
// its belly reflecting the room in warm curves, a last thread of steam rising from the spout. Behind it
// white tiles with dark grout, a rail with ladles and a pan, a shelf of jars. A rain-streaked window over
// the sink shows the dark yard. A lamp under the shelf lights the counter. Rain runs down the glass.
// The kitchen is 3D: the lamp under the shelf throws real light and shadow on the counter and the copper
// mirrors the room; the yard through the window, the rain on the glass and the steam are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow } = paint;
const { THREE, box, cyl, panel, mat } = stage;

const VIEW = { x: .3, y: 1.55, z: 0, yaw: -.05, pitch: .06, focal: 1150, cx: 960, cy: 560 };
const WALL = 2.4, COUNTER = .9;
const WIN = { x0: .55, x1: 1.5, y0: 1.3, y1: 2.6 };
const KETTLE = [-.25, COUNTER + .012, 1.85];

// The tiled back wall: a dark grout wall with a window hole, glazed white tiles laid over it, a cream frame.
function wall(scene, rnd) {
  panel(scene, [-2.6, WALL], [2.6, WALL], { top: 3.2, thick: .1, holes: [[WIN.x0 + 2.6, WIN.y0, WIN.x1 + 2.6, WIN.y1]] }, mat(0x2a2a2c, { roughness: .9 }));
  const size = .15, gap = .006, inWindow = (x, y) => x > WIN.x0 - .08 && x < WIN.x1 + .08 && y > WIN.y0 - .08 && y < WIN.y1 + .08;
  const spots = [];
  for (let r = 0; r < 15; r++) for (let c = -17; c < 17; c++) { const x = c * size + size / 2, y = COUNTER + r * size + size / 2; if (!inWindow(x, y)) spots.push([x, y]); }
  const tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(size - gap, size - gap, .012), mat(0xffffff, { roughness: .25 }), spots.length);
  const m = new THREE.Matrix4(), col = new THREE.Color();
  spots.forEach(([x, y], i) => { m.makeTranslation(x, y, -(WALL - .106)); tiles.setMatrixAt(i, m); const v = .78 + (rnd() - .5) * .06; tiles.setColorAt(i, col.setRGB(v, v * .99, v * .95)); });
  tiles.receiveShadow = true; scene.add(tiles);
  const cream = mat(0xe0dcd0, { roughness: .5 });
  for (const [x, y, w, h] of [[(WIN.x0 + WIN.x1) / 2, WIN.y1, WIN.x1 - WIN.x0 + .16, .08], [(WIN.x0 + WIN.x1) / 2, WIN.y0 - .1, WIN.x1 - WIN.x0 + .2, .1], [WIN.x0 - .04, WIN.y0, .08, WIN.y1 - WIN.y0], [WIN.x1 + .04, WIN.y0, .08, WIN.y1 - WIN.y0], [(WIN.x0 + WIN.x1) / 2, WIN.y0, .04, WIN.y1 - WIN.y0]]) box(scene, [x, y, WALL - .14], [w, h, .07], cream);
  box(scene, [(WIN.x0 + WIN.x1) / 2, WIN.y0 - .13, WALL - .2], [WIN.x1 - WIN.x0 + .3, .04, .2], cream);
}

// The shelf of jars, the lamp under it, and the rail of utensils.
function shelf(scene, rnd) {
  box(scene, [-.4, 2.1, WALL - .2], [2.4, .04, .3], mat(0x6a4a32, { roughness: .6 }));
  for (const x of [-1.4, .6]) box(scene, [x, 1.96, WALL - .14], [.04, .14, .2], mat(0x4a3424));
  const tints = [0x8a6a4a, 0xb89a5a, 0x6a7a52, 0xc0b090, 0x9a5a3a];
  for (let i = 0; i < 7; i++) {
    const x = -1.4 + .1 + i * .3 + (rnd() - .5) * .05, h = .14 + rnd() * .1, z = WALL - .2 + (rnd() - .5) * .06;
    cyl(scene, [x, 2.14, z], { r: .055, h, seg: 18 }, mat(tints[i % 5], { roughness: .2, transparent: true, opacity: .85 }));
    cyl(scene, [x, 2.14 + h, z], { r: .058, h: .03, seg: 18 }, mat(0x3a3a3a, { metalness: .6, roughness: .4 }));
  }
  // the lamp: a slim fitting under the shelf, its tube glowing, aimed down at the counter
  box(scene, [-.4, 2.04, WALL - .12], [.7, .06, .08], mat(0x2a2a2a, { metalness: .5, roughness: .5 }));
  box(scene, [-.4, 2.03, WALL - .12], [.62, .012, .05], new THREE.MeshBasicMaterial({ color: 0xfff0d0 }), { cast: false });
  stage.spot(scene, [-.4, 2.02, WALL - .15], [-.3, COUNTER, 1.6], { color: 0xffd6a0, intensity: 5, angle: .85, penumbra: .9 });
  // the rail with its ladles, a strainer and a small pan
  const steel = mat(0x9a9a96, { metalness: .9, roughness: .35 });
  cyl(scene, [-1.6, 1.75, WALL - .1], { r: .008, h: 1.2, seg: 8 }, steel, { rot: [0, 0, -Math.PI / 2] });
  for (let i = 0; i < 4; i++) {
    const x = -1.5 + i * .3;
    cyl(scene, [x, 1.43, WALL - .1], { r: .006, h: .32, seg: 6 }, steel);
    if (i === 3) cyl(scene, [x, 1.36, WALL - .14], { r: .1, h: .05, seg: 24 }, mat(0x2a2a2c, { metalness: .5, roughness: .5 }), { rot: [Math.PI / 2, 0, 0] });
    else { const bowl = new THREE.Mesh(new THREE.SphereGeometry(.045, 16, 8, 0, TAU, Math.PI / 2, Math.PI / 2), steel); scene.add(stage.at(bowl, x, 1.45, WALL - .1)); }
  }
}

// The cast-iron range with its hotplate, a towel over the rail, and counters on wooden-topped cupboards.
function range(scene, rnd) {
  const iron = mat(0x1c1c20, { roughness: .7, metalness: .3 });
  box(scene, [-.25, 0, 1.9], [1.1, COUNTER, .64], iron);
  cyl(scene, [-.25, COUNTER, 1.85], { r: .22, h: .012, seg: 32 }, mat(0x121214, { roughness: .5, metalness: .4 }));
  for (let r = 1; r < 4; r++) cyl(scene, [-.25, COUNTER + .012, 1.85], { r: .06 * r + .004, rTop: .06 * r + .004, h: .002, seg: 32, open: true }, mat(0x3a3a3e), { cast: false });
  box(scene, [-.25, .55, 1.58], [.9, .16, .02], mat(0x2a2a2e, { metalness: .5, roughness: .4 }));
  cyl(scene, [-.78, .7, 1.5], { r: .012, h: 1.06, seg: 10 }, mat(0xa8a6a0, { metalness: .9, roughness: .3 }), { rot: [0, 0, -Math.PI / 2] });
  // the towel: red, folded over the rail, a few pale stripes
  box(scene, [-.46, .36, 1.49], [.28, .35, .025], mat(0xb84a3a, { roughness: 1 }));
  for (let s = 0; s < 4; s++) box(scene, [-.46, .58 - s * .06, 1.476], [.28, .012, .002], mat(0xf0e6dc, { roughness: 1 }), { cast: false });
  for (const [x, w] of [[-1.5, 1.4], [1.15, 2.1]]) {
    box(scene, [x, 0, 1.95], [w, COUNTER - .04, .62], mat(0x3a4a52, { roughness: .7 }));
    for (let d = 0; d < Math.round(w / .5); d++) box(scene, [x - w / 2 + .25 + d * .5, .12, 1.636], [.44, .6, .01], mat(0x445660, { roughness: .7 }));
    for (let p = 0; p < 3; p++) box(scene, [x, COUNTER - .04, 1.73 + p * .22], [w, .04, .22], mat(new THREE.Color().setHSL(.08, .4, .3 + (rnd() - .5) * .05), { roughness: .6 }));
  }
  // the sink under the window
  box(scene, [1.02, COUNTER - .01, 2.0], [.7, .02, .45], mat(0x9a9894, { roughness: .45, metalness: .3 }));
  cyl(scene, [1.02, COUNTER, 2.26], { r: .015, h: .25, seg: 10 }, mat(0xb0b0aa, { metalness: .9, roughness: .25 }));
}

// The copper kettle: a lathed belly, a domed lid and knob, a curving spout, a dark arched handle.
function kettle(scene) {
  const g = new THREE.Group(), copper = mat(0xc87a46, { metalness: .85, roughness: .28 });
  const profile = [[0, 0], [.13, 0], [.18, .03], [.205, .08], [.2, .13], [.17, .18], [.11, .215], [.09, .225]].map(([r, y]) => new THREE.Vector2(r, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 48), copper); g.add(body);
  const lid = new THREE.Mesh(new THREE.LatheGeometry([[0, .27], [.04, .265], [.08, .245], [.095, .225]].map(([r, y]) => new THREE.Vector2(r, y)), 32), copper); g.add(lid);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.022, 16, 10), mat(0x2a1a14, { roughness: .4 })); knob.position.y = .285; g.add(knob);
  const spout = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(.16, .07, 0), new THREE.Vector3(.3, .08, 0), new THREE.Vector3(.33, .22, 0)), 20, .022, 10), copper); g.add(spout);
  const handle = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(new THREE.Vector3(-.12, .2, 0), new THREE.Vector3(-.12, .4, 0), new THREE.Vector3(.12, .4, 0), new THREE.Vector3(.12, .2, 0)), 24, .013, 8), mat(0x2a1e18, { roughness: .5 })); g.add(handle);
  g.traverse(o => { o.castShadow = o.receiveShadow = true; });
  scene.add(stage.at(g, ...KETTLE));
  return [KETTLE[0] + .33, KETTLE[1] + .23, KETTLE[2]];
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(14011);
  const scene = new THREE.Scene();
  stage.lights(scene, { sky: 0x4a4c58, ground: 0x18161a, hemi: .7, moon: { color: 0x8a9ac0, intensity: .5, from: [1, 3, 6], to: [1, 1.5, 2], span: 3 } });
  stage.lamp(scene, [1, 1.9, 2.25], { color: 0x8aa0d0, intensity: 1.2, distance: 3 });   // the cool night at the window
  wall(scene, rnd);
  shelf(scene, rnd);
  range(scene, rnd);
  const tip = kettle(scene);
  const cam = stage.camera(VIEW);
  const room = stage.render(make, scene, cam, { exposure: 1.2, environment: [[0xffd2a0, [-.4, 2.2, 1.6], 3], [0x8aa0d0, [1, 2, 3], 1.2], [0xf0ece4, [0, 1.6, 2.6], .5]] });
  stage.dispose(scene);
  const spout = stage.toScreen(cam, tip);
  const corner = (x, y) => stage.toScreen(cam, [x, y, WALL]);
  const [wx0, wy0] = corner(WIN.x0, WIN.y1), [wx1, wy1] = corner(WIN.x1, WIN.y0);
  // the yard beyond the glass, under the room
  const plate = make(W, H), ctx = plate.getContext('2d');
  const yard = ctx.createLinearGradient(0, wy0, 0, wy1); yard.addColorStop(0, '#0e1420'); yard.addColorStop(1, '#1e2836');
  ctx.fillStyle = yard; ctx.fillRect(wx0 - 20, wy0 - 20, wx1 - wx0 + 40, wy1 - wy0 + 40);
  glow(ctx, (wx0 + wx1) / 2, wy1 - 60, 120, 40, '60,70,90', .5);
  ctx.drawImage(room, 0, 0);
  const drops = Array.from({ length: 50 }, () => ({ x: lerp(wx0, wx1, rnd()), y: rnd(), turns: 1 + Math.floor(rnd() * 2), len: 10 + rnd() * 30, a: .2 + rnd() * .3 }));

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    target.save(); target.beginPath(); target.rect(wx0, wy0, wx1 - wx0, wy1 - wy0); target.clip();
    for (const d of drops) { const y = lerp(wy0 - 40, wy1 + 40, (d.y + phase * d.turns) % 1); target.strokeStyle = `rgba(180,196,220,${d.a})`; target.lineWidth = 1.2; target.beginPath(); target.moveTo(d.x, y); target.lineTo(d.x + 1, y + d.len); target.stroke(); }
    target.restore();
    // the last of the steam: soft puffs rising and curling from the spout
    for (let i = 0; i < 8; i++) {
      const t = (phase * 2 + i / 8) % 1, a = .22 * (1 - t) * Math.min(1, t * 10);
      if (a < .002) continue;
      glow(target, spout[0] + Math.sin(t * 5 + i) * 20 * t + t * 30, spout[1] - t * 220, 12 + t * 40, 10 + t * 30, '230,230,236', a);
    }
  };
}

module.exports = {
  title: '구리 주전자가 식는 부엌',
  slug: 'copper-kettle-kitchen',
  sound: 'rain-room',
  createScene,
};

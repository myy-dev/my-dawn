'use strict';

// 13 · 달빛이 드는 겨울 정원
// A garden room at night in deep winter. A wall of tall many-paned windows looks out onto a snow-covered
// garden: clipped hedges, a sundial, bare trees, the moon high and white. Moonlight comes in through the
// glazing and lays the window's grid across the tiled floor in long pale shapes. Inside, a wicker chair
// with a folded blanket, a lemon tree in a tub, a small table with a cup gone cold. The bare branches
// outside move in the wind.
// The room and everything in it are 3D, lit by the moon through the window wall (so the grid of panes is
// cast on the floor by real shadows); the garden beyond the glass is 2D, drawn under the room each frame.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, glow, pathOf, camera } = paint;
const { THREE, box, cyl, panel, mat } = stage;

const VIEW = { x: 0, y: 1.5, z: 0, yaw: -.3, pitch: .04, focal: 950, cx: 960, cy: 560 };
const cam = camera(VIEW);
const P = p => { const s = cam.project(p); return [s[0], s[1]]; };
const WALL_Z = 7, ROOF = 4.4;
const MOON_FROM = [2, 6, 26], MOON_TO = [-1.5, 0, 4];                   // ahead, a little right, seen in the top panes

function fill(ctx, points, style) { pathOf(ctx, points); ctx.fillStyle = style; ctx.fill(); }
function vertical(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([t, c]) => g.addColorStop(t, c));
  return g;
}

// ---- the garden beyond the glass (2D)

function gardenStill(ctx, rnd) {
  ctx.fillStyle = vertical(ctx, 0, H, [[0, '#0a1222'], [.5, '#1e2a44'], [1, '#2a3450']]); ctx.fillRect(0, 0, W, H);
  paint.starfield(ctx, rnd, 120, 500);
  // the moon where its light comes from
  const d = MOON_FROM.map((v, i) => v - MOON_TO[i]), moon = P([d[0] * 3, VIEW.y + d[1] * 3, d[2] * 3]);
  glow(ctx, moon[0], moon[1], 160, 160, '210,220,240', .3); ctx.fillStyle = '#eef2f6'; ctx.beginPath(); ctx.arc(moon[0], moon[1], 20, 0, TAU); ctx.fill();
  const snowLine = P([0, 0, 30])[1];
  ctx.fillStyle = vertical(ctx, snowLine - 60, H, [[0, '#7a8aa4'], [1, '#a4b2c8']]); ctx.fillRect(0, snowLine - 30, W, H);
  for (let i = 0; i < 8; i++) { const p = P([-8 + i * 2.6, 0, 18 + (i % 3) * 3]), k = cam.focal / (18 + (i % 3) * 3); fill(ctx, [[p[0] - .9 * k, p[1]], [p[0] + .9 * k, p[1]], [p[0] + .8 * k, p[1] - .9 * k], [p[0] - .8 * k, p[1] - .9 * k]], '#1e2a2a'); fill(ctx, [[p[0] - .9 * k, p[1] - .9 * k], [p[0] + .9 * k, p[1] - .9 * k], [p[0] + .7 * k, p[1] - 1.05 * k], [p[0] - .7 * k, p[1] - 1.05 * k]], '#c8d4e4'); }
  const sd = P([-1, 0, 14]), k = cam.focal / 14;
  fill(ctx, [[sd[0] - .15 * k, sd[1]], [sd[0] + .15 * k, sd[1]], [sd[0] + .1 * k, sd[1] - 1 * k], [sd[0] - .1 * k, sd[1] - 1 * k]], '#4a4e5a');
  fill(ctx, [[sd[0] - .3 * k, sd[1] - 1 * k], [sd[0] + .3 * k, sd[1] - 1 * k], [sd[0] + .3 * k, sd[1] - 1.08 * k], [sd[0] - .3 * k, sd[1] - 1.08 * k]], '#c8d4e4');
}
// The bare trees, drawn each frame with their twigs swaying; the same seed every frame keeps their shape.
function gardenTrees(ctx, rnd, branchSway) {
  ctx.strokeStyle = '#141a24'; ctx.lineCap = 'round';
  const tree = (x, y, a, len, w, d) => { const sw = branchSway * (4 - d) * .02, ex = x + Math.cos(a + sw) * len, ey = y + Math.sin(a + sw) * len; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.stroke(); if (d) for (let i = 0; i < 2; i++) tree(ex, ey, a + (i ? .45 : -.4) + (rnd() - .5) * .3, len * .72, w * .65, d - 1); };
  for (const [tx, tz] of [[-4, 20], [3, 26], [-9, 24]]) { const b = P([tx, 0, tz]); const kk = cam.focal / tz; tree(b[0], b[1], -Math.PI / 2, 2.4 * kk, .3 * kk, 6); }
}

// ---- the room (3D)

// Six columns of tall panes in four rows across x -6..3; the frame is the wall left between them.
function windowWall(scene) {
  const holes = [];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) holes.push([1 + i * 1.5 + .05, .5 + j * .9 + .04, 1 + i * 1.5 + 1.45, .5 + j * .9 + .86]);
  panel(scene, [-7, WALL_Z], [4, WALL_Z], { top: ROOF, thick: .1, holes }, mat(0x2a3038, { roughness: .6, metalness: .3 }));
  // a deep sill along the bottom, catching moonlight
  box(scene, [-1.5, .42, WALL_Z - .15], [9.2, .06, .34], mat(0xb8b4aa, { roughness: .7 }));
}

// Glazed roof: iron rafters from the window wall back over the room; between them, the night sky.
function roof(scene) {
  const iron = mat(0x22262e, { roughness: .6, metalness: .3 });
  box(scene, [-1.5, ROOF, WALL_Z - .05], [11, .14, .14], iron);
  for (let i = 0; i <= 6; i++) box(scene, [-6 + i * 1.5, ROOF + .02, WALL_Z - 3.5], [.07, .1, 7], iron, { rot: [-.12, 0, 0] });
}

function room(scene, rnd) {
  // the floor of square tiles, two tones, each a little different; dark grout under them
  box(scene, [-1.5, -.02, 4], [12, .02, 10], mat(0x15161a));
  const tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(.48, .03, .48), mat(0xffffff, { roughness: .55 }), 22 * 14);
  const m = new THREE.Matrix4(), c = new THREE.Color();
  let n = 0;
  for (let i = 0; i < 22; i++) for (let j = 0; j < 14; j++, n++) {
    m.makeTranslation(-7 + .25 + i * .5, -.005, -(.25 + j * .5)); tiles.setMatrixAt(n, m);
    const dark = (i + j) % 2, v = (dark ? .2 : .48) + (rnd() - .5) * .04;
    tiles.setColorAt(n, c.setRGB(v * 1.02, v, v * .96));
  }
  tiles.receiveShadow = true; scene.add(tiles);
  // side walls, plaster
  const plaster = mat(0x4a4c52, { roughness: .95 });
  panel(scene, [-7, 0], [-7, WALL_Z], { top: ROOF }, plaster);
  panel(scene, [4, WALL_Z], [4, 0], { top: ROOF }, plaster);
}

// A wicker barrel chair: a woven back curving round the seat, a red cushion, splayed legs, a blanket folded over an arm.
function chair(scene, at) {
  const [x, , z] = at, wicker = mat(0x8a7048, { roughness: .9 }), dark = mat(0x4a3a26);
  for (const [dx, dz] of [[-.28, -.22], [.28, -.22], [-.28, .22], [.28, .22]]) cyl(scene, [x + dx, 0, z + dz], { r: .025, h: .4, seg: 8 }, dark, { rot: [dz * .4, 0, -dx * .4] });
  cyl(scene, [x, .38, z], { r: .4, h: .08 }, wicker);
  cyl(scene, [x, .46, z], { r: .36, h: .09 }, mat(0x7a3434, { roughness: .8 }));
  // the back: an open half-cylinder, its weave in rings
  cyl(scene, [x, .42, z], { r: .44, rTop: .5, h: .62, open: true, theta0: Math.PI * .5, theta: Math.PI, seg: 32 }, mat(0x8a7048, { roughness: .9, side: THREE.DoubleSide }));
  for (let r = 0; r < 7; r++) cyl(scene, [x, .45 + r * .09, z], { r: .45 + r * .009, h: .018, open: true, theta0: Math.PI * .5, theta: Math.PI, seg: 32 }, mat(0x5a4628, { side: THREE.DoubleSide }), { cast: false });
  // the blanket over the right arm
  box(scene, [x + .46, .62, z + .05], [.12, .36, .5], mat(0x4a5a6c, { roughness: 1 }), { rot: [0, 0, -.15] });
}

// A lemon tree in a hooped half-barrel: a woody trunk, a round head of dark leaves, a few lemons.
function lemonTree(scene, rnd, at) {
  const [x, , z] = at;
  cyl(scene, at, { r: .27, rTop: .33, h: .5, seg: 20 }, mat(0x5a3a24, { roughness: .8 }));
  for (const y of [.1, .36]) cyl(scene, [x, y, z], { r: .3 + y * .07, h: .035, seg: 20 }, mat(0x1a1a1a, { metalness: .5, roughness: .5 }));
  cyl(scene, [x, .5, z], { r: .3, h: .01 }, mat(0x2a1e16));
  cyl(scene, [x, .5, z], { r: .035, rTop: .025, h: 1.1, seg: 8 }, mat(0x3a2a1e));
  const leaves = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.07, 0), mat(0x2a4a2a, { roughness: .7 }), 160);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler(), c = new THREE.Color();
  for (let i = 0; i < 160; i++) {
    const a = rnd() * TAU, u = rnd() * 2 - 1, r = .45 * Math.cbrt(rnd()), k = Math.sqrt(1 - u * u);
    m.compose(p.set(x + Math.cos(a) * k * r, 1.95 + u * r * .8, -(z + Math.sin(a) * k * r)), q.setFromEuler(e.set(rnd() * 3, rnd() * 3, rnd() * 3)), s.set(1.3, .35, .8));
    leaves.setMatrixAt(i, m); leaves.setColorAt(i, c.setHSL(.3, .35, .14 + rnd() * .08));
  }
  leaves.castShadow = leaves.receiveShadow = true; scene.add(leaves);
  const lemon = mat(0xd8c040, { roughness: .5 });
  for (let i = 0; i < 7; i++) { const a = rnd() * TAU, y = 1.6 + rnd() * .6; scene.add(stage.at(new THREE.Mesh(new THREE.SphereGeometry(.045, 12, 8), lemon), x + Math.cos(a) * .4, y, z + Math.sin(a) * .4)); }
}

// A small round pedestal table with a cup and saucer gone cold.
function sideTable(scene, at) {
  const [x, , z] = at, wood = mat(0x3a2a20, { roughness: .6 });
  for (const a of [0, TAU / 3, 2 * TAU / 3]) box(scene, [x + Math.cos(a) * .1, 0, z + Math.sin(a) * .1], [.24, .03, .03], wood, { rot: [0, -a, 0] });
  cyl(scene, [x, 0, z], { r: .03, h: .56, seg: 10 }, wood);
  cyl(scene, [x, .56, z], { r: .28, h: .03, seg: 28 }, mat(0x4a3a2e, { roughness: .5 }));
  const china = mat(0xd8d4cc, { roughness: .3 });
  cyl(scene, [x + .05, .59, z - .03], { r: .07, h: .008, seg: 20 }, china);
  cyl(scene, [x + .05, .598, z - .03], { r: .035, rTop: .045, h: .06, seg: 20 }, china);
  cyl(scene, [x + .05, .65, z - .03], { r: .04, h: .002, seg: 20 }, mat(0x3a2414), { cast: false });
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(13011);
  const scene = new THREE.Scene();
  stage.lights(scene, { sky: 0x30405c, ground: 0x0c0e14, hemi: 1.1, moon: { color: 0xc4d2ff, intensity: 2.8, from: MOON_FROM, to: MOON_TO, span: 12, far: 70 } });
  room(scene, rnd);
  windowWall(scene);
  roof(scene);
  chair(scene, [-2.2, 0, 4.2]);
  lemonTree(scene, rnd, [.6, 0, 4.6]);
  sideTable(scene, [-.9, 0, 3.4]);
  const interior = stage.render(make, scene, stage.camera(VIEW), { exposure: 1.5 });
  stage.dispose(scene);
  // the garden seen through the glass: its still part once, and a reusable canvas for each frame
  const still = make(W, H); gardenStill(still.getContext('2d'), paint.seeded(1303));

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(still, 0, 0);
    gardenTrees(target, paint.seeded(1304), Math.sin(TAU * phase * 2));
    target.drawImage(interior, 0, 0);
  };
}

module.exports = {
  title: '달빛이 드는 겨울 정원',
  slug: 'winter-conservatory-moon',
  sound: 'room-wind',
  createScene,
};

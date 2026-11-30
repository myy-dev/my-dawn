'use strict';

// 28 · 피오르를 빠져나오는 여객선
// Dawn in a fjord: steep walls of dark rock streaked with waterfalls rise on both sides, snow in their high
// gullies, and the water between them is glass. A white ferry with rows of lit windows is gliding out
// toward the open sea, its bow wave spreading in a long V behind it that rocks the reflections. The sky at
// the fjord's mouth is turning apricot; mist lies on the water along the foot of the walls.
// The fjord walls (rock faces rising from the water to a ragged crest, snow in the high gullies) and the
// ferry (hull, decks, rows of lit windows, funnel) are 3D, lit from the fjord's mouth; their reflection is
// the same scene upside down. The sky, the waterfalls down the walls, the wake and the mist are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, lerp, edge, glow, pathOf, camera, v3 } = paint;
const { THREE, box, mat } = stage;
const { add } = v3;

const VIEW = { x: 0, y: 4, z: 0, yaw: 0, pitch: .02, focal: 1150, cx: 960, cy: 540, far: 1200 };
const cam = camera(VIEW);
const P = p => { const s = cam.project(p); return [s[0], s[1]]; };
const HORIZON = cam.project([0, 4, 1e6])[1];
const SHIP = [10, 0, 190];

function vertical(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([t, c]) => g.addColorStop(t, c));
  return g;
}

// A fjord wall's line: its foot at the water and its ragged crest, at distance z.
const foot = (side, z) => side * (18 + z * .09);
const crestX = (side, z) => side * (26 + z * .1 + 10 * edge(z * 3, 281 + side));
const crestY = (side, z) => 70 + 70 * Math.max(0, edge(z * 2, 283 + side, [[400, 1], [120, .5], [30, .2]]) + .5) - z * .02;
function outline(Q, side) {
  const pts = [];
  for (let z = 20; z <= 700; z += 6) pts.push(Q([crestX(side, z), crestY(side, z), z]));
  for (let z = 700; z >= 20; z -= 6) pts.push(Q([foot(side, z), 0, z]));
  return pts;
}

// The wall as a surface: rows from the water to the crest, bulging and fluted, darker low down,
// with snow lying in the high gullies where the face lies back.
function wall(scene, side) {
  const NZ = 170, NV = 26, pos = [], col = [], idx = [], c = new THREE.Color();
  for (let i = 0; i <= NZ; i++) for (let j = 0; j <= NV; j++) {
    const z = 20 + i / NZ * 680, v = j / NV, top = crestY(side, z), y = v * top;
    const flute = 2.5 * paint.noise(z / 5, y / 7, 7 + side) + 6 * paint.noise(z / 30, y / 16, 9 + side) + 1.6 * Math.abs(Math.sin(y * .35 + 3 * paint.noise(z / 20, y / 20, 11)));
    const x = lerp(foot(side, z), crestX(side, z), v ** .7) + side * flute * Math.sin(Math.PI * v);
    pos.push(x, y, -z);
    const snow = Math.max(0, Math.min(1, (v - .55) * 3 + paint.noise(z / 14, y / 10, 3) * 1.6));
    c.setRGB(.07, .075, .09).offsetHSL(0, 0, (paint.noise(z / 6, y / 6, 5) - .5) * .04 + v * .03).lerp(new THREE.Color(.78, .8, .86), snow * .9);
    col.push(c.r, c.g, c.b);
  }
  const n = NV + 1;
  for (let i = 0; i < NZ; i++) for (let j = 0; j < NV; j++) { const a = i * n + j; idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: THREE.DoubleSide, flatShading: true }));
  m.castShadow = m.receiveShadow = true;
  scene.add(m);
}

// The ferry, broadside on: a long hull with a dark boot-top, two deckhouses, rows of lit windows, a funnel.
function ferry(scene) {
  const g = new THREE.Group(); g.position.set(SHIP[0], 0, -SHIP[2]); scene.add(g);
  const white = mat(0xb4b6bc, { roughness: .5 }), deckW = mat(0xa8aab2, { roughness: .55 });
  const profile = new THREE.Shape([[-30, 0], [30, 0], [32, 2], [26, 4.2], [-30, 4.2]].map(([x, y]) => new THREE.Vector2(x, y)));
  const hullG = new THREE.ExtrudeGeometry(profile, { depth: 9, bevelEnabled: false }); hullG.translate(0, 0, -4.5);
  const hull = new THREE.Mesh(hullG, white); hull.castShadow = hull.receiveShadow = true; g.add(hull);
  box(g, [0, 0, 0], [60.4, 1, 9.2], mat(0x3a2228, { roughness: .6 }));
  box(g, [-3, 4.2, 0], [42, 3.8, 8], deckW);
  box(g, [-4, 8, 0], [24, 3, 7], white);
  box(g, [-3, 7.95, 0], [43, .15, 8.6], mat(0x6a6c74));
  box(g, [-9.5, 11, 0], [5, 4, 3.6], mat(0x2e3c5a, { roughness: .5 }));
  box(g, [-9.5, 14.6, 0], [5.2, .4, 3.8], mat(0x14161c));
  const lit = new THREE.MeshBasicMaterial({ color: 0xffd898 }), rows = [[5.6, -24, 18], [9.2, -16, 7], [2.6, -28, 24]], wins = [];
  for (const [y, x0, x1] of rows) for (let x = x0; x < x1; x += 2.2) wins.push([x + .6, y + .45, y === 2.6 ? 4.62 : y === 5.6 ? 4.02 : 3.52]);
  const pane = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.2, .9), lit, wins.length), m = new THREE.Matrix4();
  wins.forEach(([x, y, z], i) => { m.makeTranslation(x, y, z); pane.setMatrixAt(i, m); });
  g.add(pane);
  const glow3 = new THREE.PointLight(0xffc888, 30, 30, 1.4); glow3.position.set(-4, 6, 8); g.add(glow3);
}

function waterfalls(ctx, rnd, Q) {
  for (const side of [-1, 1]) {
    ctx.save(); pathOf(ctx, outline(Q, side)); ctx.clip();
    for (let i = 0; i < 40; i++) {
      const z = 40 + rnd() * 500, x = side * (24 + z * .1), top = Q([x, 60 + rnd() * 50, z]), bot = Q([x, 20 + rnd() * 30, z]);
      ctx.strokeStyle = i % 4 ? 'rgba(200,206,220,.16)' : 'rgba(230,236,244,.32)'; ctx.lineWidth = 1 + rnd() * 3;
      ctx.beginPath(); ctx.moveTo(...top); ctx.lineTo(bot[0] + (rnd() - .5) * 20, bot[1]); ctx.stroke();
    }
    for (let i = 0; i < 6; i++) {
      const z = 60 + rnd() * 300, x = side * (22 + z * .095), top = Q([x, 40 + rnd() * 40, z]), bottom = Q([x, 0, z]);
      ctx.strokeStyle = 'rgba(220,230,240,.4)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(...top);
      for (let k = 1; k <= 10; k++) ctx.lineTo(lerp(top[0], bottom[0], k / 10) + Math.sin(k) * 2, lerp(top[1], bottom[1], k / 10)); ctx.stroke();
    }
    ctx.restore();
  }
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(28011);
  const plate = make(W, H), ctx = plate.getContext('2d');
  ctx.fillStyle = vertical(ctx, 0, HORIZON, [[0, '#2a3456'], [.6, '#8a8494'], [.9, '#e4b494'], [1, '#f0c8a0']]);
  ctx.fillRect(0, 0, W, HORIZON + 2);
  glow(ctx, W / 2, HORIZON, 400, 120, '255,210,170', .4);
  ctx.fillStyle = vertical(ctx, HORIZON, H, [[0, '#9a8c90'], [.2, '#3a3c4c'], [1, '#0e1218']]);
  ctx.fillRect(0, HORIZON, W, H - HORIZON);
  const refl = make(W, H), rc = refl.getContext('2d');
  rc.save(); rc.translate(0, HORIZON * 2); rc.scale(1, -1); rc.drawImage(plate, 0, 0, W, HORIZON, 0, 0, W, HORIZON); rc.restore();

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x8a8090, 120, 820);
  scene.add(new THREE.HemisphereLight(0x7a80a8, 0x14161e, 1.1));
  const dawn = new THREE.DirectionalLight(0xffc8a0, 1.8); dawn.position.set(-60, 90, -900); dawn.target.position.set(0, 0, -150);
  dawn.castShadow = true; dawn.shadow.mapSize.set(2048, 2048); dawn.shadow.radius = 3; dawn.shadow.bias = -.001;
  Object.assign(dawn.shadow.camera, { left: -120, right: 120, top: 120, bottom: -120, near: 100, far: 1500 });
  scene.add(dawn, dawn.target);
  for (const side of [-1, 1]) wall(scene, side);
  ferry(scene);
  const view = stage.camera(VIEW);
  const built = stage.render(make, scene, view, { exposure: 1.1 });
  scene.scale.y = -1;
  const mirrored = stage.render(make, scene, view, { exposure: .95 });
  stage.dispose(scene);
  ctx.drawImage(built, 0, 0);
  const below = make(W, H); below.getContext('2d').drawImage(built, 0, HORIZON, W, H - HORIZON, 0, HORIZON, W, H - HORIZON);
  rc.drawImage(mirrored, 0, 0);
  waterfalls(ctx, paint.seeded(2802), P);
  rc.globalCompositeOperation = 'source-atop'; rc.fillStyle = 'rgba(8,12,22,.4)'; rc.fillRect(0, 0, W, H);
  paint.applyTexture(ctx, make, 2801, .3, 0, 0, W, H, true);
  const mist = make(W * 2, 160), mc = mist.getContext('2d');
  for (let i = 0; i < 36; i++) { const x = rnd() * W * 2; for (const dx of [0, -W * 2, W * 2]) glow(mc, x + dx, 80, 260 + rnd() * 300, 16 + rnd() * 16, '200,190,196', .18); }
  const stern = P(add(SHIP, [-30, 0, 0])), bow = P(add(SHIP, [30, 0, 0]));

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    paint.ripple(target, refl, HORIZON, phase, { amp: .7, bands: 3 });
    target.drawImage(below, 0, 0);                                        // the walls' feet stand in front of their reflection
    // the wake: two arms of a V spreading back from the ship across the glassy water, rolling outward
    for (let k = 0; k < 10; k++) {
      const t = ((phase * 2 + k / 10) % 1), spread = t * 900, y = stern[1] + t * 340;
      target.strokeStyle = `rgba(230,220,214,${.25 * (1 - t)})`; target.lineWidth = 1 + t * 2;
      target.beginPath(); target.moveTo(stern[0] - spread * .3, y); target.lineTo(stern[0] - spread, y + t * 40); target.stroke();
      target.beginPath(); target.moveTo(bow[0] + spread * .2, y); target.lineTo(bow[0] + spread * .8, y + t * 40); target.stroke();
    }
    const x = (phase * W * 2) % (W * 2);
    target.drawImage(mist, -x, HORIZON - 80); target.drawImage(mist, W * 2 - x, HORIZON - 80);
  };
}

module.exports = {
  title: '피오르를 빠져나오는 여객선',
  slug: 'ferry-leaving-the-fjord',
  sound: 'sea',
  createScene,
};

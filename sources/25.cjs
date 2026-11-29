'use strict';

// 25 · 작은 등이 켜진 새벽 독서실
// A public reading room before opening, rain outside. Long oak tables run away from us in two rows, each
// place with a green-shaded brass lamp; only a few are lit, throwing warm ovals on the wood and on an open
// book, a pair of glasses, a pencil. Bookshelves climb the side walls to a gallery with an iron rail;
// tall arched windows at the far end show grey rain, the drops sliding down. Everything else is dim.
// The room is 3D: shelves of instanced books, the gallery and rail, the tables, chairs and lamps; the
// four lit lamps throw real pools and shadows. The rain beyond the windows and on the glass is 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, pathOf } = paint;
const { THREE, box, cyl, panel, mat } = stage;

const VIEW = { x: 0, y: 1.75, z: 0, yaw: .04, pitch: .1, focal: 860, cx: 960, cy: 520 };
const HALF = 5, END = 20, TABLE = .78;
const LIT = new Set(['-1.6,3', '1.6,5.5', '-1.6,10.5', '1.6,3']);
const WINDOWS = [-2.6, 0, 2.6];

// The outline of an arched window at x on the end wall, as points in metres.
function arch(x, n = 16) {
  const pts = [[x - .8, 1.8], [x + .8, 1.8]];
  for (let a = 0; a <= n; a++) { const t = a / n * Math.PI; pts.push([x + Math.cos(t) * .8, 5.4 + Math.sin(t) * .8]); }
  return pts;
}

function walls(scene, rnd) {
  for (let x = -HALF; x < HALF;) { const w = .12 + rnd() * .04; box(scene, [x + w / 2, -.03, (1 + END) / 2], [w - .004, .03, END - 1], mat(new THREE.Color().setHSL(.07, .35, .17 + (rnd() - .5) * .04), { roughness: .7 })); x += w; }
  // the end wall with its three arched windows and their glazing bars
  const wall = new THREE.Shape([new THREE.Vector2(-HALF, 0), new THREE.Vector2(HALF, 0), new THREE.Vector2(HALF, 7.5), new THREE.Vector2(-HALF, 7.5)]);
  for (const x of WINDOWS) wall.holes.push(new THREE.Path(arch(x).reverse().map(([u, v]) => new THREE.Vector2(u, v))));
  const end = new THREE.Mesh(new THREE.ExtrudeGeometry(wall, { depth: .4, bevelEnabled: false }), mat(0x4a4440, { roughness: 1 }));
  end.position.set(0, 0, -(END + .4)); end.castShadow = end.receiveShadow = true; scene.add(end);
  const bar = mat(0x1e1c1e, { roughness: .6, metalness: .3 });
  for (const x of WINDOWS) {
    for (let m = 1; m < 3; m++) box(scene, [x - .8 + m * .53, 1.8, END - .02], [.03, 4.0, .03], bar);
    for (let m = 1; m < 5; m++) box(scene, [x, 1.8 + m * .8, END - .02], [1.6, .03, .03], bar);
    box(scene, [x, 1.72, END - .12], [1.8, .08, .26], mat(0x5a524c, { roughness: .9 }));
  }
  // side walls of books in two tiers, with the gallery's walkway and iron rail between them
  const spines = [];
  for (const sd of [-1, 1]) for (const [y0, y1] of [[0, 3], [3.6, 6.6]]) for (let shelf = 0; shelf < 7; shelf++) {
    const y = lerp(y0, y1, shelf / 7), h = (y1 - y0) / 7;
    for (let z = 1; z < END;) { const w = .03 + rnd() * .04, bh = h * (.7 + rnd() * .25); spines.push([sd * (HALF - .14), y + .02, z + w / 2, w - .004, bh, rnd()]); z += w; }
  }
  const tints = [[.02, .5, .42], [.6, .35, .4], [.12, .35, .42], [.33, .22, .38], [.09, .32, .5]];
  const books = new THREE.InstancedMesh(new THREE.BoxGeometry(.22, 1, 1), mat(0xffffff, { roughness: .8 }), spines.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  spines.forEach(([x, y, z, w, bh, r], i) => { m.compose(p.set(x, y + bh / 2, -z), q, s.set(1, bh, w)); books.setMatrixAt(i, m); const [hh, ss, ll] = tints[Math.floor(r * 5)]; books.setColorAt(i, c.setHSL(hh, ss, ll * (.8 + r * .4))); });
  books.castShadow = books.receiveShadow = true; scene.add(books);
  const wood = mat(0x2a1c14, { roughness: .7 }), iron = mat(0x141414, { roughness: .5, metalness: .6 });
  for (const sd of [-1, 1]) {
    panel(scene, sd < 0 ? [-HALF, 1] : [HALF, END], sd < 0 ? [-HALF, END] : [HALF, 1], { top: 7.5 }, mat(0x1a1410, { roughness: 1 }));
    for (const [y0, y1] of [[0, 3], [3.6, 6.6]]) for (let shelf = 0; shelf <= 7; shelf++) box(scene, [sd * (HALF - .15), lerp(y0, y1, shelf / 7) - .02, (1 + END) / 2], [.3, .03, END - 1], wood);
    box(scene, [sd * (HALF - .4), 2.95, (1 + END) / 2], [.8, .15, END - 1], mat(0x3a2a1e, { roughness: .7 }));
    cyl(scene, [sd * (HALF - .8), 4.05, 1], { r: .02, h: END - 1, seg: 8 }, iron, { rot: [Math.PI / 2, 0, 0] });
    const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(.008, .008, .95, 5), iron, Math.floor((END - 1) / .25));
    for (let i = 0, z = 1; z < END - .01 && i < posts.count; z += .25, i++) { m.makeTranslation(sd * (HALF - .8), 3.1 + .475, -z); posts.setMatrixAt(i, m); }
    posts.castShadow = true; scene.add(posts);
  }
}

// Two long tables, chairs on the outer sides, a brass lamp with a green shade at each place.
function tables(scene, rnd) {
  const lamps = [], oak = mat(0x6a4628, { roughness: .55 }), dark = mat(0x2a1c12, { roughness: .7 });
  for (const x of [-1.6, 1.6]) {
    box(scene, [x, TABLE - .06, 8.25], [1.4, .06, 13.5], oak);
    for (const z of [1.7, 8.25, 14.8]) for (const dx of [-.6, .6]) box(scene, [x + dx, 0, z], [.08, TABLE - .06, .08], dark);
    for (let z = 3; z <= 14; z += 2.5) {
      const zz = Math.round(z * 10) / 10, cx = x + Math.sign(x) * 1;
      box(scene, [cx, .42, zz], [.44, .04, .44], mat(0x4a3020, { roughness: .6 }));
      for (const dx of [-.19, .19]) for (const dz of [-.19, .19]) box(scene, [cx + dx, 0, zz + dz], [.035, .42, .035], dark);
      box(scene, [x + Math.sign(x) * 1.2, .46, zz], [.04, .5, .44], mat(0x3a2618, { roughness: .6 }));
      lamps.push({ x, z: zz, lit: LIT.has(`${x},${zz}`) });
    }
  }
  const brass = mat(0xa8883a, { metalness: .85, roughness: .35 });
  for (const l of lamps) {
    cyl(scene, [l.x, TABLE, l.z], { r: .08, h: .02, seg: 20 }, brass);
    cyl(scene, [l.x, TABLE + .02, l.z], { r: .008, h: .33, seg: 8 }, brass);
    cyl(scene, [l.x - .2, TABLE + .33, l.z], { r: .1, h: .4, seg: 20, theta0: 0, theta: Math.PI }, mat(l.lit ? 0x2a7a42 : 0x1a3a22, { roughness: .3, side: THREE.DoubleSide, emissive: l.lit ? 0x0a3a14 : 0 }), { rot: [0, 0, -Math.PI / 2] });
    if (l.lit) {
      box(scene, [l.x, TABLE + .325, l.z], [.36, .01, .03], new THREE.MeshBasicMaterial({ color: 0xffe6b0 }), { cast: false });
      stage.spot(scene, [l.x, TABLE + .3, l.z], [l.x, TABLE, l.z - .25], { color: 0xffd090, intensity: 3, angle: 1.2, penumbra: .8 }).shadow.mapSize.set(512, 512);
    }
  }
  // the open book, the glasses and a pencil at the nearest lit place
  const bx = -1.55, bz = 2.5, paper = mat(0xece4d2, { roughness: .9 });
  for (const sd of [-1, 1]) box(scene, [bx + sd * .14, TABLE, bz], [.27, .012, .34], paper, { rot: [0, 0, sd * .06] });
  for (let r = 0; r < 8; r++) for (const sd of [-1, 1]) box(scene, [bx + sd * .14, TABLE + .015, bz - .12 + r * .03], [.2, .001, .006], mat(0x6a5a4a), { cast: false });
  const glasses = mat(0x2a2a2a, { metalness: .6, roughness: .3 });
  for (const dx of [0, .09]) { const lens = new THREE.Mesh(new THREE.TorusGeometry(.03, .004, 6, 20), glasses); lens.rotation.x = Math.PI / 2; lens.position.set(bx + .32 + dx, TABLE + .006, -(bz + .05)); scene.add(lens); }
  cyl(scene, [bx - .35, TABLE + .004, bz - .1], { r: .004, h: .17, seg: 6 }, mat(0xd8a830), { rot: [Math.PI / 2, .6, 0] });
  void rnd;
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(25011);
  const scene = new THREE.Scene();
  stage.lights(scene, { sky: 0x6a7488, ground: 0x2a2018, hemi: 1.8, moon: { color: 0xa8b4c8, intensity: .8, from: [0, 6, 30], to: [0, 0, 10], span: 10, far: 50 } });
  walls(scene, rnd);
  tables(scene, rnd);
  const cam = stage.camera(VIEW);
  const room = stage.render(make, scene, cam, { exposure: 1.3 });
  stage.dispose(scene);
  // the grey rain beyond the windows, under the room, and the outlines the drops are clipped to
  const plate = make(W, H), ctx = plate.getContext('2d');
  const drops = WINDOWS.map(x => {
    const w = arch(x).map(([u, v]) => stage.toScreen(cam, [u, v, END]));
    const outline = [w[0], w[1], ...w.slice(2)];
    const xs = outline.map(p => p[0]), ys = outline.map(p => p[1]);
    const g = ctx.createLinearGradient(0, Math.min(...ys), 0, Math.max(...ys)); g.addColorStop(0, '#6a7686'); g.addColorStop(1, '#3a4452');
    ctx.fillStyle = g; pathOf(ctx, outline); ctx.fill();
    return { w: outline, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), list: Array.from({ length: 24 }, () => ({ u: rnd(), v: rnd(), turns: 1 + Math.floor(rnd() * 2), len: 4 + rnd() * 10 })) };
  });
  ctx.drawImage(room, 0, 0);

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    for (const d of drops) {
      target.save(); pathOf(target, d.w); target.clip();
      for (const r of d.list) { const x = lerp(d.x0, d.x1, r.u), y = lerp(d.y0 - 20, d.y1 + 20, (r.v + phase * r.turns) % 1); target.strokeStyle = 'rgba(200,214,230,.4)'; target.lineWidth = 1; target.beginPath(); target.moveTo(x, y); target.lineTo(x, y + r.len); target.stroke(); }
      target.restore();
    }
  };
}

module.exports = {
  title: '작은 등이 켜진 새벽 독서실',
  slug: 'reading-room-before-dawn',
  sound: 'rain-room',
  createScene,
};

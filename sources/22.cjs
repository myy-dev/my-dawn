'use strict';

// 22 · 회중시계를 고치는 방
// Looking down at a watchmaker's bench under a magnifier lamp. On a green baize mat lies an open pocket
// watch: its case back open on a hinge, the movement exposed: gilded plates, red jewels in gold
// chatons, blued screws, the escape wheel, and the balance wheel swinging back and forth with its
// hairspring breathing. Beside it the dial with its black numerals, the hands laid out, tweezers,
// a loupe, a tray of tiny screws, an oiler. The ring lamp throws a pool of cool-white light.
// Seen straight down: the case, case back, movement plate, train wheels, bridges, screws and jewels, the
// dial and hands and the tools are 3D under the ring lamp, the gilt mirroring it. The bench plane maps
// pixels straight to metres, so the moving parts (balance, hairspring, escape wheel, fork) are 2D on top.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, glow } = paint;
const { THREE, box, cyl, mat } = stage;

const HEIGHT = .35, FOCAL = 1600, S = FOCAL / HEIGHT;                     // camera height over the baize; px per metre
const VIEW = { x: 0, y: HEIGHT, z: 0, yaw: 0, pitch: Math.PI / 2, focal: FOCAL, cx: 960, cy: 540 };
const mx = px => (px - 960) / S, mz = py => (540 - py) / S, ms = px => px / S;   // bench pixels to metres
const MOV = { x: 900, y: 560, r: 330 };
const BAL = { x: 1060, y: 470, r: 96 };
const ESC = { x: 860, y: 430, r: 44 };

function texture(make, w, h, draw) { const c = make(w, h); draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
// A cylinder's top cap seen from above shows its texture turned a quarter; turn it back so its top faces up the frame.
const faceUp = t => { t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; t.center.set(.5, .5); t.rotation = -Math.PI / 2; return t; };
const flat = (shape, depth, material) => { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 24 }), material); m.rotation.x = -Math.PI / 2; m.castShadow = m.receiveShadow = true; return m; };
const place = (m, px, py, y) => { m.position.set(mx(px), y, -mz(py)); return m; };

// A train wheel: teeth round the rim, four round crossings cut through, lying flat.
function wheel(r, teeth) {
  const s = new THREE.Shape();
  for (let i = 0; i < teeth * 2; i++) { const t = i / (teeth * 2) * TAU, rr = i % 2 ? r : r * .9; i ? s.lineTo(Math.cos(t) * rr, Math.sin(t) * rr) : s.moveTo(Math.cos(t) * rr, Math.sin(t) * rr); }
  for (let k = 0; k < 4; k++) { const t = k * TAU / 4 + .4, h = new THREE.Path(); h.absarc(Math.cos(t) * r * .5, Math.sin(t) * r * .5, r * .22, 0, TAU, true); s.holes.push(h); }
  return s;
}

function bench(scene, make, rnd) {
  const baize = texture(make, 256, 256, (x, w, h) => { x.fillStyle = '#24402e'; x.fillRect(0, 0, w, h); for (let i = 0; i < 4000; i++) { x.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '90,130,100'},.18)`; x.fillRect(rnd() * w, rnd() * h, 1.5, 1.5); } });
  baize.wrapS = baize.wrapT = THREE.RepeatWrapping; baize.repeat.set(4, 2);
  box(scene, [0, -.004, 0], [.6, .004, .34], new THREE.MeshStandardMaterial({ map: baize, roughness: 1 }));
  const gold = mat(0xc8a050, { metalness: 1, roughness: .28 }), darkGold = mat(0x9a7a38, { metalness: 1, roughness: .35 });
  // the case and its milled edge
  scene.add(place(flat(new THREE.Shape().absarc(0, 0, ms(MOV.r + 36), 0, TAU), .006, gold), MOV.x, MOV.y, 0));
  const mill = new THREE.InstancedMesh(new THREE.BoxGeometry(ms(6), .006, ms(3)), darkGold, 90), m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 90; i++) { const a = i / 90 * TAU; m.compose(p.set(mx(MOV.x) + Math.cos(a) * ms(MOV.r + 34), .0062, -(mz(MOV.y) + Math.sin(a) * ms(MOV.r + 34))), q.setFromAxisAngle(up, -a), sc); mill.setMatrixAt(i, m); }
  scene.add(mill);
  // the case back open to the left on its hinge, engine-turned in rings
  const turned = texture(make, 256, 256, (x, w) => { const g = x.createRadialGradient(100, 90, 10, 128, 128, 128); g.addColorStop(0, '#f0d08a'); g.addColorStop(.6, '#b08a3a'); g.addColorStop(1, '#6a4a1a'); x.fillStyle = g; x.fillRect(0, 0, w, w); x.strokeStyle = 'rgba(80,50,10,.45)'; x.lineWidth = 1.5; for (let r = 14; r < 120; r += 7) { x.beginPath(); x.arc(128, 128, r, 0, TAU); x.stroke(); } });
  const back = new THREE.Mesh(new THREE.CylinderGeometry(ms(MOV.r * .95), ms(MOV.r * .95), .004, 48), [darkGold, new THREE.MeshStandardMaterial({ map: turned, metalness: .9, roughness: .3 }), darkGold]);
  back.scale.z = .95; back.castShadow = true; scene.add(place(back, MOV.x - MOV.r * 1.95, MOV.y + 10, .002));
  box(scene, [mx(MOV.x - MOV.r - 25), 0, mz(MOV.y + 10)], [ms(30), .005, ms(60)], darkGold);
}

// The movement: a gilded plate with Geneva stripes and an engraving, the train wheels, bridges over them,
// blued screws and red jewels in gold settings.
function movement(scene, make) {
  const R = ms(MOV.r), plateTex = texture(make, 512, 512, (x, w) => {
    x.fillStyle = '#9a7e40'; x.fillRect(0, 0, w, w);
    x.save(); x.translate(256, 256); x.rotate(-.5); for (let k = -12; k < 12; k++) { x.fillStyle = k % 2 ? 'rgba(255,240,200,.16)' : 'rgba(100,70,20,.12)'; x.fillRect(k * 24, -400, 24, 800); } x.restore();
    x.font = 'italic 15px serif'; x.fillStyle = 'rgba(80,50,20,.85)'; x.fillText('Fifteen Jewels · Adjusted', 150, 470);
  });
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(R, R, .004, 64), [mat(0x8a6e30, { metalness: 1, roughness: .35 }), new THREE.MeshStandardMaterial({ map: faceUp(plateTex), metalness: .85, roughness: .32 }), mat(0x8a6e30)]);
  plate.receiveShadow = true; scene.add(place(plate, MOV.x, MOV.y, .008));
  const brass = mat(0xc8a048, { metalness: 1, roughness: .25 });
  for (const [dx, dy, r, t] of [[-80, 60, 120, 60], [100, 150, 70, 40], [-150, -120, 60, 36]]) scene.add(place(flat(wheel(ms(r), t), .0008, brass), MOV.x + dx, MOV.y + dy, .0102));
  const bridge = new THREE.Shape(); bridge.moveTo(ms(-MOV.r), ms(-120)); bridge.quadraticCurveTo(ms(-40), ms(-40), ms(160), ms(-260)); bridge.lineTo(ms(40), ms(-MOV.r)); bridge.lineTo(ms(-MOV.r * .7), ms(-MOV.r * .7)); bridge.closePath();
  scene.add(place(flat(bridge, .0015, mat(0x8a6e30, { metalness: 1, roughness: .4 })), MOV.x, MOV.y, .0112));
  const blued = mat(0x2a3a8a, { metalness: .9, roughness: .25 }), jewel = mat(0xb8203a, { roughness: .1, metalness: .2 }), chaton = mat(0xd8b860, { metalness: 1, roughness: .2 });
  for (const [x, y] of [[-200, 180], [-20, 260], [220, -40], [-240, -40]]) { const sc = cyl(scene, [mx(MOV.x + x), .0115, mz(MOV.y + y)], { r: ms(11), h: .0012, seg: 16 }, blued); void sc; box(scene, [mx(MOV.x + x), .0127, mz(MOV.y + y)], [ms(18), .0002, ms(3)], mat(0x10142a), { rot: [0, .7, 0], cast: false }); }
  for (const [x, y] of [[-80, 60], [100, 150], [-150, -120], [0, 0]]) { cyl(scene, [mx(MOV.x + x), .0112, mz(MOV.y + y)], { r: ms(13), h: .0012, seg: 16 }, chaton); cyl(scene, [mx(MOV.x + x), .0124, mz(MOV.y + y)], { r: ms(6), h: .0006, seg: 12 }, jewel); }
  // the balance cock's dark well and the escape's, where the 2D moving parts sit
  cyl(scene, [mx(BAL.x), .0101, mz(BAL.y)], { r: ms(BAL.r + 16), h: .0002, seg: 40 }, mat(0x3a2a14, { roughness: .6 }), { cast: false });
  cyl(scene, [mx(ESC.x), .0101, mz(ESC.y)], { r: ms(ESC.r + 8), h: .0002, seg: 30 }, mat(0x3a2a14, { roughness: .6 }), { cast: false });
}

// The dial at the right with its Roman numerals and a sub-seconds ring, the two blued hands beside it.
function dial(scene, make) {
  const face = texture(make, 512, 512, (x, w) => {
    x.fillStyle = '#f0ece0'; x.fillRect(0, 0, w, w); const c = 256, r = 250;
    x.fillStyle = '#1a1a1a'; x.font = '40px serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => { const a = i / 12 * TAU - Math.PI / 2; x.fillText(n, c + Math.cos(a) * r * .78, c + Math.sin(a) * r * .78); });
    for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; x.strokeStyle = '#1a1a1a'; x.lineWidth = i % 5 ? 1.5 : 3; x.beginPath(); x.moveTo(c + Math.cos(a) * r * .93, c + Math.sin(a) * r * .93); x.lineTo(c + Math.cos(a) * r * .98, c + Math.sin(a) * r * .98); x.stroke(); }
    x.strokeStyle = '#8a8a8a'; x.lineWidth = 1.5; x.beginPath(); x.arc(c, c + r * .5, r * .2, 0, TAU); x.stroke();
  });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(ms(190), ms(190), .002, 64), [mat(0xe8e4d8), new THREE.MeshStandardMaterial({ map: faceUp(face), roughness: .5, color: 0xc8c4bc }), mat(0xe8e4d8)]);
  disc.castShadow = disc.receiveShadow = true; scene.add(place(disc, 1580, 360, .001));
  const blued = mat(0x1a2a6a, { metalness: .9, roughness: .25 });
  for (const [[x0, y0], [x1, y1]] of [[[1500, 704], [1662, 644]], [[1500, 763], [1721, 723]]]) box(scene, [mx((x0 + x1) / 2), 0, mz((y0 + y1) / 2)], [ms(Math.hypot(x1 - x0, y1 - y0)), .0006, ms(8)], blued, { rot: [0, Math.atan2(-(y1 - y0), x1 - x0), 0] });
}

// Tweezers, the loupe, and the tray of tiny screws.
function tools(scene, rnd) {
  const steel = mat(0xb8b8bc, { metalness: .95, roughness: .25 });
  for (const [[x0, y0], [x1, y1]] of [[[1420, 1010], [1780, 900]], [[1420, 1020], [1786, 920]]]) box(scene, [mx((x0 + x1) / 2), 0, mz((y0 + y1) / 2)], [ms(Math.hypot(x1 - x0, y1 - y0)), .003, ms(10)], steel, { rot: [0, Math.atan2(-(y1 - y0), x1 - x0), 0] });
  const loupe = new THREE.Mesh(new THREE.CylinderGeometry(ms(100), ms(110), .025, 32, 1, true), mat(0x141414, { roughness: .4, side: THREE.DoubleSide })); loupe.scale.z = .65; loupe.castShadow = true; scene.add(place(loupe, 300, 960, .0125));
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(ms(80), ms(80), .002, 32), mat(0xa0bed2, { roughness: .02, metalness: .3, transparent: true, opacity: .4 })); lens.scale.z = .65; scene.add(place(lens, 300, 960, .02));
  cyl(scene, [mx(1240), 0, mz(900)], { r: ms(90), h: .006, seg: 40 }, mat(0xd8d4cc, { roughness: .4 }));
  cyl(scene, [mx(1240), .004, mz(900)], { r: ms(78), h: .002, seg: 40 }, mat(0xb8b4ac, { roughness: .5 }), { cast: false });
  const screws = new THREE.InstancedMesh(new THREE.CylinderGeometry(ms(4), ms(4), .0015, 8), mat(0xffffff, { metalness: .9, roughness: .3 }), 30), m = new THREE.Matrix4(), c = new THREE.Color();
  for (let i = 0; i < 30; i++) { const a = rnd() * TAU, r = rnd() * 80; m.makeTranslation(mx(1240 + Math.cos(a) * r * .8), .0065, -mz(900 + Math.sin(a) * r * .8)); screws.setMatrixAt(i, m); screws.setColorAt(i, rnd() < .5 ? c.set(0x2a3a8a) : c.set(0xa8a8ac)); }
  scene.add(screws);
}

function gear(ctx, x, y, r, teeth, a, fillStyle) {
  ctx.fillStyle = fillStyle; ctx.beginPath();
  for (let i = 0; i < teeth * 2; i++) { const t = a + i / (teeth * 2) * TAU, rr = i % 2 ? r : r * .9; i ? ctx.lineTo(x + Math.cos(t) * rr, y + Math.sin(t) * rr) : ctx.moveTo(x + Math.cos(t) * rr, y + Math.sin(t) * rr); }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.35)'; for (let s = 0; s < 4; s++) { const t = a + s * TAU / 4; ctx.beginPath(); ctx.arc(x + Math.cos(t) * r * .5, y + Math.sin(t) * r * .5, r * .22, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#b8304a'; ctx.beginPath(); ctx.arc(x, y, Math.max(3, r * .08), 0, TAU); ctx.fill();
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(22011);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xdce4ec, 0x1a2a20, .8));
  // the ring lamp, off to one side so its glare in the polished metal falls away from us
  const lamp = new THREE.DirectionalLight(0xf4f6ff, 1.6); lamp.position.set(mx(900) - .25, .3, -(mz(520) + .12)); lamp.target.position.set(mx(900), 0, -mz(520));
  lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -.0002; Object.assign(lamp.shadow.camera, { left: -.35, right: .35, top: .35, bottom: -.35, near: .01, far: 1 }); scene.add(lamp, lamp.target);
  bench(scene, make, rnd);
  movement(scene, make);
  dial(scene, make);
  tools(scene, rnd);
  const ring = Array.from({ length: 8 }, (_, i) => [0xf8faff, [mx(900) + Math.cos(i / 8 * TAU) * .15, .32, mz(520) + Math.sin(i / 8 * TAU) * .15], .7]);
  const plate = stage.render(make, scene, stage.camera(VIEW), { exposure: 1, environment: [...ring, [0x2a4a34, [0, -1, 0], .4]] });
  stage.dispose(scene);

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.fillStyle = '#1a2e24'; target.fillRect(0, 0, W, H);
    target.drawImage(plate, 0, 0);
    // the balance swings 30 full beats per loop; the escape wheel steps a tooth with each tick
    const swing = Math.sin(TAU * phase * 30), a = swing * 2.2;
    const ticks = Math.floor(phase * 60), step = Math.min(1, (phase * 60 - ticks) * 6);
    gear(target, ESC.x, ESC.y, ESC.r, 15, (ticks + step) / 15 * TAU / 4, '#c0c4cc');
    // pallet fork rocking between them
    target.strokeStyle = '#a8a8ae'; target.lineWidth = 6; target.beginPath(); target.moveTo(ESC.x + 30, ESC.y - 10); target.lineTo(BAL.x - 40 + swing * 6, BAL.y + 10); target.stroke();
    // hairspring: a spiral breathing with the swing
    target.strokeStyle = 'rgba(40,50,120,.9)'; target.lineWidth = 1.2; target.beginPath();
    for (let t = 0; t < 1; t += .005) { const r = 10 + t * 56, ang = t * TAU * 8 + a * (1 - t) * .3; target.lineTo(BAL.x + Math.cos(ang) * r * (1 + swing * .02 * t), BAL.y + Math.sin(ang) * r); }
    target.stroke();
    // balance rim with screws and its crossing arms
    target.save(); target.translate(BAL.x, BAL.y); target.rotate(a);
    target.strokeStyle = '#d8b868'; target.lineWidth = 10; target.beginPath(); target.arc(0, 0, BAL.r, 0, TAU); target.stroke();
    target.lineWidth = 6; target.beginPath(); target.moveTo(-BAL.r, 0); target.lineTo(BAL.r, 0); target.stroke();
    for (let s = 0; s < 14; s++) { const t = s / 14 * TAU; target.fillStyle = s % 2 ? '#e8c870' : '#2a3a8a'; target.beginPath(); target.arc(Math.cos(t) * (BAL.r + 7), Math.sin(t) * (BAL.r + 7), 4, 0, TAU); target.fill(); }
    target.fillStyle = 'rgba(255,240,200,.6)'; target.beginPath(); target.arc(-BAL.r * .7, -BAL.r * .7, 3, 0, TAU); target.fill();
    target.restore();
    target.fillStyle = '#c0203a'; target.beginPath(); target.arc(BAL.x, BAL.y, 7, 0, TAU); target.fill();
    // the lamp's ring reflected as a glint that slides over the gilt with the balance
    glow(target, BAL.x + Math.cos(a) * BAL.r, BAL.y + Math.sin(a) * BAL.r, 18, 18, '255,250,230', .5);
  };
}

module.exports = {
  title: '회중시계를 고치는 방',
  slug: 'pocket-watch-repair',
  sound: 'room-wind',
  createScene,
};

'use strict';

// 21 · 천 조각과 재봉등
// A sewing corner at night while it rains. An old black sewing machine with gold decals sits on a table,
// its little lamp lighting a run of floral cotton under the presser foot. Around it: a tomato pincushion
// bristling with pins, wooden spools of thread, shears, a tape measure trailing off the edge, a pile of
// cut squares in blues and ochres. On the wall a cork board of pinned swatches and paper patterns. A
// rain-dark window behind; drops run down the pane. The tape measure sways a little.
// The machine, the things on the table and the cork board are 3D, lit by the machine's little lamp and the
// cool window; the night outside, the rain on the pane and the swaying tape measure are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow } = paint;
const { THREE, box, cyl, panel, mat } = stage;

const VIEW = { x: 0, y: 1.32, z: 0, yaw: 0, pitch: .3, focal: 1300, cx: 960, cy: 540 };
const TOP = .75, WALL = 1.45, WIN = { x0: .35, x1: .95, y0: 1.0, y1: 1.6 };

function texture(make, w, h, draw) { const c = make(w, h); draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
// A floral cotton: small five-petal blooms with a yellow eye and a leaf, scattered over a ground.
const floral = (make, rnd, base, bloom) => texture(make, 256, 256, (x, w, h) => {
  x.fillStyle = base; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) {
    const px = rnd() * w, py = rnd() * h;
    for (let p = 0; p < 5; p++) { const a = p / 5 * TAU; x.fillStyle = bloom; x.beginPath(); x.arc(px + Math.cos(a) * 5, py + Math.sin(a) * 5, 4, 0, TAU); x.fill(); }
    x.fillStyle = '#e8c860'; x.beginPath(); x.arc(px, py, 2.5, 0, TAU); x.fill();
    x.fillStyle = 'rgba(70,110,60,.8)'; x.beginPath(); x.ellipse(px + 10, py + 6, 6, 2.5, .6, 0, TAU); x.fill();
  }
});

function room(scene, make, rnd) {
  panel(scene, [-2, WALL], [2, WALL], { bottom: TOP, top: 2.4, thick: .02, holes: [[WIN.x0 + 2, WIN.y0, WIN.x1 + 2, WIN.y1]] }, mat(0x4a4852, { roughness: 1 }));
  const frame = mat(0xc8c2b4, { roughness: .6 });
  for (const [x, y, w, h] of [[(WIN.x0 + WIN.x1) / 2, WIN.y1, WIN.x1 - WIN.x0 + .06, .03], [(WIN.x0 + WIN.x1) / 2, WIN.y0 - .03, WIN.x1 - WIN.x0 + .06, .03], [WIN.x0 - .015, WIN.y0, .03, WIN.y1 - WIN.y0], [WIN.x1 + .015, WIN.y0, .03, WIN.y1 - WIN.y0], [(WIN.x0 + WIN.x1) / 2, WIN.y0, .02, WIN.y1 - WIN.y0], [(WIN.x0 + WIN.x1) / 2, 1.3, WIN.x1 - WIN.x0, .02]]) box(scene, [x, y, WALL - .02], [w, h, .04], frame);
  // the cork board with its swatches and a paper pattern pinned up
  const cork = texture(make, 256, 128, (x, w, h) => { x.fillStyle = '#a8804e'; x.fillRect(0, 0, w, h); for (let i = 0; i < 1600; i++) { x.fillStyle = `rgba(${rnd() < .5 ? '80,50,30' : '200,160,110'},.3)`; x.fillRect(rnd() * w, rnd() * h, 1.5, 1.5); } });
  box(scene, [-.5, 1.0, WALL - .02], [.82, .44, .02], new THREE.MeshStandardMaterial({ map: cork, roughness: 1 }));
  for (const [x, y, w, h] of [[-.5, 1.43, .86, .025], [-.5, .985, .86, .025], [-.92, 1.0, .025, .44], [-.08, 1.0, .025, .44]]) box(scene, [x, y, WALL - .025], [w, h, .03], mat(0x5a3e26));
  box(scene, [-.28, 1.04, WALL - .035], [.34, .34, .002], mat(0xd8cca8, { roughness: 1 }), { rot: [0, 0, .04] });
  [['#3a5a8a', '#e8e0d0'], ['#c8883a', '#8a3a2a'], ['#5a7a5a', '#e8d8b0'], ['#8a3a4a', '#f0e0c8'], ['#2a3a5a', '#c8b060']].forEach(([b, f], i) => {
    box(scene, [-.82 + (i % 3) * .11, 1.27 - Math.floor(i / 3) * .17, WALL - .035], [.09, .12, .002], new THREE.MeshStandardMaterial({ map: floral(make, rnd, b, f), roughness: 1 }), { rot: [0, 0, (rnd() - .5) * .1] });
    cyl(scene, [-.82 + (i % 3) * .11, 1.38 - Math.floor(i / 3) * .17, WALL - .04], { r: .006, h: .006, seg: 10 }, mat(0xc83a32), { rot: [-Math.PI / 2, 0, 0] });
  });
  // the table top
  box(scene, [0, TOP - .04, .9], [3, .04, 1.1], mat(0x6a4c36, { roughness: .55 }));
}

// The black sewing machine: base, pillar, arched arm with gold scrolls and a name, the head, needle and foot,
// the hand wheel, a spool on its pin, and the little lamp under the head.
function machine(scene, make) {
  const japan = mat(0x18181c, { roughness: .22, metalness: .25 });
  const deco = texture(make, 512, 64, (x, w, h) => {
    x.fillStyle = '#18181c'; x.fillRect(0, 0, w, h); x.strokeStyle = '#c8a050'; x.lineWidth = 3;
    for (let i = 0; i < 8; i++) { const px = 20 + i * 60; x.beginPath(); x.moveTo(px, 14); x.bezierCurveTo(px + 20, 4, px + 30, 30, px + 50, 18); x.stroke(); }
    x.fillStyle = '#c8a050'; x.font = 'italic bold 26px serif'; x.fillText('Cordelia', 170, 54);
  });
  const g = new THREE.Group();
  const add = (geo, m, x, y, z) => { const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); return mesh; };
  add(new THREE.BoxGeometry(.4, .04, .2), japan, 0, .02, 0);
  add(new THREE.BoxGeometry(.07, .2, .1), japan, .14, .14, 0);
  add(new THREE.BoxGeometry(.3, .07, .09), [japan, japan, japan, japan, new THREE.MeshStandardMaterial({ map: deco, roughness: .22, metalness: .25 }), japan], .02, .26, 0);
  add(new THREE.BoxGeometry(.07, .14, .1), japan, -.13, .2, 0);
  add(new THREE.CylinderGeometry(.004, .004, .07, 8), mat(0x9a9a9e, { metalness: .9, roughness: .3 }), -.14, .1, .02);
  add(new THREE.BoxGeometry(.035, .006, .02), mat(0x9a9a9e, { metalness: .9, roughness: .3 }), -.14, .064, .02);
  const wheel = add(new THREE.CylinderGeometry(.06, .06, .02, 32), mat(0x2a2a2e, { metalness: .5, roughness: .35 }), .19, .22, 0); wheel.rotation.z = Math.PI / 2;
  add(new THREE.CylinderGeometry(.018, .018, .03, 16), mat(0xc8a06a, { roughness: .6 }), .02, .31, 0);
  add(new THREE.CylinderGeometry(.014, .014, .022, 16), mat(0x3a6a8a, { roughness: .7 }), .02, .31, 0);
  const bulb = add(new THREE.SphereGeometry(.008, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe8c0 }), -.14, .13, .05); bulb.castShadow = false;
  g.position.set(-.02, TOP + .002, -.95); scene.add(g);
  stage.spot(scene, [-.16, TOP + .14, .9], [-.16, TOP, .92], { color: 0xffdca0, intensity: .8, angle: 1.1, penumbra: .8 });
}

// Around the machine: the floral cotton under the foot, the pincushion and pins, spools, shears, cut squares.
function things(scene, make, rnd) {
  box(scene, [-.1, TOP, .9], [.6, .003, .32], new THREE.MeshStandardMaterial({ map: floral(make, rnd, '#dcd0b8', '#c84a5a'), roughness: .9 }), { rot: [0, .05, 0] });
  const tomato = new THREE.Mesh(new THREE.SphereGeometry(.045, 24, 16), mat(0xc83a32, { roughness: .7 })); tomato.scale.set(1.2, .8, 1.2); tomato.castShadow = true; scene.add(stage.at(tomato, .42, TOP + .035, .8));
  cyl(scene, [.42, TOP + .068, .8], { r: .008, h: .01, seg: 8 }, mat(0x3a6a2a));
  for (let p = 0; p < 18; p++) { const a = rnd() * TAU, r = rnd() * .035; cyl(scene, [.42 + Math.cos(a) * r, TOP + .05, .8 + Math.sin(a) * r], { r: .0008, h: .03, seg: 4 }, mat(0xb8b8bc, { metalness: .9, roughness: .3 }), { rot: [Math.sin(a) * .5, 0, -Math.cos(a) * .5], cast: false }); }
  const spoolTints = [0x3a5a8a, 0xc84a5a, 0xe8c840, 0x5a7a5a];
  for (let s = 0; s < 4; s++) {
    const x = .6 + (s % 2) * .07, z = .78 + Math.floor(s / 2) * .09;
    cyl(scene, [x, TOP, z], { r: .018, h: .006, seg: 16 }, mat(0xc8a06a)); cyl(scene, [x, TOP + .006, z], { r: .014, h: .03, seg: 16 }, mat(spoolTints[s], { roughness: .7 })); cyl(scene, [x, TOP + .036, z], { r: .018, h: .006, seg: 16 }, mat(0xc8a06a));
  }
  const steel = mat(0x5a5a60, { metalness: .8, roughness: .35 });
  for (const a of [.5, -.5]) box(scene, [-.48, TOP, .72], [.16, .004, .012], steel, { rot: [0, a, 0] });
  for (const dz of [-.03, .03]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(.018, .005, 8, 20), mat(0x1a1a1e)); ring.rotation.x = Math.PI / 2; ring.position.set(-.56, TOP + .004, -(.72 + dz)); scene.add(ring); }
  const cuts = [0x3a5a8a, 0xc8883a, 0xe8dcc0, 0x2a3a5a, 0xa8603a, 0x6a8aa8];
  cuts.forEach((c, i) => box(scene, [-.7 + i * .012, TOP + i * .002, 1.02 - i * .004], [.12, .002, .12], mat(c, { roughness: 1 }), { rot: [0, (rnd() - .5) * .4, 0] }));
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(21011);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0x5a6078, 0x2a1e16, .9));
  stage.lamp(scene, [.65, 1.3, WALL - .3], { color: 0x8a9ac8, intensity: .8, distance: 2, decay: 1.5 });
  stage.lamp(scene, [-.3, 1.4, .3], { color: 0xffe0c0, intensity: .35, distance: 3, decay: 1.2 });
  room(scene, make, rnd);
  machine(scene, make);
  things(scene, make, rnd);
  const cam = stage.camera(VIEW);
  const room3d = stage.render(make, scene, cam, { exposure: 1.25, environment: [[0xffdca0, [-.2, 1.2, .6], 1.5], [0x8a9ac8, [.65, 1.3, 2], 1]] });
  stage.dispose(scene);
  const [wx0, wy0] = stage.toScreen(cam, [WIN.x0, WIN.y1, WALL]), [wx1, wy1] = stage.toScreen(cam, [WIN.x1, WIN.y0, WALL]);
  const plate = make(W, H), ctx = plate.getContext('2d');
  ctx.fillStyle = '#2a2a30'; ctx.fillRect(0, 0, W, H);
  const night = ctx.createLinearGradient(0, wy0, 0, wy1); night.addColorStop(0, '#0e1420'); night.addColorStop(1, '#1a2230');
  ctx.fillStyle = night; ctx.fillRect(wx0 - 10, wy0 - 10, wx1 - wx0 + 20, wy1 - wy0 + 20);
  glow(ctx, lerp(wx0, wx1, .65), lerp(wy0, wy1, .6), 70, 70, '255,200,130', .4);
  ctx.drawImage(room3d, 0, 0);
  const drops = Array.from({ length: 60 }, () => ({ x: lerp(wx0 + 6, wx1 - 6, rnd()), y: rnd(), turns: 1 + Math.floor(rnd() * 3), len: 8 + rnd() * 26, a: .15 + rnd() * .3 }));
  const beads = Array.from({ length: 40 }, () => ({ x: lerp(wx0 + 6, wx1 - 6, rnd()), y: lerp(wy0 + 6, wy1 - 6, rnd()), r: 2 + rnd() * 4 }));
  const edge = stage.toScreen(cam, [.05, TOP, .35]);

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    target.save(); target.beginPath(); target.rect(wx0, wy0, wx1 - wx0, wy1 - wy0); target.clip();
    for (const b of beads) { target.fillStyle = 'rgba(170,186,210,.35)'; target.beginPath(); target.arc(b.x, b.y, b.r, 0, TAU); target.fill(); }
    for (const d of drops) { const y = lerp(wy0 - 30, wy1 + 30, (d.y + phase * d.turns) % 1); target.strokeStyle = `rgba(170,190,220,${d.a})`; target.lineWidth = 1.5; target.beginPath(); target.moveTo(d.x, y); target.lineTo(d.x, y + d.len); target.stroke(); }
    target.restore();
    // the tape measure trailing off the table edge, swaying
    const sw = Math.sin(TAU * phase * 2) * 10, [ex, ey] = edge;
    target.fillStyle = '#e8c840';
    target.beginPath(); target.moveTo(ex - 40, ey - 6); target.quadraticCurveTo(ex + 20, ey + 34, ex + 40 + sw * .5, H); target.lineTo(ex + 70 + sw * .5, H); target.quadraticCurveTo(ex + 50, ey + 30, ex - 14, ey - 12); target.fill();
    for (let t = 0; t < 8; t++) { const y = ey + 10 + t * 10; target.fillStyle = '#2a2a2a'; target.fillRect(ex + t * 6 + sw * t / 16, y, 10, 1.5); }
  };
}

module.exports = {
  title: '천 조각과 재봉등',
  slug: 'sewing-room-fabric',
  sound: 'rain-room',
  createScene,
};

'use strict';

// 20 · 실을 꿰는 제본 작업대
// A bookbinder's bench under a paper-screened window. Folded signatures stand in a sewing frame, linen
// tapes stretched taut from crossbar to bed; a half-sewn book block sits in it with the waxed thread
// hanging from the needle, swaying. Around it the tools: a bone folder, an awl, a pot of paste with a
// brush, a small press with brass screws, a stack of marbled papers. The paper window glows dim blue and
// breathes in and out with the wind; a desk lamp lights the work in a warm circle.
// The bench and everything on it are 3D under the desk lamp; the paper screen is a painted panel lit
// from behind by the dawn (a branch's shadow on it). The paper's breathing and the thread are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, glow } = paint;
const { THREE, box, cyl, panel, mat } = stage;

const VIEW = { x: .05, y: 1.5, z: -.35, yaw: 0, pitch: .38, focal: 1250, cx: 960, cy: 540 };
const TOP = .9, WALL = 1.6, WIN = { x0: -.95, x1: .95, y0: 1.05, y1: 1.75 };
const FRAME = { x: 0, z: 1.05, w: .66, bar: .5 };                          // sewing frame on the bench

// The paper of the window seen from inside: dawn blue, mottled fibres, a branch's shadow from outside.
function paperFace(make, rnd) {
  const w = 1024, h = 380, c = make(w, h), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6a7a96'); g.addColorStop(1, '#9aa2b6');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(255,255,255,${rnd() * .06})`; x.fillRect(rnd() * w, rnd() * h, 6 + rnd() * 30, 1 + rnd() * 2); }
  x.strokeStyle = 'rgba(40,50,70,.35)'; x.lineCap = 'round';
  const twig = (px, py, a, len, lw, d) => { const ex = px + Math.cos(a) * len, ey = py + Math.sin(a) * len; x.lineWidth = lw; x.beginPath(); x.moveTo(px, py); x.lineTo(ex, ey); x.stroke(); if (d) for (let k = 0; k < 2; k++) twig(ex, ey, a + (rnd() - .5) * 1.1, len * .7, lw * .65, d - 1); };
  twig(w, 90, Math.PI + .3, 160, 8, 5);
  return c;
}

// The wall with the window: the lattice of thin bars over the glowing paper.
function windowWall(scene, make, rnd) {
  panel(scene, [-2, WALL], [2, WALL], { bottom: TOP - .05, top: 2.6, holes: [[WIN.x0 + 2, WIN.y0, WIN.x1 + 2, WIN.y1]] }, mat(0x5a4a40, { roughness: 1 }));
  const tex = new THREE.CanvasTexture(paperFace(make, rnd)); tex.colorSpace = THREE.SRGBColorSpace;
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(WIN.x1 - WIN.x0, WIN.y1 - WIN.y0), new THREE.MeshBasicMaterial({ map: tex, color: 0x8a92a4 }));
  paper.position.set(0, (WIN.y0 + WIN.y1) / 2, -(WALL + .05)); scene.add(paper);
  const bar = mat(0x3a2a1e, { roughness: .7 });
  for (let x = WIN.x0; x <= WIN.x1 + 1e-6; x += (WIN.x1 - WIN.x0) / 14) box(scene, [x, WIN.y0, WALL + .02], [.012, WIN.y1 - WIN.y0, .02], bar);
  for (let y = WIN.y0; y <= WIN.y1 + 1e-6; y += (WIN.y1 - WIN.y0) / 5) box(scene, [0, y - .006, WALL + .02], [WIN.x1 - WIN.x0, .012, .02], bar);
  for (const [x, y, w, h] of [[0, WIN.y1 - .01, WIN.x1 - WIN.x0 + .08, .05], [0, WIN.y0 - .04, WIN.x1 - WIN.x0 + .08, .05], [WIN.x0 - .02, WIN.y0, .05, WIN.y1 - WIN.y0], [WIN.x1 + .02, WIN.y0, .05, WIN.y1 - WIN.y0]]) box(scene, [x, y, WALL + .01], [w, h, .05], bar);
}

// A marbled paper: swirls of colour combed through a base.
function marbled(make, rnd, base) {
  const c = make(256, 256), x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) { x.strokeStyle = ['rgba(240,220,180,.6)', 'rgba(200,60,60,.6)', 'rgba(30,40,80,.6)'][i % 3]; x.lineWidth = 2 + rnd() * 4; x.beginPath(); const y = rnd() * 256; x.moveTo(0, y); for (let px = 0; px <= 256; px += 16) x.lineTo(px, y + 14 * Math.sin(px / 30 + i)); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function bench(scene, make, rnd) {
  for (let z = .35; z < WALL;) { const w = .16 + rnd() * .06; box(scene, [0, TOP - .04, z + w / 2], [4, .04, w - .003], mat(new THREE.Color().setHSL(.075, .42, .36 + (rnd() - .5) * .06), { roughness: .6 })); z += w; }
  box(scene, [0, TOP - .1, .36], [4, .06, .03], mat(0x5a3e26));
  // marbled papers stacked a little askew at the left
  ['#2a3a6a', '#8a3a3a', '#3a6a5a', '#c8a050', '#5a3a6a'].forEach((col, i) => {
    const m = new THREE.MeshStandardMaterial({ map: marbled(make, rnd, col), roughness: .8 });
    box(scene, [-.62 + i * .006, TOP + i * .003, .78], [.3, .003, .22], m, { rot: [0, (i - 2) * .04, 0] });
  });
  // the press: two boards with paper between and brass screws
  const board = mat(0x6a4a2e, { roughness: .6 }), brass = mat(0xc8a050, { metalness: .85, roughness: .3 });
  box(scene, [.62, TOP, .95], [.3, .03, .22], board); box(scene, [.62, TOP + .03, .95], [.28, .02, .2], mat(0xe4dac4, { roughness: .9 })); box(scene, [.62, TOP + .05, .95], [.3, .03, .22], board);
  for (const x of [.5, .74]) { cyl(scene, [x, TOP, .95], { r: .008, h: .16, seg: 10 }, brass); cyl(scene, [x, TOP + .15, .95], { r: .03, h: .012, seg: 20 }, brass); }
  // paste pot with its brush, the bone folder, the awl
  cyl(scene, [.32, TOP, .62], { r: .05, rTop: .055, h: .06, seg: 24 }, mat(0xa8a090, { roughness: .5 }));
  cyl(scene, [.32, TOP + .055, .62], { r: .045, h: .003, seg: 24 }, mat(0xf0ece0, { roughness: .3 }), { cast: false });
  cyl(scene, [.32, TOP + .03, .62], { r: .006, h: .2, seg: 8 }, mat(0x8a5a30, { roughness: .6 }), { rot: [-.4, 0, -.5] });
  box(scene, [-.2, TOP, .55], [.2, .006, .025], mat(0xe8e0cc, { roughness: .5 }), { rot: [0, .1, 0] });
  cyl(scene, [.05, TOP + .012, .52], { r: .012, h: .08, seg: 10 }, mat(0x4a3020, { roughness: .6 }), { rot: [0, 0, -Math.PI / 2 + .02] });
  cyl(scene, [.13, TOP + .012, .52], { r: .002, h: .06, seg: 6 }, mat(0xb0b0b4, { metalness: .9, roughness: .3 }), { rot: [0, 0, -Math.PI / 2 + .02] });
}

// The sewing frame: bed, two uprights, crossbar, linen tapes, and the book block of folded signatures.
function sewingFrame(scene) {
  const { x, z, w, bar } = FRAME, wood = mat(0x8a5e3a, { roughness: .6 });
  box(scene, [x, TOP, z], [w + .12, .04, .22], mat(0x7a5232, { roughness: .6 }));
  for (const sd of [-1, 1]) cyl(scene, [x + sd * w / 2, TOP + .04, z], { r: .016, h: bar, seg: 14 }, wood);
  cyl(scene, [x - w / 2 - .03, TOP + .04 + bar - .02, z], { r: .018, h: w + .06, seg: 14 }, wood, { rot: [0, 0, -Math.PI / 2] });
  const tapes = [-.18, -.06, .06, .18];
  for (const tx of tapes) box(scene, [x + tx, TOP + .04, z], [.02, bar - .04, .003], mat(0xe4dcc8, { roughness: 1 }));
  const paper = mat(0xe4dcc8, { roughness: .9 }), thread = mat(0xd8b080, { roughness: .6 });
  let topY = 0;
  for (let s = 0; s < 14; s++) {
    const y = TOP + .04 + s * .014;
    box(scene, [x, y, z + .04], [.52, .012, .16], paper);
    if (s < 9) for (const tx of tapes) box(scene, [x + tx, y + .005, z - .041], [.035, .0025, .002], thread, { cast: false });
    topY = y + .012;
  }
  return { start: [x + .18, TOP + .04 + 8 * .014 + .006, z - .04], top: topY };
}

// The desk lamp at the right, its shade tipped toward the frame.
function deskLamp(scene) {
  const dark = mat(0x2a2a2a, { metalness: .4, roughness: .5 });
  cyl(scene, [.95, TOP, 1.25], { r: .07, h: .02, seg: 24 }, dark);
  cyl(scene, [.95, TOP + .02, 1.25], { r: .008, h: .45, seg: 8 }, dark, { rot: [.25, 0, .3] });
  cyl(scene, [.78, TOP + .38, 1.13], { r: .1, rTop: .03, h: .14, seg: 24, open: true }, mat(0x2a3a2a, { roughness: .5, side: THREE.DoubleSide }), { rot: [.4, 0, .5] });
  stage.spot(scene, [.76, TOP + .4, 1.12], [FRAME.x, TOP, FRAME.z - .1], { color: 0xffcf96, intensity: 3.2, angle: .75, penumbra: .7 });
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(20011);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0x8a96b8, 0x3a2a1c, 1.1));
  stage.lamp(scene, [0, 1.4, WALL - .3], { color: 0x9aaad0, intensity: 1, distance: 2.5, decay: 1.4 });   // the window's glow into the room
  windowWall(scene, make, rnd);
  bench(scene, make, rnd);
  const f = sewingFrame(scene);
  deskLamp(scene);
  const cam = stage.camera(VIEW);
  const room = stage.render(make, scene, cam, { exposure: 1.2 });
  stage.dispose(scene);
  const [wx0, wy0] = stage.toScreen(cam, [WIN.x0, WIN.y1, WALL]), [wx1, wy1] = stage.toScreen(cam, [WIN.x1, WIN.y0, WALL]);
  const start = stage.toScreen(cam, f.start), scale = VIEW.focal / Math.hypot(f.start[2], f.start[1] - VIEW.y);

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.fillStyle = '#2a2420'; target.fillRect(0, 0, W, H);
    target.drawImage(room, 0, 0);
    // the paper breathing: a soft brightening as the wind presses on it
    const gust = .5 + .5 * Math.sin(TAU * phase * 2) * Math.sin(TAU * phase * 3);
    glow(target, (wx0 + wx1) / 2, (wy0 + wy1) / 2, (wx1 - wx0) / 2, (wy1 - wy0) / 2, '170,186,220', .06 + .05 * gust);
    // the thread: from the last stitch up to the needle, swaying as a pendulum
    const sw = Math.sin(TAU * phase * 3) * .12 + Math.sin(TAU * phase * 2) * .04, len = .18 * scale;
    const [sx, sy] = start, nx = sx + .04 * scale + Math.sin(sw) * len, ny = sy + Math.cos(sw) * len - .26 * scale;
    target.strokeStyle = '#e0c088'; target.lineWidth = 2; target.beginPath(); target.moveTo(sx, sy); target.quadraticCurveTo(sx + .06 * scale, sy - .08 * scale + Math.sin(sw) * 40, nx, ny); target.stroke();
    target.strokeStyle = '#d8d8dc'; target.lineWidth = 3; target.beginPath(); target.moveTo(nx, ny); target.lineTo(nx + Math.sin(sw) * .035 * scale, ny - .05 * scale); target.stroke();
    glow(target, nx, ny - .02 * scale, 6, 30, '255,255,255', .3);
  };
}

module.exports = {
  title: '실을 꿰는 제본 작업대',
  slug: 'quiet-bookbinding-bench',
  sound: 'room-wind',
  createScene,
};

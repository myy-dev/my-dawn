'use strict';

// 18 · 푸른 불빛이 켜진 카세트
// Close on a hi-fi cassette deck on a shelf in a dark room. Brushed aluminium faceplate, the cassette
// well with its smoked-glass door; through it the tape's two reels turn, the left emptying and the right
// filling, the brown tape running between them past the heads. A row of blue VU meters with needles
// trembling to the music, small blue LEDs, the counter's digits. Its blue light falls on the shelf, a
// pair of headphones, a stack of tapes with handwritten spines. The room behind is lost in dark.
// The deck, the cassette in its recessed well, keys, knobs, the shelf, the headphones and the tapes are
// 3D, lit by the meters' blue. The camera looks square at the faceplate so its pixels map straight to
// metres: the reels, meters, counter and LEDs are 2D on top at those same pixels.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow, pathOf } = paint;
const { THREE, box, cyl, mat } = stage;

const D = .6, FOCAL = 2177, S = FOCAL / D, YC = 1, CY = 530;           // the faceplate's plane, px per metre there
const VIEW = { x: 0, y: YC, z: 0, yaw: 0, pitch: 0, focal: FOCAL, cx: 960, cy: CY };
const mx = px => (px - 960) / S, my = py => YC - (py - CY) / S;          // faceplate pixels to metres
const FACE = { x0: 180, x1: 1740, y0: 260, y1: 800 };
const WELL = { x0: 260, x1: 900, y0: 330, y1: 720 };
const REELS = [[430, 520], [730, 520]];

// A block on the faceplate from a pixel rectangle, standing proud by depth (negative: recessed).
function onFace(scene, [x0, y0, x1, y1], depth, material, opts) {
  return box(scene, [mx((x0 + x1) / 2), my(y1), D - depth / 2], [(x1 - x0) / S, (y1 - y0) / S, Math.abs(depth)], material, opts);
}

// The cassette's face: shell, cream label with a red band and a handwritten title, the window, screws.
function label(make) {
  const c = make(560, 310), x = c.getContext('2d');
  x.fillStyle = '#24262a'; x.fillRect(0, 0, 560, 310);
  x.fillStyle = '#d8ccb0'; x.fillRect(24, 20, 512, 200);
  x.fillStyle = '#c84a2a'; x.fillRect(24, 34, 512, 10);
  x.strokeStyle = '#3a3a6a'; x.lineWidth = 3; x.beginPath(); x.moveTo(60, 74); x.bezierCurveTo(160, 60, 260, 90, 380, 70); x.stroke();
  x.fillStyle = '#0a0a0c'; x.fillRect(60, 90, 440, 100);
  x.fillStyle = '#1a1c20'; x.beginPath(); x.moveTo(80, 250); x.lineTo(480, 250); x.lineTo(450, 310); x.lineTo(110, 310); x.fill();
  x.fillStyle = '#6a6a6e'; for (const [px, py] of [[14, 14], [546, 14], [14, 296], [546, 296]]) { x.beginPath(); x.arc(px, py, 5, 0, TAU); x.fill(); }
  return c;
}

function deck(scene, make, rnd) {
  // brushed aluminium: hairlines painted into the faceplate's colour
  const brushed = make(512, 256), b = brushed.getContext('2d');
  b.fillStyle = '#9a9ca2'; b.fillRect(0, 0, 512, 256);
  for (let y = 0; y < 256; y++) { b.fillStyle = `rgba(${rnd() < .5 ? '255,255,255' : '0,0,0'},${.03 + rnd() * .05})`; b.fillRect(0, y, 512, 1); }
  const tex = new THREE.CanvasTexture(brushed); tex.colorSpace = THREE.SRGBColorSpace;
  const alu = new THREE.MeshStandardMaterial({ map: tex, metalness: .45, roughness: .55 });
  box(scene, [0, my(FACE.y1), D + .2], [(FACE.x1 - FACE.x0) / S, (FACE.y1 - FACE.y0) / S, .32], mat(0x2a2c30, { metalness: .5, roughness: .5 }));
  // the faceplate in pieces around the well, so the well can sink into it
  const plate = .008, fx0 = FACE.x0, fx1 = FACE.x1, fy0 = FACE.y0, fy1 = FACE.y1;
  for (const r of [[fx0, fy0, fx1, WELL.y0 - 8], [fx0, WELL.y1 + 8, fx1, fy1], [fx0, WELL.y0 - 8, WELL.x0 - 8, WELL.y1 + 8], [WELL.x1 + 8, WELL.y0 - 8, fx1, WELL.y1 + 8]]) onFace(scene, r, plate, alu);
  onFace(scene, [WELL.x0 - 8, WELL.y0 - 8, WELL.x1 + 8, WELL.y1 + 8], -.004, mat(0x101216, { roughness: .8 })).position.z = -(D + .032);   // the well's back
  const shell = new THREE.CanvasTexture(label(make)); shell.colorSpace = THREE.SRGBColorSpace;
  onFace(scene, [300, 380, 860, 690], .012, [mat(0x24262a), mat(0x24262a), mat(0x24262a), mat(0x24262a), new THREE.MeshStandardMaterial({ map: shell, roughness: .6, emissiveMap: shell, emissive: 0x1a2030 }), mat(0x24262a)]).position.z = -(D + .018);
  // meters' windows and the counter's, recessed black; transport keys; two knobs
  onFace(scene, [980, 330, 1660, 540], -.006, mat(0x0a0e18, { roughness: .4 }));
  onFace(scene, [1000, 600, 1160, 650], -.004, mat(0x0a0c10, { roughness: .4 }));
  for (let k = 0; k < 6; k++) onFace(scene, [980 + k * 70, 700, 1040 + k * 70, 750], .014, mat(0x8a8c92, { metalness: .7, roughness: .35 }));
  for (const x of [1480, 1620]) {
    cyl(scene, [mx(x), my(690), D - .001], { r: 52 / S, h: .006, seg: 40 }, mat(0x2a2c30), { rot: [-Math.PI / 2, 0, 0] });
    cyl(scene, [mx(x), my(690), D - .007], { r: 40 / S, rTop: 36 / S, h: .02, seg: 40 }, mat(0xc8cad0, { metalness: .85, roughness: .3 }), { rot: [-Math.PI / 2, 0, 0] });
  }
  // the shelf below, the headphones on it at the right, the stack of tapes at the left
  box(scene, [0, my(FACE.y1) - .03, D + .1], [3, .03, .8], mat(0x2a2628, { roughness: .7 }));
  const shelfTop = my(FACE.y1), beside = D + .05;                           // beside the deck, on the shelf
  const band = new THREE.Mesh(new THREE.TorusGeometry(.08, .01, 10, 32, Math.PI), mat(0x1e1e22, { roughness: .5 })); band.position.set(.3, shelfTop + .03, -beside); band.rotation.x = -1.3; scene.add(band);
  for (const sd of [-1, 1]) cyl(scene, [.3 + sd * .08, shelfTop, beside], { r: .04, h: .028, seg: 24 }, mat(0x1a1a1e, { roughness: .6 }));
  for (let i = 0; i < 6; i++) { box(scene, [-.29, shelfTop + i * .0125, beside], [.11, .012, .07], mat(0x26262a, { roughness: .4 }), { rot: [0, (rnd() - .5) * .1, 0] }); box(scene, [-.29, shelfTop + i * .0125 + .002, beside - .036], [.1, .008, .002], mat(0xc8c0aa), { cast: false }); }
}

function reel(ctx, x, y, r, a) {
  ctx.fillStyle = '#4a2e1e'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.fillStyle = '#e8e8ec'; ctx.beginPath(); ctx.arc(x, y, 26, 0, TAU); ctx.fill();
  ctx.fillStyle = '#0a0a0c'; ctx.beginPath(); ctx.arc(x, y, 14, 0, TAU); ctx.fill();
  ctx.fillStyle = '#e8e8ec';
  for (let i = 0; i < 6; i++) { const t = a + i * TAU / 6; ctx.beginPath(); ctx.arc(x + Math.cos(t) * 14, y + Math.sin(t) * 14, 4, 0, TAU); ctx.fill(); }
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(18011);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0x2a3450, 0x08090c, .9));
  stage.lamp(scene, [mx(1320), my(430), D - .45], { color: 0x5a8aff, intensity: .5, distance: 1.6, decay: 1.5 });
  stage.lamp(scene, [mx(600), my(200), D - .5], { color: 0x9aaad0, intensity: 1.2, distance: 2, decay: 1.5 });
  deck(scene, make, rnd);
  const room = stage.render(make, scene, stage.camera(VIEW), { exposure: 1.1, environment: [[0x5a8aff, [mx(1320), my(430), D - .9], .7], [0x30364a, [0, 2, 0], .4]] });
  stage.dispose(scene);
  const plate = make(W, H), ctx = plate.getContext('2d');
  ctx.fillStyle = '#08090c'; ctx.fillRect(0, 0, W, H);
  glow(ctx, 960, 520, 1100, 500, '40,80,160', .25);
  ctx.drawImage(room, 0, 0);
  const glass = make(W, H), gc = glass.getContext('2d');
  gc.fillStyle = 'rgba(30,40,60,.35)'; gc.fillRect(WELL.x0, WELL.y0, WELL.x1 - WELL.x0, WELL.y1 - WELL.y0);
  gc.fillStyle = 'rgba(200,220,255,.1)'; pathOf(gc, [[WELL.x0, WELL.y0], [WELL.x0 + 200, WELL.y0], [WELL.x0 + 60, WELL.y1], [WELL.x0, WELL.y1]]); gc.fill();

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    // the reels, seen through the window: the left a little fuller, both turning (integer turns per loop)
    target.save(); target.beginPath(); target.rect(360, 470, 440, 100); target.clip();
    const fillL = 92 - 6 * Math.sin(TAU * phase), fillR = 76 + 6 * Math.sin(TAU * phase);
    reel(target, ...REELS[0], fillL, TAU * phase * 6);
    reel(target, ...REELS[1], fillR, TAU * phase * 7);
    target.strokeStyle = '#3a2418'; target.lineWidth = 2; target.beginPath(); target.moveTo(REELS[0][0], REELS[0][1] + fillL); target.lineTo(REELS[1][0], REELS[1][1] + fillR); target.stroke();
    target.restore();
    target.drawImage(glass, 0, 0);
    // VU meters: two blue faces with scales and needles trembling
    for (let m = 0; m < 2; m++) {
      const x0 = 1010 + m * 330, y0 = 350, w = 300, h = 170;
      const g = target.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, '#3a6ac8'); g.addColorStop(1, '#1a3a88');
      target.fillStyle = g; target.fillRect(x0, y0, w, h);
      glow(target, x0 + w / 2, y0 + h / 2, w * .7, h * .7, '90,150,255', .35);
      target.strokeStyle = 'rgba(230,240,255,.8)'; target.lineWidth = 2; target.beginPath(); target.arc(x0 + w / 2, y0 + h + 40, 170, -2.4, -.74); target.stroke();
      for (let t = 0; t <= 10; t++) { const a = lerp(-2.4, -.74, t / 10); target.strokeStyle = t > 7 ? '#ff6a5a' : 'rgba(230,240,255,.8)'; target.beginPath(); target.moveTo(x0 + w / 2 + Math.cos(a) * 170, y0 + h + 40 + Math.sin(a) * 170); target.lineTo(x0 + w / 2 + Math.cos(a) * 184, y0 + h + 40 + Math.sin(a) * 184); target.stroke(); }
      const level = .45 + .18 * Math.sin(TAU * (phase * 9 + m * .3)) + .1 * Math.sin(TAU * (phase * 23 + m)) + .05 * Math.sin(TAU * phase * 41);
      const a = lerp(-2.4, -.74, level);
      target.strokeStyle = '#141414'; target.lineWidth = 3; target.beginPath(); target.moveTo(x0 + w / 2, y0 + h + 30); target.lineTo(x0 + w / 2 + Math.cos(a) * 180, y0 + h + 40 + Math.sin(a) * 180); target.stroke();
      target.strokeStyle = '#2a2c30'; target.lineWidth = 6; target.strokeRect(x0, y0, w, h);
    }
    // counter and LEDs
    target.fillStyle = '#6ab0ff'; target.font = 'bold 36px monospace'; target.textAlign = 'left';
    target.fillText('0214', 1012, 640);
    for (let i = 0; i < 4; i++) { const on = i === 1 || (i === 3 && Math.sin(TAU * phase * 8) > 0); target.fillStyle = on ? '#7ac0ff' : '#1a2a40'; target.beginPath(); target.arc(1220 + i * 40, 625, 6, 0, TAU); target.fill(); if (on) glow(target, 1220 + i * 40, 625, 20, 20, '120,190,255', .6); }
  };
}

module.exports = {
  title: '푸른 불빛이 켜진 카세트',
  slug: 'blue-cassette-deck',
  sound: 'mechanism',
  createScene,
};

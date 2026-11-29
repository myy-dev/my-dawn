'use strict';

// 06 · 달빛 해안을 지나는 야간열차
// Inside a night train running along a coast, looking out past a small table. The window is a big rounded
// rectangle in the carriage wall; through it the moonlit sea, the moon's path broken on the swell, a dark
// headland far off with a town's few lights, and close by the shore rushing past: rocks, a fence, telegraph
// poles flicking by. Everything outside slides at its own speed — near things fast, the far coast slowly,
// the moon not at all. Inside: worn velvet seat edge, a reading lamp, a cup of tea trembling with the rails.
// The carriage is 3D, seen square on so its pixels map to metres: the panelled wall with the rounded window
// and its deep frame, the curtain tied back, the seat's edge, the table, the reading lamp and the cup, lit
// by the lamp. Everything outside the window and the tea's tremble and steam are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow } = paint;
const { THREE, box, cyl, mat, painted } = stage;

const D = 1.2, FOCAL = 1100, S = FOCAL / D, YC = 1.3, CY = 540;        // the wall's plane; px per metre there
const VIEW = { x: 0, y: YC, z: 0, yaw: 0, pitch: 0, focal: FOCAL, cx: 960, cy: CY };
const mx = px => (px - 960) / S, my = py => YC - (py - CY) / S;
const at = (px, py, z) => { const s = FOCAL / z; return [(px - 960) / s, YC - (py - CY) / s, z]; };
const WIN = { x: 300, y: 120, w: 1360, h: 640, r: 90 }, SEA = 470, CUP = [1520, 830, .95];

function strip(make, period, height, draw) { const c = make(period, height); draw(c.getContext('2d'), period, height); return c; }
// A rounded rectangle path in metres from a pixel rectangle on the wall.
function rounded(path, x, y, w, h, r) {
  const [x0, x1, y0, y1, rr] = [mx(x), mx(x + w), my(y + h), my(y), r / S];
  path.moveTo(x0 + rr, y0); path.lineTo(x1 - rr, y0); path.quadraticCurveTo(x1, y0, x1, y0 + rr); path.lineTo(x1, y1 - rr); path.quadraticCurveTo(x1, y1, x1 - rr, y1);
  path.lineTo(x0 + rr, y1); path.quadraticCurveTo(x0, y1, x0, y1 - rr); path.lineTo(x0, y0 + rr); path.quadraticCurveTo(x0, y0, x0 + rr, y0);
  return path;
}

function carriage(scene, make, rnd) {
  const panels = painted(make, 256, 256, (c, w, h) => { for (let x = 0; x < w; x += 16) { const v = 86 + (rnd() - .5) * 20; c.fillStyle = `rgb(${v},${v * .68},${v * .53})`; c.fillRect(x, 0, 15, h); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x + 15, 0, 1, h); } });
  panels.wrapS = panels.wrapT = THREE.RepeatWrapping; panels.repeat.set(2, 1);
  const wall = new THREE.Shape([new THREE.Vector2(mx(-200), my(1200)), new THREE.Vector2(mx(2120), my(1200)), new THREE.Vector2(mx(2120), my(-200)), new THREE.Vector2(mx(-200), my(-200))]);
  wall.holes.push(rounded(new THREE.Path(), WIN.x, WIN.y, WIN.w, WIN.h, WIN.r));
  const w = new THREE.Mesh(new THREE.ExtrudeGeometry(wall, { depth: .02, bevelEnabled: false, curveSegments: 12 }), new THREE.MeshStandardMaterial({ map: panels, roughness: .6 }));
  w.position.z = -(D + .02); w.receiveShadow = true; scene.add(w);
  // the window's deep frame: a rounded ring standing out from the wall, and a darker inner reveal
  const frame = rounded(new THREE.Shape(), WIN.x - 26, WIN.y - 26, WIN.w + 52, WIN.h + 52, WIN.r + 20); frame.holes.push(rounded(new THREE.Path(), WIN.x, WIN.y, WIN.w, WIN.h, WIN.r));
  const f = new THREE.Mesh(new THREE.ExtrudeGeometry(frame, { depth: .08, bevelEnabled: true, bevelSize: .01, bevelThickness: .01, curveSegments: 12 }), mat(0x6a5a48, { roughness: .5 }));
  f.position.z = -(D + .02); f.castShadow = f.receiveShadow = true; scene.add(f);
  // the curtain tied back at the left: folds as a ridged sheet, a brass tie
  const g = new THREE.PlaneGeometry(1, 1, 24, 16), pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i), v = 1 - uv.getY(i), pinch = v < .5 ? 1 - v * .9 : .55 + (v - .5) * .9;
    const x = lerp(mx(160), mx(400), u * pinch + (1 - pinch) * .55) - (v > .5 ? (v - .5) * .3 : 0), y = my(v * 1000);
    pos.setXYZ(i, x, y, -(D - .1 - .03 * Math.sin(u * TAU * 3)));
  }
  g.computeVertexNormals();
  const curtain = new THREE.Mesh(g, mat(0x5a1e22, { roughness: .9, side: THREE.DoubleSide })); curtain.castShadow = true; scene.add(curtain);
  box(scene, [mx(300), my(522), D - .14], [60 / S, 22 / S, .04], mat(0xc8a050, { metalness: .8, roughness: .3 }));
  // the velvet seat's edge in the lower left, the table on the right, the lamp on the wall above it
  const seat = at(200, 900, .7);
  box(scene, [seat[0], 0, .9], [1.1, seat[1] + .05, .6], mat(0x3a2a4a, { roughness: 1 }), { rot: [0, .15, 0] });
  const table = at(1580, 840, .85);
  box(scene, [table[0], table[1] - .03, .9], [1.1, .04, .5], mat(0x6a4a32, { roughness: .45 }));
  box(scene, [table[0], table[1] - .08, .68], [1.1, .05, .02], mat(0x3a2818, { roughness: .6 }));
  cyl(scene, [mx(1770), my(260), D - .05], { r: .012, h: 120 / S, seg: 8 }, mat(0xc8a050, { metalness: .8, roughness: .3 }));
  const shade = new THREE.Mesh(new THREE.SphereGeometry(50 / S, 20, 10, 0, TAU, 0, Math.PI / 2), mat(0xc8a050, { metalness: .7, roughness: .3, side: THREE.DoubleSide }));
  shade.scale.y = .5; scene.add(stage.at(shade, mx(1770), my(140) - 20 / S, D - .08));
  box(scene, [mx(1770), my(150), D - .08], [.04, .02, .04], new THREE.MeshBasicMaterial({ color: 0xffe0b0 }), { cast: false });
  stage.spot(scene, [mx(1770), my(160), D - .12], [table[0], table[1], .9], { color: 0xffc888, intensity: 3, angle: .9, penumbra: .8, decay: 2 });
  // the cup and saucer on the table
  const [cx, cy, cz] = at(...CUP);
  cyl(scene, [cx, table[1], cz], { r: .07, h: .008, seg: 24 }, mat(0xe8e2d8, { roughness: .3 }));
  cyl(scene, [cx, table[1] + .008, cz], { r: .035, rTop: .042, h: .07, seg: 24 }, mat(0xece6dc, { roughness: .3 }));
  cyl(scene, [cx, table[1] + .072, cz], { r: .04, h: .002, seg: 24 }, mat(0x7a4a24, { roughness: .1 }), { cast: false });
  return { surface: stage.toScreen(stage.camera(VIEW), [cx, table[1] + .074, cz]) };
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(6011);
  // the static sky and sea, and the layers that slide past outside
  const outside = make(W, H), oc = outside.getContext('2d');
  const sky = oc.createLinearGradient(0, WIN.y, 0, SEA); sky.addColorStop(0, '#0a1226'); sky.addColorStop(1, '#22304a');
  oc.fillStyle = sky; oc.fillRect(0, 0, W, SEA);
  paint.starfield(oc, rnd, 200, SEA - 40);
  const moon = [1240, 250];
  glow(oc, moon[0], moon[1], 220, 220, '210,220,240', .2); oc.fillStyle = '#eef2f6'; oc.beginPath(); oc.arc(moon[0], moon[1], 26, 0, TAU); oc.fill();
  const sea = oc.createLinearGradient(0, SEA, 0, H); sea.addColorStop(0, '#1e2a3e'); sea.addColorStop(1, '#0a1018');
  oc.fillStyle = sea; oc.fillRect(0, SEA, W, H);
  const far = strip(make, 2400, 120, (c, w, h) => {
    c.fillStyle = '#0e141e'; c.beginPath(); c.moveTo(0, h);
    const per = x => Math.sin(TAU * x / w * 3 + 1) * .5 + Math.sin(TAU * x / w * 7 + 2) * .3 + Math.sin(TAU * x / w * 17) * .12;
    for (let x = 0; x <= w; x += 10) c.lineTo(x, h - 30 - 50 * Math.max(0, per(x) + .2));
    c.lineTo(w, h); c.fill();
    for (let i = 0; i < 18; i++) { const x = (300 + i * 37 + (i % 3) * 11) % w; glow(c, x, h - 14 - (i % 4) * 4, 3, 3, '255,200,130', .9); }
  });
  const near = strip(make, 1900, 260, (c, w, h) => {
    c.fillStyle = '#080a0e'; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 6) c.lineTo(x, 130 + 22 * Math.sin(TAU * x / w * 5) + 12 * Math.sin(TAU * x / w * 13 + 1) + 6 * Math.sin(TAU * x / w * 41 + 2)); c.lineTo(w, h); c.fill();
    for (let i = 0; i < 26; i++) { const x = (i + .5) * w / 26, y = 110 + (i % 5) * 10; c.fillStyle = '#12151c'; c.beginPath(); c.ellipse(x, y + 40, 30 + (i % 4) * 14, 16 + (i % 3) * 6, 0, Math.PI, TAU); c.fill(); c.strokeStyle = 'rgba(170,190,220,.25)'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y + 40, 30 + (i % 4) * 14, 16 + (i % 3) * 6, 0, Math.PI * 1.2, Math.PI * 1.6); c.stroke(); }
    c.strokeStyle = '#06070a'; c.lineWidth = 2; for (let x = 0; x < w; x += 38) { c.beginPath(); c.moveTo(x, 70); c.lineTo(x, 130); c.stroke(); } c.beginPath(); c.moveTo(0, 82); c.lineTo(w, 82); c.moveTo(0, 104); c.lineTo(w, 104); c.stroke();
  });
  const poles = strip(make, 1700, WIN.h + 200, (c, w, h) => {
    c.strokeStyle = '#030406'; c.lineWidth = 16; c.beginPath(); c.moveTo(300, 0); c.lineTo(300, h); c.stroke();
    c.lineWidth = 8; c.beginPath(); c.moveTo(240, 70); c.lineTo(360, 70); c.stroke();
    c.lineWidth = 2; c.beginPath(); c.moveTo(0, 80); c.quadraticCurveTo(w / 2, 150, w, 80); c.moveTo(0, 100); c.quadraticCurveTo(w / 2, 170, w, 100); c.stroke();
  });
  // the carriage interior over everything, the window open through it
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0x8a8ab0, 0x2a1c1e, .9));
  const moonLight = new THREE.DirectionalLight(0xb8c8ff, .5); moonLight.position.set(1, 2, 6); scene.add(moonLight);
  const c = carriage(scene, make, rnd);
  const inside = stage.render(make, scene, stage.camera(VIEW), { exposure: 1.2, environment: [[0xffc888, [mx(1770), my(160), D - .5], 1.5], [0x30406a, [0, 1.3, 5], 1]] });
  stage.dispose(scene);
  const surface = c.surface;
  const moonPath = Array.from({ length: 70 }, () => ({ y: lerp(SEA + 4, WIN.y + WIN.h, rnd() ** 1.4), dx: (rnd() - .5), lag: rnd() * TAU }));

  return (target, input) => {
    const phase = input - Math.floor(input);
    const sway = Math.sin(TAU * phase * 6) * 1.5;
    target.drawImage(outside, 0, 0);
    // the moon's path on the swell: short bright dashes that shimmer
    for (const m of moonPath) { const w = lerp(6, 70, (m.y - SEA) / (H - SEA)); glow(target, moon[0] + m.dx * w * 2.4, m.y, w * (.5 + .5 * Math.sin(TAU * phase * 3 + m.lag)), 2 + (m.y - SEA) * .01, '220,230,246', .3); }
    // sliding layers: far coast 1 period per loop, near shore 6 periods, poles 9 periods
    const slide = (img, periods, y) => { const off = (phase * periods % 1) * img.width; for (let x = -off; x < W; x += img.width) target.drawImage(img, x, y); };
    slide(far, 1, SEA - 110);
    slide(near, 6, WIN.y + WIN.h - 200 + sway);
    slide(poles, 9, WIN.y - 60 + sway);
    glow(target, 1640, 300, 160, 120, '255,200,140', .08);
    target.drawImage(inside, 0, sway * .4);
    // the tea trembling with the rails, and its steam
    const [sx, sy] = surface, y = sy + sway * .4;
    for (let r = 1; r < 3; r++) { target.strokeStyle = `rgba(255,220,180,${.3 * Math.abs(Math.sin(TAU * phase * 6 + r))})`; target.lineWidth = 1; target.beginPath(); target.ellipse(sx, y, 12 * r, 3 * r, 0, 0, TAU); target.stroke(); }
    for (let i = 0; i < 6; i++) { const t = (phase * 2 + i / 6) % 1, a = .14 * (1 - t) * Math.min(1, t * 10); if (a < .002) continue; glow(target, sx + Math.sin(t * 6 + i) * 10 * t - t * 30, y - 20 - t * 160, 10 + t * 30, 8 + t * 20, '240,236,230', a); }
  };
}

module.exports = {
  title: '달빛 해안을 지나는 야간열차',
  slug: 'moonlit-coastal-train',
  sound: 'train',
  createScene,
};

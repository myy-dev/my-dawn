'use strict';

// 01 · 빗방울 너머의 새벽
// Close up against a tall window at the blue hour, rain on the glass. The city beyond is out of focus:
// tower blocks as soft dark shapes, their lit windows and the street lamps below swollen into round bokeh
// discs of amber and teal. On the glass itself, sharp and near, hundreds of raindrops cling; each one is a
// tiny lens holding an upside-down spark of the city light behind it. Some gather and run down in
// wandering trails that leave a clear track behind them. On the sill inside: a mug with steam, a small
// potted fern, a folded letter, a desk lamp's warm spill from the left.
// The room side is 3D, seen square on so its pixels map to metres at the glass: the frame and mullion, the
// deep sill, the mug and saucer, the potted fern, the letter and pencil, lit by the desk lamp from the left.
// The defocused city, the drops on the glass, the running drops and the steam are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow, shade, noise } = paint;
const { THREE, box, cyl, mat, painted } = stage;

const D = .8, FOCAL = 1100, S = FOCAL / D, YC = 1.2, CY = 540;          // the glass's plane; px per metre there
const VIEW = { x: 0, y: YC, z: 0, yaw: 0, pitch: 0, focal: FOCAL, cx: 960, cy: CY };
const mx = px => (px - 960) / S, my = py => YC - (py - CY) / S;
const at = (px, py, z) => { const s = FOCAL / z; return [(px - 960) / s, YC - (py - CY) / s, z]; };
const SILL = 900, FRAME = { x0: 60, x1: 1860, y0: 0, y1: SILL - 20 };

// The city, defocused: drawn as large soft shapes and bokeh discs.
function city(ctx, rnd) {
  const sky = ctx.createLinearGradient(0, 0, 0, SILL); sky.addColorStop(0, '#0e1a34'); sky.addColorStop(.6, '#2a3c5e'); sky.addColorStop(1, '#4a5470');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.filter = 'blur(14px)';
  for (let i = 0; i < 18; i++) { const x = rnd() * W, w = 80 + rnd() * 220, h = 200 + rnd() * 520; ctx.fillStyle = shade([18, 26, 44], (rnd() - .5) * 14); ctx.fillRect(x - w / 2, SILL - h, w, h); }
  ctx.restore();
  const lights = [];
  for (let i = 0; i < 90; i++) {
    const x = rnd() * W, y = 200 + rnd() ** .7 * (SILL - 220), r = 10 + rnd() * 34, warm = rnd() < .7;
    const col = warm ? [255, 180 + rnd() * 40, 100] : [120, 220, 230];
    const g = ctx.createRadialGradient(x, y, r * .2, x, y, r);
    g.addColorStop(0, `rgba(${col.map(Math.round)},${.35 + rnd() * .2})`); g.addColorStop(.85, `rgba(${col.map(Math.round)},.18)`); g.addColorStop(1, `rgba(${col.map(Math.round)},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    lights.push([x, y, col]);
  }
  return lights;
}

// The room side: the frame and mullion, the deep sill, and what stands on it.
function room(scene, make, rnd) {
  const frame = mat(0x2a2220, { roughness: .6 });
  box(scene, [mx(FRAME.x0 / 2) - .02, my(H), D - .03], [FRAME.x0 / S + .05, H / S + .3, .1], frame);
  box(scene, [mx((FRAME.x1 + W) / 2) + .02, my(H), D - .03], [(W - FRAME.x1) / S + .05, H / S + .3, .1], frame);
  box(scene, [mx(960), my(FRAME.y1), D - .02], [40 / S, FRAME.y1 / S + .2, .05], frame);
  const wood = painted(make, 256, 64, (c, w, h) => { for (let y = 0; y < h; y += 16) { const v = 120 + (rnd() - .5) * 20; c.fillStyle = `rgb(${v},${v * .75},${v * .55})`; c.fillRect(0, y, w, 15); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, y + 15, w, 1); } });
  wood.wrapS = THREE.RepeatWrapping; wood.repeat.set(3, 1);
  const sillTop = my(SILL + 40);
  box(scene, [0, sillTop - .05, D - .25], [W / S + .4, .05, .55], new THREE.MeshStandardMaterial({ map: wood, roughness: .5 }));
  box(scene, [0, my(SILL + 40), D - .02], [W / S + .4, (40 + 20) / S, .03], mat(0x5a4434, { roughness: .6 }));
  box(scene, [0, sillTop - .6, D - .54], [W / S + .4, .55, .02], mat(0x2a1e16, { roughness: .8 }));
  // the mug and saucer
  const china = mat(0xe8e0d4, { roughness: .3 }), [ux, , uz] = at(1280, SILL + 40, D - .12);
  cyl(scene, [ux, sillTop, uz], { r: .08, h: .008, seg: 28 }, mat(0xd8d0c4, { roughness: .3 }));
  cyl(scene, [ux, sillTop + .008, uz], { r: .045, rTop: .05, h: .1, seg: 28 }, china);
  cyl(scene, [ux, sillTop + .1, uz], { r: .047, h: .002, seg: 28 }, mat(0x3a2418, { roughness: .1 }), { cast: false });
  const handle = new THREE.Mesh(new THREE.TorusGeometry(.025, .007, 8, 20, Math.PI * 1.2), china); handle.rotation.z = -Math.PI * .6; handle.position.set(ux + .055, sillTop + .06, -uz); handle.castShadow = true; scene.add(handle);
  // the fern in its clay pot: fronds of small leaflets arching out
  const [px, , pz] = at(420, SILL + 40, D - .12);
  cyl(scene, [px, sillTop, pz], { r: .045, rTop: .06, h: .08, seg: 20 }, mat(0xa8603a, { roughness: .9 }));
  cyl(scene, [px, sillTop + .07, pz], { r: .065, h: .015, seg: 20 }, mat(0xb8704a, { roughness: .9 }));
  const leaves = [];
  for (let f = 0; f < 16; f++) {
    const a = (f / 15 - .5) * 2.6, len = .1 + rnd() * .1, tilt = Math.abs(a) > .8 ? -.4 : .25;
    for (let l = 2; l < 14; l++) { const t = l / 14, r = t * len, y = sillTop + .085 + Math.sin(t * Math.PI * .8) * len * (.6 + tilt), sz = .012 * (1 - t * .7); for (const sd of [-1, 1]) leaves.push([px + Math.sin(a) * r + sd * sz * Math.cos(a), y, pz - Math.cos(a) * r * .5 + sd * sz * Math.sin(a), sz, a]); }
  }
  const lm = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), mat(0xffffff, { roughness: .7 }), leaves.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  leaves.forEach(([x, y, z, sz, a], i) => { m.compose(p.set(x, y, -z), q.setFromEuler(e.set(0, a, 0)), s.set(sz * .7, sz * .25, sz * 1.4)); lm.setMatrixAt(i, m); lm.setColorAt(i, c.setHSL(.32, .3, .22 + (rnd() - .5) * .06)); });
  lm.castShadow = true; scene.add(lm);
  // the folded letter and a pencil
  const [lx, , lz] = at(900, SILL + 40, D - .16);
  box(scene, [lx, sillTop, lz], [.14, .003, .05], new THREE.MeshStandardMaterial({ map: painted(make, 128, 48, (cx, w, h) => { cx.fillStyle = '#e8e0d0'; cx.fillRect(0, 0, w, h); cx.fillStyle = 'rgba(80,70,60,.3)'; for (let l = 0; l < 4; l++) cx.fillRect(8, 10 + l * 8, w - 16, 1.5); }), roughness: .9 }), { rot: [0, .08, 0] });
  const [cx2, , cz2] = at(1130, SILL + 40, D - .2);
  cyl(scene, [cx2, sillTop + .004, cz2], { r: .004, h: .09, seg: 6 }, mat(0xc89a3a, { roughness: .6 }), { rot: [Math.PI / 2, .14, 0] });
  // the desk lamp's warm spill from off to the left
  stage.spot(scene, [-.9, YC + .4, D - .6], [-.1, sillTop, D - .3], { color: 0xffc888, intensity: 4, angle: .9, penumbra: .9, decay: 2 });
  return at(1280, SILL - 60, D - .12);
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(1011);
  const back = make(W, H), bc = back.getContext('2d');
  const lights = city(bc, rnd);
  // the glass: a faint fog over the city, heavier at the bottom where the room is warm
  const fog = bc.createLinearGradient(0, 0, 0, SILL); fog.addColorStop(0, 'rgba(160,180,200,.04)'); fog.addColorStop(1, 'rgba(180,190,200,.18)'); bc.fillStyle = fog; bc.fillRect(0, 0, W, SILL);
  // static drops: each a little lens — dark rim, a bright inverted spark of the light behind, a highlight
  const drops = [];
  for (let i = 0; i < 520; i++) drops.push({ x: FRAME.x0 + rnd() * (FRAME.x1 - FRAME.x0), y: rnd() * (SILL - 40), r: 2 + rnd() ** 3 * 12 });
  const drawDrop = (ctx, x, y, r) => {
    const near = lights.reduce((b, l) => (Math.hypot(l[0] - x, l[1] - y) < Math.hypot(b[0] - x, b[1] - y) ? l : b), lights[0]);
    ctx.fillStyle = 'rgba(10,16,30,.45)'; ctx.beginPath(); ctx.ellipse(x, y, r, r * 1.08, 0, 0, TAU); ctx.fill();
    const g = ctx.createRadialGradient(x, y + r * .3, 0, x, y, r); g.addColorStop(0, `rgba(${near[2].map(Math.round)},.8)`); g.addColorStop(.6, 'rgba(70,90,120,.35)'); g.addColorStop(1, 'rgba(160,190,220,.5)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, r * .86, r * .94, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(x - r * .35, y - r * .4, Math.max(.6, r * .18), 0, TAU); ctx.fill();
  };
  for (const d of drops) drawDrop(bc, d.x, d.y, d.r);
  // the room, under the lamp
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0x8a9ac0, 0x2a1e16, .9));
  const cool = new THREE.DirectionalLight(0x9ab0d8, .6); cool.position.set(0, 3, 6); scene.add(cool);   // the blue hour through the glass
  const steamAt = room(scene, make, rnd);
  const cam = stage.camera(VIEW);
  const inside = stage.render(make, scene, cam, { exposure: 1.2, environment: [[0xffc888, [-1.2, 1.6, .3], 1.5], [0x5a6a90, [0, 1.5, 4], 1]] });
  stage.dispose(scene);
  const plate = make(W, H), ctx = plate.getContext('2d');
  ctx.drawImage(back, 0, 0); ctx.drawImage(inside, 0, 0);
  const steam = stage.toScreen(cam, steamAt);
  // running drops: each runs down a wandering path, a set number of times per loop, leaving a clear trail
  const runners = Array.from({ length: 22 }, () => ({ x: FRAME.x0 + 40 + rnd() * (FRAME.x1 - FRAME.x0 - 80), seed: rnd() * 10, r: 4 + rnd() * 5, turns: 1 + Math.floor(rnd() * 2), lag: rnd() }));
  const pathX = (rn, y) => rn.x + 18 * Math.sin(y / 60 + rn.seed) + 10 * noise(y / 40, rn.seed, 3);

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    target.save(); target.beginPath(); target.rect(FRAME.x0, 0, FRAME.x1 - FRAME.x0, FRAME.y1); target.rect(980, 0, -40, FRAME.y1); target.clip('evenodd');
    for (const rn of runners) {
      const t = (phase * rn.turns + rn.lag) % 1, yHead = lerp(-60, FRAME.y1 + 60, t);
      target.strokeStyle = 'rgba(150,180,210,.22)'; target.lineWidth = rn.r * .6; target.lineCap = 'round'; target.beginPath();
      for (let y = Math.max(-60, yHead - 260); y <= yHead; y += 10) { const x = pathX(rn, y); y === Math.max(-60, yHead - 260) ? target.moveTo(x, y) : target.lineTo(x, y); }
      target.stroke();
      drawDrop(target, pathX(rn, yHead), yHead, rn.r);
    }
    target.restore();
    // steam from the mug
    for (let i = 0; i < 8; i++) { const t = (phase * 2 + i / 8) % 1, a = .16 * (1 - t) * Math.min(1, t * 10); if (a < .002) continue; glow(target, steam[0] + Math.sin(t * 6 + i) * 24 * t, steam[1] - t * 260, 16 + t * 40, 12 + t * 30, '240,236,230', a); }
  };
}

module.exports = {
  title: '빗방울 너머의 새벽',
  slug: 'rain-on-the-window',
  sound: 'rain-room',
  createScene,
};

'use strict';

// 78 · 고가 철길 아래 비 내리는 길
// A street running beside a brick railway viaduct on a rainy night. The viaduct marches away on the right in
// a long row of round arches, each bay a different life: one bricked up with a small door, one a garage
// with a rolled shutter, one a tiny repair shop with a lit window, one open with stacked crates. Rain falls
// hard in the street and streams off the viaduct's edge in thin curtains. Wet cobbles throw back the lamps.
// Once a loop, a late train crosses above, its lit windows sliding along the parapet and flickering on the
// wet street, and then it's gone.
// The viaduct with its arches and their bays, the terrace opposite, the lamps and the wet street are 3D.
// The train crossing above, the water off the edge, the reflections and the rain are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow, pathOf } = paint;
const { THREE, box, cyl, mat, painted } = stage;

const VIEW = { x: -2, y: 1.6, z: 0, yaw: .3, pitch: -.04, focal: 950, cx: 960, cy: 560 };
const FACE = 3, TOP = 7.2, BAY = 6, PIER = 1.2, SPRING = 3.2, RISE = 2.4, START = 4, BAYS = 10;
const KINDS = ['bricked', 'shop', 'garage', 'open', 'bricked', 'garage', 'open', 'shop', 'garage', 'open'];

function fill(ctx, points, style) { pathOf(ctx, points); ctx.fillStyle = style; ctx.fill(); }
const bricks = (make, rnd, base, rows = 32) => painted(make, 256, 256, (c, w, h) => { c.fillStyle = '#2c2422'; c.fillRect(0, 0, w, h); const rh = h / rows; for (let r = 0; r < rows; r++) for (let x = (r % 2) * -10; x < w; x += 20 + rnd() * 3) { c.fillStyle = `rgb(${base[0] + (rnd() - .5) * 30},${base[1] + (rnd() - .5) * 20},${base[2] + (rnd() - .5) * 16})`; c.fillRect(x + 1, r * rh + 1, 18, rh - 2); } });

// The arch of bay i in the face's own (along-the-street, up) coordinates.
function archPath(i) {
  const z0 = START + i * BAY + PIER, z1 = START + (i + 1) * BAY, mid = (z0 + z1) / 2, half = (z1 - z0) / 2, p = new THREE.Path();
  p.moveTo(z0, 0); p.lineTo(z0, SPRING);
  for (let a = 0; a <= 16; a++) { const t = Math.PI * (1 - a / 16); p.lineTo(mid + Math.cos(t) * half, SPRING + Math.sin(t) * RISE * Math.min(1, half / RISE)); }
  p.lineTo(z1, 0); p.closePath();
  return p;
}

function viaduct(scene, make, rnd) {
  const tex = bricks(make, rnd, [92, 52, 40]); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(14, 2);
  const shape = new THREE.Shape([new THREE.Vector2(2, 0), new THREE.Vector2(70, 0), new THREE.Vector2(70, TOP), new THREE.Vector2(2, TOP)]);
  for (let i = 0; i < BAYS; i++) shape.holes.push(archPath(i));
  const face = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: .4, bevelEnabled: false }), new THREE.MeshStandardMaterial({ map: tex, roughness: .9 }));
  face.rotation.y = Math.PI / 2; face.position.x = FACE + .4; face.castShadow = face.receiveShadow = true; scene.add(face);
  box(scene, [FACE + 2, TOP, 36], [4.4, .8, 68], mat(0x3a2a24, { roughness: .9 }));
  cyl(scene, [FACE, TOP + 1.7, 2], { r: .03, h: 68, seg: 6 }, mat(0x141418, { metalness: .6 }), { rot: [Math.PI / 2, 0, 0] });
  for (let z = 2; z < 70; z += 1.2) cyl(scene, [FACE, TOP + .8, z], { r: .015, h: .9, seg: 4 }, mat(0x141418, { metalness: .6 }), { cast: false });
  // what fills each bay, set back in the arch
  const shops = [], inner = bricks(make, rnd, [80, 50, 42], 18);
  for (let i = 0; i < BAYS; i++) {
    const z0 = START + i * BAY + PIER, z1 = START + (i + 1) * BAY, mid = (z0 + z1) / 2, kind = KINDS[i], x = FACE + .45;
    const back = new THREE.Shape(); back.moveTo(z0, 0); archPath(i).getPoints(40).slice(1).forEach(p => back.lineTo(p.x, p.y));
    const wallMat = kind === 'bricked' ? new THREE.MeshStandardMaterial({ map: inner, roughness: .9 }) : kind === 'garage' ? new THREE.MeshStandardMaterial({ map: painted(make, 32, 128, (c, w, h) => { for (let r = 0; r < 40; r++) { c.fillStyle = r % 2 ? '#2e3034' : '#44474c'; c.fillRect(0, r * h / 40, w, h / 40); } }), metalness: .4, roughness: .45 }) : mat(kind === 'open' ? 0x0c0c10 : 0x2a2420, { roughness: .9 });
    wallMat.side = THREE.DoubleSide;                                       // it faces into the arch, toward us
    const wall = new THREE.Mesh(new THREE.ShapeGeometry(back), wallMat); wall.rotation.y = Math.PI / 2; wall.position.x = x + (kind === 'open' ? 3 : 0); wall.receiveShadow = true; scene.add(wall);
    if (kind === 'bricked') box(scene, [x - .02, 0, z0 + 2.05], [.05, 1.9, .9], mat(0x2a3a3a, { roughness: .6 }));
    if (kind === 'open') { for (let s = 0; s < 4; s++) box(scene, [FACE + 2, s * .4, z0 + 1.4], [.8, .38, .8], mat(new THREE.Color().setHSL(.08, .4, .22 + s * .02), { roughness: .9 }), { rot: [0, s * .1, 0] }); stage.lamp(scene, [FACE + 1.5, 2, mid], { color: 0x8a7a6a, intensity: .4, distance: 4 }); }
    if (kind === 'shop') {
      box(scene, [x - .02, 1, z0 + 1.8], [.04, 1.6, 2.4], new THREE.MeshBasicMaterial({ color: 0xf0b468 }), { cast: false });
      box(scene, [x - .05, 1, z0 + 1.8], [.03, 1.6, .06], mat(0x2a2420));
      for (let t = 0; t < 5; t++) box(scene, [x - .04, 1.3, z0 + .8 + t * .45], [.02, .35, .1], mat(0x281e14), { cast: false });
      stage.lamp(scene, [x - .8, 1.8, z0 + 1.8], { color: 0xffb468, intensity: 6, distance: 8, decay: 1.6 });
      shops.push([x, 1.8, z0 + 1.8]);
    }
  }
  return shops;
}

// The low terrace across the street, set back and mostly dark, a few windows lit.
function terrace(scene, rnd) {
  const lit = [];
  for (let i = 0; i < 8; i++) {
    const z0 = 4 + i * 7, h = 6 + (i % 3) * .6;
    box(scene, [-9, 0, z0 + 3.4], [6, h, 6.8], mat(new THREE.Color().setRGB(.16, .15, .17).offsetHSL(0, 0, (rnd() - .5) * .03 - i * .005), { roughness: 1 }));
    for (const u of [.2, .6]) for (const v of [.2, .55]) {
      const on = rnd() < .15, y = h * (1 - v - .2);
      box(scene, [-5.99, y, z0 + (u + .1) * 6.8], [.02, h * .2, 1.36], on ? new THREE.MeshBasicMaterial({ color: 0xd89a58 }) : mat(0x12141c, { roughness: .2 }), { cast: false });
      if (on) lit.push([-5.99, y + h * .1, z0 + (u + .1) * 6.8]);
    }
  }
  return lit;
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(78011);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x1a1a24, .02);
  scene.add(new THREE.HemisphereLight(0x4a5068, 0x141418, 1.5));
  const spill = new THREE.DirectionalLight(0xd8a070, .9); spill.position.set(-12, 5, -6); spill.target.position.set(FACE, 2, 14); scene.add(spill, spill.target);   // the lamps' glow on the viaduct
  const cobbles = painted(make, 64, 64, (c, w, h) => { c.fillStyle = '#26262c'; c.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let x = (r % 2) * 4; x < w; x += 8) { c.fillStyle = `rgba(${rnd() < .5 ? '10,10,14' : '70,70,80'},.6)`; c.beginPath(); c.ellipse(x + 4, r * 8 + 4, 3.4, 3, 0, 0, TAU); c.fill(); } });
  cobbles.wrapS = cobbles.wrapT = THREE.RepeatWrapping; cobbles.repeat.set(9, 70);
  box(scene, [(FACE - 6) / 2, -.05, 35], [FACE + 6, .05, 70], new THREE.MeshStandardMaterial({ map: cobbles, roughness: .18, metalness: .2 }));
  const shops = viaduct(scene, make, rnd), windows = terrace(scene, rnd);
  const lamps = [];
  for (const z of [8, 22, 40]) {
    cyl(scene, [-5, 0, z], { r: .07, h: 5, seg: 8 }, mat(0x141418, { metalness: .5 }));
    box(scene, [-4.7, 4.95, z], [.7, .08, .1], mat(0x141418));
    box(scene, [-4.4, 4.8, z], [.3, .15, .3], new THREE.MeshBasicMaterial({ color: 0xffc888 }), { cast: false });
    stage.spot(scene, [-4.4, 4.75, z], [-3, 0, z + 1], { color: 0xffa850, intensity: 140, angle: 1, penumbra: .7, decay: 2 }).shadow.mapSize.set(1024, 1024);
    lamps.push([-4.4, 4.8, z]);
  }
  for (const w of windows) stage.lamp(scene, [w[0] + .8, w[1], w[2]], { color: 0xffa860, intensity: 1.5, distance: 5 });
  const cam = stage.camera(VIEW);
  const P = p => stage.toScreen(cam, p);
  const street = stage.render(make, scene, cam, { exposure: 1.25 });
  stage.dispose(scene);
  const horizon = P([Math.sin(VIEW.yaw) * 1e5, VIEW.y, Math.cos(VIEW.yaw) * 1e5])[1];
  const plate = make(W, H), ctx = plate.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, horizon + 40); sky.addColorStop(0, '#0c0e16'); sky.addColorStop(1, '#2a2a36');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  glow(ctx, 600, horizon, 800, 200, '160,110,80', .2);
  ctx.drawImage(street, 0, 0);
  const lit = [...lamps, ...shops].map(P);
  const refl = make(W, H), rc = refl.getContext('2d');
  const roadTop = P([0, 0, 60])[1];
  for (const [x, y] of lit) for (let i = 0; i < 16; i++) glow(rc, x, Math.max(roadTop, y + (H - y) * .4) + i * 14, 14, 16, '255,180,110', .12 * (1 - i / 16));
  const rain = paint.particles(rnd, 380, { kind: 'rain', near: .2, slant: .08, speed: 1.2 });
  const curtain = Array.from({ length: 60 }, () => ({ z: lerp(2, 50, rnd()), offset: rnd(), turns: 4 + Math.floor(rnd() * 3) }));
  const heads = lamps.map(P);

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    target.save(); target.beginPath(); target.rect(0, roadTop, W, H - roadTop); target.clip(); target.globalCompositeOperation = 'lighter';
    paint.ripple(target, refl, roadTop, phase, { bands: 3, amp: .8, speed: 3 });
    target.restore();
    // the train: a run of lit windows along the parapet, crossing in the first part of the loop
    const t = phase / .45;
    if (t < 1) {
      const head = lerp(80, -60, t);
      if (head < 70 && head + 64 > 2) { const z0 = Math.min(70, Math.max(2, head)), z1 = Math.max(2, Math.min(70, head + 64)); fill(target, [P([FACE - .3, TOP + 3.6, z0]), P([FACE - .3, TOP + 3.6, z1]), P([FACE - .3, TOP + 1.7, z1]), P([FACE - .3, TOP + 1.7, z0])], 'rgba(14,16,22,.85)'); }
      for (let c = 0; c < 4; c++) for (let w = 0; w < 8; w++) {
        const z = head + c * 16 + w * 1.8; if (z < 2 || z > 70) continue;
        const a = P([FACE - .3, TOP + 2.2, z]), b = P([FACE - .3, TOP + 3, z + 1.2]);
        target.fillStyle = 'rgba(255,230,180,.85)'; target.fillRect(a[0], b[1], Math.max(2, b[0] - a[0]), a[1] - b[1]);
        glow(target, (a[0] + b[0]) / 2, a[1], 20, 10, '255,220,160', .25);
      }
      glow(target, 1300, 900, 700, 200, '255,220,170', .06 * Math.sin(Math.PI * t) * (.6 + .4 * Math.sin(TAU * phase * 40)));
    }
    // water pouring off the viaduct edge in strings
    for (const c of curtain) { const top = P([FACE - .1, TOP, c.z]), bot = P([FACE - .1, 0, c.z]), y = lerp(top[1], bot[1], (c.offset + phase * c.turns) % 1); target.strokeStyle = 'rgba(190,200,220,.35)'; target.lineWidth = 1.2; target.beginPath(); target.moveTo(lerp(top[0], bot[0], (y - top[1]) / (bot[1] - top[1])), y); target.lineTo(lerp(top[0], bot[0], (y + 30 - top[1]) / (bot[1] - top[1])), y + 30); target.stroke(); }
    rain.draw(target, phase, '190,200,220');
    for (const l of heads) glow(target, l[0], l[1] + 4, 22, 12, '255,200,130', .8);
  };
}

module.exports = {
  title: '고가 철길 아래 비 내리는 길',
  slug: 'rain-under-the-rail-viaduct',
  sound: 'rain-street',
  createScene,
};

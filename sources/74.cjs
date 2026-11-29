'use strict';

// 74 · 옥상 빨랫줄의 흰 셔츠
// A flat concrete rooftop above a dense old neighbourhood, just before dawn. Two lines strung between a
// rusted pipe frame and the stairwell hut carry white shirts, a sheet and a few small things pegged by their
// shoulders; the wind fills and lifts them in turn. Around: a cylindrical water tank on legs, potted chili
// plants and a styrofoam box garden along the parapet, a plastic chair. Beyond the parapet the roofs fall
// away in steps to a city whose last lights are going out under a sky turning from navy to pale violet.
// The rooftop and everything on it are 3D, rendered each frame: the washing is cloth whose lower edge lifts
// and fills with the wind, its shadow moving on the deck. The city and the sky beyond the parapet are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow, shade } = paint;
const { THREE, box, cyl, mat, painted } = stage;

const VIEW = { x: 0, y: 1.7, z: 0, yaw: .12, pitch: .04, focal: 950, cx: 960, cy: 560 };
const PARAPET = 9;
const LINES = [[[-4.4, 2.1, 6.2], [4.6, 1.95, 7.4]], [[-4.4, 1.9, 6.9], [4.6, 1.75, 8.2]]];
const sagAt = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - .25 * Math.sin(Math.PI * t), lerp(a[2], b[2], t)];

function city(ctx, rnd, horizon, P) {
  const g = ctx.createLinearGradient(0, 0, 0, horizon + 60); [[0, '#1a1e3a'], [.55, '#4a4a6e'], [.85, '#a08098'], [1, '#d8a898']].forEach(([t, c]) => g.addColorStop(t, c));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  glow(ctx, 1300, horizon + 40, 900, 160, '255,200,170', .3);
  paint.starfield(ctx, rnd, 50, horizon * .4);
  for (let layer = 0; layer < 5; layer++) {
    const z = 400 - layer * 80, base = P([0, -6 - layer * 3, z])[1], tone = [lerp(120, 34, layer / 4), lerp(110, 32, layer / 4), lerp(140, 46, layer / 4)];
    for (let x = -120; x < W + 120;) {
      const w = 30 + rnd() * (40 + layer * 30), h = 20 + rnd() * (30 + layer * 30), top = base - h;
      ctx.fillStyle = shade(tone, (rnd() - .5) * 10);
      if (rnd() < .5) ctx.fillRect(x, top, w, base - top + 400);
      else { ctx.beginPath(); ctx.moveTo(x, base + 400); ctx.lineTo(x, top + 10); ctx.lineTo(x + w / 2, top - 6); ctx.lineTo(x + w, top + 10); ctx.lineTo(x + w, base + 400); ctx.fill(); }
      if (layer > 1) for (let i = 0; i < 3; i++) if (rnd() < .2) { ctx.fillStyle = '#e8b070'; ctx.fillRect(x + rnd() * (w - 6), top + 14 + rnd() * h, 3 + layer, 3 + layer); }
      if (layer > 2 && rnd() < .25) { ctx.fillStyle = shade(tone, -6); ctx.fillRect(x + w * .3, top - 26, w * .3, 26); }
      x += w + rnd() * 6;
    }
  }
}

function rooftop(scene, make, rnd) {
  const concrete = painted(make, 256, 256, (c, w, h) => { c.fillStyle = '#5a5a60'; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) glow(c, rnd() * w, rnd() * h, 10 + rnd() * 40, 4 + rnd() * 14, rnd() < .6 ? '20,20,24' : '160,160,160', .1 + rnd() * .1); for (let i = 0; i < 14; i++) { c.strokeStyle = 'rgba(20,20,24,.5)'; c.lineWidth = 1; c.beginPath(); let x = rnd() * w, y = rnd() * h; c.moveTo(x, y); for (let s = 0; s < 5; s++) { x += (rnd() - .5) * 30; y += (rnd() - .5) * 30; c.lineTo(x, y); } c.stroke(); } });
  concrete.wrapS = concrete.wrapT = THREE.RepeatWrapping; concrete.repeat.set(3, 2);
  box(scene, [1, -.05, 5], [16, .05, 9], new THREE.MeshStandardMaterial({ map: concrete, roughness: .95 }));
  box(scene, [1, 0, PARAPET + .1], [16, 1, .2], mat(0x7a7a7c, { roughness: 1 }));
  box(scene, [1, 1, PARAPET + .1], [16.1, .06, .3], mat(0x9a9a98, { roughness: 1 }));
  // styrofoam boxes with greens and chilies along the parapet
  const leaves = [];
  for (let i = 0; i < 9; i++) {
    const x = -5.5 + i * 1.3 + (rnd() - .5) * .3;
    box(scene, [x, 0, PARAPET - .4], [.64, .3, .4], mat(0xd8d8d4, { roughness: .9 }));
    for (let l = 0; l < 24; l++) leaves.push([x + (rnd() - .5) * .55, .32 + rnd() * .3, PARAPET - .4 + (rnd() - .5) * .3, .05, new THREE.Color().setHSL(.28, .4, .22 + rnd() * .1)]);
    if (i % 3 === 1) for (let c = 0; c < 5; c++) leaves.push([x + (rnd() - .5) * .4, .35 + rnd() * .2, PARAPET - .5, .025, new THREE.Color(0xc8302a)]);
  }
  const lm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), mat(0xffffff, { roughness: .7 }), leaves.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  leaves.forEach(([x, y, z, r, c], i) => { m.compose(p.set(x, y, -z), q.setFromAxisAngle(new THREE.Vector3(rnd(), rnd(), rnd()).normalize(), rnd() * 3), s.set(r, r * .5, r * 1.3)); lm.setMatrixAt(i, m); lm.setColorAt(i, c); });
  lm.castShadow = true; scene.add(lm);
  // the blue water tank on its legs at the right
  for (const [dx, dz] of [[-.5, -.4], [.5, -.4], [-.5, .4], [.5, .4]]) box(scene, [6 + dx, 0, 6.5 + dz], [.08, 1, .08], mat(0x3a3230, { roughness: .7 }));
  cyl(scene, [6, 1, 6.5], { r: .8, h: 1.4, seg: 32 }, mat(0x4a6a8a, { roughness: .5, metalness: .2 }));
  for (let r = 1; r < 4; r++) cyl(scene, [6, 1 + r * .35, 6.5], { r: .81, h: .02, seg: 32 }, mat(0x2a4058), { cast: false });
  // the stairwell hut, its door ajar with a light inside
  box(scene, [-5.6, 0, 4.4], [2.4, 2.4, 2.8], mat(0x6e6c68, { roughness: 1 }));
  box(scene, [-5.6, 2.4, 4.4], [2.6, .1, 3], mat(0x7a7a7a, { roughness: 1 }));
  box(scene, [-4.39, 0, 4], [.02, 2, .8], new THREE.MeshBasicMaterial({ color: 0xe8b878 }), { cast: false });
  box(scene, [-4.1, 0, 3.6], [.04, 2, .8], mat(0x3a4a5a, { roughness: .6 }), { rot: [0, .9, 0] });
  stage.lamp(scene, [-4.1, 1.2, 4], { color: 0xffbe78, intensity: 2.5, distance: 5, decay: 1.6 });
  // a plastic chair
  const chair = mat(0x7e8888, { roughness: .5 });
  box(scene, [1.8, .42, 3.4], [.5, .04, .45], chair);
  box(scene, [1.8, .44, 3.62], [.46, .46, .04], chair, { rot: [-.15, 0, 0] });
  for (const [dx, dz] of [[-.22, -.2], [.22, -.2], [-.22, .2], [.22, .2]]) cyl(scene, [1.8 + dx, 0, 3.4 + dz], { r: .02, h: .43, seg: 6 }, chair);
  // the rusted pipe frame at the far end of the lines
  cyl(scene, [4.6, 0, 7.6], { r: .04, h: 2.2, seg: 8 }, mat(0x5a3a2a, { roughness: .7, metalness: .3 }));
  for (const [a, b] of LINES) { const curve = new THREE.CatmullRomCurve3(Array.from({ length: 21 }, (_, i) => { const [x, y, z] = sagAt(a, b, i / 20); return new THREE.Vector3(x, y, -z); })); scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, .006, 4), mat(0x2a2a2e))); }
}

// The washing: each item a cloth pegged at its top along the line; its shape is set each frame.
function washing(scene, rnd) {
  const items = [];
  LINES.forEach(([a, b], li) => {
    for (let t = .06; t < .94;) {
      const kind = rnd() < .55 ? 'shirt' : rnd() < .5 ? 'sheet' : 'small', w = kind === 'sheet' ? .14 : kind === 'shirt' ? .08 : .04;
      const tone = kind === 'small' ? [0xc87878, 0x7896c8, 0xe6dcb4][Math.floor(rnd() * 3)] : 0xecece6;
      const geo = new THREE.PlaneGeometry(1, 1, 6, 8), cloth = new THREE.Mesh(geo, mat(tone, { roughness: .9, side: THREE.DoubleSide }));
      cloth.castShadow = cloth.receiveShadow = true; scene.add(cloth);
      items.push({ li, t0: t, t1: Math.min(.95, t + w), kind, lag: rnd() * TAU, len: kind === 'sheet' ? 1.3 : kind === 'shirt' ? .75 : .3, geo });
      t += w + .02 + rnd() * .04;
    }
  });
  return items;
}

// Hang each cloth for this moment: the wind's wave travels along the lines, lifting and filling each in turn.
function blow(items, phase) {
  for (const it of items) {
    const [a, b] = LINES[it.li], mid = (it.t0 + it.t1) / 2;
    const gust = .5 + .5 * Math.sin(TAU * (phase * 2 - mid * 1.5) + it.lag * .3);
    const lift = gust * (it.kind === 'sheet' ? .5 : .35), flutter = Math.sin(TAU * phase * 8 + it.lag) * .04 * gust;
    const pos = it.geo.attributes.position, uv = it.geo.attributes.uv;        // the cloth's own grid: never the moved positions
    for (let i = 0; i < pos.count; i++) {
      const u = uv.getX(i), v = 1 - uv.getY(i), top = sagAt(a, b, lerp(it.t0, it.t1, u));
      const sleeve = it.kind === 'shirt' ? .12 * Math.max(0, .3 - v) * (u < .5 ? -1 : 1) : 0;
      const bulge = Math.sin(Math.PI * u) * Math.sin(Math.PI * v) * .12 * gust;
      pos.setXYZ(i, top[0] + lift * .6 * v + sleeve, top[1] - it.len * v * Math.cos(lift * v) + flutter * v * v, -(top[2] + (lift * .5 + bulge) * v + flutter * v));
    }
    pos.needsUpdate = true; it.geo.computeVertexNormals();
  }
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(74011);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0x8a84b0, 0x3a3640, 1.6));
  const dawn = new THREE.DirectionalLight(0xffc8b0, 1.4); dawn.position.set(14, 4, 40); dawn.target.position.set(0, 0, -5);
  dawn.castShadow = true; dawn.shadow.mapSize.set(2048, 2048); dawn.shadow.bias = -.0006; dawn.shadow.radius = 3; Object.assign(dawn.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 80 });
  scene.add(dawn, dawn.target);
  rooftop(scene, make, rnd);
  const items = washing(scene, rnd);
  const cam = stage.camera(VIEW);
  const P = p => stage.toScreen(cam, p);
  const horizon = P([Math.sin(VIEW.yaw) * 1e5, VIEW.y, Math.cos(VIEW.yaw) * 1e5])[1];
  const sky = make(W, H); city(sky.getContext('2d'), rnd, horizon, P);
  const roof = make(W, H);

  return (target, input) => {
    const phase = input - Math.floor(input);
    blow(items, phase);
    stage.render(make, scene, cam, { exposure: 1.15, into: roof });
    target.drawImage(sky, 0, 0);
    target.drawImage(roof, 0, 0);
  };
}

module.exports = {
  title: '옥상 빨랫줄의 흰 셔츠',
  slug: 'linen-over-the-night-roofs',
  sound: 'gust',
  createScene,
};

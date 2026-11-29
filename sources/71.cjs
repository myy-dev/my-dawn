'use strict';

// 71 · 막차가 떠난 버스 정류장
// A rainy street at two in the morning, the last bus just gone. In the foreground at the right a bus shelter:
// a thin steel frame, glass panels running with water, an advertising light box glowing cold white, a
// slatted bench, a timetable. Across the wet road a row of three old shop houses with shutters down, their
// rooflines sagging with age, a single upstairs window still lit. A sodium streetlamp hangs over the kerb.
// Everything glistens: the asphalt holds long wavering reflections of every light, rain falls slanted and
// rings open in the puddles; far down the street the bus's red tail lights shrink away into the rain.
// The street, the shop houses, the shelter and the lamp are 3D, lit by the sodium lamp, the light box and the
// lit window, the wet asphalt glossy. The long wavering reflections, rain, rings, the water on the glass
// and the bus's tail lights are 2D on top.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow, pathOf } = paint;
const { THREE, box, cyl, mat, painted } = stage;

const VIEW = { x: -.6, y: 1.6, z: 0, yaw: -.1, pitch: -.04, focal: 1000, cx: 960, cy: 560 };
const ROAD = { near: -2, far: 160, kerbL: -9, kerbR: 2.2 };              // the road runs along +z
const LAMP = [2.6, 5.6, 16];
const SHELTER = { x0: 2.8, x1: 4.3, z0: 5.5, z1: 10, top: 2.5 };

// Weathered plaster: a tone with blotches and rain streaks run down from the top.
const plaster = (make, rnd, tone) => painted(make, 256, 256, (x, w, h) => {
  x.fillStyle = `rgb(${tone.join(',')})`; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 50; i++) glow(x, rnd() * w, rnd() * h, 10 + rnd() * 40, 6 + rnd() * 30, rnd() < .5 ? '0,0,0' : '220,220,210', .06 + rnd() * .06);
  for (let i = 0; i < 40; i++) { const px = rnd() * w; x.strokeStyle = `rgba(10,10,14,${.08 + rnd() * .14})`; x.lineWidth = 1 + rnd() * 3; x.beginPath(); x.moveTo(px, 0); x.lineTo(px + (rnd() - .5) * 3, (.2 + rnd() * .5) * h); x.stroke(); }
});
const shutterTex = make => painted(make, 64, 256, (x, w, h) => { for (let r = 0; r < 52; r++) { x.fillStyle = r % 2 ? '#2e3036' : '#4a4e56'; x.fillRect(0, r * h / 52, w, h / 52); } });

// A shop house facing the road: plaster front, a sagging tiled roof going back, a gutter, a rolled shutter
// between piers, a sign board, two upstairs windows (one lit behind a red curtain).
function shopHouse(scene, make, rnd, { x, z0, z1, eaves, ridge, tone, litWindow, sign }) {
  const len = z1 - z0, sag = .12 + rnd() * .14, g = new THREE.Group();
  box(g, [x - 1.6, 0, (z0 + z1) / 2], [3.2, eaves - sag, len], new THREE.MeshStandardMaterial({ map: plaster(make, rnd, tone.map(c => Math.round(c * .7))), roughness: .9 }));
  const roof = painted(make, 128, 128, (c, w, h) => { c.fillStyle = `rgb(${tone.map(v => Math.round(v * .35)).join(',')})`; c.fillRect(0, 0, w, h); for (let r = 0; r < 12; r++) { c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(0, r * h / 12, w, 2); } c.fillStyle = 'rgba(70,80,60,.35)'; c.fillRect(0, h * .75, w, h * .25); });
  roof.wrapS = roof.wrapT = THREE.RepeatWrapping; roof.repeat.set(len / 2, 1);
  const slope = Math.atan2(ridge - eaves, 3.2), run = Math.hypot(3.2, ridge - eaves) + .4;
  for (const sg of [-1, 1]) {                                            // the roof sags in the middle: two halves tipped toward it
    const half = box(g, [x - 1.6 + .2, eaves - sag * .6, z0 + len / 2 + sg * len / 4], [run, .08, len / 2 + .2], new THREE.MeshStandardMaterial({ map: roof, roughness: .6 }), { rot: [sg * .035, 0, slope] });
    half.position.y += (ridge - eaves) / 2 - .1;
  }
  cyl(g, [x + .3, eaves - sag - .05, z0 - .2], { r: .06, h: len + .4, seg: 8 }, mat(0x1a1a1e, { metalness: .5, roughness: .3 }), { rot: [Math.PI / 2, 0, 0] });
  box(g, [x + .02, 0, z0 + .12 * len + .76 * len / 2], [.05, 2.6, .76 * len], new THREE.MeshStandardMaterial({ map: shutterTex(make), metalness: .4, roughness: .4 }));
  for (const u of [.06, .94]) box(g, [x + .06, 0, z0 + u * len], [.14, 2.8, .3], mat(tone.map(c => c * .6).reduce((a, c) => a * 256 + Math.round(c), 0), { roughness: .9 }));
  box(g, [x + .1, 2.75, (z0 + z1) / 2], [.08, .65, .84 * len], new THREE.MeshStandardMaterial({ map: painted(make, 256, 64, (c, w, h) => { c.fillStyle = sign; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(240,236,220,.6)'; for (let l = 0; l < 3; l++) c.fillRect(50 + l * 56, 22, 36, 22); }), roughness: .6 }));
  const lights = [];
  for (const u0 of [.18, .6]) {
    const on = litWindow === u0, zc = z0 + (u0 + .11) * len, y0 = 4.1, y1 = eaves - .7 - sag * Math.sin(Math.PI * (u0 + .1));
    box(g, [x + .01, y0, zc], [.03, y1 - y0, .22 * len], on ? new THREE.MeshBasicMaterial({ color: 0xe8a858 }) : mat(0x141820, { roughness: .2, metalness: .3 }));
    if (on) { box(g, [x + .025, y0, zc - .055 * len], [.01, y1 - y0, .11 * len], new THREE.MeshBasicMaterial({ color: 0xa05032 })); lights.push([x + .6, (y0 + y1) / 2, zc]); }
    box(g, [x + .03, y0 + (y1 - y0) / 2 - .02, zc], [.04, .04, .22 * len], mat(0x2a2826));
    box(g, [x + .03, y0, zc], [.04, y1 - y0, .04], mat(0x2a2826));
    box(g, [x + .08, y0 - .06, zc], [.16, .06, .24 * len], mat(0x8a8680, { roughness: .8 }));
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(g);
  return lights;
}

function street(scene, make, rnd) {
  // the wet asphalt, our pavement and kerb, the far pavement, lane marks
  box(scene, [(ROAD.kerbL + ROAD.kerbR) / 2, -.05, (ROAD.near + ROAD.far) / 2], [ROAD.kerbR - ROAD.kerbL, .05, ROAD.far - ROAD.near], mat(0x1e1e22, { roughness: .18, metalness: .2 }));
  box(scene, [ROAD.kerbL - 1.5, -.05, (ROAD.near + ROAD.far) / 2], [3, .08, ROAD.far - ROAD.near], mat(0x2a2a2e, { roughness: .3 }));
  const slabs = painted(make, 64, 64, (c, w, h) => { c.fillStyle = '#2a282c'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(0, 0, w, 2); });
  slabs.wrapS = slabs.wrapT = THREE.RepeatWrapping; slabs.repeat.set(6, 180);
  box(scene, [ROAD.kerbR + 3, 0, (ROAD.near + ROAD.far) / 2], [6, .14, ROAD.far - ROAD.near], new THREE.MeshStandardMaterial({ map: slabs, roughness: .25, metalness: .1 }));
  box(scene, [ROAD.kerbR + .06, 0, (ROAD.near + ROAD.far) / 2], [.12, .15, ROAD.far - ROAD.near], mat(0x5a5858, { roughness: .6 }));
  for (let z = 3; z < 120; z += 6) box(scene, [-3.3, 0, z + 1.5], [.12, .003, 3], mat(0x8a887c, { roughness: .4 }), { cast: false });
  // far blocks dissolving into the rain, a few windows lit
  for (let i = 0; i < 14; i++) { const z = 50 + i * 7, h = 8 + rnd() * 10; box(scene, [-15, 0, z + 3.5], [6, h, 7], mat(0x2a2c36, { roughness: 1 })); if (rnd() < .4) box(scene, [-11.95, h * .4, z + 3.5], [.05, .8, .6], new THREE.MeshBasicMaterial({ color: 0xffc88c })); }
  const lit = [];
  let z = 6;
  [[[118, 110, 98], .6, '#6a2a22'], [[96, 104, 108], null, '#2a4a5a'], [[124, 112, 90], null, '#3a3a2a'], [[100, 96, 102], .18, '#5a4a22']].forEach(([tone, l, sign], i) => {
    const len = 6.5 + rnd() * 2;
    lit.push(...shopHouse(scene, make, rnd, { x: ROAD.kerbL - 3, z0: z, z1: z + len, eaves: 6.4 + (i % 2) * .8, ridge: 8.4 + (i % 2), tone, litWindow: l, sign }));
    z += len + .15;
  });
  return lit;
}

// The shelter close at the right: three steel posts, the roof, glass back panel, light box, bench, timetable.
function shelter(scene, make) {
  const { x0, x1, z0, z1, top } = SHELTER, steel = mat(0x2a2e34, { metalness: .7, roughness: .35 });
  for (const [px, pz] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) cyl(scene, [px, .14, pz], { r: .04, h: top - .14, seg: 10 }, steel);
  box(scene, [(x0 + x1) / 2 + .05, top, (z0 + z1) / 2], [x1 - x0 + .5, .1, z1 - z0 + .4], mat(0x1e2026, { roughness: .4, metalness: .4 }));
  box(scene, [x1, .25, (z0 + z1) / 2], [.02, top - .3, z1 - z0], mat(0x8aa0b8, { roughness: .05, transparent: true, opacity: .2 }), { cast: false });
  const poster = painted(make, 128, 256, (c, w, h) => { c.fillStyle = '#d8e4ee'; c.fillRect(0, 0, w, h); c.fillStyle = '#5a9ac8'; c.fillRect(8, 10, w - 16, h - 20); c.fillStyle = '#f0c060'; c.beginPath(); c.arc(w / 2 - 6, h * .34, 22, 0, TAU); c.fill(); for (let st = 0; st < 4; st++) { c.fillStyle = st % 2 ? '#e8eef2' : '#3a7aa8'; c.fillRect(8, h * .55 + st * 18, w - 16, 18); } });
  box(scene, [(x0 + x1) / 2 + .02, .35, z0], [x1 - x0 - .25, 1.8, .12], [mat(0x3a3e46), mat(0x3a3e46), mat(0x3a3e46), mat(0x3a3e46), new THREE.MeshBasicMaterial({ map: poster, color: 0xd8e0ea }), mat(0x3a3e46)]);
  for (let s = 0; s < 4; s++) box(scene, [x1 - .45 + s * .08, .44, (z0 + z1) / 2 + .15], [.06, .03, z1 - z0 - 1.3], mat(s % 2 ? 0x6a4a30 : 0x7a5838, { roughness: .3 }));
  for (const zz of [z0 + 1, z1 - .8]) box(scene, [x1 - .3, .14, zz], [.05, .3, .05], mat(0x1a1a1e));
  box(scene, [x1 - .03, 1.1, z0 + 2.9], [.01, .6, .6], new THREE.MeshStandardMaterial({ map: painted(make, 64, 64, (c, w, h) => { c.fillStyle = '#e8e4d8'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(30,30,40,.5)'; for (let r = 0; r < 8; r++) c.fillRect(6, 6 + r * 7, w - 12, 2); }), roughness: .7 }));
  stage.lamp(scene, [(x0 + x1) / 2, 1.2, z0 - .4], { color: 0xc8dcf0, intensity: 2, distance: 6, decay: 1.6 });
}

// The sodium lamp on our kerb: a post curving over to a head that lights the road.
function streetLamp(scene) {
  const dark = mat(0x18181c, { metalness: .5, roughness: .4 }), [lx, ly, lz] = LAMP;
  const post = new THREE.CatmullRomCurve3([[lx - 1, .14, lz], [lx - 1, ly - .5, lz], [lx - .9, ly - .1, lz], [lx - .4, ly + .05, lz], [lx, ly + .05, lz]].map(([a, b, c]) => new THREE.Vector3(a, b, -c)));
  const pole = new THREE.Mesh(new THREE.TubeGeometry(post, 40, .07, 10), dark); pole.castShadow = true; scene.add(pole);
  box(scene, [lx - .05, ly - .3, lz], [.7, .3, .4], dark);
  box(scene, [lx - .05, ly - .31, lz], [.5, .02, .3], new THREE.MeshBasicMaterial({ color: 0xffc070 }), { cast: false });
  const spot = stage.spot(scene, [lx - .05, ly - .35, lz], [lx - 3, 0, lz + 1], { color: 0xffa850, intensity: 420, angle: 1.05, penumbra: .6, decay: 2 });
  spot.shadow.mapSize.set(2048, 2048);
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(71011);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x1e2230, .018);
  scene.add(new THREE.HemisphereLight(0x4a5470, 0x0e0e12, 1.7));
  const lit = street(scene, make, rnd);
  for (const w of lit) stage.lamp(scene, w, { color: 0xffb070, intensity: 3, distance: 8, decay: 1.6 });
  shelter(scene, make);
  streetLamp(scene);
  const cam = stage.camera(VIEW);
  const P = p => stage.toScreen(cam, p);
  const city = stage.render(make, scene, cam, { exposure: 1.3, environment: [[0xffa850, [LAMP[0], LAMP[1], LAMP[2]], 2], [0xc8dcf0, [3.5, 1.2, 5], 1.5], [0x30364a, [0, 30, 40], .8]] });
  stage.dispose(scene);
  const horizon = P([Math.sin(VIEW.yaw) * 1e5, VIEW.y, Math.cos(VIEW.yaw) * 1e5])[1];
  const plate = make(W, H), ctx = plate.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, horizon); sky.addColorStop(0, '#0a0c14'); sky.addColorStop(1, '#1e2230');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  glow(ctx, 600, horizon, 900, 200, '120,90,70', .2);
  ctx.drawImage(city, 0, 0);
  // reflections: each light drawn as a long vertical streak below its position on the wet road
  const head = P([LAMP[0] - .05, LAMP[1] - .32, LAMP[2]]), boxAt = P([(SHELTER.x0 + SHELTER.x1) / 2, 1.25, SHELTER.z0]);
  const lights = [[head[0], head[1] + 6, '255,176,90', .9], [boxAt[0], boxAt[1], '200,220,240', .6], ...lit.map(w => { const p = P(w); return [p[0], p[1], '255,190,120', .5]; })];
  const refl = make(W, H), rc = refl.getContext('2d');
  const roadTop = P([ROAD.kerbL, 0, 60])[1];
  for (const [x, y, col, a] of lights) {
    const ground = Math.max(roadTop, y + (H - y) * .45);
    for (let i = 0; i < 18; i++) glow(rc, x, ground + i * 16, 16 - i * .4, 18, col, a * .25 * (1 - i / 18));
  }
  const glass = [[SHELTER.z0, SHELTER.top], [SHELTER.z1, SHELTER.top], [SHELTER.z1, .25], [SHELTER.z0, .25]].map(([z, y]) => P([SHELTER.x1, y, z]));
  const rain = paint.particles(rnd, 340, { kind: 'rain', near: .2, slant: .12, speed: 1 });
  const rings = Array.from({ length: 22 }, () => ({ at: P([lerp(-8, 2, rnd()), 0, lerp(3, 14, rnd())]), offset: rnd(), turns: 3 + Math.floor(rnd() * 3) }));
  const drips = Array.from({ length: 26 }, () => ({ u: rnd(), v: rnd(), turns: 1 + Math.floor(rnd() * 2), len: 10 + rnd() * 30 }));
  const xs = glass.map(p => p[0]), ys = glass.map(p => p[1]);

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    target.save(); target.beginPath(); target.rect(0, roadTop, W, H - roadTop); target.clip();
    target.globalCompositeOperation = 'lighter';
    paint.ripple(target, refl, roadTop, phase, { bands: 3, amp: .8, speed: 3 });
    target.restore();
    // the bus's tail lights receding twice a loop, fading in and out at the ends
    for (let b = 0; b < 2; b++) {
      const t = (phase * 2 + b * .5) % 1, z = lerp(22, 130, t * t), a = Math.sin(Math.PI * t);
      for (const dx of [-1.2, 1.2]) { const p = P([-4.5 + dx, .9, z]); glow(target, p[0], p[1], 10, 6, '255,40,30', .9 * a); glow(target, p[0], p[1] + (H - p[1]) * .25, 4, 30, '255,40,30', .25 * a); }
    }
    for (const r of rings) { const t = (phase * r.turns + r.offset) % 1; target.strokeStyle = `rgba(200,206,220,${.35 * (1 - t) * Math.min(1, t * 12)})`; target.lineWidth = 1; target.beginPath(); target.ellipse(r.at[0], r.at[1], 4 + t * 26, 1 + t * 6, 0, 0, TAU); target.stroke(); }
    // water running down the shelter glass
    target.save(); pathOf(target, glass); target.clip();
    for (const d of drips) { const x = lerp(Math.min(...xs), Math.max(...xs), d.u), y = lerp(Math.min(...ys) - 40, Math.max(...ys), (d.v + phase * d.turns) % 1); target.strokeStyle = 'rgba(200,220,240,.3)'; target.lineWidth = 1.5; target.beginPath(); target.moveTo(x, y); target.lineTo(x + 1, y + d.len); target.stroke(); }
    target.restore();
    rain.draw(target, phase, '190,200,220');
    glow(target, head[0], head[1] + 4, 40, 18, '255,200,120', .8);
  };
}

module.exports = {
  title: '막차가 떠난 버스 정류장',
  slug: 'after-the-last-bus',
  sound: 'rain-street',
  createScene,
};

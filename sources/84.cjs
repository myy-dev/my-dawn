'use strict';

// 84 · 빈 주차장에 불 켜진 경비실
// A big open-air car park in the rain at night, almost empty. Painted bays stretch away across wet tarmac,
// shining with puddles; a single small hatchback sits under a tall lamp. At the entrance, a barrier arm
// striped red and white and a tiny guard booth with windows on three sides, its light on: inside, a desk,
// a kettle, a small TV flickering blue, a jacket on a hook. Rain slants through the floodlights' cones.
// Puddles ripple. Beyond the fence, a dark row of trees and a distant lit apartment block.
// The lot, its bays and puddles, the fence, the floodlights (with real cones of light and shadow), the car,
// the booth with what's inside it, and the barrier are 3D. The trees and the far block, the reflections in
// the puddles, the rings, the light cones in the rain, the TV's flicker and the rain are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow, pathOf, shade } = paint;
const { THREE, box, cyl, mat, painted } = stage;

const VIEW = { x: -3, y: 1.7, z: 0, yaw: .2, pitch: .04, focal: 1000, cx: 960, cy: 520 };
const BOOTH = [2.2, 0, 8], CAR = [9, 0, 26];
const LAMPS = [[9, 23], [-8, 40], [22, 50]];

function fill(ctx, points, style) { pathOf(ctx, points); ctx.fillStyle = style; ctx.fill(); }

function lot(scene, make, rnd) {
  box(scene, [0, -.05, 35], [90, .05, 72], mat(0x4a4c54, { roughness: .45 }));
  const paint3 = mat(0xc8c8be, { roughness: .4 });
  for (const zr of [14, 24, 34, 44]) {
    box(scene, [2, 0, zr], [44, .004, .1], paint3, { cast: false });
    for (let x = -20; x <= 24; x += 2.6) box(scene, [x, 0, zr + 2.5], [.1, .004, 5], paint3, { cast: false });
  }
  // puddles: smooth dark mirrors lying on the tarmac
  const puddles = [];
  for (let i = 0; i < 9; i++) {
    const c = [lerp(-10, 14, rnd()), lerp(5, 30, rnd())], r = 1 + rnd() * 2.5, pts = [];
    for (let a = 0; a < 16; a++) { const t = a / 16 * TAU, rr = r * (.8 + .3 * paint.noise(a, i, 3)); pts.push([c[0] + Math.cos(t) * rr * 1.4, c[1] + Math.sin(t) * rr]); }
    const shape = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z)));
    const pool = new THREE.Mesh(new THREE.ShapeGeometry(shape), mat(0x14161a, { roughness: .02, metalness: .4 })); pool.rotation.x = -Math.PI / 2; pool.position.y = .003; pool.receiveShadow = true; scene.add(pool);
    puddles.push(pts);
  }
  const iron = mat(0x1e2024, { metalness: .5, roughness: .5 });
  for (let x = -40; x < 40; x += 2.5) cyl(scene, [x, 0, 68], { r: .04, h: 2, seg: 4 }, iron, { cast: false });
  cyl(scene, [-40, 2, 68], { r: .03, h: 80, seg: 4 }, iron, { rot: [0, 0, -Math.PI / 2], cast: false });
  return puddles;
}

// The lone hatchback: a rounded lower body, a cabin with dark glass, wheels, its lights dark.
function car(scene) {
  const g = new THREE.Group(), paintM = mat(0x5a6a7a, { metalness: .5, roughness: .3 }), glass = mat(0x1a2028, { roughness: .05, metalness: .5 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.6, 2.4, 6, 16), paintM); body.rotation.z = Math.PI / 2; body.scale.set(1, 1, 1.4); body.position.y = .7; g.add(body);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2, .7, 1.5), glass); cabin.position.set(-.1, 1.4, 0); g.add(cabin);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.9, .06, 1.52), paintM); roof.position.set(-.1, 1.77, 0); g.add(roof);
  for (const dx of [-1.2, 1.2]) for (const dz of [-.78, .78]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.33, .33, .22, 20), mat(0x0e0e10, { roughness: .8 })); w.rotation.x = Math.PI / 2; w.position.set(dx, .33, dz); g.add(w); }
  g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  g.position.set(CAR[0], 0, -CAR[2]); g.rotation.y = .2; scene.add(g);
}

// The guard booth: a base, three glazed sides, a flat roof with an overhang; inside, a desk, a kettle, the
// TV, a jacket on a hook, a warm light. The striped barrier arm across the lane.
function booth(scene, make) {
  const [bx, , bz] = BOOTH, frame = mat(0x3a3e42, { metalness: .4, roughness: .5 });
  box(scene, [bx, 0, bz], [2.2, .9, 1.8], mat(0x5a5e62, { roughness: .8 }));
  box(scene, [bx, .9, bz], [2.2, 1.3, 1.8], mat(0xb8d0e0, { roughness: .05, transparent: true, opacity: .15 }), { cast: false });
  for (const [x, z, w, d] of [[bx - 1.1, bz - .9, .06, .06], [bx + 1.1, bz - .9, .06, .06], [bx - 1.1, bz + .9, .06, .06], [bx + 1.1, bz + .9, .06, .06], [bx, bz - .9, .04, .04]]) box(scene, [x, .9, z], [w, 1.3, d], frame);
  box(scene, [bx, .9, bz + .88], [2.2, 1.3, .04], mat(0x4a4e52, { roughness: .8 }));
  box(scene, [bx, 2.2, bz], [2.7, .16, 2.3], frame);
  box(scene, [bx, 1, bz - .45], [1.8, .06, .6], mat(0x6a4a30, { roughness: .6 }));
  cyl(scene, [bx - .6, 1.06, bz - .4], { r: .07, rTop: .05, h: .18, seg: 16 }, mat(0xd8d8d4, { metalness: .6, roughness: .3 }));
  box(scene, [bx + .4, 1.06, bz - .3], [.42, .32, .28], mat(0x1a1a1e, { roughness: .5 }));
  box(scene, [bx - 1, 1.2, bz + .6], [.08, .7, .26], mat(0x2a3a5a, { roughness: 1 }), { rot: [0, 0, .05] });
  stage.lamp(scene, [bx, 1.9, bz], { color: 0xffc888, intensity: 3, distance: 8, decay: 1.6 });
  const post = [bx - 1.6, 0, bz - 1.2];
  box(scene, post, [.36, 1, .36], mat(0xd8b020, { roughness: .5 }));
  const stripes = painted(make, 128, 8, (c, w, h) => { for (let s = 0; s < 10; s++) { c.fillStyle = s % 2 ? '#e8e4dc' : '#c8302a'; c.fillRect(s * w / 10, 0, w / 10, h); } });
  box(scene, [post[0] - 3, .9, post[2]], [6, .1, .1], new THREE.MeshStandardMaterial({ map: stripes, roughness: .5 }));
  return { tv: [bx + .4, 1.22, bz - .45], inside: [bx, 1.6, bz] };
}

function floodlights(scene) {
  for (const [i, [x, z]] of LAMPS.entries()) {
    cyl(scene, [x, 0, z], { r: .12, h: 9, seg: 8 }, mat(0x16181c, { metalness: .5 }));
    box(scene, [x, 9, z], [1, .25, .5], mat(0x22242a));
    box(scene, [x, 8.98, z], [.8, .02, .4], new THREE.MeshBasicMaterial({ color: 0xfff0d8 }), { cast: false });
    const s = stage.spot(scene, [x, 8.9, z], [x, 0, z], { color: 0xffe8c8, intensity: 400, angle: .55, penumbra: .6, decay: 2, shadow: i === 0 });
    if (i === 0) s.shadow.mapSize.set(2048, 2048);
  }
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(84011);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x22262e, .012);
  scene.add(new THREE.HemisphereLight(0x4a5070, 0x181a20, 2.6));
  const puddles = lot(scene, make, rnd);
  car(scene);
  const b = booth(scene, make);
  floodlights(scene);
  const cam = stage.camera(VIEW);
  const P = p => stage.toScreen(cam, p);
  const park = stage.render(make, scene, cam, { exposure: 1.2, environment: [[0xffe8c8, [9, 9, 23], 2], [0x30364a, [0, 30, 40], .5]] });
  stage.dispose(scene);
  const horizon = P([Math.sin(VIEW.yaw) * 1e5, VIEW.y, Math.cos(VIEW.yaw) * 1e5])[1];
  const plate = make(W, H), ctx = plate.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, horizon); sky.addColorStop(0, '#0a0c14'); sky.addColorStop(1, '#22262e');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  const blk = (u, v) => P([lerp(20, 50, u), lerp(24, 0, v), 120]);
  fill(ctx, paint.outline(blk, 4), '#1e2028');
  for (let f = 0; f < 12; f++) for (let c = 0; c < 14; c++) if (rnd() < .18) { const p = blk((c + .5) / 14, (f + .5) / 12); ctx.fillStyle = rnd() < .8 ? '#e0a868' : '#a8c4e8'; ctx.fillRect(p[0] - 3, p[1] - 2, 6, 4); }
  for (let i = 0; i < 80; i++) { const x = -60 + i * 1.6, p = P([x, 0, 70]), h = (4 + rnd() * 5) * VIEW.focal / 70; ctx.fillStyle = shade([20, 26, 24], (rnd() - .5) * 8); ctx.beginPath(); ctx.ellipse(p[0], p[1] - h * .6, h * .4, h * .6, 0, 0, TAU); ctx.fill(); }
  ctx.drawImage(park, 0, 0);
  // reflections of the lights in the puddles
  const lamps = LAMPS.map(([x, z]) => ({ head: P([x, 8.9, z]), foot: P([x, 0, z]), k: VIEW.focal / z }));
  const pools = puddles.map(pts => pts.map(([x, z]) => P([x, 0, z])));
  const refl = make(W, H), rc = refl.getContext('2d');
  for (const l of lamps) for (let i = 0; i < 12; i++) glow(rc, l.head[0], l.foot[1] + (l.foot[1] - l.head[1]) * (i / 12) * .9, 10, 18, '255,220,170', .5 * (1 - i / 12));
  const inside = P(b.inside); glow(rc, inside[0], inside[1] + 260, 60, 110, '255,200,130', .25);
  const top = Math.min(...pools.flat().map(p => p[1]));
  const rain = paint.particles(rnd, 360, { kind: 'rain', near: .2, slant: .16, speed: 1 });
  const rings = pools.flatMap(pts => Array.from({ length: 3 }, () => ({ at: pts[Math.floor(rnd() * pts.length)].map((v, i) => lerp(v, pts.reduce((s, p) => s + p[i], 0) / pts.length, .6)), offset: rnd(), turns: 3 + Math.floor(rnd() * 3) })));
  const tv = P(b.tv), tk = VIEW.focal / (b.tv[2] - VIEW.z);

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    target.save(); target.beginPath(); for (const pts of pools) { pts.forEach((p, i) => (i ? target.lineTo(...p) : target.moveTo(...p))); target.closePath(); } target.clip();
    target.globalCompositeOperation = 'lighter'; paint.ripple(target, refl, top, phase, { bands: 2, amp: .7, speed: 4 });
    target.restore();
    for (const r of rings) { const t = (phase * r.turns + r.offset) % 1; target.strokeStyle = `rgba(210,216,230,${.4 * (1 - t)})`; target.lineWidth = 1; target.beginPath(); target.ellipse(r.at[0], r.at[1], 3 + t * 20, 1 + t * 5, 0, 0, TAU); target.stroke(); }
    // floodlight cones with rain glinting through them
    target.save(); target.globalCompositeOperation = 'lighter';
    for (const l of lamps) { const g = target.createLinearGradient(0, l.head[1], 0, l.foot[1]); g.addColorStop(0, 'rgba(255,230,190,.12)'); g.addColorStop(1, 'rgba(255,230,190,0)'); target.fillStyle = g; target.beginPath(); target.moveTo(l.head[0] - .4 * l.k, l.head[1]); target.lineTo(l.head[0] + .4 * l.k, l.head[1]); target.lineTo(l.foot[0] + 4 * l.k, l.foot[1]); target.lineTo(l.foot[0] - 4 * l.k, l.foot[1]); target.fill(); glow(target, l.head[0], l.head[1], .8 * l.k, .3 * l.k, '255,240,210', .9); }
    target.restore();
    // the TV flickering blue in the booth
    const fl = .6 + .25 * Math.sin(TAU * phase * 13) + .15 * Math.sin(TAU * phase * 29);
    fill(target, [[tv[0] - .17 * tk, tv[1] - .12 * tk], [tv[0] + .17 * tk, tv[1] - .12 * tk], [tv[0] + .17 * tk, tv[1] + .12 * tk], [tv[0] - .17 * tk, tv[1] + .12 * tk]], `rgba(120,160,255,${.5 + .4 * fl})`);
    glow(target, tv[0], tv[1], .8 * tk, .6 * tk, '120,160,255', .2 * fl);
    rain.draw(target, phase, '200,210,226');
  };
}

module.exports = {
  title: '빈 주차장에 불 켜진 경비실',
  slug: 'guard-booth-at-the-empty-lot',
  sound: 'rain-street',
  createScene,
};

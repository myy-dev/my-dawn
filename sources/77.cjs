'use strict';

// 77 · 돌다리 아치 아래의 물결
// Standing on a stony bank beneath an old stone bridge at first light. The arch fills the frame: its
// voussoirs radiating around the curve, the underside dark and dripping, moss and ferns in the joints, a
// tide line of pale lime. Through the arch the river runs on toward a misty bend with willows, catching the
// pale sky. The water under the arch is dark and glassy; the arch and its reflection make a near-complete
// ring that wavers as the current pulls at it. Lights on the bridge above throw a gleam on the water.
// The bridge is 3D: the masonry face with the arch cut through it, the barrel vault going back, the
// voussoirs, the parapet and its lamps. The view through the arch, the bank in front, the mirrored water,
// its ripples and current lines are 2D, the reflection made from the rendered bridge.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow, pathOf, shade } = paint;
const { THREE, box, cyl, mat, painted } = stage;

const VIEW = { x: .4, y: 1.3, z: 0, yaw: -.04, pitch: -.04, focal: 900, cx: 960, cy: 520 };
const ARCH = { z: 5.5, depth: 5, span: 7.4, spring: .5, rise: 4.6 };

function fill(ctx, points, style) { pathOf(ctx, points); ctx.fillStyle = style; ctx.fill(); }

// Everything visible through the arch: sky, far banks, willows, the river's glow.
function beyond(ctx, rnd, project) {
  const horizon = project([0, 0, 1e5])[1];
  const g = ctx.createLinearGradient(0, horizon - 500, 0, horizon); g.addColorStop(0, '#5a6a88'); g.addColorStop(.7, '#a8a8b8'); g.addColorStop(1, '#d0c4c0');
  ctx.fillStyle = g; ctx.fillRect(0, horizon - 900, W, 900);
  for (const [x0, z, h, tone] of [[-30, 60, 6, [80, 90, 96]], [8, 45, 8, [60, 72, 70]], [-14, 30, 7, [44, 56, 52]]]) {
    const pts = [project([x0 - 40, 0, z])]; for (let i = 0; i <= 30; i++) { const x = x0 - 40 + i * 3; pts.push(project([x, h * (.6 + .4 * paint.noise(i * .3, z, 3)), z])); } pts.push(project([x0 + 60, 0, z]));
    fill(ctx, pts, shade(tone));
  }
  for (const [x, z] of [[6, 26], [9, 34], [-8, 22]]) {
    const top = project([x, 7, z]), k = VIEW.focal / z;
    for (let i = 0; i < 70; i++) { const a = (rnd() - .5) * 2.6, sx = top[0] + Math.sin(a) * 2.6 * k, sy = top[1] + (1 - Math.cos(a)) * 1.2 * k; ctx.strokeStyle = shade([70, 90, 70], (rnd() - .5) * 20, .6); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + 4, sy + 2 * k, sx + (rnd() - .5) * 10, sy + (4 + rnd() * 2) * k); ctx.stroke(); }
  }
  glow(ctx, W / 2, horizon, 600, 60, '230,220,220', .35);
}

// Old ashlar with lime streaks and moss run down from the joints.
const masonry = (make, rnd, tone) => painted(make, 256, 256, (c, w, h) => {
  c.fillStyle = '#3a3836'; c.fillRect(0, 0, w, h);
  for (let r = 0; r < 12; r++) for (let x = (r % 2) * -14; x < w; x += 26 + rnd() * 10) { const v = tone + (rnd() - .5) * 30; c.fillStyle = `rgb(${v},${v - 2},${v - 6})`; c.fillRect(x + 1, r * 21.3 + 1, 24 + rnd() * 8, 19); }
  for (let i = 0; i < 30; i++) { c.strokeStyle = rnd() < .6 ? `rgba(220,220,210,${.08 + rnd() * .1})` : `rgba(60,90,50,${.2 + rnd() * .2})`; c.lineWidth = 1 + rnd() * 3; const x = rnd() * w, y = rnd() * h * .5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (rnd() - .5) * 4, y + 20 + rnd() * 80); c.stroke(); }
});

function bridge(scene, make, rnd) {
  const faceTex = masonry(make, rnd, 96); faceTex.wrapS = faceTex.wrapT = THREE.RepeatWrapping; faceTex.repeat.set(5, 1.6);
  const shape = new THREE.Shape([new THREE.Vector2(-14, -.5), new THREE.Vector2(14, -.5), new THREE.Vector2(14, 7.6), new THREE.Vector2(-14, 7.6)]);
  const hole = new THREE.Path(); hole.moveTo(-ARCH.span / 2, -.5); hole.lineTo(-ARCH.span / 2, ARCH.spring);
  for (let i = 0; i <= 40; i++) { const a = Math.PI * (1 - i / 40); hole.lineTo(Math.cos(a) * ARCH.span / 2, ARCH.spring + Math.sin(a) * ARCH.rise); }
  hole.lineTo(ARCH.span / 2, -.5); hole.closePath(); shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: ARCH.depth, bevelEnabled: false });
  const face = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: faceTex, roughness: .95 }));
  face.position.z = -(ARCH.z + ARCH.depth); face.castShadow = face.receiveShadow = true; scene.add(face);
  // the voussoirs: wedge stones round the arch on the face, alternately standing proud
  for (let i = 0; i < 23; i++) {
    const t = (i + .5) / 23, a = Math.PI * (1 - t), out = .55 + (i % 2) * .15, r = (ARCH.span / 2 + ARCH.rise) / 2;
    const st = new THREE.Mesh(new THREE.BoxGeometry(out, .5, .25), mat(new THREE.Color().setRGB(.46, .44, .4).offsetHSL(0, 0, (rnd() - .5) * .08), { roughness: .9 }));
    st.position.set(Math.cos(a) * (ARCH.span / 2 + out / 2), ARCH.spring + Math.sin(a) * (ARCH.rise + out / 2), -(ARCH.z - .1)); st.rotation.z = a; st.scale.x = 1; void r;
    st.castShadow = st.receiveShadow = true; scene.add(st);
  }
  // parapet and two lamps on it
  box(scene, [0, 7.6, ARCH.z - .1], [28, 1, .5], mat(0x4a4844, { roughness: 1 }));
  const lamps = [];
  for (const x of [-4.5, 4.5]) {
    cyl(scene, [x, 8.6, ARCH.z], { r: .06, h: 1.8, seg: 8 }, mat(0x18181c, { metalness: .5 }));
    box(scene, [x, 10.3, ARCH.z], [.3, .35, .3], new THREE.MeshBasicMaterial({ color: 0xffd8a0 }), { cast: false });
    stage.lamp(scene, [x, 10.4, ARCH.z - .4], { color: 0xffc888, intensity: 12, distance: 14, decay: 1.6 });
    lamps.push([x, 10.45, ARCH.z]);
  }
  // ferns in the joints near the springing
  for (const t of [.02, .96]) { const a = Math.PI * (1 - t); for (let f = 0; f < 7; f++) cyl(scene, [Math.cos(a) * (ARCH.span / 2 + .3), ARCH.spring + Math.sin(a) * (ARCH.rise + .3), ARCH.z - .08], { r: .01, rTop: .003, h: .5, seg: 4 }, mat(0x3a5a32), { rot: [0, 0, (f - 3) * .35] }); }
  return lamps;
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(77011);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0x8a96b8, 0x5a6478, 1.4));                        // the water throws light up under the arch
  stage.lamp(scene, [0, 1.2, ARCH.z + ARCH.depth + .8], { color: 0xc8c8d8, intensity: 6, distance: 9, decay: 1.4 });   // the bright river beyond
  const sky = new THREE.DirectionalLight(0xc8d0e8, 1.2); sky.position.set(4, 6, 40); sky.target.position.set(0, 2, -6);
  sky.castShadow = true; sky.shadow.mapSize.set(2048, 2048); Object.assign(sky.shadow.camera, { left: -16, right: 16, top: 12, bottom: -4, near: 1, far: 80 }); scene.add(sky, sky.target);
  const lamps = bridge(scene, make, paint.seeded(77012));
  const cam = stage.camera(VIEW);
  const P = p => stage.toScreen(cam, p);
  const stone = stage.render(make, scene, cam, { exposure: 1.2 });
  stage.dispose(scene);
  const water = P([0, 0, 1e5])[1];
  // above the water: what lies beyond, then the bridge; below, its mirror
  const above = make(W, H), ac = above.getContext('2d');
  ac.fillStyle = '#1a1e2a'; ac.fillRect(0, 0, W, H);
  beyond(ac, rnd, P);
  ac.drawImage(stone, 0, 0);
  const M = paint.mirrorOf(paint.camera(VIEW), 0);
  const refl = make(W, H), rc = refl.getContext('2d');
  beyond(rc, paint.seeded(77013), p => { const s = M(p); return [s[0], s[1], 1]; });
  rc.save(); rc.translate(0, 2 * water); rc.scale(1, -1); rc.drawImage(above, 0, 0, W, water, 0, 0, W, water); rc.restore();
  rc.fillStyle = 'rgba(14,20,30,.45)'; rc.fillRect(0, water, W, H);
  const plate = make(W, H), ctx = plate.getContext('2d');
  ctx.fillStyle = '#1a1e2a'; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(above, 0, 0, W, water, 0, 0, W, water);
  // our bank: wet stones and pebbles in the lower left foreground
  const bank = make(W, H), bc = bank.getContext('2d');
  bc.fillStyle = '#22262a'; bc.beginPath(); bc.moveTo(0, H); bc.lineTo(0, 760); bc.bezierCurveTo(300, 780, 480, 900, 620, H); bc.fill();
  for (let i = 0; i < 70; i++) { const x = rnd() * 560, y = 800 + rnd() * 300; if (y < 760 + x * .4) continue; const r = 10 + rnd() * 40; bc.fillStyle = shade([70, 72, 76], (rnd() - .5) * 30); bc.beginPath(); bc.ellipse(x, y, r * 1.3, r * .7, (rnd() - .5) * .5, 0, TAU); bc.fill(); bc.fillStyle = 'rgba(255,255,255,.08)'; bc.beginPath(); bc.ellipse(x - r * .3, y - r * .3, r * .5, r * .15, 0, 0, TAU); bc.fill(); }
  const lit = lamps.map(P);

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    paint.ripple(target, refl, water, phase, { bands: 3, amp: 1.2, speed: 2 });
    // current lines sliding through the arch toward us
    for (let i = 0; i < 26; i++) { const t = (phase * 2 + i / 26) % 1, y = lerp(water + 4, H, t * t), x = 960 + Math.sin(i * 2.3) * lerp(120, 900, t * t); target.strokeStyle = `rgba(200,210,225,${.12 * Math.sin(Math.PI * t)})`; target.lineWidth = 1 + t * 2; target.beginPath(); target.moveTo(x - 20 - t * 80, y); target.lineTo(x + 20 + t * 80, y); target.stroke(); }
    for (const l of lit) { glow(target, l[0], l[1], 18, 18, '255,210,150', .9); const ry = 2 * water - l[1]; glow(target, l[0] + Math.sin(TAU * phase * 3) * 6, ry, 10, 40, '255,200,140', .35); }
    target.drawImage(bank, 0, 0);
  };
}

module.exports = {
  title: '돌다리 아치 아래의 물결',
  slug: 'beneath-the-stone-arch',
  sound: 'lake',
  createScene,
};

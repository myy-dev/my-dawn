'use strict';

// 91 · 건초 창고의 등불
// An open-sided hay barn at the edge of a field, late at night. Rough timber posts carry a corrugated iron
// roof gone rusty in streaks, its eaves sagging between posts. Inside, square bales are stacked in uneven
// steps, the face of the stack lit gold by a lamp hung from a beam; the light falls out of the barn onto
// the trampled straw and grass in front. The wind is up: loose straw lifts from the stack and skitters out,
// and the lamp sways a little on its hook.
// The barn is 3D: posts and sagging beams, the back wall, the stack of bales stepped where it has been
// eaten into, and the corrugated roof, all lit by the lamp. The lamp on its hook, the field and the
// tumbling straw are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow, pathOf, shade, camera, v3 } = paint;
const { add, mul } = v3;
const { THREE, mat, painted } = stage;

const VIEW = { x: 0, y: 1.6, z: 0, yaw: -.18, pitch: -.03, focal: 1150, cx: 960, cy: 580 };
const cam = camera(VIEW);
const V3 = ([x, y, z]) => new THREE.Vector3(x, y, -z);
const P = p => { const s = cam.project(p); return [s[0], s[1]]; };
const HORIZON = cam.project([0, 1.6, 1e6])[1];

function fill(ctx, points, style) { pathOf(ctx, points); ctx.fillStyle = style; ctx.fill(); }
function vertical(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([t, c]) => g.addColorStop(t, c));
  return g;
}

// Barn frame in metres: long axis A running away to the left, open front facing us.
const T = 2.6, A = [Math.cos(T), 0, Math.sin(T)], B = [Math.sin(T), 0, -Math.cos(T)];
const O = [3.2, 0, 9.6];                               // front-right post
const LEN = 12, DEPTH = 6, EAVE_F = 4.2, EAVE_B = 3.4;
const LAMP = add(O, mul(A, 4.4), mul(B, 2.2), [0, 3.4, 0]);
function sky(ctx, rnd) {
  ctx.fillStyle = vertical(ctx, 0, HORIZON + 10, [[0, '#080c18'], [.7, '#161e2e'], [1, '#2a3242']]);
  ctx.fillRect(0, 0, W, HORIZON + 10);
  paint.starfield(ctx, rnd, 200, HORIZON);
  for (let i = 0; i < 16; i++) glow(ctx, rnd() * W, 120 + rnd() * 300, 300 + rnd() * 400, 14 + rnd() * 24, '40,48,66', .25);
  paint.ridgeline(ctx, HORIZON + 2, 34, [22, 28, 36], 111, [[260, 1], [50, .6], [10, .4], [4, .3]], HORIZON + 30);
  ctx.fillStyle = vertical(ctx, HORIZON, H, [[0, '#262a26'], [1, '#121410']]);
  ctx.fillRect(0, HORIZON + 4, W, H);
  // grass and trampled straw in front of the barn
  for (let i = 0; i < 6000; i++) {
    const z = 3 + rnd() ** 1.6 * 50, x = (rnd() - .5) * z * 2.6, s = cam.project([x, 0, z]); if (s[2] <= 0 || s[1] < HORIZON) continue;
    const k = cam.focal / s[2], h = (.05 + rnd() * .12) * k, straw = Math.hypot(x - LAMP[0], z - LAMP[2]) < 7 && rnd() < .5;
    ctx.strokeStyle = straw ? `rgba(150,124,70,${.5})` : `rgba(${40 + rnd() * 20},${50 + rnd() * 20},${36},.6)`;
    ctx.lineWidth = Math.max(.5, .012 * k);
    ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.lineTo(s[0] + (straw ? h * 1.6 : (rnd() - .5) * h * .5), s[1] - (straw ? h * .2 : h)); ctx.stroke();
  }
}

// The barn, built in its own frame: u along the barn (A), up, v back from the open front (B). Posts and
// sagging beams, the dark back wall, the stepped stack of bales and the corrugated roof, lit by the lamp.
function barn(scene, make, rnd) {
  const g = new THREE.Group(); g.matrixAutoUpdate = false; scene.add(g);
  g.matrix.makeBasis(V3(A), new THREE.Vector3(0, 1, 0), V3(B)).setPosition(V3(O));
  const piece = (geo, material, [u, h, v], cast = true) => { const m = new THREE.Mesh(geo, material); m.position.set(u, h, v); m.castShadow = cast; m.receiveShadow = true; g.add(m); return m; };
  const lbox = (w, h, d, material, [u, y, v], cast) => { const geo = new THREE.BoxGeometry(w, h, d); geo.translate(0, h / 2, 0); return piece(geo, material, [u, y, v], cast); };
  // back wall boards in deep shadow
  const boards = painted(make, 256, 128, (c, w, h) => { for (let x = 0; x < w; x += 8) { c.fillStyle = shade([62, 52, 46], (rnd() - .5) * 26); c.fillRect(x, 0, 7, h); } });
  boards.wrapS = THREE.RepeatWrapping; boards.repeat.x = 3;
  lbox(LEN, EAVE_B, .06, new THREE.MeshStandardMaterial({ map: boards, roughness: 1 }), [LEN / 2, 0, DEPTH + .05]);
  // posts and beams, the front beam sagging between posts
  const wood = mat(0x6a5444, { roughness: .9 });
  for (let u = 0; u <= LEN + .01; u += 3) { lbox(.22, EAVE_B, .22, wood, [u, 0, DEPTH]); lbox(.22, EAVE_F + (u % 6 ? -.1 : 0), .22, wood, [u, 0, 0]); }
  for (const [v, h] of [[0, EAVE_F], [DEPTH, EAVE_B]]) for (let i = 0; i < 4; i++) { const b = lbox(3.05, .24, .2, mat(0x4a3a2e, { roughness: .9 }), [i * 3 + 1.5, h - .3, v]); b.rotation.z = (i % 2 ? 1 : -1) * .015; }
  // the stack: tall at the back left, eaten into from the front in ragged steps, a few bales knocked askew
  const bales = [];
  for (let layer = 0; layer < 6; layer++) for (let row = 0; row < 7; row++) {
    const depthRows = Math.max(0, Math.round(9 - layer * 1.2 - row * .5 - rnd() * 2));
    for (let d = 0; d < depthRows; d++) {
      if (rnd() < .05) continue;
      const loose = d === depthRows - 1 ? .12 : .03;
      if (DEPTH - .55 - d * .5 > -.2) bales.push({ u: 1.2 + row * 1.05 + (rnd() - .5) * loose * 2, v: DEPTH - .55 - d * .5 + (rnd() - .5) * loose, h: layer * .37, turn: (rnd() - .5) * loose * 1.5 });
    }
  }
  const straw = painted(make, 128, 64, (c, w, h) => {
    c.fillStyle = '#a88a52'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { c.strokeStyle = shade([200, 170, 104], (rnd() - .5) * 60, .7); c.lineWidth = 1; const x = rnd() * w, y = rnd() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (rnd() - .5) * 14, y + (rnd() - .5) * 4); c.stroke(); }
    c.fillStyle = 'rgba(40,30,20,.75)'; for (const t of [.3, .7]) c.fillRect(t * w - 1, 0, 2, h);
  });
  const geo = new THREE.BoxGeometry(1, .36, .46); geo.translate(.5, .18, .23);
  const stack = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ map: straw, roughness: 1 }), bales.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(), c = new THREE.Color();
  bales.forEach((b, i) => { stack.setMatrixAt(i, m.compose(p.set(b.u, b.h, b.v), q.setFromEuler(e.set(0, b.turn, 0)), one)); const k = .85 + rnd() * .3; stack.setColorAt(i, c.setRGB(k, k * .97, k * .9)); });
  stack.castShadow = stack.receiveShadow = true; g.add(stack);
  // the corrugated roof sloping from the front eave to the back, sagging between rafters, ribbed and rust-streaked
  const sheet = painted(make, 512, 256, (c2, w, h) => {
    for (let x = 0; x < w; x++) { const v = 96 + 30 * Math.sin(x / w * TAU * 90); c2.fillStyle = `rgb(${v},${v - 4},${v - 8})`; c2.fillRect(x, 0, 1, h); }
    for (let i = 0; i < 60; i++) { c2.fillStyle = `rgba(140,64,30,${.15 + rnd() * .3})`; c2.fillRect(rnd() * w, rnd() * h * .4, 2 + rnd() * 8, h * (.1 + rnd() * .5)); }
  });
  const rg = new THREE.PlaneGeometry(1, 1, 48, 6), rp = rg.attributes.position, ruv = rg.attributes.uv;
  for (let i = 0; i < rp.count; i++) { const u = ruv.getX(i), v = 1 - ruv.getY(i); rp.setXYZ(i, -.3 + u * (LEN + .6), lerp(EAVE_F + .25, EAVE_B + .1, v) - .1 * Math.sin(Math.PI * u * 4) ** 2 * (1 - v * .5), -.5 + v * (DEPTH + 1)); }
  rg.computeVertexNormals();
  piece(rg, new THREE.MeshStandardMaterial({ map: sheet, roughness: .7, metalness: .2, side: THREE.DoubleSide }), [0, 0, 0]);
  // the lamp's light, from where it hangs under the front beam
  const local = new THREE.Vector3(...V3(LAMP).toArray()).applyMatrix4(new THREE.Matrix4().copy(g.matrix).invert());
  const lamp = new THREE.PointLight(0xffb468, 7, 16, 1.4); lamp.position.copy(local); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -.002; g.add(lamp);
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(91011);
  const plate = make(W, H), ctx = plate.getContext('2d');
  sky(ctx, rnd);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0x3a4660, 0x141810, .9));
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: 0x060504, opacity: .55 }));
  ground.position.z = -20; ground.receiveShadow = true; scene.add(ground);
  barn(scene, make, rnd);
  ctx.drawImage(stage.render(make, scene, stage.camera(VIEW), { exposure: 1.2 }), 0, 0);
  stage.dispose(scene);
  paint.applyTexture(ctx, make, 9101, .4, 0, 0, W, H, true);
  const lamp = P(LAMP), floor = P(add(LAMP, [0, -3.4, -2]));
  paint.lighting(make, { skyline: HORIZON, ambient: [.5, .54, .66], lights: [paint.LIGHT.lamp(lamp[0], lamp[1] + 60, .6, 520, 360), paint.LIGHT.lamp(floor[0], floor[1], .5, 600, 220)] })(ctx);
  // loose straw lifted by the gusts: short stalks tumbling out of the barn and away, looping
  const straws = Array.from({ length: 40 }, () => ({ x: lamp[0] + (rnd() - .5) * 300, y: floor[1] - rnd() * 200, turns: 1 + Math.floor(rnd() * 2), offset: rnd(), spin: 1 + Math.floor(rnd() * 3), len: 6 + rnd() * 10 }));
  const hook = P(add(LAMP, [0, .6, 0]));

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    // the lamp swings a few degrees on its hook, and its glow follows
    const swing = .08 * Math.sin(TAU * phase * 3) + .04 * Math.sin(TAU * phase * 5 + 1);
    const lx = hook[0] + Math.sin(swing) * (lamp[1] - hook[1]), ly = hook[1] + Math.cos(swing) * (lamp[1] - hook[1]);
    target.strokeStyle = '#141010'; target.lineWidth = 2; target.beginPath(); target.moveTo(...hook); target.lineTo(lx, ly - 12); target.stroke();
    fill(target, [[lx - 8, ly - 12], [lx + 8, ly - 12], [lx + 10, ly + 12], [lx - 10, ly + 12]], '#1a1414');
    fill(target, [[lx - 5, ly - 8], [lx + 5, ly - 8], [lx + 7, ly + 9], [lx - 7, ly + 9]], '#ffd48e');
    const flicker = 1 + .08 * paint.loopNoise(phase, 4, 9);
    glow(target, lx, ly, 60, 60, '255,200,130', .6 * flicker);
    glow(target, lx, ly + 40, 300, 220, '255,170,90', .1 * flicker);
    for (const s of straws) {
      const t = (s.offset + phase * s.turns) % 1;
      const x = s.x - 40 + t * 700, y = s.y + Math.sin(t * Math.PI * 2) * 30 - t * 80 + t * t * 160, a = Math.sin(t * Math.PI);
      const ang = TAU * (phase * s.spin + s.offset);
      target.strokeStyle = `rgba(200,170,100,${.6 * a})`; target.lineWidth = 1.4;
      target.beginPath(); target.moveTo(x - Math.cos(ang) * s.len / 2, y - Math.sin(ang) * s.len / 2); target.lineTo(x + Math.cos(ang) * s.len / 2, y + Math.sin(ang) * s.len / 2); target.stroke();
    }
  };
}

module.exports = {
  title: '건초 창고의 등불',
  slug: 'lamp-in-the-hay-barn',
  sound: 'gust',
  createScene,
};

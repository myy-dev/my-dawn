'use strict';

// 39 · 강가 물레방앗간의 새벽 불빛
// A watermill on a river at dawn. The mill is a timber-framed house on a stone base, its overshot wheel
// turning on the river side, fed by a wooden flume; water spills off the buckets in sheets and the river
// races white below it. One upstairs window is lit where the miller is already up. Willows lean over the
// bank; the sky is turning pink behind the far trees and the river holds the colours. The wheel turns,
// the water falls and the lit window flickers.
// The mill (stone base, boarded timber walls with their frame, gable, roof, windows with one lit) and the
// flume on its trestles are 3D, and so is the overshot wheel, rendered each frame as it turns; their
// reflection is the same scene upside down. The sky, the willows, the spilling water and the spray are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow, pathOf, shade, camera, v3 } = paint;
const { THREE, mat, painted } = stage;
const { add, mul } = v3;

const VIEW = { x: 0, y: 1.6, z: 0, yaw: .14, pitch: .03, focal: 1100, cx: 960, cy: 560 };
const cam = camera(VIEW);
const P = p => { const s = cam.project(p); return [s[0], s[1]]; };
const HORIZON = cam.project([0, 1.6, 1e6])[1];

function fill(ctx, points, style) { pathOf(ctx, points); ctx.fillStyle = style; ctx.fill(); }
function vertical(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([t, c]) => g.addColorStop(t, c));
  return g;
}

// The mill, built in metres in its own frame (a along the long wall, h up, b back from it): the wheel's axle
// is at AX, the house stands behind it on the bank.
const T = .55, A = [Math.cos(T), 0, Math.sin(T)], B = [-Math.sin(T), 0, Math.cos(T)];
const O = [.6, .2, 14];
const AXL = [3, 2.4, -1.2];                                                 // the axle in the mill's frame
const AX = add(O, mul(A, AXL[0]), mul(B, AXL[2]), [0, AXL[1], 0]);
const RADIUS = 2.6;
const V3 = ([x, y, z]) => new THREE.Vector3(x, y, -z);
const toWorld = ([a, h, b]) => add(O, mul(A, a), mul(B, b), [0, h, 0]);

function frame(scene) {
  const g = new THREE.Group(); g.matrixAutoUpdate = false; scene.add(g);
  g.matrix.makeBasis(V3(A), new THREE.Vector3(0, 1, 0), V3(B)).setPosition(V3(O));
  return g;
}
const piece = (g, geo, material, [a, h, b], cast = true) => { const m = new THREE.Mesh(geo, material); m.position.set(a, h, b); m.castShadow = cast; m.receiveShadow = true; g.add(m); return m; };
const block = (g, [a0, a1], [h0, h1], [b0, b1], material, cast) => piece(g, new THREE.BoxGeometry(a1 - a0, h1 - h0, b1 - b0), material, [(a0 + a1) / 2, (h0 + h1) / 2, (b0 + b1) / 2], cast);

function mill(scene, make, rnd) {
  const g = frame(scene);
  const stones = painted(make, 256, 128, (c, w, h) => {
    c.fillStyle = '#2a2826'; c.fillRect(0, 0, w, h);
    for (let r = 0; r < 4; r++) for (let x = -rnd() * 40; x < w; ) { const l = 26 + rnd() * 30; c.fillStyle = shade([112, 106, 98], (rnd() - .5) * 28); c.fillRect(x + 2, r * 32 + 2, l - 4, 28); x += l; }
  });
  stones.wrapS = THREE.RepeatWrapping; stones.repeat.set(2, 1);
  const boards = painted(make, 256, 256, (c, w, h) => { for (let x = 0; x < w; x += 9) { c.fillStyle = shade([118, 98, 78], (rnd() - .5) * 26); c.fillRect(x, 0, 8, h); c.fillStyle = 'rgba(20,14,10,.6)'; c.fillRect(x + 8, 0, 1, h); } });
  boards.wrapS = THREE.RepeatWrapping; boards.repeat.set(3, 1);
  block(g, [0, 8], [-.2, 1.8], [0, 5], new THREE.MeshStandardMaterial({ map: stones, roughness: .9 }));
  block(g, [0, 8], [1.6, 5], [.05, 5], new THREE.MeshStandardMaterial({ map: boards, roughness: .85 }));
  const beam = mat(0x2a1e18, { roughness: .8 });
  for (const a of [0, 2.7, 5.3, 8]) block(g, [a - .1, a + .1], [1.6, 5], [-.02, .12], beam);
  block(g, [0, 8], [3.25, 3.4], [-.02, .12], beam);
  // the gables, the roof's two slabs from the eaves to the ridge
  const tri = new THREE.Shape([[-.3, 5], [5.3, 5], [2.5, 7.4]].map(([x, y]) => new THREE.Vector2(x, y)));
  for (const a of [.1, 8.1]) { const geo = new THREE.ExtrudeGeometry(tri, { depth: .2, bevelEnabled: false }); geo.rotateY(-Math.PI / 2); piece(g, geo, new THREE.MeshStandardMaterial({ map: boards, roughness: .85, color: 0xb8a898 }), [a, 0, 0]); }
  const run = 2.9, rise = 2.4, len = Math.hypot(run, rise) + .3, ang = Math.atan2(rise, run);
  const tiles = painted(make, 64, 256, (c, w, h) => { c.fillStyle = '#4a3e42'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { c.fillStyle = 'rgba(10,8,10,.55)'; c.fillRect(0, y, w, 3); } });
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping; tiles.repeat.set(4, 1);
  for (const s of [-1, 1]) {
    const slab = piece(g, new THREE.BoxGeometry(8.6, .14, len), new THREE.MeshStandardMaterial({ map: tiles, roughness: .9 }), [4, 6.2 + .07, s < 0 ? 1.05 - .1 : 3.95 + .1]);
    slab.rotation.x = s < 0 ? -ang : ang;
  }
  // windows: frames, panes, and the upstairs one lit where the miller is already up
  const glass = mat(0x141820, { roughness: .2, metalness: .3 }), warm = new THREE.MeshBasicMaterial({ color: 0xf0b870 });
  let lit = null;
  for (const [a0, h0, on] of [[1.2, 2, false], [4, 2, false], [4, 3.7, true], [6.4, 3.7, false]]) {
    for (const [a, h, w, hh] of [[a0 + .4, h0 - .05, .95, .1], [a0 + .4, h0 + .95, .95, .1], [a0 - .02, h0 + .45, .1, 1], [a0 + .82, h0 + .45, .1, 1], [a0 + .4, h0 + .45, .05, .9]]) block(g, [a - w / 2, a + w / 2], [h - hh / 2, h + hh / 2], [-.06, .02], beam, false);
    const pane = piece(g, new THREE.PlaneGeometry(.8, .9), on ? warm : glass, [a0 + .4, h0 + .45, .03], false); pane.rotation.y = Math.PI;
    if (on) { const l = new THREE.PointLight(0xffb468, 5, 10, 1.5); l.position.set(a0 + .4, h0 + .45, -.8); g.add(l); lit = toWorld([a0 + .4, h0 + .45, 0]); }
  }
  // the flume: a wooden trough on trestles bringing water to the top of the wheel
  const wood = mat(0x4a3a2c, { roughness: .85 }), top = AXL[1] + RADIUS + .3, fb = AXL[2];
  block(g, [-3, AXL[0]], [top - .45, top - .35], [fb - .45, fb + .45], wood);
  for (const s of [-1, 1]) block(g, [-3, AXL[0]], [top - .4, top], [fb + s * .45 - .05, fb + s * .45 + .05], wood);
  for (const a of [-3, -1.6, -.2]) for (const s of [-1, 1]) block(g, [a - .05, a + .05], [-.2, top - .45], [fb + s * .4 - .05, fb + s * .4 + .05], mat(0x3a2c22));
  // the axle bearing on its post
  block(g, [AXL[0] - .15, AXL[0] + .15], [-.2, AXL[1] - .1], [fb - .85, fb - .65], mat(0x2a201a));
  return lit;
}

// The overshot wheel: two rims, buckets between them, spokes, the hub and axle; turned to angle a.
function wheel(scene) {
  const g = frame(scene), w = new THREE.Group(); w.position.set(...AXL); g.add(w);
  const rimMat = mat(0x3a2a20, { roughness: .8 }), bucket = [mat(0x5a4232, { roughness: .85 }), mat(0x4a3628, { roughness: .85 })];
  for (const off of [-.5, .5]) { const r = new THREE.Mesh(new THREE.TorusGeometry(RADIUS - .05, .07, 6, 48), rimMat); r.position.z = off; r.castShadow = true; w.add(r); }
  for (let k = 0; k < 16; k++) {
    const t = k / 16 * TAU, arm = new THREE.Group(); arm.rotation.z = t; w.add(arm);
    const b = new THREE.Mesh(new THREE.BoxGeometry(.45, .05, 1), bucket[k % 2]); b.position.x = RADIUS - .22; b.castShadow = true; arm.add(b);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(.05, .22, 1), bucket[k % 2]); lip.position.set(RADIUS - .02, .1, 0); arm.add(lip);
    if (k % 4 === 0) for (const off of [-.45, .45]) { const s = new THREE.Mesh(new THREE.BoxGeometry(RADIUS * 2, .1, .08), mat(0x2a1e16)); s.position.z = off; arm.add(s); }
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, 1.2, 12), mat(0x1a1210)); hub.rotation.x = Math.PI / 2; w.add(hub);
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, 1.9, 8), mat(0x1a1210)); axle.rotation.x = Math.PI / 2; axle.position.z = -.4; w.add(axle);
  return w;
}

function lights(scene) {
  scene.add(new THREE.HemisphereLight(0xc0aac8, 0x3a3434, 2.8));
  const dawn = new THREE.DirectionalLight(0xffc8b0, 1.4); dawn.position.set(-60, 30, -120); dawn.target.position.set(0, 0, -14);
  dawn.castShadow = true; dawn.shadow.mapSize.set(2048, 2048); dawn.shadow.radius = 3; Object.assign(dawn.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 50, far: 260 });
  const fill2 = new THREE.DirectionalLight(0xc0b0c8, 2.2); fill2.position.set(-14, 16, 24);
  scene.add(dawn, dawn.target, fill2);
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(39011);
  const plate = make(W, H), ctx = plate.getContext('2d');
  ctx.fillStyle = vertical(ctx, 0, HORIZON, [[0, '#2a3456'], [.6, '#8a7290'], [1, '#e4a68c']]);
  ctx.fillRect(0, 0, W, HORIZON + 2);
  glow(ctx, 600, HORIZON, 600, 150, '255,200,160', .35);
  paint.ridgeline(ctx, HORIZON + 3, 70, [44, 48, 56], 391, [[240, 1], [50, .6], [12, .4], [4, .2]], HORIZON + 10);
  ctx.fillStyle = vertical(ctx, HORIZON, H, [[0, '#a48294'], [.3, '#3a3a4a'], [1, '#0e1218']]);
  ctx.fillRect(0, HORIZON, W, H);
  const refl = make(W, H), rc = refl.getContext('2d');
  rc.save(); rc.translate(0, HORIZON * 2); rc.scale(1, -1); rc.drawImage(plate, 0, 0, W, HORIZON, 0, 0, W, HORIZON); rc.restore();
  // the bank under the mill and willows on it
  fill(ctx, [P([-30, .3, 30]), P([30, .3, 20]), P([30, 0, 20]), P([-30, 0, 30])], '#2a2c22');
  for (let w = 0; w < 3; w++) {
    const b = P([-12 + w * 5, .3, 26 + w * 2]), k = cam.focal / (26 + w * 2);
    // a willow: a short leaning trunk under a crown of long hanging switches
    // a willow: a thick leaning trunk forking into arching limbs, and curtains of switches hanging from them almost to the water
    ctx.strokeStyle = '#1e1a16'; ctx.lineCap = 'round'; ctx.lineWidth = .6 * k; ctx.beginPath(); ctx.moveTo(...b); ctx.quadraticCurveTo(b[0] + .6 * k, b[1] - 2.4 * k, b[0] + 1.2 * k, b[1] - 4.6 * k); ctx.stroke();
    const top = [b[0] + 1.2 * k, b[1] - 4.6 * k];
    for (let l = 0; l < 7; l++) {
      const dir = (l / 6 - .5) * 2.4, reach = (3.4 + rnd() * 1.8) * k, tip = [top[0] + Math.sin(dir) * reach * 1.3, top[1] - Math.cos(dir * .6) * reach * .7];
      ctx.lineWidth = .18 * k; ctx.beginPath(); ctx.moveTo(...top); ctx.quadraticCurveTo(top[0] + Math.sin(dir) * reach * .5, top[1] - reach, ...tip); ctx.stroke();
      for (let s2 = 0; s2 < 40; s2++) {
        const t = rnd(), sx = lerp(top[0], tip[0], t) + (rnd() - .5) * .3 * k, sy = lerp(top[1] - reach * .6 * Math.sin(Math.PI * t), tip[1], t), len = (2.6 + rnd() * 2.4) * k;
        ctx.strokeStyle = `rgba(${44 + rnd() * 20},${62 + rnd() * 20},${40 + rnd() * 12},.75)`; ctx.lineWidth = 1.2 + rnd(); ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + Math.sin(dir) * 6, sy + len * .5, sx + Math.sin(dir) * 10, sy + len); ctx.stroke();
      }
    }
  }
  // the mill goes on its own layer, laid over the rippling water so the water never covers its base
  const scene = new THREE.Scene();
  lights(scene);
  const lit = P(mill(scene, make, paint.seeded(3902)));
  const view = stage.camera(VIEW);
  const front = stage.render(make, scene, view, { exposure: 1.45 });
  scene.scale.y = -1;
  rc.drawImage(stage.render(make, scene, view, { exposure: 1.05 }), 0, 0);
  stage.dispose(scene);
  rc.globalCompositeOperation = 'source-atop'; rc.fillStyle = 'rgba(10,12,20,.4)'; rc.fillRect(0, 0, W, H);
  // the wheel turns, so it has a little scene of its own rendered each frame, upright and mirrored
  const turning = new THREE.Scene();
  lights(turning);
  const wheel3 = wheel(turning);
  const wheelUp = make(W, H), wheelDown = make(W, H);
  paint.applyTexture(ctx, make, 3901, .32, 0, 0, W, H, true);
  paint.lighting(make, { skyline: HORIZON, ambient: [.85, .82, .9], lights: [paint.LIGHT.lamp(lit[0], lit[1] + 40, .3, 240, 220)] })(ctx);
  const spill = P(add(AX, mul(A, RADIUS * .7), [0, -RADIUS * .7, 0])), foot = P(add(AX, mul(A, RADIUS * .6), [0, -RADIUS - .4, 0]));

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    paint.ripple(target, refl, HORIZON, phase, { amp: 1.4, bands: 3 });
    target.drawImage(front, 0, 0);
    // the wheel turns a whole number of bucket spacings per loop, so the loop is seamless
    // eight buckets per loop: the spokes (every fourth bucket) come round to where they started
    wheel3.rotation.z = -phase * TAU / 16 * 8;
    turning.scale.y = -1; stage.render(make, turning, view, { exposure: 1.05, into: wheelDown });
    turning.scale.y = 1; stage.render(make, turning, view, { exposure: 1.45, into: wheelUp });
    target.save(); target.beginPath(); target.rect(0, HORIZON, W, H - HORIZON); target.clip(); target.globalAlpha = .45; target.drawImage(wheelDown, 0, 0); target.restore();
    target.drawImage(wheelUp, 0, 0);
    // water spilling from the buckets on the down side and churning white at the wheel's foot
    for (let i = 0; i < 20; i++) {
      const t = (phase * 5 + i / 20) % 1, x = spill[0] + (i % 5 - 2) * 8 + t * 20, y = lerp(spill[1], foot[1], t);
      target.fillStyle = `rgba(226,232,244,${.6 * (1 - t * .6)})`; target.fillRect(x, y, 3, 10);
    }
    for (let i = 0; i < 10; i++) {
      const age = (phase * 3 + i / 10) % 1;
      glow(target, foot[0] + (i - 5) * 14 + age * 120, foot[1] + age * 30, 30 + age * 40, 8, '226,232,244', .3 * (1 - age) * Math.min(1, age * 10));
    }
    glow(target, lit[0], lit[1], 50, 40, '255,190,120', .3 + .05 * paint.loopNoise(phase, 4, 8));
  };
}

module.exports = {
  title: '강가 물레방앗간의 새벽 불빛',
  slug: 'lamplit-watermill-before-dawn',
  sound: 'lake',
  createScene,
};

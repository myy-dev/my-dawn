'use strict';

// 94 · 빗소리만 남은 돌담 마당
// Inside the walled yard of an old stone farmstead on a rainy night. Rubble walls close it in on two sides;
// straight ahead a round-arched gateway opens onto a lane that runs off into the dark. The flagstones are
// black and wet, each slab its own shape, with puddles in the hollows. A granite trough under a drainpipe
// is brimming and spilling. One lantern on the wall lights a circle of wet stone; its light lies broken in
// the puddles. Rain falls steadily and rings spread in every puddle.
// The yard is 3D: the wet flagstones slab by slab, the rubble walls with their coping, the gateway's arch
// and voussoirs, the granite trough and drainpipe, and the lantern lighting them. The puddles, the rain
// and its rings, the spilling water and the lantern's glow are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow, pathOf, camera, wobble } = paint;
const { THREE, box, cyl, mat, painted, panel } = stage;

const VIEW = { x: 0, y: 1.6, z: 0, yaw: .1, pitch: .04, focal: 1050, cx: 960, cy: 560 };
const cam = camera(VIEW);
const P = p => { const s = cam.project(p); return [s[0], s[1]]; };
const HORIZON = cam.project([0, 1.6, 1e6])[1];
const LANTERN = [3.2, 2.6, 9.6];

function fill(ctx, points, style) { pathOf(ctx, points); ctx.fillStyle = style; ctx.fill(); }
function vertical(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([t, c]) => g.addColorStop(t, c));
  return g;
}
function sky(ctx, rnd) {
  ctx.fillStyle = vertical(ctx, 0, HORIZON + 20, [[0, '#0a0e16'], [1, '#1e2430']]);
  ctx.fillRect(0, 0, W, HORIZON + 20);
  for (let i = 0; i < 20; i++) glow(ctx, rnd() * W, rnd() * HORIZON, 300 + rnd() * 400, 30 + rnd() * 50, '30,36,48', .3);
}

// Flagstones: irregular slabs laid in rough rows, each its own stone, black and glossy with rain, a few
// sunk a little. Returns the puddles that lie in the hollows so the rain can ring them.
function paving(scene, rnd) {
  const slabs = [], puddles = [];
  for (let row = 0; row < 18; row++) {
    const z0 = 1.2 + row * .78 + (rnd() - .5) * .08, z1 = z0 + .72;
    for (let x = -7 + rnd() * .5; x < 7;) {
      const w = .6 + rnd() * .7;
      slabs.push({ x: x + w / 2, z: (z0 + z1) / 2, w: w - .06, d: .7, y: -.04 - rnd() * .025, turn: (rnd() - .5) * .06 });
      if (rnd() < .16 && z0 < 12) puddles.push({ x: x + w * (.3 + rnd() * .4), z: (z0 + z1) / 2, r: .2 + rnd() * .35 });
      x += w;
    }
  }
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .1, 1).translate(0, -.05, 0), mat(0xffffff, { roughness: .4, metalness: .05 }), slabs.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  slabs.forEach((sl, i) => { mesh.setMatrixAt(i, m.compose(p.set(sl.x, sl.y + .1, -sl.z), q.setFromEuler(e.set(0, sl.turn, 0)), sc.set(sl.w, 1, sl.d))); const v = .085 + (rnd() - .5) * .035; mesh.setColorAt(i, c.setRGB(v, v, v * 1.04)); });
  mesh.receiveShadow = true; scene.add(mesh);
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(300, 300).rotateX(-Math.PI / 2), mat(0x0a0b0e, { roughness: 1 }));
  bed.position.set(0, -.08, -100); scene.add(bed);
  return puddles;
}

// The walls: rubble masonry, wet, the left wall running from us to the gate, the end wall with its
// round-arched gateway and voussoirs, the short right wall, coping stones along every top.
function stoneTexture(make, rnd, base) {
  const t = painted(make, 512, 512, (c, w, h) => { c.fillStyle = '#2c2a28'; c.fillRect(0, 0, w, h); paint.masonry(c, (u, v) => [u * w, v * h], rnd, { courses: 14, length: [.06, .12], base, wet: .6 }); });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function walls(scene, make, rnd) {
  const stone = (base, rx, ry) => { const t = stoneTexture(make, rnd, base); t.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: t, roughness: .55 }); };
  panel(scene, [-4.6, 1], [-4.6, 15], { top: 2.6, thick: .4 }, stone([92, 90, 86], 14 / 4, 2.6 / 4));
  panel(scene, [5.4, 15], [5.4, 8.5], { top: 2.4, thick: .4 }, stone([96, 92, 88], 6.5 / 4, 2.4 / 4));
  // the end wall: a slab with the gateway cut through it, extruded back from its face at z = 15
  const gateL = -.3, gateR = 2.3, archTop = 3.1, spring = 2.1, cx = (gateL + gateR) / 2, r = (gateR - gateL) / 2;
  const shape = new THREE.Shape([[-4.6, 0], [5.4, 0], [5.4, 3.6], [-4.6, 3.6]].map(([x, y]) => new THREE.Vector2(x, y)));
  const hole = [new THREE.Vector2(gateL, 0), new THREE.Vector2(gateR, 0)];
  for (let i = 0; i <= 20; i++) { const a = Math.PI * i / 20; hole.push(new THREE.Vector2(cx + Math.cos(a) * r, spring + Math.sin(a) * (archTop - spring))); }
  shape.holes.push(new THREE.Path(hole));
  const endTex = stoneTexture(make, rnd, [100, 96, 90]); endTex.repeat.set(1 / 4, 1 / 4);
  const end = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: .5, bevelEnabled: false, curveSegments: 20 }), new THREE.MeshStandardMaterial({ map: endTex, roughness: .55 }));
  end.position.z = -15.5; end.castShadow = end.receiveShadow = true; scene.add(end);
  // voussoirs around the arch, standing a little proud of the wall
  for (let i = 0; i < 11; i++) {
    const a0 = Math.PI * i / 11, a1 = Math.PI * (i + 1) / 11, R = r + .38, pt = (a, rr) => new THREE.Vector2(cx + Math.cos(a) * rr, spring + Math.sin(a) * (archTop - spring) * rr / r);
    const v = new THREE.Shape([pt(a0, r), pt(a0, R), pt(a1, R), pt(a1, r)]);
    const k = .24 + (rnd() - .5) * .06, m = new THREE.Mesh(new THREE.ExtrudeGeometry(v, { depth: .56, bevelEnabled: false }), mat(new THREE.Color(k, k * .95, k * .88), { roughness: .5 }));
    m.position.z = -15.52; m.castShadow = m.receiveShadow = true; scene.add(m);
  }
  // rounded coping stones along the tops
  const tops = [[[-4.4, 1], [-4.4, 15], 2.6], [[-4.6, 15.25], [5.4, 15.25], 3.6], [[5.6, 15], [5.6, 8.5], 2.4]];
  const n = 26 * tops.length, cope = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .2, .5).translate(0, .1, 0), mat(0xffffff, { roughness: .4 }), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  let i = 0;
  for (const [a, b, h] of tops) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(b[1] - a[1], b[0] - a[0]);
    for (let k = 0; k < 26; k++, i++) {
      const t = (k + .5) / 26;
      cope.setMatrixAt(i, m.compose(p.set(lerp(a[0], b[0], t), h, -lerp(a[1], b[1], t)), q.setFromEuler(e.set((rnd() - .5) * .08, yaw, (rnd() - .5) * .08)), sc.set(len / 26 * .94, .8 + rnd() * .4, 1)));
      const v = .22 + (rnd() - .5) * .06; cope.setColorAt(i, c.setRGB(v, v, v));
    }
  }
  cope.castShadow = cope.receiveShadow = true; scene.add(cope);
}

// Granite trough by the right wall under a drainpipe, brim-full; the wall lantern on its iron arm.
function trough(scene) {
  const x0 = 2.6, x1 = 4.6, z0 = 9.6, z1 = 10.4, h = .62, granite = mat(0x6a6864, { roughness: .45 });
  box(scene, [(x0 + x1) / 2, 0, z0 + .05], [x1 - x0, h, .1], granite);
  box(scene, [(x0 + x1) / 2, 0, z1 - .05], [x1 - x0, h, .1], granite);
  box(scene, [x0 + .05, 0, (z0 + z1) / 2], [.1, h, z1 - z0], granite);
  box(scene, [x1 - .05, 0, (z0 + z1) / 2], [.1, h, z1 - z0], granite);
  box(scene, [(x0 + x1) / 2, 0, (z0 + z1) / 2], [x1 - x0, .12, z1 - z0], granite);
  box(scene, [(x0 + x1) / 2, h - .03, (z0 + z1) / 2], [x1 - x0 - .2, .02, z1 - z0 - .2], mat(0x0c121c, { roughness: .02, metalness: .4 }), { cast: false });
  const pipe = mat(0x26282c, { roughness: .5, metalness: .3 });
  cyl(scene, [4.2, .95, 10.8], { r: .06, h: 1.45, seg: 10 }, pipe);
  const bend = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(4.2, .98, -10.8), new THREE.Vector3(4.2, .88, -10.8), new THREE.Vector3(4, .9, -10.2)), 8, .06, 8), pipe);
  scene.add(bend);
  const iron = mat(0x141414, { roughness: .6 });
  box(scene, [3.2, 2.86, 10.1], [.05, .05, 1.2], iron);
  box(scene, [LANTERN[0], LANTERN[1] - .22, LANTERN[2]], [.32, .44, .32], iron);
  box(scene, [LANTERN[0], LANTERN[1] - .17, LANTERN[2] - .02], [.24, .34, .3], new THREE.MeshBasicMaterial({ color: 0xffd28c }), { cast: false });
  const light = stage.lamp(scene, [LANTERN[0], LANTERN[1] - .1, LANTERN[2] - .4], { color: 0xffbe78, intensity: 6, distance: 14, decay: 1.5 });
  light.castShadow = true; light.shadow.mapSize.set(1024, 1024); light.shadow.bias = -.002;
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(94011);
  const plate = make(W, H), ctx = plate.getContext('2d');
  sky(ctx, rnd);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0x8090b8, 0x3a3c44, 3));
  const puddles = paving(scene, rnd);
  walls(scene, make, rnd);
  trough(scene);
  ctx.drawImage(stage.render(make, scene, stage.camera(VIEW), { exposure: 1.5, environment: [[0xffc888, [LANTERN[0], LANTERN[1], LANTERN[2] - 1], 3], [0x2a3448, [0, 20, 40], 1]] }), 0, 0);
  stage.dispose(scene);
  // the lane beyond the gate, faintly lit by a distant window
  const far = P([.6, 0, 40]);
  glow(ctx, far[0], far[1] - 20, 30, 20, '255,190,120', .4);
  const lamp = P(LANTERN);
  const tr = { spout: P([4, .9, 10.2]), surface: [P([2.7, .62, 9.7]), P([4.5, .62, 10.3])], spill: P([2.65, .62, 9.6]) };
  // puddles: dark mirrors with the lantern's light lying in them as a broken streak
  const pud = puddles.map(p => {
    const s = cam.project([p.x, 0, p.z]), k = cam.focal / s[2];
    const shape = wobble(Array.from({ length: 12 }, (_, i) => [s[0] + Math.cos(i / 12 * TAU) * p.r * k, s[1] + Math.sin(i / 12 * TAU) * p.r * k * .3]), p.r * k * .08, Math.floor(rnd() * 1e6), 6);
    fill(ctx, shape, 'rgba(30,38,54,.85)');
    ctx.strokeStyle = 'rgba(120,134,160,.25)'; ctx.lineWidth = 1; pathOf(ctx, shape); ctx.stroke();
    return { ...p, s, k, shape };
  });
  paint.applyTexture(ctx, make, 9401, .38, 0, 0, W, H, true);
  const floor = P([LANTERN[0], 0, LANTERN[2] - 1]);
  paint.lighting(make, { ambient: [.8, .84, .92], lights: [paint.LIGHT.lamp(lamp[0], lamp[1] + 40, .3, 480, 420), paint.LIGHT.lamp(floor[0], floor[1], .25, 520, 160)] })(ctx);
  const rain = paint.particles(rnd, 520, { kind: 'rain', near: .25, slant: .1 });
  const rings = Array.from({ length: 40 }, (_, i) => ({ p: pud[i % pud.length], dx: (rnd() - .5) * 1.4, offset: rnd(), turns: 2 + Math.floor(rnd() * 3) }));

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    // lamp light shivering in the puddles
    for (const p of pud) {
      if (Math.abs(p.s[0] - lamp[0]) > 400) continue;
      target.save(); pathOf(target, p.shape); target.clip();
      for (let i = 0; i < 6; i++) {
        const y = p.s[1] - p.k * p.r * .2 + i * 3, x = lamp[0] + (p.s[0] - lamp[0]) * .15 + Math.sin(TAU * (phase * 4 + i * .3 + p.x)) * 4;
        target.fillStyle = `rgba(255,200,130,${.35 - i * .05})`; target.fillRect(x - 10, y, 20, 2);
      }
      target.restore();
    }
    for (const r of rings) {
      if (!r.p) continue;
      const age = (phase * r.turns + r.offset) % 1, x = r.p.s[0] + r.dx * r.p.r * r.p.k * .5, y = r.p.s[1];
      target.strokeStyle = `rgba(170,184,206,${.5 * (1 - age) * Math.min(1, age * 12)})`; target.lineWidth = 1;
      target.beginPath(); target.ellipse(x, y, (2 + age * 16) * r.p.k / 120, (1 + age * 5) * r.p.k / 120, 0, 0, TAU); target.stroke();
    }
    // the trough spills: a thin sheet over the corner, and the drainpipe pours in
    const spill = .5 + .5 * Math.sin(TAU * phase * 6);                // the sheet's length breathes smoothly instead of stepping
    target.strokeStyle = 'rgba(180,196,220,.5)'; target.lineWidth = 2;
    target.beginPath(); target.moveTo(...tr.spout); target.lineTo(tr.spout[0] + Math.sin(TAU * phase * 8) * 1.5, tr.surface[0][1]); target.stroke();
    target.beginPath(); target.moveTo(tr.spill[0], tr.spill[1]); target.quadraticCurveTo(tr.spill[0] - 6, tr.spill[1] + 20, tr.spill[0] - 4, tr.spill[1] + 60 + spill * 4); target.stroke();
    const flicker = 1 + .08 * paint.loopNoise(phase, 3, 8);
    glow(target, lamp[0], lamp[1], 70, 70, '255,200,130', .55 * flicker);
    rain.draw(target, phase, '170,182,204');
  };
}

module.exports = {
  title: '빗소리만 남은 돌담 마당',
  slug: 'rain-in-the-stone-courtyard',
  sound: 'rain-street',
  createScene,
};

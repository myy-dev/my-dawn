'use strict';

// 24 · 복도 끝의 둥근 색유리 창
// A long, high corridor in an old stone building. At the far end, above a pair of doors, a round rose
// window of stained glass: a ring of petals in deep blue, ruby and amber around a gold centre, held in
// tracery. The first light outside sets it glowing, and its colours fall down the corridor as long
// coloured shapes over the worn flagstones and up the panelled walls. Dust hangs in the air; the colours
// strengthen and fade a little as clouds pass the sun.
// The corridor is 3D: flagstones, oak panelling, pilasters and arches, a vault, the end wall with the
// doors; low sun comes in through the round window and lies on the floor. The glass itself, its coloured
// pools, the passing clouds' breathing and the dust are 2D on top.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow } = paint;
const { THREE, box, cyl, panel, mat } = stage;

const VIEW = { x: 0, y: 1.6, z: 0, yaw: 0, pitch: -.1, focal: 1250, cx: 960, cy: 560 };
const HALF = 1.7, TOP = 5.4, END = 15, ROSE = { y: 3.8, r: 1.05 };
const SUN = [0, -.32, -1];
const COLS = ['40,70,170', '170,30,40', '220,150,40'];

function corridor(scene, rnd) {
  // flagstones: irregular rectangles in courses, each its own grey
  const stones = [];
  for (let z = 1; z < END;) { const d = .5 + rnd() * .4; for (let x = -HALF; x < HALF;) { const w = .5 + rnd() * .5, x1 = Math.min(HALF, x + w); stones.push([(x + x1) / 2, z + d / 2, x1 - x - .03, d - .03]); x = x1; } z += d; }
  const flags = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .04, 1), mat(0xffffff, { roughness: .8 }), stones.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  stones.forEach(([x, z, w, d], i) => { m.compose(p.set(x, -.02, -z), q, s.set(w, 1, d)); flags.setMatrixAt(i, m); const v = .32 + (rnd() - .5) * .08; flags.setColorAt(i, c.setRGB(v, v * .95, v * .92)); });
  flags.receiveShadow = true; scene.add(flags);
  box(scene, [0, -.06, 8], [HALF * 2, .03, 15], mat(0x141210));
  const plaster = mat(0x9a8c7c, { roughness: 1 }), oak = mat(0x4a3020, { roughness: .6 }), oakPanel = mat(0x5a3a26, { roughness: .55 }), stone = mat(0x5a524a, { roughness: .9 });
  for (const sd of [-1, 1]) {
    const x = sd * HALF;
    panel(scene, sd < 0 ? [x, 1] : [x, END], sd < 0 ? [x, END] : [x, 1], { top: TOP }, plaster);
    box(scene, [x - sd * .03, 0, (1 + END) / 2], [.06, 1.4, END - 1], oak);
    for (let pz = 1; pz < END; pz += 1.2) box(scene, [x - sd * .07, .15, pz + .6], [.03, 1.1, .96], oakPanel);
    box(scene, [x - sd * .08, 1.38, (1 + END) / 2], [.08, .05, END - 1], oak);
    for (let pz = 2.5; pz < END; pz += 3) box(scene, [x - sd * .1, 0, pz + .15], [.2, TOP - .6, .3], stone);
  }
  // transverse arches springing from the pilasters, and the barrel vault over them
  for (let pz = 2.5; pz < END; pz += 3) { const arch = new THREE.Mesh(new THREE.TorusGeometry(HALF - .1, .14, 8, 32, Math.PI), stone); arch.position.set(0, TOP - .6, -(pz + .15)); arch.castShadow = arch.receiveShadow = true; scene.add(arch); }
  const vault = new THREE.Mesh(new THREE.CylinderGeometry(HALF, HALF, END, 32, 1, true, -Math.PI / 2, Math.PI), mat(0x3a322a, { roughness: 1, side: THREE.BackSide }));
  vault.rotation.x = Math.PI / 2; vault.position.set(0, TOP - .6, -END / 2); vault.receiveShadow = true; scene.add(vault);
  // the end wall: the round window cut through it, the doors below under their arch
  const wall = new THREE.Shape([new THREE.Vector2(-HALF - .2, 0), new THREE.Vector2(HALF + .2, 0), new THREE.Vector2(HALF + .2, TOP + .5), new THREE.Vector2(-HALF - .2, TOP + .5)]);
  wall.holes.push(new THREE.Path().absarc(0, ROSE.y, ROSE.r, 0, TAU, true));
  const end = new THREE.Mesh(new THREE.ExtrudeGeometry(wall, { depth: .5, bevelEnabled: false, curveSegments: 48 }), mat(0x6a5e52, { roughness: 1 }));
  end.position.set(0, 0, -(END + .5)); end.castShadow = end.receiveShadow = true; scene.add(end);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(ROSE.r + .04, .07, 10, 48), mat(0x4a4038, { roughness: .8 })); ring.position.set(0, ROSE.y, -(END - .02)); scene.add(ring);
  const door = mat(0x3a2416, { roughness: .6 });
  for (const sd of [-1, 1]) box(scene, [sd * .35, 0, END - .03], [.69, 2.4, .06], door);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(.7, .7, .06, 24, 1, false, -Math.PI / 2, Math.PI), door); head.rotation.x = Math.PI / 2; head.scale.set(1, 1, .5); head.position.set(0, 2.4, -(END - .03)); scene.add(head);
  box(scene, [0, 0, END - .07], [.02, 2.4, .02], mat(0x1a100a));
  for (const sd of [-1, 1]) cyl(scene, [sd * .08, 1.1, END - .08], { r: .015, h: .12, seg: 8 }, mat(0xa8883a, { metalness: .8, roughness: .35 }));
}

// The rose: 12 petals in two rings and a centre, drawn at its projected centre in screen pixels.
function rose(ctx, R, c, light) {
  ctx.fillStyle = '#18141a'; ctx.beginPath(); ctx.arc(c[0], c[1], R * 1.02, 0, TAU); ctx.fill();
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU;
    for (const [rr, sz, col] of [[.72, .24, COLS[i % 2]], [.42, .17, COLS[(i + 1) % 3]]]) {
      const x = c[0] + Math.cos(a) * R * rr, y = c[1] + Math.sin(a) * R * rr;
      ctx.fillStyle = `rgba(${col},${.75 + .25 * light})`; ctx.beginPath(); ctx.ellipse(x, y, R * sz, R * sz * .7, a, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#18141a'; ctx.lineWidth = Math.max(1.5, R * .03); ctx.stroke();
    }
  }
  ctx.fillStyle = `rgba(240,200,90,${.8 + .2 * light})`; ctx.beginPath(); ctx.arc(c[0], c[1], R * .2, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#18141a'; ctx.lineWidth = Math.max(2, R * .04); ctx.beginPath(); ctx.arc(c[0], c[1], R * .2, 0, TAU); ctx.stroke();
  glow(ctx, c[0], c[1], R * 1.6, R * 1.6, '240,190,140', .2 * light);
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(24011);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0x8a8494, 0x3a2e24, 2.2));
  // the low sun beyond the window, its light coming down the corridor through the round opening
  const centre = [0, ROSE.y, END], t = ROSE.y / -SUN[1], landing = [0, 0, END + SUN[2] * t];
  const sun = new THREE.DirectionalLight(0xffc89a, 2.2);
  sun.position.set(0, ROSE.y - SUN[1] * 10, -(END - SUN[2] * 10)); sun.target.position.set(0, 0, -landing[2]);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.radius = 2;
  Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 6, bottom: -6, near: 1, far: 40 });
  scene.add(sun, sun.target);
  stage.lamp(scene, [0, ROSE.y, END - 1.2], { color: 0xffc89a, intensity: 2.5, distance: 9, decay: 1.4 });
  corridor(scene, rnd);
  const cam = stage.camera(VIEW);
  const room = stage.render(make, scene, cam, { exposure: 1.2 });
  stage.dispose(scene);
  const P = p => stage.toScreen(cam, p);
  const c = P(centre), R = P([ROSE.r, ROSE.y, END])[0] - c[0];
  // each petal's colour lands on the floor along the sunlight, stretched toward us
  const pools = [];
  for (let i = 0; i < 12; i++) for (const [rr, col] of [[.72, COLS[i % 2]], [.42, COLS[(i + 1) % 3]]]) {
    const a = i / 12 * TAU, p = [Math.cos(a) * ROSE.r * rr, ROSE.y - Math.sin(a) * ROSE.r * rr, END];
    const tt = p[1] / -SUN[1], f = [p[0] + SUN[0] * tt, 0, p[2] + SUN[2] * tt];
    if (f[2] < 1.5) continue;
    const k = VIEW.focal / f[2];
    pools.push({ at: P(f), col, len: k * 1.2, w: k * .28 });
  }
  const motes = Array.from({ length: 80 }, () => ({ x: lerp(-HALF, HALF, rnd()), y: lerp(.3, 4.5, rnd()), z: lerp(3, END - 1, rnd()), lag: rnd() * TAU, turns: 1 + Math.floor(rnd() * 2) }));

  return (target, input) => {
    const phase = input - Math.floor(input);
    const light = .7 + .3 * Math.sin(TAU * phase) * Math.sin(TAU * phase * 2 + .5);
    target.fillStyle = '#0e0c10'; target.fillRect(0, 0, W, H);
    target.drawImage(room, 0, 0);
    rose(target, R, c, light);
    target.save(); target.globalCompositeOperation = 'lighter';
    for (const p of pools) { target.fillStyle = `rgba(${p.col},${.32 * light})`; target.beginPath(); target.ellipse(p.at[0], p.at[1], p.w, p.len * .2, 0, 0, TAU); target.fill(); }
    const beam = target.createLinearGradient(c[0], c[1], c[0], H);
    beam.addColorStop(0, `rgba(230,190,150,${.1 * light})`); beam.addColorStop(1, 'rgba(230,190,150,0)');
    target.fillStyle = beam; target.beginPath(); target.moveTo(c[0] - R, c[1]); target.lineTo(c[0] + R, c[1]); target.lineTo(1500, H); target.lineTo(420, H); target.fill();
    for (const m of motes) {
      const s = P([m.x + Math.sin(TAU * phase * m.turns + m.lag) * .1, m.y + Math.cos(TAU * phase * m.turns + m.lag) * .06, m.z]);
      glow(target, s[0], s[1], 2, 2, '255,230,200', .35 * light);
    }
    target.restore();
  };
}

module.exports = {
  title: '복도 끝의 둥근 색유리 창',
  slug: 'rose-glass-at-hall-end',
  sound: 'room-wind',
  createScene,
};

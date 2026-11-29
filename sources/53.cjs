'use strict';

// 53 · 이끼가 번진 오래된 돌담
// An old dry-stone wall running through the woods at first light, seen along its length so it curves away
// from us into the trees. Its stones are rounded fieldstones of many sizes, settled and leaning, thick with
// moss on their tops and north faces, ferns and a sapling growing from the joints. A little stream runs
// beside it over pale stones, glinting; drops fall from the leaves after the night's rain.
// The wood is 3D: the forest floor, trunks fading into the haze, the stream over its stones, and the wall
// stone by stone, each with its cushion of moss. The fern in the joints, the glints and the drips are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, glow, shade } = paint;
const { THREE, cyl, mat, painted } = stage;

const VIEW = { x: 0, y: 1.1, z: 0, yaw: .3, pitch: -.04, focal: 1100, cx: 960, cy: 560 };
const wallAt = t => [-1.2 + Math.sin(t * 2.2) * 2.2 + t * 6, 0, 1.5 + t * 40];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

function floor(scene, make, rnd) {
  const litter = painted(make, 256, 256, (c, w, h) => { c.fillStyle = '#4a5434'; c.fillRect(0, 0, w, h); for (let i = 0; i < 1200; i++) { c.fillStyle = shade(rnd() < .5 ? [70, 90, 50] : [100, 80, 50], (rnd() - .5) * 30, .8); c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 2 + rnd() * 5, 1 + rnd() * 2, rnd() * 3, 0, TAU); c.fill(); } });
  litter.wrapS = litter.wrapT = THREE.RepeatWrapping; litter.repeat.set(20, 20);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: litter, roughness: 1 }));
  ground.position.z = -50; ground.receiveShadow = true; scene.add(ground);
  const bark = mat(0x464a40, { roughness: 1 });
  for (let i = 0; i < 70; i++) { const z = 6 + rnd() ** 1.2 * 50, x = (rnd() - .5) * z * 2.4 + 8 + z * .3, r = .18 + rnd() * .25; cyl(scene, [x, 0, z], { r: r * 1.2, rTop: r * .8, h: 20, seg: 10 }, bark); }
}

// The stream beside the wall: a strip of dark glassy water, and pale stones scattered in it.
function stream(scene, rnd) {
  const g = new THREE.PlaneGeometry(1, 1, 1, 40), pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) { const t = 1 - uv.getY(i), w = wallAt(t), off = uv.getX(i) ? 1.9 + t * .5 : 1; pos.setXYZ(i, w[0] + off, .012, -w[2]); }
  g.computeVertexNormals();
  scene.add(new THREE.Mesh(g, mat(0x22302c, { roughness: .05, metalness: .3, side: THREE.DoubleSide })));
  const stones = [];
  for (let i = 0; i < 160; i++) { const t = rnd() ** 1.4, w = wallAt(t); stones.push([...add(w, [1 + rnd() * (1 + t * .5), 0, 0]), .05 + rnd() * .12]); }
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mat(0xffffff, { roughness: .6 }), stones.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  stones.forEach(([x, y, z, r], i) => { m.compose(p.set(x, y, -z), q, s.set(r * 1.3, r * .5, r)); mesh.setMatrixAt(i, m); const v = .32 + (rnd() - .5) * .1; mesh.setColorAt(i, c.setRGB(v, v * .97, v * .9)); });
  mesh.receiveShadow = true; scene.add(mesh);
}

// The wall: courses of rounded fieldstones along its line, settled and leaning, each with a moss cushion.
function wall(scene, rnd) {
  const stones = [];
  for (let t = 0; t < 1; t += .004 + t * .006) for (let c = 0; c < 4; c++) {
    if (c === 3 && rnd() < .4) continue;
    stones.push({ p: add(wallAt(t), [(rnd() - .5) * .3, c * .24 + rnd() * .05, (rnd() - .5) * .2]), r: .16 + rnd() * .14 });
  }
  const geo = new THREE.IcosahedronGeometry(1, 1), gp = geo.attributes.position;
  for (let i = 0; i < gp.count; i++) { const f = 1 + .12 * paint.noise(gp.getX(i) * 3, gp.getY(i) * 3, gp.getZ(i) * 3); gp.setXYZ(i, gp.getX(i) * f, gp.getY(i) * f, gp.getZ(i) * f); }
  geo.computeVertexNormals();
  const rocks = new THREE.InstancedMesh(geo, mat(0xffffff, { roughness: .9, flatShading: true }), stones.length);
  const moss = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 6, 0, TAU, 0, Math.PI / 2), mat(0xffffff, { roughness: 1 }), stones.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  stones.forEach(({ p: [x, y, z], r }, i) => {
    q.setFromEuler(e.set((rnd() - .5) * .4, rnd() * 3, (rnd() - .5) * .4));
    m.compose(p.set(x, y + r * .7, -z), q, s.set(r * 1.3, r * .8, r)); rocks.setMatrixAt(i, m);
    const v = .3 + (rnd() - .5) * .1; rocks.setColorAt(i, c.setRGB(v, v * .97, v * .9));
    m.compose(p.set(x, y + r * 1.3, -z), q, s.set(r * 1.2, r * .35, r * .95)); moss.setMatrixAt(i, m);
    moss.setColorAt(i, c.setHSL(.27, .5, .2 + (rnd() - .5) * .06));
  });
  rocks.castShadow = rocks.receiveShadow = true; moss.castShadow = moss.receiveShadow = true;
  scene.add(rocks, moss);
  // a young sapling from the joints further along
  const sp = add(wallAt(.2), [0, .9, 0]);
  cyl(scene, sp, { r: .02, h: 1.2, seg: 6 }, mat(0x4a3a2a));
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(.35, 1), mat(0x5a8a3c, { roughness: .8, flatShading: true })); crown.scale.set(1, .8, 1); crown.castShadow = true; scene.add(stage.at(crown, sp[0], sp[1] + 1.2, sp[2]));
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(53011);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x82927f, .035);
  scene.add(new THREE.HemisphereLight(0xc8d4c0, 0x2a3420, 1.6));
  const dawn = new THREE.DirectionalLight(0xf0ecd0, 1.4); dawn.position.set(20, 18, 50); dawn.target.position.set(0, 0, -10);
  dawn.castShadow = true; dawn.shadow.mapSize.set(2048, 2048); dawn.shadow.radius = 3; Object.assign(dawn.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 120 });
  scene.add(dawn, dawn.target);
  floor(scene, make, rnd);
  stream(scene, rnd);
  wall(scene, rnd);
  const cam = stage.camera(VIEW);
  const P = p => stage.toScreen(cam, p);
  const wood = stage.render(make, scene, cam, { exposure: 1.15 });
  stage.dispose(scene);
  const plate = make(W, H), ctx = plate.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, H); [[0, '#3a4a40'], [.45, '#8a9a84'], [.6, '#5a6a50'], [1, '#1e2618']].forEach(([t, c]) => sky.addColorStop(t, c));
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  glow(ctx, 1300, 380, 600, 400, '230,230,200', .35);
  ctx.drawImage(wood, 0, 0);
  // a fern growing out of the wall near us
  const fern = P(add(wallAt(.06), [0, .7, 0]));
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i - 4) * .3, l = 80 + rnd() * 40;
    ctx.strokeStyle = '#3a5a2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(...fern); ctx.quadraticCurveTo(fern[0] + Math.cos(a) * l * .6, fern[1] + Math.sin(a) * l * .8, fern[0] + Math.cos(a) * l, fern[1] + Math.sin(a) * l * .7 + l * .3); ctx.stroke();
    for (let p = 1; p < 8; p++) { const t = p / 8, x = fern[0] + Math.cos(a) * l * t, y = fern[1] + Math.sin(a) * l * t * .7; ctx.fillStyle = '#4a7034'; ctx.beginPath(); ctx.ellipse(x, y, 10 * (1 - t * .6), 3, a + 1.4, 0, TAU); ctx.fill(); }
  }
  const drops = paint.particles(rnd, 24, { kind: 'rain', near: .4, slant: .02, speed: .5 });
  const glints = Array.from({ length: 30 }, () => { const t = rnd() ** 1.3, w = wallAt(t); return { p: P(add(w, [1.2 + rnd() * .8, 0, 0])), offset: rnd() }; });

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    for (const g of glints) {
      const a = Math.max(0, Math.sin(TAU * (phase * 3 + g.offset))) ** 4;
      target.fillStyle = `rgba(240,244,230,${a * .6})`; target.fillRect(g.p[0] - 6, g.p[1], 12, 1.5);
    }
    drops.draw(target, phase, '210,220,210');
  };
}

module.exports = {
  title: '이끼가 번진 오래된 돌담',
  slug: 'moss-on-the-old-garden-wall',
  sound: 'forest',
  createScene,
};

'use strict';

// 11 · 유리 온실에 맺힌 새벽 이슬
// Inside an old iron-framed glasshouse just before dawn. Slender cast-iron ribs arch overhead and divide
// the glass into panes; beyond them the garden is blue and the sky is beginning to pale. Inside it is warm
// and the glass is fogged with condensation: beads gather on every pane and now and then one runs down,
// leaving a clear trail. Slatted staging benches carry rows of terracotta pots: ferns, geraniums, a lemon
// tree, cuttings under a bell jar; a watering can stands on the brick floor.
// The ironwork, benches, pots, plants and floor are 3D in the soft light of the paling sky; the garden
// beyond, the fogged glass and the running drops are 2D (the garden and fog under the 3D, drops on top).
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, glow } = paint;
const { THREE, box, cyl, mat } = stage;

const VIEW = { x: 0, y: 1.5, z: 0, yaw: 0, pitch: .12, focal: 900, cx: 960, cy: 600 };
const HALF = 3.2, EAVE = 2.6, RIDGE = 4.6, LENGTH = 22, BENCH = .82;

// The glasshouse cross-section: straight walls to the eave, then a curved roof to the ridge (t 0..1).
const section = t => {
  if (t < .25) return [-HALF, EAVE * t / .25];
  if (t > .75) return [HALF, EAVE * (1 - t) / .25];
  const a = Math.PI * (1 - (t - .25) / .5); return [Math.cos(a) * HALF, EAVE + Math.sin(a) * (RIDGE - EAVE)];
};

function outside(ctx, rnd) {
  const g = ctx.createLinearGradient(0, 0, 0, H); [[0, '#2a3a5a'], [.5, '#6a7a96'], [.7, '#8a8a9c'], [1, '#3a4a4a']].forEach(([t, c]) => g.addColorStop(t, c));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  glow(ctx, 960, 560, 700, 300, '230,214,200', .3);
  for (let i = 0; i < 40; i++) glow(ctx, rnd() * W, 540 + rnd() * 80, 60 + rnd() * 120, 40 + rnd() * 60, '40,56,52', .7);
  // the fog of condensation on the glass, beaded
  ctx.fillStyle = 'rgba(200,210,214,.18)'; ctx.fillRect(0, 0, W, 700);
  for (let i = 0; i < 3000; i++) {
    const x = rnd() * W, y = rnd() ** 1.4 * 700, r = .6 + rnd() * 2.4;
    ctx.fillStyle = `rgba(230,236,240,${.2 + rnd() * .3})`; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(40,50,60,.25)'; ctx.beginPath(); ctx.arc(x + r * .3, y + r * .3, r * .5, 0, TAU); ctx.fill();
  }
}

// Cast-iron ribs every 1.5 m down the house and purlins running its length.
function ironwork(scene) {
  const iron = mat(0x2a3234, { roughness: .5, metalness: .5 });
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 41 }, (_, i) => { const [x, y] = section(i / 40); return new THREE.Vector3(x, y, 0); }));
  for (let z = 1.5; z <= LENGTH; z += 1.5) { const rib = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, .035, 6), iron); rib.position.z = -z; rib.castShadow = true; scene.add(rib); }
  for (let t = 0; t <= 1.001; t += 1 / 16) { const [x, y] = section(t); cyl(scene, [x, y, 1.5], { r: .015, h: LENGTH - 1.5, seg: 5 }, iron, { rot: [Math.PI / 2, 0, 0] }); }
}

// A damp brick floor in herringbone.
function floor(scene, rnd) {
  const spots = [];
  for (let z = 1.2; z < LENGTH; z += .2) for (let x = -HALF; x < HALF; x += .2) spots.push([x + (Math.round(z / .2) % 2) * .1, z, Math.round((x + z) / .2) % 2]);
  const bricks = new THREE.InstancedMesh(new THREE.BoxGeometry(.25, .04, .12), mat(0xffffff, { roughness: .6 }), spots.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(), c = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
  spots.forEach(([x, z, flip], i) => { m.compose(p.set(x, -.02, -z), q.setFromAxisAngle(up, flip ? Math.PI / 4 : -Math.PI / 4), s); bricks.setMatrixAt(i, m); bricks.setColorAt(i, c.setHSL(.04, .4, .26 + (rnd() - .5) * .06)); });
  bricks.receiveShadow = true; scene.add(bricks);
  box(scene, [0, -.05, LENGTH / 2], [HALF * 2, .02, LENGTH], mat(0x4a3428));
}

// A slatted staging bench down one side, with its row of pots and plants.
function bench(scene, rnd, side, leaves) {
  const x0 = side * HALF * .55, wood = mat(0x6e5a42, { roughness: .8 });
  for (let z = 2; z < 16; z += 2.5) for (const dx of [-.4, .4]) box(scene, [x0 + dx * side, 0, z], [.05, BENCH - .04, .05], mat(0x3a3026));
  for (let sl = 0; sl < 6; sl++) box(scene, [x0 + (-.38 + sl * .18) * side, BENCH - .04, 8.8], [.14, .03, 14.4], mat(new THREE.Color().setHSL(.08, .25, .32 + (rnd() - .5) * .08), { roughness: .8 }));
  box(scene, [x0 + .05 * side, BENCH - .12, 1.6], [1, .08, .04], wood);
  const terracotta = mat(0xb8643e, { roughness: .9 });
  for (let z = 2.2; z < 15; z += .7 + rnd() * .6) {
    const x = x0 + (rnd() - .5) * .3 * side, r = .12 + rnd() * .06, h = r * 1.1;
    cyl(scene, [x, BENCH, z], { r: r * .75, rTop: r, h, seg: 18 }, terracotta);
    cyl(scene, [x, BENCH + h, z], { r: r * 1.08, h: r * .18, seg: 18 }, mat(0xc4724a, { roughness: .9 }));
    cyl(scene, [x, BENCH + h + r * .1, z], { r: r * .95, h: .005, seg: 18 }, mat(0x2a1a10), { cast: false });
    const kind = Math.floor(rnd() * 3), top = [x, BENCH + h + r * .12, z];
    for (let l = 0; l < 24; l++) {
      const a = rnd() * TAU, lift = kind === 0 ? .5 + rnd() * .5 : .3 + rnd() * .9, len = r * (1.2 + rnd() * 1.8);
      leaves.push({ at: [top[0] + Math.cos(a) * len * .5, top[1] + len * lift * .5, top[2] + Math.sin(a) * len * .5], yaw: a, pitch: kind === 0 ? -.6 + lift * .5 : (rnd() - .5) * .8, size: kind === 0 ? [len * 1.3, .03, len * .32] : [r * 1, .05, r * .75], tone: kind === 0 ? [.3, .35, .3] : kind === 1 ? [.27, .4, .3] : [.3, .35, .24] });
    }
    if (kind === 1 && rnd() < .6) for (let f = 0; f < 5; f++) { const fl = new THREE.Mesh(new THREE.SphereGeometry(r * .12, 8, 6), mat(0xc03a3a, { roughness: .7 })); scene.add(stage.at(fl, top[0] + (rnd() - .5) * r * .4, top[1] + r * 1.4 + (rnd() - .5) * r * .3, top[2] + (rnd() - .5) * r * .4)); }
  }
}

// Every leaf in the house as one instanced mesh, each its own green.
function foliage(scene, leaves) {
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(.5, 8, 5), mat(0xffffff, { roughness: .6 }), leaves.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  leaves.forEach((l, i) => { m.compose(p.set(l.at[0], l.at[1], -l.at[2]), q.setFromEuler(e.set(0, -l.yaw, l.pitch, 'YXZ')), s.set(...l.size)); mesh.setMatrixAt(i, m); mesh.setColorAt(i, c.setHSL(l.tone[0], l.tone[1], l.tone[2] * (.8 + (i % 7) * .06))); });
  mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh);
}

// Cuttings under a glass bell jar at the front of the left bench, and a watering can on the floor.
function jarAndCan(scene) {
  const jar = new THREE.Mesh(new THREE.SphereGeometry(.16, 24, 12, 0, TAU, 0, Math.PI / 2), mat(0xdce8ec, { roughness: .05, transparent: true, opacity: .25 }));
  jar.scale.y = 1.4; scene.add(stage.at(jar, -1.7, BENCH, 1.9, { cast: false }));
  cyl(scene, [-1.7, BENCH + .22, 1.9], { r: .02, h: .04, seg: 10 }, mat(0xdce8ec, { roughness: .05, transparent: true, opacity: .4 }), { cast: false });
  for (let i = 0; i < 4; i++) cyl(scene, [-1.7 + (i - 1.5) * .05, BENCH, 1.9], { r: .004, h: .12, seg: 5 }, mat(0x4a7a3a), { rot: [0, 0, (i - 1.5) * .15] });
  const tin = mat(0x7a8c8c, { metalness: .25, roughness: .5 });
  cyl(scene, [.5, 0, 3.2], { r: .16, rTop: .14, h: .26, seg: 24 }, tin);
  const spout = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(.64, .1, -3.2), new THREE.Vector3(.92, .34, -3.2)), 4, .015, 8), tin); spout.castShadow = true; scene.add(spout);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(.12, .012, 6, 20, Math.PI), tin); handle.position.set(.5, .26, -3.2); scene.add(handle);
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(11011);
  const scene = new THREE.Scene();
  stage.lights(scene, { sky: 0xb8c4dc, ground: 0x4a3a2c, hemi: 1.6, moon: { color: 0xf0e2d4, intensity: .9, from: [2, 9, 40], to: [0, 0, 8], span: 14, far: 80 } });
  ironwork(scene);
  floor(scene, rnd);
  const leaves = [];
  bench(scene, rnd, -1, leaves); bench(scene, rnd, 1, leaves);
  foliage(scene, leaves);
  jarAndCan(scene);
  const room = stage.render(make, scene, stage.camera(VIEW), { exposure: 1.1 });
  stage.dispose(scene);
  const plate = make(W, H), ctx = plate.getContext('2d');
  outside(ctx, rnd);
  ctx.drawImage(room, 0, 0);
  const runs = Array.from({ length: 10 }, () => ({ x: rnd() * W, y: rnd() * 200, offset: rnd(), len: 200 + rnd() * 300 }));

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    // drops running down the glass, each clearing a trail behind it
    for (const r of runs) {
      const t = (phase + r.offset) % 1, y = r.y + t * r.len;
      target.strokeStyle = 'rgba(120,140,160,.25)'; target.lineWidth = 3;
      target.beginPath(); target.moveTo(r.x, r.y); target.lineTo(r.x + Math.sin(t * 6) * 2, y); target.stroke();
      target.fillStyle = 'rgba(240,244,248,.8)'; target.beginPath(); target.arc(r.x + Math.sin(t * 6) * 2, y, 3, 0, TAU); target.fill();
    }
  };
}

module.exports = {
  title: '유리 온실에 맺힌 새벽 이슬',
  slug: 'glasshouse-before-dawn',
  sound: 'drips',
  createScene,
};

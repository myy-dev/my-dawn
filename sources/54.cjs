'use strict';

// 54 · 숲속 안개가 덮은 돌계단
// Old stone steps climbing a wooded slope into fog. Each step is a slab of its own size, its nose worn
// round, moss in the risers' joints; they turn a little as they climb and vanish into white. Cedars stand
// on both sides, straight and tall, their lower trunks dark and their tops lost. The fog moves slowly up the
// slope in banks; ferns at the foot of the steps sway in a breath of air.
// The slope, the steps (each its own slab, moss at its foot) and the cedars are 3D and fade into the fog
// with distance. The banks of fog climbing the slope and the swaying ferns are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow, shade } = paint;
const { THREE, box, cyl, mat, painted } = stage;

const VIEW = { x: 0, y: 1.5, z: 0, yaw: 0, pitch: .16, focal: 1050, cx: 960, cy: 640 };
const slope = z => Math.max(0, z - 1.5) * .55;
const stairAt = t => [Math.sin(t * 2.4) * .9, 0, lerp(1.6, 26, t)];

function hillside(scene, make, rnd) {
  const litter = painted(make, 256, 256, (c, w, h) => { c.fillStyle = '#3a4430'; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { c.fillStyle = shade(rnd() < .6 ? [50, 70, 40] : [90, 76, 52], (rnd() - .5) * 30, .8); c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 2 + rnd() * 4, 1 + rnd() * 1.5, rnd() * 3, 0, TAU); c.fill(); } });
  litter.wrapS = litter.wrapT = THREE.RepeatWrapping; litter.repeat.set(10, 16);
  const g = new THREE.PlaneGeometry(40, 40, 20, 60); g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) { const z = -pos.getZ(i) + 18; pos.setXYZ(i, pos.getX(i), slope(z) - .05 + .15 * paint.noise(pos.getX(i) / 3, z / 3, 2), -z); }
  g.computeVertexNormals();
  const ground = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: litter, roughness: 1 })); ground.receiveShadow = true; scene.add(ground);
}

// The steps: slabs of their own size, a little skewed, a rounded nose, moss along the riser's foot.
function steps(scene, rnd) {
  for (let i = 0; i < 34; i++) {
    const c = stairAt(i / 34), z0 = c[2], z1 = stairAt((i + 1) / 34)[2], y0 = slope(z0), h = slope(z1) - y0 + .04 + rnd() * .03, half = .9 + rnd() * .3, skew = (rnd() - .5) * .15;
    const stone = mat(new THREE.Color().setRGB(.36, .36, .34).offsetHSL(0, 0, (rnd() - .5) * .08), { roughness: .9 });
    box(scene, [c[0], y0 - .5, (z0 + z1) / 2], [half * 2, .5 + h, z1 - z0 + .05], stone, { rot: [0, skew, 0] });
    cyl(scene, [c[0] - half, y0 + h - .04, z0], { r: .04, h: half * 2, seg: 8 }, stone, { rot: [0, skew, -Math.PI / 2] });
    box(scene, [c[0], y0 - .02, z0 - .03], [half * 2, .05, .04], mat(0x40602c, { roughness: 1 }), { rot: [0, skew, 0], cast: false });
  }
}

// A cedar: a tall straight trunk, dark low down, its stringy bark in long fibres, its crown lost in fog.
function cedars(scene, make, rnd) {
  const bark = painted(make, 64, 256, (c, w, h) => { c.fillStyle = '#5a4234'; c.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(20,14,12,${.3 + rnd() * .3})`; c.lineWidth = 1 + rnd() * 2; const x = rnd() * w; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + (rnd() - .5) * 6, h); c.stroke(); } });
  bark.wrapS = bark.wrapT = THREE.RepeatWrapping; bark.repeat.set(2, 4);
  const m = new THREE.MeshStandardMaterial({ map: bark, roughness: 1 });
  for (let i = 0; i < 40; i++) {
    const z = 2.5 + rnd() ** 1.2 * 26, side = rnd() < .5 ? -1 : 1, x = stairAt((z - 1.6) / 24.4)[0] + side * (2 + rnd() * 6), r = .3 + rnd() * .2;
    cyl(scene, [x, slope(z) - .2, z], { r: r * 1.3, rTop: r * .8, h: 26, seg: 14 }, m);
  }
}

function makeFerns(rnd, P) {
  return Array.from({ length: 16 }, (_, i) => {
    const side = i % 2 ? 1 : -1, z = 1.6 + rnd() * 5, x = stairAt((z - 1.6) / 24.4)[0] + side * (1.3 + rnd() * .8);
    return { p: P([x, slope(z), z]), k: VIEW.focal / (z * Math.cos(VIEW.pitch)), side, lag: rnd() * TAU, fronds: 5 + Math.floor(rnd() * 4) };
  });
}
function fern(ctx, f, sway) {
  for (let i = 0; i < f.fronds; i++) {
    const a = -Math.PI / 2 + (i / (f.fronds - 1) - .5) * 2.4 + sway, l = f.k * (.5 + (i % 3) * .1);
    const tip = [f.p[0] + Math.cos(a) * l, f.p[1] + Math.sin(a) * l * .6 + l * .2];
    ctx.strokeStyle = '#3a5a2a'; ctx.lineWidth = Math.max(1, f.k * .01);
    ctx.beginPath(); ctx.moveTo(...f.p); ctx.quadraticCurveTo(f.p[0] + Math.cos(a) * l * .6, f.p[1] - l * .4, ...tip); ctx.stroke();
    for (let p = 1; p < 10; p++) {
      const t = p / 10, u = 1 - t, x = u * u * f.p[0] + 2 * u * t * (f.p[0] + Math.cos(a) * l * .6) + t * t * tip[0], y = u * u * f.p[1] + 2 * u * t * (f.p[1] - l * .4) + t * t * tip[1];
      ctx.fillStyle = '#4a7a34'; ctx.beginPath(); ctx.ellipse(x, y, f.k * .05 * (1 - t * .6), f.k * .012, a + 1.3, 0, TAU); ctx.ellipse(x, y, f.k * .05 * (1 - t * .6), f.k * .012, a - 1.3, 0, TAU); ctx.fill();
    }
  }
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(54011);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xc4cac8, .085);
  scene.add(new THREE.HemisphereLight(0xdce2e0, 0x3a4030, 2));
  const soft = new THREE.DirectionalLight(0xe8ece8, .8); soft.position.set(-6, 14, 20); soft.target.position.set(0, 0, -6);
  soft.castShadow = true; soft.shadow.mapSize.set(2048, 2048); soft.shadow.radius = 4; Object.assign(soft.shadow.camera, { left: -12, right: 12, top: 14, bottom: -14, near: 1, far: 60 });
  scene.add(soft, soft.target);
  hillside(scene, make, rnd);
  steps(scene, rnd);
  cedars(scene, make, rnd);
  const cam = stage.camera(VIEW);
  const P = p => stage.toScreen(cam, p);
  const slopeImg = stage.render(make, scene, cam, { exposure: 1.1 });
  stage.dispose(scene);
  const plate = make(W, H), ctx = plate.getContext('2d');
  ctx.fillStyle = '#c4cac8'; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(slopeImg, 0, 0);
  const ferns = makeFerns(rnd, P);
  // fog banks that climb the slope, wrapping
  const fog = make(W, H * 2), fc = fog.getContext('2d');
  for (let i = 0; i < 50; i++) { const y = rnd() * H * 2; for (const dy of [0, -H * 2, H * 2]) glow(fc, rnd() * W, y + dy, 300 + rnd() * 500, 60 + rnd() * 80, '214,218,214', .2); }
  const top = P(stairAt(.35))[1];

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    target.save(); target.beginPath(); target.rect(0, 0, W, top); target.clip();
    const y = (phase * H * 2) % (H * 2);
    target.drawImage(fog, 0, -y); target.drawImage(fog, 0, H * 2 - y);
    target.restore();
    for (const f of ferns) fern(target, f, .05 * Math.sin(TAU * phase * 2 + f.lag));
  };
}

module.exports = {
  title: '숲속 안개가 덮은 돌계단',
  slug: 'quiet-fog-on-the-stone-steps',
  sound: 'leaves',
  createScene,
};

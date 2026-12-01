'use strict';

// 62 · 별똥별을 기다리는 고원
// A high grassy plateau on a clear moonless night in meteor season. Someone has left a camp mat and a
// rolled sleeping bag on the short grass, a thermos and a cup beside them, and a small telescope on its
// tripod pointing up. The plateau's edge falls away to a sea of low hills under faint mist. The whole sky
// is stars, the Milky Way rising from the hills. Every so often a meteor streaks across and fades; the
// short grass shivers in a light wind.
// The camp is 3D: the ridged mat, the rolled sleeping bag with its straps, the thermos and cup, and the
// telescope on its tripod, in faint starlight. The sky, the hills, the grass and the meteors are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow, shade, camera, noise } = paint;
const { THREE, box, cyl, mat } = stage;

const VIEW = { x: 0, y: 1.2, z: 0, yaw: .06, pitch: -.12, focal: 1000, cx: 960, cy: 640 };
const cam = camera(VIEW);
const P = p => { const s = cam.project(p); return [s[0], s[1]]; };
const HORIZON = cam.project([Math.sin(.06) * 1e6, 1.2, Math.cos(.06) * 1e6])[1];

const V3 = ([x, y, z]) => new THREE.Vector3(x, y, -z);

function camp(scene) {
  // the mat, its ridges, and the sleeping bag rolled at its head with two straps
  const pad = box(scene, [-.4, 0, 4.4], [1.8, .018, 2], mat(0x3a4a78, { roughness: .8 }), { rot: [0, .1, 0] });
  for (let r = 1; r < 6; r++) box(scene, [-.4 + (r / 6 - .5) * .2, .018, 3.4 + r / 3], [1.78, .012, .05], mat(0x1c2438, { roughness: .8 }), { rot: [0, .1, 0] });
  const bag = cyl(scene, [-1.2, .2, 5.3], { r: .2, h: 1.4, seg: 20 }, mat(0x8a3a2c, { roughness: .9 }), { rot: [0, 0, -Math.PI / 2] });
  for (const x of [-.85, -.15]) { const strap = new THREE.Mesh(new THREE.TorusGeometry(.205, .018, 6, 24), mat(0x1a1414)); strap.rotation.y = Math.PI / 2; strap.position.copy(V3([x, .2, 5.3])); strap.castShadow = true; scene.add(strap); }
  // the thermos and its cup
  cyl(scene, [.8, 0, 3.6], { r: .05, h: .32, seg: 18 }, mat(0x3a7a64, { roughness: .4, metalness: .3 }));
  cyl(scene, [.8, .32, 3.6], { r: .055, h: .06, seg: 18 }, mat(0x1a1a1a, { roughness: .5 }));
  cyl(scene, [1.05, 0, 3.4], { r: .036, rTop: .046, h: .08, seg: 16, open: true }, mat(0xc8c4bc, { roughness: .5, side: THREE.DoubleSide }));
  // the telescope: three legs from the head, the tube tilted up toward the sky, a dark dew cap
  const head = [1.8, 1.3, 6], legs = mat(0x0c0e14, { roughness: .5, metalness: .5 });
  for (const foot of [[1.4, 0, 6.2], [2.2, 0, 6.2], [1.8, 0, 5.6]]) { const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(V3(head), V3(foot)), 1, .015, 6), legs); t.castShadow = true; scene.add(t); }
  const scope = new THREE.Group(); scope.position.copy(V3(head)); scope.rotation.set(.35, 0, -(Math.PI / 2 - .9), 'YXZ'); scene.add(scope);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .9, 20), mat(0x9a9ea8, { roughness: .35, metalness: .3 })); tube.position.y = .35; tube.castShadow = true; scope.add(tube);
  const dew = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .12, 20, 1, true), mat(0x1a1a1e, { side: THREE.DoubleSide })); dew.position.y = .84; scope.add(dew);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(12, 12).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: 0x02040a, opacity: .5 }));
  ground.position.copy(V3([0, 0, 5])); ground.receiveShadow = true; scene.add(ground);
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(62011);
  const plate = make(W, H), ctx = plate.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON); sky.addColorStop(0, '#02040a'); sky.addColorStop(.75, '#0a1222'); sky.addColorStop(1, '#1a2236');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // Milky Way rising almost vertically from the hills at the right
  const band = t => [lerp(1500, 700, t) + 120 * Math.sin(t * 3), lerp(HORIZON + 30, -200, t)];
  // the band: a broad soft spine first, then fine mottling spread like a bell curve across it, so it reads
  // as one glowing river of stars rather than separate blotches
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
  for (let i = 0; i <= 60; i++) { const [x, y] = band(i / 60); glow(ctx, x, y, 230, 120, '150,164,210', .05 * (1 - i / 80)); }
  for (let i = 0; i < 1100; i++) { const t = rnd(), [x, y] = band(t); glow(ctx, x + gauss() * 160, y + gauss() * 30, 24 + rnd() * 46, 18 + rnd() * 36, rnd() < .75 ? '170,180,220' : '230,210,180', .03 * (1 - t * .6)); }
  for (let i = 0; i < 4000; i++) { const t = rnd(), [x, y] = band(t); if (y > HORIZON) continue; ctx.fillStyle = `rgba(230,236,255,${.15 + rnd() * .5})`; ctx.fillRect(x + gauss() * 150, y + gauss() * 20, 1, 1); }
  // the dark dust lane: a thin wandering rift just off the spine, made of small elongated shadows
  for (let i = 0; i < 70; i++) { const t = .03 + i / 70 * .7, [x, y] = band(t); glow(ctx, x - 30 + 40 * Math.sin(t * 9), y, 14 + rnd() * 10, 26 + rnd() * 20, '2,4,10', .12); }
  paint.starfield(ctx, rnd, 1200, HORIZON);
  // distant hills in layers with mist between
  for (let l = 0; l < 4; l++) {
    const base = HORIZON + 6 + l * 10, tone = [22 + l * 4, 28 + l * 4, 42 + l * 4];
    ctx.fillStyle = shade(tone, 0); ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 20) ctx.lineTo(x, base - 30 * (noise(x / (300 - l * 50), l, 7) - .3) - 10 * noise(x / 60, l, 8));
    ctx.lineTo(W, H); ctx.fill();
    glow(ctx, 960, base + 6, 1400, 10, '90,100,130', .18);
  }
  // the plateau: short grass sloping to an edge, darker near
  const edgeY = HORIZON + 60;
  const g = ctx.createLinearGradient(0, edgeY, 0, H); g.addColorStop(0, '#1e2a26'); g.addColorStop(1, '#0a100e');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, edgeY + 20); for (let x = 0; x <= W; x += 30) ctx.lineTo(x, edgeY + 12 * Math.sin(x / 300) + 8 * noise(x / 80, 0, 2)); ctx.lineTo(W, H); ctx.fill();
  for (let i = 0; i < 6000; i++) { const y = edgeY + rnd() ** 1.8 * (H - edgeY), x = rnd() * W, h = 2 + (y - edgeY) * .03; ctx.strokeStyle = shade([40, 60, 50], (rnd() - .5) * 30, .6); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rnd() - .5) * 2, y - h); ctx.stroke(); }
  // the camp, in faint starlight with the glow of the Milky Way from high on the right
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0x6a7aa8, 0x1a221e, 4));
  const galaxy = new THREE.DirectionalLight(0x9aaad0, 1.2); galaxy.position.set(6, 10, -2); galaxy.target.position.copy(V3([0, 0, 5]));
  galaxy.castShadow = true; galaxy.shadow.mapSize.set(1024, 1024); galaxy.shadow.radius = 6; Object.assign(galaxy.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 30 });
  scene.add(galaxy, galaxy.target);
  camp(scene);
  ctx.drawImage(stage.render(make, scene, stage.camera(VIEW), { exposure: 1.6 }), 0, 0);
  stage.dispose(scene);
  paint.applyTexture(ctx, make, 6201, .36, 0, 0, W, H, true);
  // near grass blades drawn per frame for the wind
  const blades = Array.from({ length: 900 }, () => { const y = lerp(H - 260, H + 10, rnd() ** .7); return { x: rnd() * W, y, h: 10 + (y - (H - 260)) * .18 * (.6 + rnd() * .6), lag: rnd() * TAU, tone: (rnd() - .5) * 20 }; });
  // meteors: three per loop at fixed times, each a streak that grows and fades
  const meteors = [{ t: .12, x: 300, y: 160, dx: 380, dy: 180 }, { t: .47, x: 1100, y: 90, dx: -300, dy: 220 }, { t: .78, x: 1500, y: 260, dx: 260, dy: 120 }];

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    for (const m of meteors) {
      const t = (phase - m.t + 1) % 1; if (t > .05) continue;
      const u = t / .05, head = [m.x + m.dx * u, m.y + m.dy * u], tail = [m.x + m.dx * Math.max(0, u - .4), m.y + m.dy * Math.max(0, u - .4)];
      const g2 = target.createLinearGradient(...tail, ...head); g2.addColorStop(0, 'rgba(220,235,255,0)'); g2.addColorStop(1, `rgba(240,248,255,${Math.sin(Math.PI * u)})`);
      target.strokeStyle = g2; target.lineWidth = 2.2; target.beginPath(); target.moveTo(...tail); target.lineTo(...head); target.stroke();
      glow(target, head[0], head[1], 8, 8, '230,240,255', .7 * Math.sin(Math.PI * u));
    }
    target.lineCap = 'round';
    for (const b of blades) {
      const sway = Math.sin(TAU * phase * 2 + b.lag + b.x * .004) * b.h * .2;
      target.strokeStyle = shade([26, 40, 34], b.tone); target.lineWidth = 1.5 + b.h * .03;
      target.beginPath(); target.moveTo(b.x, b.y); target.quadraticCurveTo(b.x + sway * .3, b.y - b.h * .6, b.x + sway, b.y - b.h); target.stroke();
    }
  };
}

module.exports = {
  title: '별똥별을 기다리는 고원',
  slug: 'meteor-watch-on-the-plateau',
  sound: 'grass',
  posterPhase: .132,
  createScene,
};

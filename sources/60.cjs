'use strict';

// 60 · 바람이 잠든 돌기둥 평원
// A badlands plain at the first grey-pink of dawn, perfectly still. Hundreds of hoodoos rise from the
// eroded floor: thin columns of banded soft rock, each wearing a harder flat cap stone, some tall and
// slender, some stubby, some leaning, some in clusters, some single. The light comes low from the left so
// every column has a lit side, a shadow side and a long shadow laid across the pale ground. The air is
// still; a faint haze lies in the hollows and slowly breathes; the last stars fade; a hawk circles.
// The hoodoos are 3D: banded columns that bulge and pinch up to a neck, each under a flat cap stone,
// lit low from the left and laying their long shadows on the ground. The sky, the eroded floor, the haze
// and the hawk are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow, shade, camera, v3, noise } = paint;
const { THREE, mat } = stage;

const VIEW = { x: 0, y: 9, z: 0, yaw: .1, pitch: .1, focal: 1100, cx: 960, cy: 500, far: 1400 };
const cam = camera(VIEW);
const P = p => { const s = cam.project(p); return [s[0], s[1]]; };
const HORIZON = cam.project([Math.sin(.1) * 1e6, 9, Math.cos(.1) * 1e6])[1];
const SUN = v3.unit([-1, .2, .25]);

const ground = (x, z) => 2.5 * noise(x / 40, z / 40, 3) + 1.2 * noise(x / 12, z / 12, 8) - 1.5;
const V3 = ([x, y, z]) => new THREE.Vector3(x, y, -z);

// A few hoodoo shapes, unit height and radius: a lathe of stacked drums that bulge and pinch, tapering to
// a neck, coloured in bands of rust, salmon and cream.
const BANDS = [[100, 72, 68], [150, 104, 86], [180, 136, 110], [130, 90, 80]].map(c => new THREE.Color().setRGB(...c.map(v => (v / 255) ** 2.2)));
function column(seed) {
  const pts = [], drums = 9;
  const rad = t => (1 - .45 * t ** 1.5) * (1 + .12 * Math.sin(t * 17 + seed)) * (t > .85 ? .7 : 1);
  for (let i = 0; i <= 48; i++) { const t = i / 48; pts.push(new THREE.Vector2(rad(t), t)); }
  pts.push(new THREE.Vector2(0, 1));
  const g = new THREE.LatheGeometry(pts, 14), pos = g.attributes.position, col = [];
  for (let i = 0; i < pos.count; i++) { const c = BANDS[(Math.floor(pos.getY(i) * drums) + seed) % 4].clone().offsetHSL(0, 0, .02 * paint.noise(pos.getX(i) * 3, pos.getY(i) * 9, seed)); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

function hoodoos(scene, rnd) {
  const list = [];
  for (let i = 0; i < 160; i++) { const z = 14 + rnd() ** 1.6 * 500, x = (rnd() - .5) * z * 1.9; list.push([x, z]); }
  for (let c = 0; c < 6; c++) { const cx = (rnd() - .5) * 60, cz = 30 + rnd() * 80; for (let j = 0; j < 5; j++) list.push([cx + (rnd() - .5) * 6, cz + (rnd() - .5) * 6]); }
  const shapes = [0, 1, 2, 3, 4, 5].map(column), rock = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 });
  const capGeo = new THREE.CylinderGeometry(1, 1.05, 1, 9), capMat = mat(0x4a3a40, { roughness: .9, flatShading: true });
  for (const [x, z] of list) {
    const h = 3 + rnd() * 9, r = .5 + rnd() * .8, lean = (rnd() - .5) * .06, y = ground(x, z);
    const m = new THREE.Mesh(shapes[Math.floor(rnd() * shapes.length)], rock);
    m.position.copy(V3([x, y - .2, z])); m.scale.set(r, h + .2, r); m.rotation.set(0, 0, -lean * 2); m.rotateY(rnd() * TAU);
    const cr = r * (.9 + rnd() * .5), cap = new THREE.Mesh(capGeo, capMat);
    cap.position.copy(V3([x + lean * h * 2, y + h + .2 * r, z])); cap.scale.set(cr, .45 * r, cr * (.8 + rnd() * .3)); cap.rotation.set((rnd() - .5) * .15, rnd() * TAU, (rnd() - .5) * .15);
    for (const o of [m, cap]) { o.castShadow = o.receiveShadow = z < 260; scene.add(o); }
  }
}

// The floor, only to catch the columns' shadows over the painted ground.
function shadowFloor(scene) {
  const g = new THREE.PlaneGeometry(420, 260, 140, 90); g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = -pos.getZ(i) + 135; pos.setXYZ(i, x, ground(x, z) + .03, -z); }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.ShadowMaterial({ color: 0x281c34, opacity: .55 })); m.receiveShadow = true; scene.add(m);
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(60011);
  const plate = make(W, H), ctx = plate.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON); sky.addColorStop(0, '#2a3050'); sky.addColorStop(.7, '#9a8098'); sky.addColorStop(1, '#e0b0a0');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  glow(ctx, 0, HORIZON, 900, 200, '255,200,170', .4);
  paint.ridgeline(ctx, HORIZON, 30, [96, 84, 110], 601, [[300, 1], [60, .4]], HORIZON + 30);
  paint.terrain(ctx, cam, ground, { z0: 3, z1: 1200, cols: 160, rows: 160, bias: 2.2, fan: 1, cx: 0 }, (p, n) => {
    const lit = Math.max(0, n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2]), fog = Math.min(1, p[2] / 900);
    const c = [lerp(110, 196, lit), lerp(84, 150, lit), lerp(86, 132, lit)];
    return shade(c.map((v, i) => lerp(v, [196, 160, 170][i], fog * .8)), 0);
  });
  // the hoodoos, lit low from the left
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xc4a0aa, 60, 1100);
  scene.add(new THREE.HemisphereLight(0xb8a8d0, 0x8a7070, 2.4));
  const sun = new THREE.DirectionalLight(0xffc8b0, 4); sun.target.position.copy(V3([0, 0, 110])); sun.position.copy(sun.target.position).add(V3(SUN).multiplyScalar(300));
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 2; sun.shadow.bias = -.0006;
  Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 130, bottom: -130, near: 100, far: 600 });
  scene.add(sun, sun.target);
  hoodoos(scene, rnd);
  shadowFloor(scene);
  ctx.drawImage(stage.render(make, scene, stage.camera(VIEW), { exposure: 1.45 }), 0, 0);
  stage.dispose(scene);
  paint.applyTexture(ctx, make, 6001, .34, 0, 0, W, H, true);
  const hazeBands = Array.from({ length: 8 }, () => ({ y: lerp(HORIZON + 20, HORIZON + 260, rnd()), x: rnd() * W, w: 300 + rnd() * 500, lag: rnd() }));

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    for (const b of hazeBands) glow(target, b.x + Math.sin(TAU * (phase + b.lag)) * 40, b.y, b.w, 18, '230,200,210', .12 + .06 * Math.sin(TAU * (phase * 2 + b.lag)));
    // a hawk circling high over the plain, one circle per loop
    const a = TAU * phase, hx = 1300 + Math.cos(a) * 160, hy = 220 + Math.sin(a) * 50, wing = 9 + 2 * Math.sin(TAU * phase * 6);
    target.strokeStyle = 'rgba(40,30,40,.85)'; target.lineWidth = 2.4; target.beginPath(); target.moveTo(hx - wing * 1.6, hy - 2); target.quadraticCurveTo(hx - wing * .6, hy - wing * .5, hx, hy); target.quadraticCurveTo(hx + wing * .6, hy - wing * .5, hx + wing * 1.6, hy - 2); target.stroke();
  };
}

module.exports = {
  title: '바람이 잠든 돌기둥 평원',
  slug: 'silent-hoodoo-plain',
  sound: 'gust',
  createScene,
};

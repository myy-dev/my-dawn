'use strict';

// 16 · 빵을 식히는 나무 작업대
// A baker's workroom in the hour before opening. On a long, scarred wooden bench, fresh loaves cool on wire
// racks: crusty boules with flour-dusted scored tops, a long baguette, a plaited loaf; a linen cloth, a
// scatter of flour, a dough scraper. A pendant lamp hangs low over the bench and lights the crusts; behind
// it the wall holds wooden peels and baskets, and a small window shows the first grey-blue of morning.
// Steam rises from the warm bread; a breath of wind from outside stirs the lamp.
// The room is 3D and rendered every frame: the lamp swings a little on its cord and its light and the
// loaves' shadows swing with it. The morning in the window and the steam are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow } = paint;
const { THREE, box, cyl, panel, mat } = stage;

const VIEW = { x: 0, y: 1.5, z: .2, yaw: .05, pitch: .15, focal: 1150, cx: 960, cy: 540 };
const BENCH = .9, WALL = 3, HOOK = [0, 3.2, 1.9], DROP = 1.2;
const WIN = { x0: 1, x1: 1.8, y0: 1.7, y1: 2.5 };

// The back wall of small stone bricks in courses, with the window cut through it, peels and baskets on it.
function wall(scene, rnd) {
  panel(scene, [-3.2, WALL], [3.2, WALL], { top: 3.4, thick: .1, holes: [[WIN.x0 + 3.2, WIN.y0, WIN.x1 + 3.2, WIN.y1]] }, mat(0x5c5048, { roughness: 1 }));
  const spots = [], course = .072;
  for (let r = 0; r * course < 2.5; r++) {
    const y = BENCH + r * course;
    for (let x = -3.2 + (r % 2) * .1 + (rnd() * .05); x < 3.2;) {
      const len = .16 + rnd() * .14, cx = x + len / 2;
      if (!(cx > WIN.x0 - .1 && cx < WIN.x1 + .1 && y > WIN.y0 - .1 && y < WIN.y1 + .02)) spots.push([cx, y + course / 2, len]);
      x += len + .012;
    }
  }
  const bricks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, course - .012, .03), mat(0xffffff, { roughness: .95 }), spots.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  spots.forEach(([x, y, len], i) => { m.compose(p.set(x, y, -(WALL - .115)), q, s.set(len, 1, 1)); bricks.setMatrixAt(i, m); bricks.setColorAt(i, c.setHSL(.07 + (rnd() - .5) * .02, .18, .38 + (rnd() - .5) * .08)); });
  bricks.receiveShadow = true; scene.add(bricks);
  const frame = mat(0x3a2c22, { roughness: .7 });
  for (const [x, y, w, h] of [[(WIN.x0 + WIN.x1) / 2, WIN.y1, WIN.x1 - WIN.x0 + .12, .06], [(WIN.x0 + WIN.x1) / 2, WIN.y0 - .06, WIN.x1 - WIN.x0 + .12, .06], [WIN.x0 - .03, WIN.y0, .06, WIN.y1 - WIN.y0], [WIN.x1 + .03, WIN.y0, .06, WIN.y1 - WIN.y0], [(WIN.x0 + WIN.x1) / 2, WIN.y0, .035, WIN.y1 - WIN.y0]]) box(scene, [x, y, WALL - .14], [w, h, .06], frame);
  // three wooden peels hanging by their handles, leaning a little
  const wood = mat(0xa8845a, { roughness: .8 });
  for (let i = 0; i < 3; i++) {
    const x = -2.4 + i * .5, g = new THREE.Group();
    cyl(g, [0, -1.1, 0], { r: .022, h: 1.1, seg: 8 }, wood);
    box(g, [0, -1.62, 0], [.32, .52, .015], wood);
    g.position.set(x, 2.9, -(WALL - .1)); g.rotation.z = .03 * (i - 1);
    g.traverse(o => { o.castShadow = o.receiveShadow = true; });
    scene.add(g);
  }
  // baskets on a high shelf
  box(scene, [-.1, 2.28, WALL - .2], [1.7, .03, .3], mat(0x5a4230));
  for (let i = 0; i < 3; i++) cyl(scene, [-.6 + i * .5, 2.31, WALL - .2], { r: .13, rTop: .2, h: .14, seg: 20, open: true }, mat(0x8a6a40, { roughness: 1, side: THREE.DoubleSide }));
}

// The long bench of planks, its front edge, legs; flour dusted over it, a linen cloth, the scraper.
function bench(scene, rnd) {
  for (let z = 1.1, n = 0; z < 2.6; n++) {
    const w = .1 + rnd() * .06;
    box(scene, [0, BENCH - .06, z + w / 2], [5.2, .06, w - .004], mat(new THREE.Color().setHSL(.075, .42, .34 + (rnd() - .5) * .07), { roughness: .75 }));
    z += w;
  }
  box(scene, [0, BENCH - .14, 1.12], [5.2, .08, .04], mat(0x5a3e28));
  for (const x of [-2.4, 2.4]) for (const z of [1.2, 2.5]) box(scene, [x, 0, z], [.1, BENCH - .14, .1], mat(0x4a3220));
  for (let i = 0; i < 40; i++) { const x = lerp(-2, 2, rnd()), z = lerp(1.2, 2.4, rnd()), r = .05 + rnd() * .12; cyl(scene, [x, BENCH, z], { r, h: .001, seg: 14 }, mat(0xece6d6, { roughness: 1, transparent: true, opacity: .35 }), { cast: false }); }
  box(scene, [-2.05, BENCH, 1.52], [.7, .006, .5], mat(0xe4dccc, { roughness: 1 }), { rot: [0, .08, 0] });
  box(scene, [2.05, BENCH, 1.36], [.3, .004, .12], mat(0x9aa0a8, { metalness: .8, roughness: .3 }));
}

// A wire cooling rack on little feet.
function rack(scene, x0, x1, z0, z1) {
  const wire = mat(0x3c3c40, { metalness: .7, roughness: .4 }), h = BENCH + .05;
  for (let i = 0; i <= 10; i++) cyl(scene, [lerp(x0, x1, i / 10), h, z0], { r: .004, h: z1 - z0, seg: 5 }, wire, { rot: [Math.PI / 2, 0, 0], cast: true });
  for (let i = 0; i <= 6; i++) cyl(scene, [x0, h + .004, lerp(z0, z1, i / 6)], { r: .004, h: x1 - x0, seg: 5 }, wire, { rot: [0, 0, -Math.PI / 2] });
  for (const x of [x0, x1]) for (const z of [z0, z1]) cyl(scene, [x, BENCH, z], { r: .006, h: .05, seg: 5 }, wire);
}

// A round boule: a domed crust, darker at the base, flour on the crown and three pale scored ears.
function boule(scene, rnd, [x, y, z], r) {
  const crust = mat(0xa86428, { roughness: .8 }), profile = [];
  for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI / 2; profile.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r * .72)); }
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.LatheGeometry(profile, 36), crust));
  const flour = new THREE.Mesh(new THREE.SphereGeometry(r * .7, 24, 8, 0, TAU, 0, Math.PI / 5), mat(0xf0e6d4, { roughness: 1, transparent: true, opacity: .7 }));
  flour.position.y = r * .72 - r * .7; g.add(flour);
  for (let s = 0; s < 3; s++) { const ear = new THREE.Mesh(new THREE.BoxGeometry(r * .7, r * .04, r * .08), mat(0xf0d4a0, { roughness: .7 })); ear.position.set((s - 1) * r * .32, r * .7, 0); ear.rotation.set(0, .5 + (rnd() - .5) * .2, .12); g.add(ear); }
  g.traverse(o => { o.castShadow = o.receiveShadow = true; });
  scene.add(stage.at(g, x, y, z));
  return [x, y + r * .72, z];
}

// The baguette: a long rounded loaf with slanted pale cuts.
function baguette(scene, [x0, y, z0], [x1, , z1], r) {
  const len = Math.hypot(x1 - x0, z1 - z0), g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(r, len - 2 * r, 8, 20), mat(0xb06a2c, { roughness: .75 }));
  body.rotation.z = Math.PI / 2; body.scale.set(.8, 1, 1); g.add(body);
  for (let s = 0; s < 6; s++) { const cut = new THREE.Mesh(new THREE.BoxGeometry(r * 1.4, r * .1, r * .35), mat(0xf0cc90, { roughness: .7 })); cut.position.set(-len / 2 + (s + .75) * len / 6.5, r * .78, 0); cut.rotation.y = .7; g.add(cut); }
  g.position.set((x0 + x1) / 2, y + r * .8, -(z0 + z1) / 2); g.rotation.y = Math.atan2(z1 - z0, x1 - x0);
  g.traverse(o => { o.castShadow = o.receiveShadow = true; });
  scene.add(g);
}

// The pendant lamp: cord from the hook, an enamel cone shade, a bright bulb, and its light; it hangs from a
// pivot at the hook so a small turn about the hook swings the whole thing.
function pendant(scene) {
  const pivot = new THREE.Group(); pivot.position.set(HOOK[0], HOOK[1], -HOOK[2]); scene.add(pivot);
  cyl(pivot, [0, -DROP, 0], { r: .006, h: DROP - .12, seg: 6 }, mat(0x141010));
  cyl(pivot, [0, -DROP - .12, 0], { r: .3, rTop: .05, h: .24, seg: 32, open: true }, mat(0x3a2e26, { roughness: .5, metalness: .2, side: THREE.DoubleSide }));
  pivot.add(stage.at(new THREE.Mesh(new THREE.SphereGeometry(.05, 16, 10), new THREE.MeshBasicMaterial({ color: 0xffe8c0 })), 0, -DROP - .08, 0, { cast: false }));
  const light = new THREE.SpotLight(0xffd8a0, 6, 0, 1.05, .8, 2);
  light.position.set(0, -DROP - .1, 0); light.target.position.set(0, -DROP - 2, 0);
  light.castShadow = true; light.shadow.mapSize.set(1024, 1024); light.shadow.bias = -.0005; light.shadow.radius = 3;
  pivot.add(light, light.target);
  const fill = new THREE.PointLight(0xffd0a0, .6, 6, 2); fill.position.set(0, -DROP - .05, 0); pivot.add(fill);
  return pivot;
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(16011);
  const scene = new THREE.Scene();
  stage.lights(scene, { sky: 0x4a5068, ground: 0x2a221e, hemi: .45, moon: { color: 0x9aaad0, intensity: .6, from: [2, 3, 8], to: [0, BENCH, 1.8], span: 4 } });
  wall(scene, rnd);
  bench(scene, rnd);
  rack(scene, -1.6, .2, 1.5, 2.3); rack(scene, .5, 1.9, 1.4, 2.2);
  const tops = [boule(scene, rnd, [-1.2, BENCH + .055, 2], .3), boule(scene, rnd, [-.35, BENCH + .055, 1.85], .26), boule(scene, rnd, [1.2, BENCH + .055, 1.95], .32)];
  baguette(scene, [.5, BENCH + .055, 1.6], [1.85, BENCH + .055, 1.52], .065);
  const lamp = pendant(scene);
  const cam = stage.camera(VIEW);
  const steamAt = tops.map(t => stage.toScreen(cam, t));
  // the morning in the window, under the room
  const [wx0, wy0] = stage.toScreen(cam, [WIN.x0, WIN.y1, WALL]), [wx1, wy1] = stage.toScreen(cam, [WIN.x1, WIN.y0, WALL]);
  const sky = make(W, H), sc = sky.getContext('2d'), g = sc.createLinearGradient(0, wy0, 0, wy1);
  g.addColorStop(0, '#4a5a7a'); g.addColorStop(1, '#8a94a8'); sc.fillStyle = g; sc.fillRect(wx0 - 20, wy0 - 20, wx1 - wx0 + 40, wy1 - wy0 + 40);
  const room = make(W, H);

  return (target, input) => {
    const phase = input - Math.floor(input);
    lamp.rotation.z = .025 * Math.sin(TAU * phase * 2);
    stage.render(make, scene, cam, { exposure: 1.15, into: room });
    target.drawImage(sky, 0, 0);
    target.drawImage(room, 0, 0);
    for (const [sx, sy] of steamAt) for (let i = 0; i < 4; i++) {
      const t = (phase * 2 + i / 4 + sx * .001) % 1, a = .2 * (1 - t);
      if (a < .002) continue;
      glow(target, sx + Math.sin(t * 6 + i) * 16 * t, sy - t * 220, 10 + t * 30, 8 + t * 22, '240,236,230', a);
    }
  };
}

module.exports = {
  title: '빵을 식히는 나무 작업대',
  slug: 'bread-on-the-cooling-rack',
  sound: 'room-wind',
  createScene,
};

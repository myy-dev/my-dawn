'use strict';

// 76 · 기와 위로 흐르는 굴뚝 연기
// An old hillside village of tiled roofs in the blue before dawn, seen from above. The curved roofs overlap
// one another down the slope: each a long sweep of grey clay tiles in ridged rows, its ridge line lifting at
// both ends, white-plastered ridge caps, the eaves turning up at the corners. Stone walls and a narrow lane
// run between them. From a few chimneys at the backs of the kitchens, wood smoke rises, leans in the cold
// wind and drifts over the roofs in long fading streams. One paper door glows from a lamp inside.
// The houses are 3D: curved tile roofs swept up at the ridge ends and eave corners, ridge caps, walls with
// paper doors, terraces on stone retaining walls, chimneys, the lane. The far hills and the smoke are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow } = paint;
const { THREE, box, mat, painted } = stage;

const VIEW = { x: 0, y: 9, z: -6, yaw: 0, pitch: .42, focal: 1100, cx: 960, cy: 500 };
const HOUSES = [
  { cx: -5.5, cy: 6, cz: 30, L: 4, d: 2.6, h: 2.2, lift: .5, tone: [92, 96, 108] },
  { cx: 4, cy: 5.2, cz: 26, L: 5, d: 2.8, h: 2.4, lift: .6, tone: [84, 88, 100] },
  { cx: -9, cy: 3.6, cz: 20, L: 3.5, d: 2.4, h: 2, lift: .45, tone: [88, 90, 100] },
  { cx: 1.5, cy: 2.8, cz: 17, L: 4.5, d: 2.8, h: 2.3, lift: .6, tone: [96, 98, 110], glowDoor: 2 },
  { cx: 10, cy: 2.4, cz: 18, L: 3.6, d: 2.5, h: 2.1, lift: .5, tone: [80, 84, 96] },
  { cx: -4, cy: 0, cz: 9, L: 5.2, d: 3, h: 2.6, lift: .7, tone: [90, 92, 104] },
  { cx: 7.5, cy: -.6, cz: 8, L: 3.8, d: 2.6, h: 2.2, lift: .55, tone: [86, 88, 100] },
];

// One curved roof: two slopes swept up at the ridge ends and eave corners, rows of round tiles, a ridge cap.
function roof(scene, make, rnd, { cx, cy, cz, L, d, h, lift, tone }) {
  const ridgeY = u => h + lift * (2 * u - 1) ** 4, eaveY = u => lift * .9 * (2 * u - 1) ** 6;
  const at = (side, u, v) => [cx + lerp(-L, L, u), cy + lerp(ridgeY(u), eaveY(u), v) - .35 * Math.sin(Math.PI * v) * (1 - .3 * Math.abs(2 * u - 1)), cz + side * lerp(0, d + .3 * (2 * u - 1) ** 6, v)];
  const cols = Math.round(L * 2 * 4.2);
  const tiles = painted(make, 64, 16, (c, w, hh) => { const t = tone.map(x => Math.round(x * .9)); c.fillStyle = `rgb(${t.join(',')})`; c.fillRect(0, 0, w, hh); c.fillStyle = `rgb(${tone.map(x => Math.round(x * 1.25)).join(',')})`; c.fillRect(4, 0, 22, hh); c.fillStyle = 'rgba(10,12,20,.6)'; c.fillRect(30, 0, 4, hh); });
  tiles.wrapS = THREE.RepeatWrapping; tiles.repeat.set(cols / 2, 1);
  for (const side of [1, -1]) {
    const g = new THREE.PlaneGeometry(1, 1, 24, 10), pos = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) { const [x, y, z] = at(side, uv.getX(i), 1 - uv.getY(i)); pos.setXYZ(i, x, y, -z); }
    g.computeVertexNormals();
    const slope = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tiles, roughness: .75, side: THREE.DoubleSide }));
    slope.castShadow = slope.receiveShadow = true; scene.add(slope);
    const eave = new THREE.CatmullRomCurve3(Array.from({ length: 21 }, (_, i) => { const [x, y, z] = at(side, i / 20, 1); return new THREE.Vector3(x, y - .05, -z); }));
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(eave, 40, .09, 6), mat(tone.map(x => x * .7).reduce((a, x) => a * 256 + Math.round(x), 0), { roughness: .8 })));
  }
  const ridge = new THREE.CatmullRomCurve3(Array.from({ length: 21 }, (_, i) => new THREE.Vector3(cx + lerp(-L, L, i / 20), cy + ridgeY(i / 20) + .1, -cz)));
  const cap = new THREE.Mesh(new THREE.TubeGeometry(ridge, 40, .2, 8), mat(0x2a2c34, { roughness: .8 })); cap.castShadow = true; scene.add(cap);
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(ridge, 40, .12, 8).translate(0, -.12, 0), mat(0xb8bcc4, { roughness: 1 })));
  void rnd;
}

// The house below its roof: a plastered front with posts and paper doors, a stone footing, its terrace on a
// dry-stone retaining wall, and a stub chimney at the back. Returns the glowing door and the chimney top.
function house(scene, make, rnd, hs) {
  const { cx, cy, cz, L, d, glowDoor } = hs;
  box(scene, [cx, cy - 2.7, cz + .2], [2 * L + 2.8, .1, 2 * d + 3.6], mat(0x6a7084, { roughness: 1 }));
  const stone = painted(make, 128, 64, (c, w, h) => { c.fillStyle = '#2c2c32'; c.fillRect(0, 0, w, h); for (let r = 0; r < 6; r++) for (let x = (r % 2) * -8; x < w; x += 14 + rnd() * 10) { const v = 92 + (rnd() - .5) * 50; c.fillStyle = `rgb(${v},${v},${v + 6})`; c.fillRect(x + 1, r * 11 + 1, 12 + rnd() * 6, 9); } });
  stone.wrapS = THREE.RepeatWrapping; stone.repeat.set(3, 1);
  box(scene, [cx, cy - 7, cz - d - 1.65], [2 * L + 2.8, 4.3, .3], new THREE.MeshStandardMaterial({ map: stone, roughness: 1 }));
  box(scene, [cx, cy - 2.7, cz + .1], [2 * L - .6, 2.6, 2 * d - 1.2], mat(0x8a8478, { roughness: 1 }));
  box(scene, [cx, cy - 2.75, cz - d + .55], [2 * L - .5, .5, .1], mat(0x4a4a50, { roughness: 1 }));
  for (let i = 0; i <= 6; i++) box(scene, [cx + lerp(-L + .4, L - .4, i / 6), cy - 2.2, cz - d + .58], [.12, 2.1, .08], mat(0x3a2a20, { roughness: .7 }));
  let door = null;
  for (const i of [1, 2, 4]) {
    const x = cx + lerp(-L + .4, L - .4, (i + .5) / 6), on = glowDoor === i;
    box(scene, [x, cy - 1.95, cz - d + .6], [(2 * L - .8) / 6 * .8, 1.5, .02], on ? new THREE.MeshBasicMaterial({ color: 0xf0c880 }) : mat(0xc8c4b4, { roughness: 1 }), { cast: false });
    if (on) { door = [x, cy - 1.2, cz - d + .6]; stage.lamp(scene, [x, cy - 1.2, cz - d], { color: 0xffc080, intensity: 4, distance: 6, decay: 1.6 }); }
  }
  const top = [cx + L * .6, cy + hs.h + .6, cz + hs.d * .4];
  box(scene, [top[0], top[1] - 1.2, top[2]], [.4, 1.2, .4], mat(0x3a3a42, { roughness: 1 }));
  return { door, chimney: top };
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(76011);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x3a4256, 25, 70);
  scene.add(new THREE.HemisphereLight(0x8a98c8, 0x2a2e38, 1.5));
  const dawn = new THREE.DirectionalLight(0xb8c4e8, 1.1); dawn.position.set(-20, 30, 40); dawn.target.position.set(0, 0, -18);
  dawn.castShadow = true; dawn.shadow.mapSize.set(2048, 2048); dawn.shadow.bias = -.0008; dawn.shadow.radius = 3; Object.assign(dawn.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 120 });
  scene.add(dawn, dawn.target);
  const doors = [], chimneys = [];
  for (const hs of HOUSES) { const r = house(scene, make, rnd, hs); roof(scene, make, rnd, hs); chimneys.push(r.chimney); if (r.door) doors.push(r.door); }
  // the frosted lane winding down between them
  const lane = new THREE.CatmullRomCurve3(Array.from({ length: 21 }, (_, i) => { const t = i / 20; return new THREE.Vector3(lerp(-1, 3, t) + Math.sin(t * 4) * 2, lerp(4.4, -3, t) - .2, -lerp(24, 2, t)); }));
  const path = new THREE.Mesh(new THREE.TubeGeometry(lane, 60, .8, 4), mat(0x5a6070, { roughness: 1 })); path.scale.y = .15; path.receiveShadow = true; scene.add(path);
  const cam = stage.camera(VIEW);
  const P = p => stage.toScreen(cam, p);
  const village = stage.render(make, scene, cam, { exposure: 1.2 });
  stage.dispose(scene);
  const plate = make(W, H), ctx = plate.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, H); [[0, '#2a3450'], [.25, '#58607a'], [.3, '#3a4256'], [1, '#20242e']].forEach(([t, c]) => g.addColorStop(t, c));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  paint.ridgeline(ctx, 300, 40, [44, 52, 72], 761, [[400, 1], [90, .4]], 420);
  paint.ridgeline(ctx, 360, 30, [34, 40, 56], 762, [[300, 1], [60, .4]], 520);
  ctx.drawImage(village, 0, 0);
  const tops = chimneys.map(P), lit = doors.map(P);
  const puffs = [1, 3, 5].flatMap(i => Array.from({ length: 18 }, (_, j) => ({ from: tops[i], lag: j / 18, size: .8 + rnd() * .6, side: (rnd() - .5) * 30 })));

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    // smoke: puffs leave the chimney, rise, then lean with the wind and spread, fading; 2 cycles per loop
    for (const p of puffs) {
      const t = (phase * 2 + p.lag) % 1, rise = Math.min(t * 3, 1) * 90 + t * 60, drift = t * t * 520;
      const x = p.from[0] + drift + p.side * t + Math.sin(TAU * (t * 2 + p.lag)) * 12, y = p.from[1] - rise + t * t * 40;
      glow(target, x, y, (14 + t * 90) * p.size, (10 + t * 46) * p.size, '200,204,216', .55 * (1 - t) * Math.min(1, t * 10));
    }
    for (const d of lit) glow(target, d[0], d[1], 30, 20, '255,200,120', .25 + .05 * Math.sin(TAU * phase * 4));
  };
}

module.exports = {
  title: '기와 위로 흐르는 굴뚝 연기',
  slug: 'smoke-above-the-roof-tiles',
  sound: 'gust',
  createScene,
};

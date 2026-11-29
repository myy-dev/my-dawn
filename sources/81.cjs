'use strict';

// 81 · 언덕을 오르는 막차 전차
// A steep cobbled street climbing a hill at night, tram rails set into the stones and an overhead wire
// strung from poles. The last tram, a small two-tone car glowing from within, has passed us and is grinding
// up the hill away from us, its windows a warm yellow box, a spark crackling now and then where its pole
// meets the wire. Narrow tall houses with shuttered windows step up both sides, their facades leaning
// slightly with age, iron balconies, lamps on brackets. At the top, the sky lightens a little behind roofs.
// The street, its houses, poles and wire, and the tram are 3D, rendered each frame as the tram climbs: its
// own light moves over the cobbles and the house fronts. The sky and the sparks at the wire are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow } = paint;
const { THREE, box, cyl, mat, painted } = stage;

const VIEW = { x: 0, y: 1.6, z: 0, yaw: 0, pitch: -.12, focal: 1000, cx: 960, cy: 600 };
const SLOPE = .26, HALF = 5, TOP_Z = 70;
const groundY = z => Math.max(0, z - 2) * SLOPE;
const wireAt = z => new THREE.Vector3(0, groundY(z) + 5.6, -z);

function street(scene, make, rnd) {
  const cobbles = painted(make, 64, 64, (c, w, h) => { c.fillStyle = '#2a2a30'; c.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let x = (r % 2) * 4; x < w; x += 8) { const v = 50 + (rnd() - .5) * 30; c.fillStyle = `rgb(${v},${v - 2},${v - 4})`; c.beginPath(); c.ellipse(x + 4, r * 8 + 4, 3.5, 3, 0, 0, TAU); c.fill(); } });
  cobbles.wrapS = cobbles.wrapT = THREE.RepeatWrapping; cobbles.repeat.set(12, 90);
  const g = new THREE.PlaneGeometry(2 * HALF + 2, TOP_Z + 10, 1, 80); g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) { const z = -pos.getZ(i) + (TOP_Z + 10) / 2 - 2; pos.setXYZ(i, pos.getX(i), groundY(z), -z); }
  g.computeVertexNormals();
  const road = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: cobbles, roughness: .4, metalness: .1 })); road.receiveShadow = true; scene.add(road);
  for (const x of [-.72, .72]) { const rail = new THREE.CatmullRomCurve3(Array.from({ length: 30 }, (_, i) => { const z = -1 + i * (TOP_Z + 5) / 29; return new THREE.Vector3(x, groundY(z) + .01, -z); })); scene.add(new THREE.Mesh(new THREE.TubeGeometry(rail, 60, .025, 4), mat(0xb8b8c4, { metalness: .9, roughness: .3 }))); }
  // poles and the overhead wire
  const iron = mat(0x18181c, { metalness: .6, roughness: .4 });
  for (let z = 6; z < TOP_Z; z += 10) { cyl(scene, [HALF - .4, groundY(z), z], { r: .08, h: 6.2, seg: 8 }, iron); box(scene, [HALF / 2 - .2, groundY(z) + 5.75, z], [HALF - .4, .04, .04], iron, { cast: false }); }
  const wire = new THREE.CatmullRomCurve3(Array.from({ length: 30 }, (_, i) => wireAt(-1 + i * (TOP_Z + 5) / 29)));
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(wire, 80, .012, 4), mat(0x141418)));
}

// A tall narrow house on side s, front from z0 to z1, its base on the slope, leaning a little with age;
// shuttered windows (a few lit), a balcony rail on the first floor, sometimes a lamp on a bracket.
function house(scene, rnd, s, z0, z1, floors, tone, lamp) {
  const hgt = floors * 3 + 1, len = z1 - z0, base = groundY(z0), g = new THREE.Group();
  g.position.set(s * (HALF + 2), base, -(z0 + len / 2)); g.rotation.z = -s * .02 * Math.sin(z0);
  const wall = mat(new THREE.Color().setRGB(...tone.map(c => c / 255)), { roughness: .95 });
  box(g, [0, -base - 1 + groundY(z1) * 0, 0], [4, hgt + (groundY(z1) - base) + 1, len], wall);
  box(g, [-s * 2.05, hgt - .2 + (groundY(z1) - base) * .5, 0], [.2, .2, len + .1], mat(new THREE.Color().setRGB(...tone.map(c => Math.min(1, c / 255 * 1.4))), { roughness: .8 }));
  const n = Math.max(1, Math.round(len / 2.2));
  for (let fl = 0; fl < floors; fl++) for (let w = 0; w < n; w++) {
    const zc = (w + .5) / n * len - len / 2, y = 1.4 + fl * 3 + (groundY(z0 + (w + .5) / n * len) - base), lit = rnd() < .12;
    box(g, [-s * 2.01, y, zc], [.02, 1.6, len / n * .4], lit ? new THREE.MeshBasicMaterial({ color: 0xe0a060 }) : mat(0x14161e, { roughness: .3 }), { cast: false });
    if (!lit) for (const d of [-1, 1]) box(g, [-s * 2.03, y, zc + d * len / n * .1], [.02, 1.6, len / n * .2], mat(new THREE.Color().setHSL(.4, .15, .22 + (rnd() - .5) * .06), { roughness: .8 }), { cast: false });
    if (lit) { const l = new THREE.PointLight(0xffb46e, 1.2, 5, 1.6); l.position.set(-s * 2.6, y + .8, zc); g.add(l); }
    if (fl === 1) { box(g, [-s * 2.25, y - .1, zc], [.5, .05, len / n * .55], mat(0x141418, { metalness: .5 })); box(g, [-s * 2.48, y - .05, zc], [.03, .6, len / n * .55], mat(0x141418, { metalness: .5 })); }
  }
  if (lamp) { const y = 3.4 + (groundY(z0 + len / 2) - base); box(g, [-s * 2.4, y, 0], [.8, .04, .04], mat(0x141418)); box(g, [-s * 2.8, y - .3, 0], [.2, .3, .2], new THREE.MeshBasicMaterial({ color: 0xffd8a0 }), { cast: false }); const l = new THREE.PointLight(0xffb870, 6, 9, 1.6); l.position.set(-s * 2.8, y - .4, 0); g.add(l); }
  g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  scene.add(g);
  return lamp ? [s * (HALF + 2) - s * 2.8, base + 3.4 + (groundY(z0 + len / 2) - base) - .2, z0 + len / 2] : null;
}

// The two-tone tram: cream above, maroon below, the rear window and destination board lit, red tail lights,
// a trolley pole up to the wire; its own warm light inside. Every material fades so it can come and go.
function tram(scene) {
  const g = new THREE.Group(), fade = [];
  const m = (color, opts) => { const x = mat(color, { transparent: true, ...opts }); fade.push(x); return x; };
  const lit = color => { const x = new THREE.MeshBasicMaterial({ color, transparent: true }); fade.push(x); return x; };
  box(g, [0, 1.6, 4], [2.4, 1.5, 8], m(0xc8c0a0, { roughness: .5 }));
  box(g, [0, .3, 4], [2.4, 1.3, 8], m(0x6a2a28, { roughness: .5 }));
  box(g, [0, 3.1, 4], [2.2, .15, 7.6], m(0x3a3a3e));
  box(g, [0, 1.8, -.01], [1.8, 1, .02], lit(0xf0c070));
  box(g, [0, 2.85, -.01], [1.2, .2, .02], lit(0xf8e8a8));
  for (const x of [-.9, .9]) box(g, [x, .62, -.01], [.2, .14, .02], lit(0xff3028));
  for (const s of [-1, 1]) box(g, [s * 1.21, 1.8, 4], [.02, 1, 7], lit(0xe8b468));
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 1, 6), m(0x18181c)); g.add(pole);
  const light = new THREE.PointLight(0xffc880, 8, 12, 1.6); light.position.set(0, 1.4, -1); g.add(light);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  scene.add(g);
  return { g, fade, pole, light };
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(81011);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x2a2838, 25, 90);
  scene.add(new THREE.HemisphereLight(0x4a4c68, 0x18181e, 1.3));
  street(scene, make, rnd);
  const lamps = [];
  for (const s of [-1, 1]) {
    const list = []; let z = 1;
    while (z < TOP_Z) { const len = 4 + rnd() * 3; list.push([z, z + len]); z += len + .1; }
    list.reverse().forEach(([z0, z1], i) => { const p = house(scene, rnd, s, z0, z1, 3 + Math.floor(rnd() * 2), [[140, 120, 100], [110, 116, 120], [150, 130, 120], [120, 110, 90]][(i + (s > 0 ? 1 : 0)) % 4].map(c => c * .7), i % 3 === 1); if (p) lamps.push(p); });
  }
  const car = tram(scene);
  const cam = stage.camera(VIEW);
  const P = p => stage.toScreen(cam, p);
  const sky = make(W, H), sc = sky.getContext('2d');
  const g = sc.createLinearGradient(0, 0, 0, 600); g.addColorStop(0, '#0a0c18'); g.addColorStop(1, '#3a3850');
  sc.fillStyle = g; sc.fillRect(0, 0, W, H);
  const crest = P([0, groundY(TOP_Z), TOP_Z]); glow(sc, crest[0], crest[1], 600, 200, '150,130,150', .3);
  const room = make(W, H), heads = lamps.map(P);

  return (target, input) => {
    const phase = input - Math.floor(input);
    // the tram climbs from just ahead of us to the crest and over it, fading at both ends
    const z = lerp(9, TOP_Z + 4, phase ** .8), alpha = Math.min(1, (1 - phase) * 6) * Math.min(1, phase * 20);
    car.g.position.set(0, groundY(z), -z); car.g.rotation.x = Math.atan(SLOPE);
    for (const m of car.fade) m.opacity = alpha;
    car.light.intensity = 8 * alpha;
    const top = wireAt(z + 2.5), base = new THREE.Vector3(0, groundY(z) + 3.1, -(z + .5)), mid = base.clone().add(top).multiplyScalar(.5);
    car.pole.position.copy(car.g.worldToLocal(mid.clone())); car.pole.scale.y = base.distanceTo(top);
    car.pole.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), car.g.worldToLocal(top.clone()).sub(car.g.worldToLocal(base.clone())).normalize());
    stage.render(make, scene, cam, { exposure: 1.25, into: room });
    target.drawImage(sky, 0, 0);
    target.drawImage(room, 0, 0);
    for (const [x, y] of heads) glow(target, x, y, 16, 10, '255,210,150', .8);
    const pt = P([0, top.y, -top.z]);
    const spark = Math.max(0, Math.sin(TAU * phase * 7)) ** 30 + Math.max(0, Math.sin(TAU * phase * 11 + 1)) ** 40;
    if (spark > .05 && alpha > .1) { glow(target, pt[0], pt[1], 60 * spark, 60 * spark, '170,200,255', .7 * spark * alpha); glow(target, pt[0], pt[1], 6, 6, '240,248,255', spark * alpha); }
  };
}

module.exports = {
  title: '언덕을 오르는 막차 전차',
  slug: 'last-tram-up-the-hill',
  sound: 'train',
  createScene,
};

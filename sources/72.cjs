'use strict';

// 72 · 가로등 아래 묶인 자전거
// A narrow old alley on a snowy night. On the left a wall of rough brick with a drainpipe and a low wooden
// door under a little tiled hood; on the right a plastered wall stepping back, an iron gate, a window with
// bars. The alley climbs gently away to a bend. Halfway along, an iron lamp on a bracket throws a cone of
// warm light, and under it a bicycle is chained to a railing, snow piled on its saddle and rack. Snow lies
// soft and rounded on every ledge, slowly falling through the light; a gust now and then sweeps it sideways.
// The alley, its walls, doors, gate, window, the lamp and the bicycle are 3D, the lamp casting the
// bicycle's shadow on the snow; soft snow caps sit on every ledge. The light's cone and the falling snow
// (and its gusts) are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow } = paint;
const { THREE, box, cyl, mat, painted } = stage;

const VIEW = { x: .3, y: 1.55, z: 0, yaw: -.04, pitch: .02, focal: 1050, cx: 960, cy: 560 };
const LEFT = -1.6, RIGHT = 2.6, LAMP = [-1.2, 3.2, 5.6], END = 30;
const rise = z => Math.max(0, z - 4) * .06;                              // the alley climbs
const SNOW = () => mat(0xd8dce8, { roughness: 1 });

// A soft rounded cap of snow lying along a ledge from a to b.
function snowCap(scene, a, b, depth, width = .14) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const cap = new THREE.Mesh(new THREE.CapsuleGeometry(1, 1, 6, 12), SNOW());
  cap.geometry.rotateZ(Math.PI / 2);
  cap.scale.set(len / 3, depth, width / 2);
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  cap.position.set(mid[0], mid[1], -mid[2]); cap.rotation.y = Math.atan2(b[2] - a[2], b[0] - a[0]);
  cap.castShadow = cap.receiveShadow = true; scene.add(cap);
}

// The ground of trampled snow climbing toward the bend.
function ground(scene, rnd) {
  const g = new THREE.PlaneGeometry(RIGHT - LEFT + 2, END + 2, 30, 80); g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) + (LEFT + RIGHT) / 2, z = -pos.getZ(i) + END / 2; pos.setXYZ(i, x, rise(z) + .05 * paint.noise(x * 2, z * 2, 7) + .08 * Math.max(0, Math.abs(x - .5) - 1.2), -z); }
  g.computeVertexNormals();
  const snow = new THREE.Mesh(g, mat(0xb8bccc, { roughness: 1 })); snow.receiveShadow = true; scene.add(snow);
  for (let i = 0; i < 90; i++) { const z = 1.5 + rnd() * 16, x = (rnd() - .5) * 1.2 + Math.sin(z) * .2; cyl(scene, [x, rise(z) + .002, z], { r: .07, h: .004, seg: 10 }, mat(0x6a6e80, { roughness: 1 }), { cast: false }).scale.z = 1.6; }
}

function walls(scene, make, rnd) {
  // left: brick, a door under a small tiled hood, a drainpipe
  const brick = painted(make, 256, 256, (c, w, h) => { c.fillStyle = '#322c2e'; c.fillRect(0, 0, w, h); for (let r = 0; r < 32; r++) for (let x = (r % 2) * -12; x < w; x += 24 + rnd() * 6) { c.fillStyle = `rgb(${88 + (rnd() - .5) * 30},${58 + (rnd() - .5) * 20},${48 + (rnd() - .5) * 16})`; c.fillRect(x + 1, r * 8 + 1, 22, 6); } });
  brick.wrapS = brick.wrapT = THREE.RepeatWrapping; brick.repeat.set(END / 4, 5.5 / 4);
  const lw = box(scene, [LEFT - .15, 0, END / 2 + .5], [.3, 5.5 + rise(END), END + 1], new THREE.MeshStandardMaterial({ map: brick, roughness: 1 }));
  lw.material.map.rotation = 0;
  box(scene, [LEFT + .02, 0, 4.65], [.06, 1.9, .9], mat(0x3a2a20, { roughness: .8 }));
  for (let b = 1; b < 5; b++) box(scene, [LEFT + .055, 0, 4.2 + b * .18], [.01, 1.9, .015], mat(0x1a120c), { cast: false });
  box(scene, [LEFT + .25, 2.05, 4.65], [.55, .06, 1.35], mat(0x3a3236, { roughness: .8 }), { rot: [0, 0, -.35] });
  snowCap(scene, [LEFT + .3, 2.14, 4], [LEFT + .3, 2.14, 5.3], .1, .5);
  cyl(scene, [LEFT + .08, 0, 3], { r: .04, h: 5.5, seg: 10 }, mat(0x2a2c34, { metalness: .5, roughness: .5 }));
  snowCap(scene, [LEFT - .1, 5.5 + rise(1), 1], [LEFT - .1, 5.5 + rise(END), END], .16, .34);
  // right: plaster, stepping back after the gate; a door, a meter box, a lit barred window
  const plaster = painted(make, 256, 256, (c, w, h) => { c.fillStyle = '#7a766a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) glow(c, rnd() * w, rnd() * h, 10 + rnd() * 40, 8 + rnd() * 30, rnd() < .6 ? '0,0,0' : '210,206,190', .08 + rnd() * .06); });
  const pm = new THREE.MeshStandardMaterial({ map: plaster, roughness: 1 });
  box(scene, [RIGHT + .15, 0, 6], [.3, 4.8, 10], pm);
  box(scene, [RIGHT - .15, 0, 20.5], [.3, 4.6 + rise(END), 19], pm);
  box(scene, [RIGHT - .01, 0, 3.05], [.04, 2.1, .9], mat(0x2a3a44, { roughness: .6 }));
  snowCap(scene, [RIGHT - .06, 2.14, 2.6], [RIGHT - .06, 2.14, 3.5], .08, .1);
  box(scene, [RIGHT - .02, 1.1, 4.4], [.06, .5, .4], mat(0x8a8a7e, { roughness: .6 }));
  box(scene, [RIGHT - .3, 2 + rise(14.6), 14.6], [.02, 1, 1.2], new THREE.MeshBasicMaterial({ color: 0xe8a050 }), { cast: false });
  for (let b = 1; b < 5; b++) box(scene, [RIGHT - .34, 2 + rise(14.6), 14 + b * .24], [.02, 1, .025], mat(0x141414));
  for (const y of [3, 2]) snowCap(scene, [RIGHT - .38, y + rise(14.6), 14], [RIGHT - .38, y + rise(14.6), 15.2], .08);
  stage.lamp(scene, [RIGHT - 1, 2.6 + rise(14.6), 14.6], { color: 0xffb870, intensity: 1.5, distance: 4, decay: 1.6 });
  for (let i = 0; i <= 10; i++) { const z = lerp(10.2, 11.6, i / 10); cyl(scene, [RIGHT - .15, rise(z), z], { r: .012, h: 2 + .1 * Math.sin(i * .6), seg: 6 }, mat(0x141418, { metalness: .6 })); }
  // the house across the bend at the top, its roof in snow and a lit window
  box(scene, [(LEFT + RIGHT) / 2, 0, END + .2], [RIGHT - LEFT + 3, 6 + rise(END), .4], mat(0x3a3a44, { roughness: 1 }));
  box(scene, [(LEFT + RIGHT) / 2, 6 + rise(END), END + 1.2], [RIGHT - LEFT + 3.6, .2, 2.4], mat(0xa8acbc, { roughness: 1 }), { rot: [-.6, 0, 0] });
  box(scene, [1.3, 3.2 + rise(END), END - .01], [.4, .5, .02], new THREE.MeshBasicMaterial({ color: 0xffbe70 }), { cast: false });
}

// The bicycle chained to a railing at the left wall, side-on along the alley, snow on its saddle, rack, basket.
function bicycle(scene) {
  const z0 = 4.6, x = LEFT + .35, iron = mat(0x18181c, { metalness: .5, roughness: .4 }), red = mat(0x6a2228, { metalness: .4, roughness: .35 });
  for (const dz of [-.2, 1.6]) cyl(scene, [x, rise(z0 + dz), z0 + dz], { r: .02, h: .9, seg: 8 }, iron);
  cyl(scene, [x, .9, z0 - .2], { r: .02, h: 1.8, seg: 8 }, iron, { rot: [Math.PI / 2, 0, 0] });
  snowCap(scene, [x, .92, z0 - .2], [x, .92, z0 + 1.6], .05, .08);
  const P3 = (y, dz) => new THREE.Vector3(x, y, -(z0 + dz));
  for (const dz of [.2, 1.25]) { const w = new THREE.Mesh(new THREE.TorusGeometry(.34, .018, 8, 40), iron); w.rotation.y = Math.PI / 2; w.position.copy(P3(.34, dz)); w.castShadow = true; scene.add(w); cyl(scene, [x, .34, z0 + dz], { r: .02, h: .1, seg: 8 }, iron, { rot: [0, 0, Math.PI / 2] }); }
  const tube = (a, b, m, r = .018) => { const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, r, 8), m); t.castShadow = true; scene.add(t); };
  const rear = P3(.34, .2), crank = P3(.34, .62), seat = P3(.86, .45), head = P3(.82, 1.08), front = P3(.34, 1.25);
  tube(rear, crank, red); tube(crank, seat, red); tube(seat, rear, red); tube(crank, head, red); tube(head, seat, red); tube(head, front, iron, .015);
  tube(head, P3(.95, 1.1), iron, .012); tube(P3(.95, .98), P3(.95, 1.22), iron, .012);
  box(scene, [x, .86, z0 + .46], [.08, .04, .22], mat(0x1a1a1a, { roughness: .6 }));
  box(scene, [x, .7, z0 + .2], [.12, .015, .4], mat(0x2a2a2e, { metalness: .5 }));
  box(scene, [x, .78, z0 + 1.32], [.26, .2, .26], mat(0x6a4a2a, { roughness: .9 }));
  snowCap(scene, [x, .9, z0 + .36], [x, .9, z0 + .56], .06, .1);
  snowCap(scene, [x, .72, z0 + .02], [x, .72, z0 + .4], .07, .14);
  snowCap(scene, [x, .99, z0 + 1.2], [x, .99, z0 + 1.44], .09, .26);
}

// The lamp on its iron bracket from the left wall, a little snow on its hood; it lights the bicycle below.
function lamp(scene) {
  const iron = mat(0x141418, { metalness: .5, roughness: .4 }), [lx, ly, lz] = LAMP;
  const arm = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(LEFT, ly + .3, -lz), new THREE.Vector3(LEFT + .3, ly + .4, -lz), new THREE.Vector3(lx, ly + .2, -lz)), 16, .02, 6), iron); scene.add(arm);
  cyl(scene, [lx, ly, lz], { r: .1, rTop: .14, h: .2, seg: 16 }, iron);
  cyl(scene, [lx, ly - .01, lz], { r: .09, h: .02, seg: 16 }, new THREE.MeshBasicMaterial({ color: 0xffe0a8 }), { cast: false });
  snowCap(scene, [lx - .14, ly + .22, lz], [lx + .14, ly + .22, lz], .05, .2);
  const s = stage.spot(scene, [lx, ly - .05, lz], [lx + .4, 0, lz], { color: 0xffc078, intensity: 26, angle: .9, penumbra: .7, decay: 2 });
  s.shadow.mapSize.set(2048, 2048);
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(72011);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x1a1c28, 10, 40);
  scene.add(new THREE.HemisphereLight(0x5a6488, 0x2a2c38, 2.2));
  const town = new THREE.DirectionalLight(0x8a96c0, .9); town.position.set(-4, 6, -14); scene.add(town);     // the town's glow from behind us
  const across = new THREE.DirectionalLight(0x6a76a0, .6); across.position.set(6, 5, -8); scene.add(across);
  ground(scene, rnd);
  walls(scene, make, rnd);
  bicycle(scene);
  lamp(scene);
  const cam = stage.camera(VIEW);
  const alley = stage.render(make, scene, cam, { exposure: 1.3 });
  stage.dispose(scene);
  const plate = make(W, H), ctx = plate.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, 500); sky.addColorStop(0, '#0e1220'); sky.addColorStop(1, '#2a2c3a');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(alley, 0, 0);
  const head = stage.toScreen(cam, [LAMP[0], LAMP[1] - .05, LAMP[2]]), pool = stage.toScreen(cam, [LAMP[0] + .4, 0, LAMP[2]]);
  const k = VIEW.focal / LAMP[2];
  const snow = paint.particles(rnd, 420, { kind: 'snow', near: .15, speed: 1 });

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    // the cone of light under the lamp
    target.save(); target.globalCompositeOperation = 'lighter';
    const cone = target.createLinearGradient(0, head[1], 0, pool[1]);
    cone.addColorStop(0, 'rgba(255,200,130,.18)'); cone.addColorStop(1, 'rgba(255,200,130,.02)');
    target.fillStyle = cone; target.beginPath(); target.moveTo(head[0] - .1 * k, head[1]); target.lineTo(head[0] + .1 * k, head[1]); target.lineTo(pool[0] + 1.3 * k, pool[1]); target.lineTo(pool[0] - 1.1 * k, pool[1]); target.fill();
    target.restore();
    glow(target, head[0], head[1] + 4, 30, 14, '255,220,160', .9);
    // snow; a gust pushes it sideways twice a loop
    const gust = Math.max(0, Math.sin(TAU * phase * 2)) ** 3 * 60;
    target.save(); target.translate(gust, 0);
    snow.draw(target, phase, '230,232,244');
    target.restore();
    // the flakes that pass through the light catch it
    for (const p of snow.items) { if (!p.close) continue; const [x, y] = snow.at(p, phase); const dx = x + gust - head[0]; if (y > head[1] && Math.abs(dx) < (y - head[1]) * .5 + 30) glow(target, x + gust, y, p.r * 3, p.r * 3, '255,220,170', .35); }
  };
}

module.exports = {
  title: '가로등 아래 묶인 자전거',
  slug: 'bicycle-below-a-streetlamp',
  sound: 'snow',
  createScene,
};

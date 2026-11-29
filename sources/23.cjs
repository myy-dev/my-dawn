'use strict';

// 23 · 달빛이 드는 처마 밑 다락
// An attic under the roof at night. Rough rafters slope down on both sides to the knee walls; at the far
// end a dormer window pushes out through the roof, its small panes full of moonlight. The moon's light
// comes in as a long slanted shaft full of dust and lands on the floorboards in a bright stretched
// window-shape. Things stored here: a domed travelling trunk, a dress form, a chair under a sheet, a
// stack of picture frames, a wooden rocking horse. A thin curtain at the dormer stirs in a draught.
// The attic and everything in it are 3D; the moon outside shines in through the window alone, so the
// stretched window on the floor and the shadows of the things are cast for real. The night beyond the
// panes, the shaft, its dust and the curtain are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow } = paint;
const { THREE, box, cyl, panel, mat } = stage;

const VIEW = { x: .3, y: 1.4, z: 2.4, yaw: -.03, pitch: -.02, focal: 900, cx: 960, cy: 560 };
const RIDGE = 3.6, KNEE = .9, HALF = 2.8, END = 9;
const WIN = { x0: -.55, x1: .55, y0: 1.1, y1: 2.5 };
const MOON = [.15, -.55, -1];                                             // the direction the moonlight travels

// Where a point of the window lands on the floor, carried along the moonlight.
const drop = ([x, y, z]) => { const t = y / -MOON[1]; return [x + MOON[0] * t, 0, z + MOON[2] * t]; };

// Floorboards, knee walls, the two roof slopes with rafters, and the gable end with the window cut in it.
function shell(scene, rnd) {
  for (let x = -HALF; x < HALF;) { const w = .16 + rnd() * .06; box(scene, [x + w / 2, -.04, 5.8], [w - .006, .04, 6.8], mat(new THREE.Color().setHSL(.07, .25, .2 + (rnd() - .5) * .05), { roughness: .85 })); x += w; }
  const boards = mat(0x54443e, { roughness: 1 }), timber = mat(0x5a4436, { roughness: .9 });
  for (const s of [-1, 1]) {
    panel(scene, s < 0 ? [-HALF, 2.4] : [HALF, END], s < 0 ? [-HALF, END] : [HALF, 2.4], { top: KNEE, thick: .08 }, boards);
    const run = Math.hypot(HALF, RIDGE - KNEE), slope = Math.atan2(RIDGE - KNEE, HALF);
    const roof = box(scene, [s * HALF / 2, (KNEE + RIDGE) / 2 - .04, 5.7], [run, .06, 6.9], boards, { rot: [0, 0, -s * slope] });
    roof.position.y -= .03;
    for (let z = 2.8; z < END; z += .6) box(scene, [s * (HALF / 2 - .05), (KNEE + RIDGE) / 2 - .16, z], [run, .14, .08], timber, { rot: [0, 0, -s * slope] });
  }
  box(scene, [0, RIDGE - .12, 5.7], [.1, .16, 6.9], timber);
  // the gable end: a wall up the roof's slopes, the window hole in it, a deep reveal and a cross of glazing bars
  const gable = new THREE.Shape([new THREE.Vector2(-HALF, 0), new THREE.Vector2(HALF, 0), new THREE.Vector2(HALF, KNEE), new THREE.Vector2(0, RIDGE), new THREE.Vector2(-HALF, KNEE)]);
  gable.holes.push(new THREE.Path([new THREE.Vector2(WIN.x0, WIN.y0), new THREE.Vector2(WIN.x0, WIN.y1), new THREE.Vector2(WIN.x1, WIN.y1), new THREE.Vector2(WIN.x1, WIN.y0)]));
  const end = new THREE.Mesh(new THREE.ExtrudeGeometry(gable, { depth: .3, bevelEnabled: false }), mat(0x4a3c3e, { roughness: 1 }));
  end.position.set(0, 0, -(END + .3)); end.castShadow = end.receiveShadow = true; scene.add(end);
  const frame = mat(0x5a4a4c, { roughness: .8 });
  box(scene, [0, WIN.y0, END - .1], [.04, WIN.y1 - WIN.y0, .05], frame);
  box(scene, [0, (WIN.y0 + WIN.y1) / 2 - .02, END - .1], [WIN.x1 - WIN.x0, .04, .05], frame);
  box(scene, [0, WIN.y0 - .06, END - .06], [WIN.x1 - WIN.x0 + .2, .06, .2], frame);
}

// A domed travelling trunk with straps and brass corners.
function trunk(scene, [x, , z]) {
  const leather = mat(0x4a3020, { roughness: .7 });
  box(scene, [x, 0, z], [1, .45, .6], leather);
  cyl(scene, [x - .5, .45, z], { r: .3, h: 1, seg: 24, theta0: Math.PI / 2, theta: Math.PI }, mat(0x56382a, { roughness: .65 }), { rot: [0, 0, -Math.PI / 2] });
  for (const dx of [-.3, .3]) box(scene, [x + dx, -.001, z], [.06, .76, .62], mat(0x2a1a10, { roughness: .8 }));
  for (const dx of [-.5, .5]) for (const dz of [-.3, .3]) box(scene, [x + dx * .97, .4, z + dz * .97], [.06, .08, .06], mat(0xa8883a, { metalness: .8, roughness: .35 }));
}

// A dress form: a padded torso on a pole with three splayed feet.
function dressForm(scene, [x, , z]) {
  const dark = mat(0x2a2420, { roughness: .6 });
  cyl(scene, [x, 0, z], { r: .015, h: 1.05, seg: 8 }, dark);
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3; box(scene, [x + Math.cos(a) * .12, .02, z + Math.sin(a) * .12], [.26, .025, .03], dark, { rot: [0, a, -.15] }); }
  const torso = [[0, 0], [.13, .02], [.16, .15], [.12, .32], [.15, .48], [.17, .55], [.08, .62], [0, .63]].map(([r, y]) => new THREE.Vector2(r, y));
  const form = new THREE.Mesh(new THREE.LatheGeometry(torso, 28), mat(0x8a7058, { roughness: .9 }));
  form.scale.z = .7; form.castShadow = form.receiveShadow = true;
  scene.add(stage.at(form, x, 1.02, z));
  cyl(scene, [x, 1.65, z], { r: .03, h: .1, seg: 10 }, dark);
}

// A chair under a dust sheet: a soft bell of cloth over a seat and back, its folds lumpy.
function sheetedChair(scene, rnd, [x, , z]) {
  const profile = [[.48, 0], [.44, .2], [.4, .42], [.36, .48], [.3, .7], [.26, .95], [.16, 1.05], [0, 1.07]].map(([r, y]) => new THREE.Vector2(r, y));
  const geometry = new THREE.LatheGeometry(profile, 40), pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i), a = Math.atan2(pz, px);
    const fold = 1 + .06 * Math.sin(a * 9 + py * 3) * Math.min(1, (1.07 - py) * 2) + .04 * paint.noise(a * 2, py * 3, 7);
    const back = pz < 0 ? 1 : Math.max(.7, 1 - (py - .45) * .8);              // the seat juts forward, the back rises behind
    pos.setXYZ(i, px * fold, py * (pz < 0 ? 1 : py > .45 ? .55 / py * .45 + .25 : 1) , pz * fold * back);
  }
  geometry.computeVertexNormals();
  const sheet = new THREE.Mesh(geometry, mat(0x9a9ca6, { roughness: 1 }));
  sheet.castShadow = sheet.receiveShadow = true;
  scene.add(stage.at(sheet, x, 0, z));
  void rnd;
}

// Picture frames leaning on the right knee wall, and the wooden rocking horse near us on the left.
function frames(scene) {
  for (let i = 0; i < 3; i++) {
    const h = .8 - i * .1, g = new THREE.Group();
    box(g, [0, 0, 0], [.025, h, .6 - i * .05], mat(new THREE.Color().setHSL(.1, .4, .3 + i * .05), { roughness: .6 }));
    box(g, [-.014, .06, 0], [.004, h - .12, .48 - i * .05], mat(0x2a2630, { roughness: .9 }));
    g.position.set(2.62 - i * .06, 0, -(4.6 + i * .25)); g.rotation.z = .18;
    g.traverse(o => { o.castShadow = o.receiveShadow = true; });
    scene.add(g);
  }
}
function rockingHorse(scene, [x, , z]) {
  const wood = mat(0x8a5a34, { roughness: .6 }), dark = mat(0x5a3a24, { roughness: .7 });
  for (const dz of [-.14, .14]) { const rocker = new THREE.Mesh(new THREE.TorusGeometry(1, .025, 8, 40, .7), dark); rocker.rotation.z = Math.PI + (Math.PI - .7) / 2; rocker.position.set(x, 1.04, -(z + dz)); rocker.castShadow = true; scene.add(rocker); }
  for (const dx of [-.28, .28]) for (const dz of [-.12, .12]) cyl(scene, [x + dx, .05, z + dz], { r: .022, h: .42, seg: 8 }, wood, { rot: [dz * .5, 0, -dx * .35] });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.12, .45, 6, 16), wood); body.rotation.z = Math.PI / 2; body.position.set(x, .52, -z); body.castShadow = true; scene.add(body);
  box(scene, [x + .3, .52, z], [.12, .34, .1], wood, { rot: [0, 0, -.45] });
  box(scene, [x + .42, .78, z], [.22, .12, .1], wood, { rot: [0, 0, -.25] });
  for (let m = 0; m < 6; m++) box(scene, [x + .26 + m * .035, .6 + m * .045, z], [.04, .05, .03], mat(0x2a1a10), { cast: false });
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(23011);
  const scene = new THREE.Scene();
  const centre = [0, (WIN.y0 + WIN.y1) / 2, END], landing = drop(centre);
  scene.add(new THREE.HemisphereLight(0x5a6688, 0x2a2224, 1.6));
  // the bright patch bounces moonlight back up into the attic
  stage.lamp(scene, [landing[0], 1, landing[2] - .5], { color: 0x9aaad8, intensity: 1.6, distance: 7, decay: 1.3 });
  const moon = new THREE.DirectionalLight(0xb8c8ff, 4);
  moon.position.set(centre[0] - MOON[0] * 12, centre[1] - MOON[1] * 12, -(centre[2] - MOON[2] * 12));
  moon.target.position.set(landing[0], 0, -landing[2]);
  moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -.0006; moon.shadow.radius = 2;
  Object.assign(moon.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 30 });
  scene.add(moon, moon.target);
  shell(scene, rnd);
  trunk(scene, [-1.6, 0, 6.4]);
  dressForm(scene, [1.5, 0, 6.8]);
  sheetedChair(scene, rnd, [-.4, 0, 7.6]);
  frames(scene);
  rockingHorse(scene, [-1.8, 0, 4.4]);
  const cam = stage.camera(VIEW);
  const room = stage.render(make, scene, cam, { exposure: 1.4 });
  stage.dispose(scene);
  const P = p => stage.toScreen(cam, p);
  const corners = [[WIN.x0, WIN.y1, END], [WIN.x1, WIN.y1, END], [WIN.x1, WIN.y0, END], [WIN.x0, WIN.y0, END]];
  const q = corners.map(P), patch = corners.map(c => P(drop(c)));
  // the night beyond the panes, under the room: moonlit sky, the neighbours' roofs and a chimney
  const plate = make(W, H), ctx = plate.getContext('2d');
  ctx.fillStyle = '#22304a'; ctx.fillRect(q[0][0] - 30, q[0][1] - 30, q[1][0] - q[0][0] + 60, q[2][1] - q[0][1] + 60);
  const g = ctx.createRadialGradient(q[0][0] + 50, q[0][1] + 40, 4, q[0][0] + 50, q[0][1] + 40, 220);
  g.addColorStop(0, '#f4f6f8'); g.addColorStop(.12, '#b4c4dc'); g.addColorStop(1, '#22304a');
  ctx.fillStyle = g; ctx.fillRect(q[0][0] - 30, q[0][1] - 30, q[1][0] - q[0][0] + 60, q[2][1] - q[0][1] + 60);
  ctx.fillStyle = '#0e1220'; ctx.beginPath(); ctx.moveTo(q[3][0] - 30, q[3][1] + 30); ctx.lineTo(q[3][0] - 30, q[3][1] - 40); ctx.lineTo(q[3][0] + 70, q[3][1] - 70); ctx.lineTo(q[2][0] - 40, q[3][1] - 30); ctx.lineTo(q[2][0] + 30, q[3][1] - 46); ctx.lineTo(q[2][0] + 30, q[2][1] + 30); ctx.fill();
  ctx.fillRect(q[2][0] - 50, q[3][1] - 96, 18, 40);
  ctx.drawImage(room, 0, 0);
  const motes = Array.from({ length: 70 }, () => ({ t: rnd(), u: rnd(), v: rnd(), lag: rnd() * TAU, turns: 1 + Math.floor(rnd() * 2) }));

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    // the shaft: a soft quad from window to patch, with dust turning slowly in it
    target.save(); target.globalCompositeOperation = 'lighter';
    const shaft = target.createLinearGradient(0, q[0][1], 0, patch[2][1]);
    shaft.addColorStop(0, 'rgba(120,140,180,.14)'); shaft.addColorStop(1, 'rgba(120,140,180,.03)');
    target.fillStyle = shaft;
    target.beginPath(); target.moveTo(...q[0]); target.lineTo(...q[1]); target.lineTo(...patch[1]); target.lineTo(...patch[2]); target.lineTo(...patch[3]); target.lineTo(...patch[0]); target.closePath(); target.fill();
    for (const m of motes) {
      const top = [lerp(q[0][0], q[1][0], m.u), q[0][1]], bot = [lerp(patch[0][0], patch[1][0], m.u), lerp(patch[0][1], patch[3][1], m.v)];
      const t = (m.t + phase * m.turns) % 1, x = lerp(top[0], bot[0], t) + Math.sin(TAU * phase * m.turns + m.lag) * 10, y = lerp(top[1], bot[1], t);
      glow(target, x, y, 2.5, 2.5, '210,220,250', .5 * Math.sin(Math.PI * t));
    }
    target.restore();
    // the curtain at the dormer's edge, a thin gauze billowing
    const b = Math.sin(TAU * phase * 2) * .5 + Math.sin(TAU * phase * 3 + 1) * .3;
    target.fillStyle = 'rgba(200,206,220,.22)';
    target.beginPath(); target.moveTo(q[0][0] - 10, q[0][1] - 10); target.lineTo(q[0][0] + 40, q[0][1] - 10);
    target.bezierCurveTo(q[0][0] + 50 + b * 30, q[0][1] + 80, q[0][0] + 30 + b * 50, q[3][1] - 60, q[0][0] + 26 + b * 40, q[3][1] + 10);
    target.lineTo(q[0][0] - 10, q[3][1] + 10); target.fill();
  };
}

module.exports = {
  title: '달빛이 드는 처마 밑 다락',
  slug: 'attic-moonlit-dormer',
  sound: 'room-wind',
  createScene,
};

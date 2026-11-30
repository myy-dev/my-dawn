'use strict';

// 88 · 잠든 농장의 사일로
// A farmyard asleep in the small hours. Two silos stand beside a gambrel-roofed barn: an old concrete stave
// silo with steel hoops and a dome cap, and a younger corrugated steel one with a conical roof and a caged
// ladder. The barn's roof breaks partway down; a sliding door hangs on its rail. The gravel yard is white
// with frost and cut by tractor ruts. A yard light on a pole is the only lamp, and it throws the silos'
// shadows long across the frost. Clouds drift over a pale moon.
// The silos, the barn and the yard light are 3D, lit by the lamp and the moon, and their shadows fall on the
// frost. The sky, the frosted yard with its ruts, the far farmhouse and the drifting clouds are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow, pathOf, shade, camera, v3 } = paint;
const { THREE, box, cyl, mat, painted } = stage;
const { add, mul, unit } = v3;

const VIEW = { x: 0, y: 1.7, z: 0, yaw: -.08, pitch: -.06, focal: 1150, cx: 960, cy: 600 };
const cam = camera(VIEW);
const P = p => { const s = cam.project(p); return [s[0], s[1]]; };
const HORIZON = cam.project([0, 1.7, 1e6])[1];
const LAMP = [1.8, 6, 21];                       // the yard light on its pole
const TO_MOON = unit([-.6, .55, .55]);

function fill(ctx, points, style) { pathOf(ctx, points); ctx.fillStyle = style; ctx.fill(); }
function vertical(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([t, c]) => g.addColorStop(t, c));
  return g;
}
function sky(ctx, rnd) {
  ctx.fillStyle = vertical(ctx, 0, HORIZON, [[0, '#0b1020'], [.6, '#1e2638'], [1, '#3a4254']]);
  ctx.fillRect(0, 0, W, HORIZON + 4);
  paint.starfield(ctx, rnd, 140, HORIZON * .7);
  glow(ctx, 380, 210, 300, 300, '170,182,206', .25);
  ctx.fillStyle = 'rgba(214,222,236,.8)'; ctx.beginPath(); ctx.arc(380, 210, 18, 0, TAU); ctx.fill();
  paint.ridgeline(ctx, HORIZON + 2, 26, [32, 38, 48], 81, [[300, 1], [60, .5], [12, .3]], HORIZON + 40);
}

// The silos, the barn and the yard light, built in metres and lit by the lamp and the moon.
const SILOS = [{ base: [6, 0, 33], r: 3, h: 15 }, { base: [13, 0, 42], r: 3.4, h: 12 }];
const V3 = ([x, y, z]) => new THREE.Vector3(x, y, -z);
const BT = -.72, BA = [Math.cos(BT), 0, Math.sin(BT)], BB = [-Math.sin(BT), 0, Math.cos(BT)];
const BO = [-16, 0, 36], BLEN = 14, BW = 10, BWALL = 4;
const gambrel = [[0, BWALL], [1.2, 6.4], [BW / 2, 8.2], [BW - 1.2, 6.4], [BW, BWALL]];   // across, height

function silos(scene, make, rnd) {
  const [con, steel] = SILOS;
  // the old concrete stave silo: stacked blocks offset course to course, lime streaks, steel hoops, a dome cap
  const blocks = painted(make, 512, 512, (c, w, h) => {
    c.fillStyle = '#5a5650'; c.fillRect(0, 0, w, h);
    for (let r = 0; r < 38; r++) for (let k = 0; k < 24; k++) { c.fillStyle = shade([178, 170, 156], (rnd() - .5) * 22); c.fillRect((k + (r % 2) * .5) / 24 * w + 1, r / 38 * h + 1, w / 24 - 2, h / 38 - 2); }
    for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(210,210,200,${.08 + rnd() * .1})`; c.lineWidth = 2 + rnd() * 5; const x = rnd() * w, y = rnd() * h * .5; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + h * (.1 + rnd() * .4)); c.stroke(); }
  });
  blocks.wrapS = THREE.RepeatWrapping; blocks.repeat.x = 2;
  cyl(scene, con.base, { r: con.r, h: con.h, seg: 48 }, new THREE.MeshStandardMaterial({ map: blocks, roughness: .95 }));
  for (const y of [2, 4.5, 7, 9.5, 12, 14.5]) { const t = new THREE.Mesh(new THREE.TorusGeometry(con.r + .03, .05, 6, 64), mat(0x2a2a30, { roughness: .6, metalness: .4 })); t.rotation.x = Math.PI / 2; t.position.copy(V3(add(con.base, [0, y, 0]))); scene.add(t); }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(con.r * 1.04, 32, 10, 0, TAU, 0, Math.PI / 2), mat(0x9a9084, { roughness: .9 }));
  dome.scale.y = 2.4 / con.r; dome.position.copy(V3(add(con.base, [0, con.h, 0]))); dome.castShadow = true; scene.add(dome);
  // the younger corrugated steel silo with its conical roof and caged ladder
  const ribs = painted(make, 512, 64, (c, w, h) => { for (let x = 0; x < w; x++) { const v = 150 + 40 * Math.sin(x / w * TAU * 60); c.fillStyle = `rgb(${v},${v + 4},${v + 10})`; c.fillRect(x, 0, 1, h); } for (let i = 0; i < 30; i++) { c.fillStyle = `rgba(120,60,30,${.1 + rnd() * .15})`; c.fillRect(rnd() * w, 0, 2 + rnd() * 4, h * (.2 + rnd() * .8)); } });
  ribs.wrapS = THREE.RepeatWrapping;
  cyl(scene, steel.base, { r: steel.r, h: steel.h, seg: 64 }, new THREE.MeshStandardMaterial({ map: ribs, roughness: .6, metalness: .15 }));
  cyl(scene, add(steel.base, [0, steel.h, 0]), { r: steel.r * 1.05, rTop: .15, h: 2.6, seg: 48 }, mat(0x9a9ea4, { roughness: .55, metalness: .15 }));
  const a = Math.atan2(-steel.base[2], -steel.base[0]) - .5, iron = mat(0x2a2a30, { roughness: .6, metalness: .4 });
  const out = (d, y, side = 0) => add(steel.base, [Math.cos(a) * (steel.r + d) - Math.sin(a) * side, y, Math.sin(a) * (steel.r + d) + Math.cos(a) * side]);
  for (const side of [-.22, .22]) cyl(scene, out(.15, 0, side), { r: .025, h: steel.h, seg: 5 }, iron);
  for (let y = .6; y < steel.h; y += .45) box(scene, out(.15, y, 0), [.44, .03, .03], iron, { rot: [0, -a - Math.PI / 2, 0] });
  for (let y = 2.4; y < steel.h; y += 1.2) { const hoop = new THREE.Mesh(new THREE.TorusGeometry(.42, .02, 4, 16, Math.PI), iron); hoop.position.copy(V3(out(.15, y))); hoop.rotation.set(Math.PI / 2, 0, a + Math.PI); scene.add(hoop); }
}

// The barn: a gambrel profile (steep lower slopes, shallow upper) extruded along its length, built in its own
// frame (across, up, along) and set down on the yard at its corner, turned to the angle it stands at.
function barn(scene, make, rnd) {
  const g = new THREE.Group();
  g.matrixAutoUpdate = false;
  g.matrix.makeBasis(V3(BB), new THREE.Vector3(0, 1, 0), V3(BA)).setPosition(V3(BO));
  scene.add(g);
  const boards = (base, width) => { const t = painted(make, 256, 256, (c, w, h) => { for (let x = 0; x < w; x += width) { c.fillStyle = shade(base, (rnd() - .5) * 36); c.fillRect(x, 0, width - 1, h); c.fillStyle = 'rgba(10,6,6,.6)'; c.fillRect(x + width - 1, 0, 1, h); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const red = boards([128, 54, 44], 10); red.repeat.set(1 / 4, 1 / 4);
  const wall = new THREE.MeshStandardMaterial({ map: red, roughness: .9, side: THREE.DoubleSide });
  const add3 = (m, cast = true) => { m.castShadow = cast; m.receiveShadow = true; g.add(m); return m; };
  const outline = [[0, 0], ...gambrel, [BW, 0]].map(([x, y]) => new THREE.Vector2(x, y));
  for (const z of [0, BLEN]) add3(new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(outline)), wall)).position.z = z;
  const long = red.clone(); long.repeat.set(BLEN / 4, BWALL / 4);
  const sideWall = new THREE.MeshStandardMaterial({ map: long, roughness: .9, side: THREE.DoubleSide });
  for (const x of [0, BW]) { const side = add3(new THREE.Mesh(new THREE.PlaneGeometry(BLEN, BWALL), sideWall)); side.rotation.y = Math.PI / 2; side.position.set(x, BWALL / 2, BLEN / 2); }
  // the roof: four slopes of dark shingles, a little past the gables
  const shingles = painted(make, 256, 256, (c, w, h) => { c.fillStyle = '#1e1e22'; c.fillRect(0, 0, w, h); for (let r = 0; r < 16; r++) for (let k = 0; k < 16; k++) { c.fillStyle = shade([64, 62, 68], (rnd() - .5) * 26); c.fillRect((k + (r % 2) * .5) * 16 + 1, r * 16 + 1, 14, 14); } });
  shingles.wrapS = shingles.wrapT = THREE.RepeatWrapping;
  const roof = new THREE.MeshStandardMaterial({ map: shingles, roughness: .95, side: THREE.DoubleSide });
  for (let i = 0; i < 4; i++) {
    const [x0, y0] = gambrel[i], [x1, y1] = gambrel[i + 1], w = Math.hypot(x1 - x0, y1 - y0) + .15, t = shingles.clone(); t.repeat.set(w / 2, (BLEN + .6) / 2);
    const geo = new THREE.BoxGeometry(w, .08, BLEN + .6), m = add3(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: .95 })));
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2 + .04, BLEN / 2); m.rotation.z = Math.atan2(y1 - y0, x1 - x0);
  }
  // white trim along the gambrel edge of the near gable, the hay door with its X brace, the rail and the loft door
  const trim = mat(0xb8b6ac, { roughness: .8 });
  const edgePath = new THREE.CurvePath(); for (let i = 0; i < 4; i++) edgePath.add(new THREE.LineCurve3(new THREE.Vector3(...gambrel[i], BLEN + .05), new THREE.Vector3(...gambrel[i + 1], BLEN + .05)));
  add3(new THREE.Mesh(new THREE.TubeGeometry(edgePath, 64, .09, 5), trim));
  const door = painted(make, 128, 128, (c, w, h) => { for (let x = 0; x < w; x += 16) { c.fillStyle = shade([112, 48, 40], (rnd() - .5) * 30); c.fillRect(x, 0, 15, h); } c.strokeStyle = '#c8c6ba'; c.lineWidth = 7; c.strokeRect(3, 3, w - 6, h - 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(w, h); c.moveTo(w, 0); c.lineTo(0, h); c.stroke(); });
  const d = add3(new THREE.Mesh(new THREE.BoxGeometry(BW * .4, 3.4, .1), new THREE.MeshStandardMaterial({ map: door, roughness: .9 }))); d.position.set(BW / 2, 1.7, BLEN + .08);
  const rail = add3(new THREE.Mesh(new THREE.BoxGeometry(BW * .6, .1, .1), mat(0x1a1a1e))); rail.position.set(BW / 2, 3.6, BLEN + .12);
  const loft = add3(new THREE.Mesh(new THREE.BoxGeometry(BW * .2, 1.4, .06), mat(0x22100e, { roughness: 1 }))); loft.position.set(BW / 2, 5.5, BLEN + .04);
}

function yardLight(scene) {
  const iron = mat(0x1c1a1c, { roughness: .7 });
  cyl(scene, [LAMP[0], 0, LAMP[2]], { r: .1, rTop: .08, h: LAMP[1] + .2, seg: 8 }, iron);
  box(scene, [LAMP[0] + .5, LAMP[1] + .1, LAMP[2]], [1.2, .2, .4], iron);
  box(scene, [LAMP[0] + .8, LAMP[1] - .02, LAMP[2]], [.4, .1, .3], new THREE.MeshBasicMaterial({ color: 0xfff0d0 }), { cast: false });
  const light = new THREE.SpotLight(0xffd8a8, 70, 0, 1.25, .8, 1.7);
  light.position.copy(V3([LAMP[0] + .8, LAMP[1] - .2, LAMP[2]])); light.target.position.copy(V3([LAMP[0] + 3, 0, LAMP[2] + 8]));
  light.castShadow = true; light.shadow.mapSize.set(2048, 2048); light.shadow.radius = 3; light.shadow.bias = -.0006; light.shadow.camera.far = 80;
  scene.add(light, light.target);
}

// Frosted gravel yard: pale, glittering where the lamp catches it, cut by two curving tractor ruts.
function yard(ctx, rnd) {
  ctx.fillStyle = vertical(ctx, HORIZON, H, [[0, '#3a424e'], [.5, '#4a525e'], [1, '#22262e']]);
  ctx.fillRect(0, HORIZON + 4, W, H);
  for (let i = 0; i < 5000; i++) {
    const z = 2 + rnd() ** 1.8 * 60, x = (rnd() - .5) * z * 2.4, s = cam.project([x, 0, z]);
    if (s[2] <= 0 || s[1] < HORIZON) continue;
    const k = cam.focal / s[2], d = Math.hypot(x - LAMP[0], z - LAMP[2]), glint = Math.max(0, 1 - d / 14);
    ctx.fillStyle = rnd() < .5 ? `rgba(30,32,40,${.4})` : `rgba(${190 + glint * 60},${196 + glint * 36},${214},${.08 + glint * .4})`;
    ctx.fillRect(s[0], s[1], Math.max(1, .04 * k * rnd()), Math.max(1, .02 * k));
  }
  for (const off of [-.9, .9]) {
    const rut = [];
    for (let i = 0; i <= 30; i++) { const t = i / 30, z = lerp(2, 40, t), x = lerp(-1, -10, t ** 1.5) + off * lerp(1, .8, t); rut.push(P([x - .22, 0, z])); }
    for (let i = 30; i >= 0; i--) { const t = i / 30, z = lerp(2, 40, t), x = lerp(-1, -10, t ** 1.5) + off * lerp(1, .8, t); rut.push(P([x + .22, 0, z])); }
    fill(ctx, rut, 'rgba(24,26,34,.55)');
  }
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(88011);
  const plate = make(W, H), ctx = plate.getContext('2d');
  sky(ctx, rnd);
  yard(ctx, rnd);
  // the far farmhouse, a lit window across the fields
  const fh = P([-30, 0, 120]);
  fill(ctx, [[fh[0] - 30, fh[1]], [fh[0] + 26, fh[1]], [fh[0] + 26, fh[1] - 18], [fh[0] - 2, fh[1] - 34], [fh[0] - 30, fh[1] - 18]], '#161a22');
  glow(ctx, fh[0] + 12, fh[1] - 10, 16, 12, '255,190,120', .8);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0x7a86a8, 0x30343e, 1.7));
  const moon = new THREE.DirectionalLight(0xb8c4e0, 1.1); moon.position.copy(V3(mul(TO_MOON, 100))); moon.target.position.set(0, 0, -30);
  moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); moon.shadow.radius = 3; Object.assign(moon.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 300 });
  scene.add(moon, moon.target);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: 0x0a0c16, opacity: .5 }));
  ground.position.z = -60; ground.receiveShadow = true; scene.add(ground);    // only the shadows fall on the 2D frost
  silos(scene, make, rnd);
  barn(scene, make, rnd);
  yardLight(scene);
  ctx.drawImage(stage.render(make, scene, stage.camera(VIEW), { exposure: 1.2 }), 0, 0);
  stage.dispose(scene);
  const foot = P([LAMP[0], 0, LAMP[2]]), head = P(LAMP);
  paint.applyTexture(ctx, make, 8801, .4, 0, 0, W, H, true);
  paint.lighting(make, { skyline: HORIZON, ambient: [.6, .64, .76], lights: [paint.LIGHT.lamp(head[0] + 20, foot[1] - 20, .55, 600, 320, [1.25, 1.05, .8])] })(ctx);
  // clouds drift across the moon, one full pass per loop
  const clouds = make(W * 2, 400), cc = clouds.getContext('2d');
  for (let i = 0; i < 30; i++) {
    const x = rnd() * W * 2;
    for (const dx of [0, -W * 2, W * 2]) glow(cc, x + dx, 140 + rnd() * 180, 180 + rnd() * 320, 18 + rnd() * 30, '60,70,92', .3);
  }
  const lampAt = [head[0] + 20, head[1] - 8];

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    target.save(); target.beginPath(); target.rect(0, 0, W, HORIZON); target.clip();
    const x = (phase * W * 2) % (W * 2);
    target.drawImage(clouds, -x, 0); target.drawImage(clouds, W * 2 - x, 0);
    target.restore();
    glow(target, lampAt[0], lampAt[1], 50, 50, '255,220,170', .7);
    glow(target, lampAt[0], lampAt[1], 160, 160, '255,200,140', .12);
  };
}

module.exports = {
  title: '잠든 농장의 사일로',
  slug: 'silos-at-the-sleeping-farm',
  sound: 'gust',
  createScene,
};

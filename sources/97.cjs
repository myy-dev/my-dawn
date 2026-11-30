'use strict';

// 97 · 산비탈의 기상관측소
// A small weather station high on a snowy slope before dawn. A timber hut on a stone footing, its window
// lit, stands a little above us; beside it a white louvred instrument screen on four legs and a guyed mast
// carrying a cup anemometer and a wind vane. Behind, the ridge rises and the far range fades blue. The
// wind is steady: the cups spin, the vane holds, and fine snow streams across the slope.
// The station is 3D: the snow slope, the board hut on its footing with its lit window and snow-loaded roof,
// the louvred screen, the guyed mast and the snow fence. The sky and far range, the wind ridges on the snow,
// the spinning cups and vane, the smoke and the blowing snow are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, edge, glow, pathOf, shade, camera, v3 } = paint;
const { add, mul, unit } = v3;
const { THREE, box, cyl, mat, painted } = stage;

const VIEW = { x: 0, y: 1.5, z: 0, yaw: .08, pitch: -.1, focal: 1150, cx: 960, cy: 600 };
const cam = camera(VIEW);
const V3 = ([x, y, z]) => new THREE.Vector3(x, y, -z);
const P = p => { const s = cam.project(p); return [s[0], s[1]]; };
const slope = (x, z) => z * .32 + .4 * edge(x * 4 + z * 2, 171, [[200, 1], [60, .3]]);
const TO_SKY = unit([-.4, .8, .3]);

function fill(ctx, points, style) { pathOf(ctx, points); ctx.fillStyle = style; ctx.fill(); }
function vertical(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([t, c]) => g.addColorStop(t, c));
  return g;
}

function backdrop(ctx, rnd) {
  ctx.fillStyle = vertical(ctx, 0, H, [[0, '#101a2c'], [.45, '#2a3c56'], [.7, '#5a6c84'], [1, '#8494a8']]);
  ctx.fillRect(0, 0, W, H);
  paint.starfield(ctx, rnd, 120, 300);
  // far range: jagged peaks, each layer paler; the near ridge the slope climbs to
  paint.ridgeline(ctx, 520, 220, [96, 112, 136], 172, [[420, 1], [120, .6], [30, .3], [8, .1]]);
  paint.ridgeline(ctx, 600, 160, [120, 134, 156], 173, [[360, 1], [90, .5], [20, .2]]);
}

// Wind-ridged contours across the slope and scoured drifts, laid over the 3D snow.
function ripples(ctx, rnd) {
  // the slope's shape: long wind-ridged contours across it, each catching a line of sky light on its crest
  for (let z = 4; z < 60; z += 1.4 + z * .05) {
    const line = [];
    const reach = Math.min(50, z * 1.1 + 3);
    for (let x = -reach; x <= reach + 1e-9; x += reach / 25) line.push(P([x, slope(x, z) + .05 * Math.sin(x * .7 + z), z]));
    ctx.strokeStyle = `rgba(200,212,230,${.08 + .1 * (1 - z / 60)})`; ctx.lineWidth = 1.2; ctx.beginPath(); line.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.stroke();
    ctx.strokeStyle = `rgba(30,40,60,${.1 + .1 * (1 - z / 60)})`; ctx.beginPath(); line.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1] + 3) : ctx.moveTo(p[0], p[1] + 3))); ctx.stroke();
  }
  for (let i = 0; i < 160; i++) {
    const z = 3 + rnd() ** 1.3 * 55, x = (rnd() - .5) * z * 2.2, s = cam.project([x, slope(x, z), z]); if (s[2] <= 0) continue;
    const k = cam.focal / s[2];
    glow(ctx, s[0], s[1], (1 + rnd() * 3) * k, (.05 + rnd() * .08) * k, rnd() < .5 ? '180,192,212' : '50,60,82', .25);
  }
}

// The station, built in metres on the slope: the snow itself, the hut of grey boards on its stone footing
// with a lit window and a roof heavy with snow, the louvred screen on its legs, the guyed mast and the fence.
function frame(scene, T, origin) {
  const g = new THREE.Group(); g.matrixAutoUpdate = false; scene.add(g);
  g.matrix.makeBasis(V3([Math.cos(T), 0, Math.sin(T)]), new THREE.Vector3(0, 1, 0), V3([-Math.sin(T), 0, Math.cos(T)])).setPosition(V3(origin));
  const lbox = (w, h, d, material, [a, y, b], { cast = true, rx = 0 } = {}) => { const geo = new THREE.BoxGeometry(w, h, d); geo.translate(0, h / 2, 0); const m = new THREE.Mesh(geo, material); m.position.set(a, y, b); m.rotation.x = rx; m.castShadow = cast; m.receiveShadow = true; g.add(m); return m; };
  return { g, lbox };
}
function snowSlope(scene) {
  const geo = new THREE.PlaneGeometry(160, 64, 160, 64); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = -pos.getZ(i) + 31; pos.setXYZ(i, x, slope(x, z) + .06 * paint.noise(x / 1.5, z / 1.5, 9), -z); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat(0xc4cde0, { roughness: .95 })); m.receiveShadow = true; scene.add(m);
}
function hut(scene, make, rnd) {
  const O = [3.4, slope(3.4, 16) + .3, 16], L = 4.2, D = 3.2, Hh = 2.4;
  const { g, lbox } = frame(scene, -.35, O);
  lbox(L + .1, .9, D + .1, mat(0x4a4a50, { roughness: 1 }), [L / 2, -.9, D / 2]);
  const boards = painted(make, 256, 256, (c, w, h) => { for (let y = 0; y < h; y += 10) { c.fillStyle = shade([150, 154, 160], (rnd() - .5) * 26); c.fillRect(0, y, w, 9); c.fillStyle = 'rgba(20,22,30,.7)'; c.fillRect(0, y + 9, w, 1); } for (let i = 0; i < 20; i++) { c.fillStyle = `rgba(40,44,54,${.1 + rnd() * .15})`; c.fillRect(rnd() * w, 0, 2 + rnd() * 4, h * rnd()); } });
  lbox(L, Hh + .3, D, new THREE.MeshStandardMaterial({ map: boards, roughness: .95 }), [L / 2, 0, D / 2]);
  // the window: a dark frame, the lamplit pane, a curtain half drawn
  lbox(1.1, .9, .08, mat(0x2a2a30), [1.9, .95, -.02]);
  lbox(.9, .74, .04, new THREE.MeshBasicMaterial({ color: 0xffcc90 }), [1.9, 1.03, -.06], { cast: false });
  lbox(.32, .74, .02, mat(0x784038, { roughness: 1 }), [1.6, 1.03, -.09], { cast: false });
  const glowAt = new THREE.Vector3(1.9, 1.4, -.8);
  const warm = new THREE.PointLight(0xffb070, 3, 6, 1.6); warm.position.copy(glowAt); g.add(warm);
  // the roof: a shallow slab rising to the back, a thick slab of snow on it overhanging the edges
  const tilt = -Math.atan2(.45, D + .8);
  lbox(L + .6, .12, D + .8, mat(0x3a3a40), [L / 2, Hh + .3, D / 2], { rx: tilt });
  lbox(L + .75, .42, D + .95, mat(0xd8e0ec, { roughness: .95 }), [L / 2 + .05, Hh + .42, D / 2], { rx: tilt });
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 1.5, 10).translate(0, .75, 0), mat(0x2a2a30, { roughness: .6 })); pipe.position.set(.8, Hh + .6, 1.6); pipe.castShadow = true; g.add(pipe);
  return { O, Hh, pipe: [.8, Hh + 2.15, 1.6], g };
}
function screenBox(scene, make, base) {
  const { lbox } = frame(scene, .4, base);
  const white = mat(0xe8ecf2, { roughness: .8 });
  for (const [a, b] of [[.05, .05], [.75, .05], [.05, .55], [.75, .55]]) lbox(.05, 1.1, .05, white, [a, 0, b]);
  const louvres = painted(make, 64, 64, (c, w, h) => { c.fillStyle = '#e8ecf0'; c.fillRect(0, 0, w, h); for (let i = 1; i < 10; i++) { c.fillStyle = 'rgba(40,46,60,.55)'; c.fillRect(0, i / 10 * h, w, 2); } });
  lbox(.8, .6, .6, new THREE.MeshStandardMaterial({ map: louvres, roughness: .8 }), [.4, 1.1, .3]);
  lbox(.96, .08, .76, white, [.4, 1.7, .3]);
}
function mast(scene, base) {
  const iron = mat(0x2a2e36, { roughness: .6, metalness: .3 });
  cyl(scene, base, { r: .05, h: 7, seg: 8 }, iron);
  for (const d of [[-3, 0, -2], [3, 0, -1.5], [.5, 0, 3]]) {
    const anchor = add(base, d); anchor[1] = slope(anchor[0], anchor[2]);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(V3(add(base, [0, 5.5, 0])), V3(anchor)), 1, .008, 4), mat(0x3a3e48)));
  }
  return add(base, [0, 7, 0]);
}
function fence(scene) {
  const wood = mat(0x4a3e3a, { roughness: 1 });
  for (let i = 0; i < 18; i++) { const x = -14 + i * 1.2, z = 9 + i * .2; box(scene, [x, slope(x, z) - .2, z], [.08, 1.1 - (i % 5) * .08, .06], wood, { rot: [0, 0, (i % 3 - 1) * .06] }); }
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(97011);
  const plate = make(W, H), ctx = plate.getContext('2d');
  backdrop(ctx, rnd);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x5a6a84, 12, 110);
  scene.add(new THREE.HemisphereLight(0x6a7ca0, 0x2a3446, .75));
  const sky = new THREE.DirectionalLight(0xa8b8d8, .6); sky.position.copy(V3(mul(TO_SKY, 60))); sky.target.position.set(0, 0, -16);
  sky.castShadow = true; sky.shadow.mapSize.set(2048, 2048); sky.shadow.radius = 4; Object.assign(sky.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 1, far: 150 });
  scene.add(sky, sky.target);
  snowSlope(scene);
  const h = hut(scene, make, rnd);
  screenBox(scene, make, [-4.6, slope(-4.6, 12.5), 12.5]);
  const top = mast(scene, [-1.8, slope(-1.8, 19), 19]);
  fence(scene);
  const cam3 = stage.camera(VIEW);
  ctx.drawImage(stage.render(make, scene, cam3, { exposure: 1.1 }), 0, 0);
  const toS = v => stage.toScreen(cam3, [v.x, v.y, -v.z]);
  h.g.updateMatrixWorld(true);
  const win = toS(new THREE.Vector3(1.9, 1.4, 0).applyMatrix4(h.g.matrix)), smoke = toS(new THREE.Vector3(...h.pipe).applyMatrix4(h.g.matrix));
  stage.dispose(scene);
  ripples(ctx, rnd);
  h.window = win; h.smoke = smoke;
  paint.applyTexture(ctx, make, 9701, .36, 0, 0, W, H, true);
  paint.lighting(make, { ambient: [.76, .8, .9], lights: [paint.LIGHT.lamp(h.window[0], h.window[1] + 80, .3, 260, 160)] })(ctx);
  const snow = paint.particles(rnd, 300, { kind: 'rain', near: .3, slant: -1.4, speed: .6 });
  const topS = P(top);

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    // anemometer: three cups on arms, whole turns per loop
    const spin = TAU * phase * 18;
    target.strokeStyle = '#1e2228'; target.lineWidth = 2;
    for (let k = 0; k < 3; k++) {
      const a = spin + k * TAU / 3, ex = topS[0] + Math.cos(a) * 26, ey = topS[1] - 6 + Math.sin(a) * 7;
      target.beginPath(); target.moveTo(topS[0], topS[1] - 6); target.lineTo(ex, ey); target.stroke();
      target.fillStyle = '#2a2e36'; target.beginPath(); target.ellipse(ex, ey, 6, 5, 0, 0, TAU); target.fill();
    }
    // the vane, holding into the wind with a small shiver
    const vy = topS[1] + 30, wob = .06 * Math.sin(TAU * phase * 7);
    target.beginPath(); target.moveTo(topS[0] - 40 * Math.cos(wob), vy); target.lineTo(topS[0] + 30 * Math.cos(wob), vy + 30 * Math.sin(wob)); target.stroke();
    target.fillStyle = '#2a2e36'; target.beginPath(); target.moveTo(topS[0] + 30, vy - 12); target.lineTo(topS[0] + 48, vy); target.lineTo(topS[0] + 30, vy + 12); target.fill();
    // smoke from the hut's stovepipe, torn sideways by the wind
    for (let i = 0; i < 8; i++) {
      const t = ((phase * 2 + i / 8) % 1);
      glow(target, h.smoke[0] - t * 260, h.smoke[1] - t * 60, 10 + t * 40, 6 + t * 18, '200,206,216', .25 * (1 - t) * Math.min(1, t * 10));
    }
    snow.draw(target, phase, '236,240,248');
  };
}

module.exports = {
  title: '산비탈의 기상관측소',
  slug: 'weather-station-on-the-slope',
  sound: 'snow',
  createScene,
};

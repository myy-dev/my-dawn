'use strict';

// 80 · 눈 쌓인 승강장의 먼 신호
// A small country station at night under falling snow. We stand on the platform: its edge with a yellow
// line runs away beside two snow-filled tracks, the rails showing as thin dark lines where wheels last ran.
// A wooden shelter with a bench and a hanging lamp, a station name board, a row of lamp posts each in its
// own halo. Far down the line, past where the rails converge into the dark, a signal glows red, then turns
// green for a train that doesn't come yet. Snow falls steadily, thicker in the lamplight.
// The platform, track bed and rails, the shelter, the name board and the lamp posts (each lighting its own
// pool of snow) are 3D. The far fields, the signal's change, the lamps' halos and the snow are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow, pathOf, shade } = paint;
const { THREE, box, cyl, mat, painted } = stage;

const VIEW = { x: -.6, y: 1.65, z: 0, yaw: .1, pitch: .02, focal: 1000, cx: 960, cy: 540 };
const EDGE = .8, PLAT = .9, FAR = 300;                                   // platform edge at x = EDGE; rails PLAT below
const SHELTER = { x: -3.4, z0: 5, z1: 9.5 };
const LAMPS = [4, 12, 22, 36, 56];
const SNOW = () => mat(0xc8ccd8, { roughness: 1 });

function fill(ctx, points, style) { pathOf(ctx, points); ctx.fillStyle = style; ctx.fill(); }

function platform(scene, rnd) {
  box(scene, [-3, -PLAT, FAR / 2], [7.6, PLAT, FAR], SNOW());
  box(scene, [EDGE - .02, -PLAT, FAR / 2], [.04, PLAT - .02, FAR], mat(0x3a3a44, { roughness: 1 }));
  box(scene, [EDGE - .46, 0, FAR / 2], [.08, .004, FAR], mat(0xc8a83c, { roughness: .8, transparent: true, opacity: .6 }), { cast: false });
  box(scene, [5, -PLAT - .05, FAR / 2], [8.4, .05, FAR], mat(0x8a92a6, { roughness: 1 }));
  for (const x of [1.6, 3.04, 5.2, 6.64]) box(scene, [x, -PLAT, FAR / 2], [.07, .025, FAR], mat(0x1e222c, { metalness: .6, roughness: .4 }), { cast: false });
  for (let z = 2; z < 60; z += .65) box(scene, [2.32, -PLAT - .02, z], [2.1, .05, .2], mat(0x6a7284, { roughness: 1 }), { cast: false });
  for (let i = 0; i < 40; i++) { const z = 1.2 + i * .55, x = -1.2 + Math.sin(i * .4) * .3 + (i % 2) * .22; cyl(scene, [x, -.004, z], { r: .07, h: .01, seg: 10 }, mat(0x5a6078, { roughness: 1 }), { cast: false }).scale.z = 1.7; }
  void rnd;
}

// The timber shelter: three planked walls, an open front, a snow-laden roof with icicles, a bench inside.
function shelter(scene, make, rnd) {
  const { x, z0, z1 } = SHELTER, len = z1 - z0;
  const planks = painted(make, 128, 128, (c, w, h) => { for (let y = 0; y < h; y += 12) { c.fillStyle = `rgb(${70 + (rnd() - .5) * 20},${52 + (rnd() - .5) * 14},${40 + (rnd() - .5) * 10})`; c.fillRect(0, y, w, 11); } });
  const wood = new THREE.MeshStandardMaterial({ map: planks, roughness: .8 });
  box(scene, [x - .85, 0, (z0 + z1) / 2], [.1, 2.4, len], wood);
  for (const z of [z0, z1]) box(scene, [x, 0, z], [1.8, 2.4, .1], wood);
  box(scene, [x + .15, 2.35, (z0 + z1) / 2], [2.6, .14, len + .6], SNOW(), { rot: [0, 0, -.08] });
  for (let i = 0; i < 8; i++) cyl(scene, [x + 1.4, 2.12, lerp(z0, z1, (i + .5) / 8)], { r: .02, rTop: .002, h: .18 + (i % 3) * .06, seg: 5 }, mat(0xc8dcf0, { roughness: .2 }), { rot: [Math.PI, 0, 0], cast: false });
  box(scene, [x + .4, .42, (z0 + z1) / 2], [.4, .05, len - 1.2], mat(0x6a4a30, { roughness: .6 }));
  cyl(scene, [x + .6, 1.9, (z0 + z1) / 2], { r: .08, rTop: .12, h: .14, seg: 12 }, mat(0x1a1a20));
  stage.lamp(scene, [x + .6, 1.85, (z0 + z1) / 2], { color: 0xffbe78, intensity: 2.5, distance: 5, decay: 1.6 });
}

// The station board on two posts, its name in blue.
function nameBoard(scene, make) {
  const face = painted(make, 256, 96, (c, w, h) => { c.fillStyle = '#e8e8ec'; c.fillRect(0, 0, w, h); c.fillStyle = '#1a2a5a'; c.font = 'bold 54px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('소 리 내', w / 2, h / 2 + 2); });
  for (const x of [-1.3, .1]) cyl(scene, [x, 0, 14], { r: .04, h: 1.8, seg: 8 }, mat(0x18181e, { metalness: .5 }));
  box(scene, [-.6, 1.8, 14], [1.6, .6, .05], [mat(0xe8e8ec), mat(0xe8e8ec), mat(0xdfe2ec), mat(0xe8e8ec), new THREE.MeshStandardMaterial({ map: face, roughness: .6 }), mat(0xe8e8ec)]);
  box(scene, [-.6, 2.4, 14], [1.66, .06, .12], SNOW());
}

// Lamp posts along the platform, each with a snow cap and its own pool of warm light on the snow.
function lampPosts(scene) {
  for (const [i, z] of LAMPS.entries()) {
    cyl(scene, [-.3, 0, z], { r: .05, h: 3.35, seg: 8 }, mat(0x16161c, { metalness: .5 }));
    cyl(scene, [-.3, 3.3, z], { r: .18, rTop: .1, h: .12, seg: 12 }, mat(0x1a1a20));
    cyl(scene, [-.3, 3.42, z], { r: .12, h: .05, seg: 12 }, SNOW());
    cyl(scene, [-.3, 3.28, z], { r: .09, h: .02, seg: 12 }, new THREE.MeshBasicMaterial({ color: 0xffe0a8 }), { cast: false });
    const s = stage.spot(scene, [-.3, 3.25, z], [-.2, 0, z], { color: 0xffc888, intensity: 30, angle: .9, penumbra: .8, decay: 2, shadow: i < 2 });
    if (i < 2) s.shadow.mapSize.set(1024, 1024);
  }
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(80011);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x2a3040, 20, 140);
  scene.add(new THREE.HemisphereLight(0x5a6488, 0x3a4050, 1.5));
  platform(scene, rnd);
  shelter(scene, make, rnd);
  nameBoard(scene, make);
  lampPosts(scene);
  const cam = stage.camera(VIEW);
  const P = p => stage.toScreen(cam, p);
  const station = stage.render(make, scene, cam, { exposure: 1.2 });
  stage.dispose(scene);
  const horizon = P([Math.sin(VIEW.yaw) * 1e5, VIEW.y, Math.cos(VIEW.yaw) * 1e5])[1];
  const plate = make(W, H), ctx = plate.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, horizon + 10); sky.addColorStop(0, '#0e1222'); sky.addColorStop(1, '#2a3040');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  fill(ctx, [[0, horizon - 4], [W, horizon - 4], [W, H], [0, H]], '#4a5062');
  for (let i = 0; i < 60; i++) { const x = rnd() * W, h = 6 + rnd() * 26; ctx.fillStyle = shade([30, 34, 44], (rnd() - .5) * 10); ctx.beginPath(); ctx.moveTo(x - h * .4, horizon - 2); ctx.lineTo(x, horizon - 2 - h); ctx.lineTo(x + h * .4, horizon - 2); ctx.fill(); }
  ctx.drawImage(station, 0, 0);
  const lamps = LAMPS.map(z => ({ at: P([-.3, 3.3, z]), k: VIEW.focal / z }));
  const signal = P([2.4, -PLAT + 3, 260]);
  const snow = paint.particles(rnd, 460, { kind: 'snow', near: .15, speed: 1 });

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    // the distant signal: red for most of the loop, green for a while in the middle, a soft change
    const g = Math.min(1, Math.max(0, (Math.sin(TAU * (phase - .25)) - .2) * 3));
    glow(target, signal[0], signal[1], 26, 26, `${Math.round(lerp(255, 80, g))},${Math.round(lerp(50, 230, g))},${Math.round(lerp(40, 120, g))}`, .7);
    glow(target, signal[0], signal[1], 3, 3, '255,255,255', .8);
    for (const l of lamps) { glow(target, l.at[0], l.at[1] + 4, .5 * l.k, .3 * l.k, '255,220,160', .5); glow(target, l.at[0], l.at[1] + .6 * l.k, 1.1 * l.k, 1.3 * l.k, '255,210,150', .05); }
    snow.draw(target, phase, '232,236,246');
    // flakes near a lamp glint warm
    for (const p of snow.items) { if (!p.close) continue; const [x, y] = snow.at(p, phase); for (const l of lamps.slice(0, 2)) if (Math.hypot(x - l.at[0], (y - l.at[1]) * .7) < 1.4 * l.k) glow(target, x, y, p.r * 3, p.r * 3, '255,220,170', .4); }
  };
}

module.exports = {
  title: '눈 쌓인 승강장의 먼 신호',
  slug: 'snow-on-the-empty-platform',
  sound: 'snow',
  createScene,
};

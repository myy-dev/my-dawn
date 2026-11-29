'use strict';

// 05 · 눈 덮인 숲속의 오두막
// A small log cabin in a clearing of a snowbound spruce forest, late on a winter night. Its walls are
// stacked round logs whose ends cross and stick out at the corners; the roof carries a thick soft blanket
// of snow that bulges and overhangs the eaves, with icicles below. Two small windows glow amber, a lantern
// hangs by the door, a woodpile is stacked under the eave, a path of footprints leads to the door. Smoke
// rises from the stone chimney and bends away. Snow falls; the spruces around stand heavy with it.
// The cabin, spruces, footprints and snowfield are 3D (lit by the moon with cast shadows and by the warm
// windows), rendered once into the plate; sky, smoke, lantern glow and snowfall are 2D on top.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, glow, lerp } = paint;
const { THREE } = stage;

const VIEW = { x: -2, y: 1.7, z: 0, yaw: .14, pitch: -.03, focal: 1050, cx: 960, cy: 560 };
const CAB = { x: 0, z: 16, w: 6, d: 4.4, wall: 2.6, ridge: 4.6 };       // front face at z, facing the viewer

// Footprints from the viewer to the door: shallow dark dents pressed into the snow.
function footprints(scene) {
  const dent = stage.mat(0xb0b8cc, { roughness: 1 });
  for (let f = 0; f < 22; f++) {
    const t = f / 22, z = lerp(2, CAB.z - .5, t), x = lerp(-1.5, .2, t) + (f % 2 ? .18 : -.18) + Math.sin(t * 5) * .4;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(.08, .09, .03, 12), dent);
    m.scale.z = 1.7;
    scene.add(stage.at(m, x, stage.snowHeight(x, z) + .005, z, { cast: false }));
  }
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(5011);
  const plate = make(W, H), ctx = plate.getContext('2d');
  // sky, stars and the moon stay 2D, behind the 3D
  const sky = ctx.createLinearGradient(0, 0, 0, 640); sky.addColorStop(0, '#0e1426'); sky.addColorStop(1, '#2a3248');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  paint.starfield(ctx, rnd, 220, 560);
  glow(ctx, 520, 150, 150, 150, '200,214,255', .25); ctx.fillStyle = '#eef2fb'; ctx.beginPath(); ctx.arc(520, 150, 26, 0, TAU); ctx.fill();   // up to the left, where the moonlight comes from

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x2a3450, 25, 110);
  const cam = stage.camera(VIEW);
  stage.lights(scene, { moon: { from: [-30, 40, 60], to: [0, 0, 18] } });
  stage.snowfield(scene);
  footprints(scene);
  const c = stage.logCabin(scene, rnd, CAB);
  const spots = [];
  for (let i = 0; i < 70; i++) spots.push([(rnd() - .5) * 90, 26 + rnd() * 60, 6 + rnd() * 8]);
  for (let i = 0; i < 10; i++) spots.push([rnd() < .5 ? -9 - rnd() * 8 : 7 + rnd() * 8, 5 + rnd() * 16, 6 + rnd() * 6]);
  stage.conifers(scene, rnd, spots, { snow: true });
  for (const w of c.windows) stage.lamp(scene, w);
  stage.lamp(scene, c.lantern, { color: 0xffb060, intensity: 3, distance: 8, decay: 1.8 });
  ctx.drawImage(stage.render(make, scene, cam), 0, 0);
  const smoke = stage.toScreen(cam, c.chimneyTop), lantern = stage.toScreen(cam, c.lantern), wins = c.windows.map(w => stage.toScreen(cam, w));
  stage.dispose(scene);
  const snow = paint.particles(rnd, 420, { kind: 'snow', near: .15, speed: 1 });

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    // chimney smoke bending away to the right
    for (let i = 0; i < 12; i++) {
      const t = (phase * 2 + i / 12) % 1, a = .26 * (1 - t) * Math.min(1, t * 10);
      if (a < .002) continue;                                              // born and gone invisibly: no seam at the wrap
      glow(target, smoke[0] + t * t * 260 + Math.sin(t * 8 + i) * 8, smoke[1] - t * 220, 10 + t * 50, 8 + t * 34, '170,176,196', a);
    }
    // lantern flicker, and the windows breathing with it
    const fl = .8 + .12 * Math.sin(TAU * phase * 9) + .08 * Math.sin(TAU * phase * 23);
    glow(target, lantern[0], lantern[1], 26, 30, '255,190,110', .6 * fl); glow(target, lantern[0], lantern[1], 5, 6, '255,240,200', fl);
    for (const w of wins) glow(target, w[0], w[1], 60, 50, '255,190,110', .1 * fl);
    snow.draw(target, phase, '230,234,246');
  };
}

module.exports = {
  title: '눈 덮인 숲속의 오두막',
  slug: 'snowbound-cabin',
  sound: 'snow',
  createScene,
};

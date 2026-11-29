'use strict';

// 79 · 지하철 입구에 남은 형광등
// The top of a subway entrance at night, after the last train. We stand on the wet pavement looking down
// the stairs: two walls of small white tiles go down at an angle under a low concrete canopy, a handrail
// running down each side; fluorescent tubes on the ceiling throw a cold blue-white light, and one of them
// flickers. At the bottom, a turnstile and a closed grille. The street at the top is dark and rain-wet; a
// green entrance sign glows at the canopy's edge; water drips from the canopy lip into a puddle.
// The stairwell is 3D: tiled walls with their band, the sloping ceiling and its tubes (lighting the steps),
// the steps with yellow nosings, handrails, the grille, the wet paving, canopy lip and railings. The tubes'
// glow and the one that flickers, the sign, the drips and the rain are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow } = paint;
const { THREE, box, cyl, mat, painted } = stage;

const VIEW = { x: 0, y: 1.7, z: 0, yaw: 0, pitch: .32, focal: 900, cx: 960, cy: 500 };
const HALF = 1.3, STEP_H = .17, STEP_D = .3, STEPS = 22, MOUTH = 2.2;
const BOTTOM_Z = MOUTH + STEPS * STEP_D, BOTTOM_Y = -STEPS * STEP_H;
const slopeY = z => z < MOUTH ? 0 : -(z - MOUTH) * STEP_H / STEP_D;
const ceil = z => z < MOUTH + .4 ? 2.6 : 2.6 + (z - MOUTH - .4) * -STEP_H / STEP_D;

// A wall running down the stair: a quad strip whose top follows the ceiling and bottom the stair's slope.
function stairWall(scene, make, s) {
  const tiles = painted(make, 256, 128, (c, w, h) => { c.fillStyle = '#b0bcc2'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(60,70,80,.45)'; c.lineWidth = 1; for (let x = 0; x <= w; x += 8) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y <= h; y += 8) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } c.fillStyle = '#2a6a5a'; c.fillRect(0, h * .32, w, h * .05); });
  tiles.wrapS = THREE.RepeatWrapping; tiles.repeat.set(6, 1);
  const g = new THREE.PlaneGeometry(1, 1, 30, 1), pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) { const z = lerp(MOUTH, BOTTOM_Z + 1, uv.getX(i)), top = uv.getY(i) > .5; pos.setXYZ(i, s * HALF, top ? ceil(z) : slopeY(z) - .2, -z); }
  g.computeVertexNormals();
  const wall = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tiles, roughness: .55, side: THREE.DoubleSide })); wall.receiveShadow = true; scene.add(wall);
  // the handrail on its brackets
  const rail = new THREE.CatmullRomCurve3(Array.from({ length: 21 }, (_, i) => { const z = lerp(MOUTH - .3, BOTTOM_Z, i / 20); return new THREE.Vector3(s * (HALF - .08), slopeY(z) + .9, -z); }));
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(rail, 40, .025, 8), mat(0x8a9298, { metalness: .9, roughness: .3 })));
}

function stairwell(scene, make, rnd) {
  stairWall(scene, make, -1); stairWall(scene, make, 1);
  // the sloping concrete ceiling
  const g = new THREE.PlaneGeometry(1, 1, 1, 30), pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) { const z = lerp(MOUTH, BOTTOM_Z + 1, 1 - uv.getY(i)); pos.setXYZ(i, lerp(-HALF, HALF, uv.getX(i)), ceil(z), -z); }
  g.computeVertexNormals();
  scene.add(new THREE.Mesh(g, mat(0x8a9096, { roughness: .9, side: THREE.DoubleSide })));
  // the steps, each a tread with a yellow nosing
  for (let i = 0; i < STEPS; i++) {
    const z0 = MOUTH + i * STEP_D, y = -(i + 1) * STEP_H;
    const tread = mat(new THREE.Color().setRGB(.42, .43, .45).offsetHSL(0, 0, (rnd() - .5) * .03), { roughness: rnd() < .5 ? .2 : .6 }), riser = mat(0x1e2024, { roughness: .8 });
    box(scene, [0, y - .3, z0 + STEP_D / 2], [HALF * 2, .3 + STEP_H, STEP_D], [riser, riser, tread, riser, riser, riser]);   // treads catch the light, risers stay dark
    box(scene, [0, y + STEP_H - .005, z0 + .04], [HALF * 2, .008, .08], mat(0xc8b040, { roughness: .5 }), { cast: false });
  }
  // the closed grille at the bottom and the turnstile hall's glow behind it
  box(scene, [0, BOTTOM_Y - .3, BOTTOM_Z + 1.4], [HALF * 2, 3, .05], new THREE.MeshBasicMaterial({ color: 0x8a9898 }), { cast: false });
  for (let i = 0; i <= 24; i++) box(scene, [lerp(-HALF, HALF, i / 24), BOTTOM_Y, BOTTOM_Z + 1], [.02, 2.4, .02], mat(0x3a4248, { metalness: .6 }));
  for (let j = 0; j <= 6; j++) box(scene, [0, BOTTOM_Y + j * .4, BOTTOM_Z + 1], [HALF * 2, .02, .02], mat(0x3a4248, { metalness: .6 }));
  // the tubes along the ceiling, lighting the stair
  const tubes = [];
  for (let i = 0; i < 6; i++) {
    const z = MOUTH + .8 + i * 1.1, y = ceil(z) - .03;
    box(scene, [0, y - .03, z], [1, .04, .06], new THREE.MeshBasicMaterial({ color: 0xe6f4ff }), { cast: false });
    stage.lamp(scene, [0, y - .15, z], { color: 0xc8e0ff, intensity: i === 2 ? .5 : .7, distance: 5, decay: 1.8 });
    tubes.push([[-.5, y, z], [.5, y, z]]);
  }
  return tubes;
}

// The street at the top: wet paving round the mouth, the canopy lip, iron railings either side.
function street(scene, make) {
  const paving = painted(make, 64, 64, (c, w, h) => { c.fillStyle = '#2a2c32'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(0, 0, w, 2); });
  paving.wrapS = paving.wrapT = THREE.RepeatWrapping; paving.repeat.set(12, 6);
  for (const s of [-1, 1]) box(scene, [s * (HALF + 2.35), -.05, MOUTH - .2], [4.7, .05, 4], new THREE.MeshStandardMaterial({ map: paving, roughness: .2, metalness: .15 }));
  box(scene, [0, -.05, (MOUTH + .6) / 2 - .5], [HALF * 2, .05, MOUTH - .2], new THREE.MeshStandardMaterial({ map: paving, roughness: .2, metalness: .15 }));
  box(scene, [0, 2.55, MOUTH], [HALF * 2 + .6, .35, .3], mat(0x4a4e54, { roughness: .9 }));
  const iron = mat(0x1c2026, { metalness: .6, roughness: .4 });
  for (const s of [-1, 1]) {
    for (let z = .8; z <= MOUTH + .6; z += .4) cyl(scene, [s * (HALF + .1), 0, z], { r: .02, h: 1, seg: 6 }, iron);
    cyl(scene, [s * (HALF + .1), 1, .8], { r: .03, h: MOUTH - .2, seg: 8 }, iron, { rot: [Math.PI / 2, 0, 0] });
  }
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(79011);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0x3a4458, 0x0a0b10, .8));
  const tubes3 = stairwell(scene, make, rnd);
  street(scene, make);
  stage.lamp(scene, [HALF + .5, 2.4, MOUTH - .4], { color: 0x50dc8c, intensity: 1.2, distance: 3 });   // the sign's green on the corner
  const cam = stage.camera(VIEW);
  const P = p => stage.toScreen(cam, p);
  const well = stage.render(make, scene, cam, { exposure: 1 });
  stage.dispose(scene);
  const plate = make(W, H), ctx = plate.getContext('2d');
  ctx.fillStyle = '#0a0b10'; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(well, 0, 0);
  const tubes = tubes3.map(([a, b]) => [P(a), P(b)]);
  const sign = P([HALF + .5, 2.75, MOUTH - .05]);
  const lip = Array.from({ length: 8 }, (_, i) => ({ x: lerp(-HALF, HALF, (i + .5) / 8), offset: rnd(), turns: 2 + Math.floor(rnd() * 3) }));
  const rain = paint.particles(rnd, 200, { kind: 'rain', near: .2, slant: .08, speed: 1 });
  const canopy = P([0, 2.6, MOUTH])[1];

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    tubes.forEach(([a, b], i) => {
      // the third tube flickers: mostly on, with stutters at fixed points in the loop
      let on = 1;
      if (i === 2) { const f = (phase * 5 + .5) % 1; on = f < .06 ? .2 : f < .09 ? 1 : f < .12 ? .3 : 1; }
      target.strokeStyle = `rgba(230,244,255,${.6 + .4 * on})`; target.lineWidth = 6; target.beginPath(); target.moveTo(...a); target.lineTo(...b); target.stroke();
      glow(target, (a[0] + b[0]) / 2, a[1] + 10, 120, 36, '200,230,255', .14 * on);
      if (i === 2 && on < 1) { target.fillStyle = `rgba(0,0,10,${.12 * (1 - on)})`; target.fillRect(0, 0, W, H); }
    });
    // the green sign at the canopy corner
    target.fillStyle = '#1a5a3a'; target.fillRect(sign[0] - 50, sign[1] - 26, 100, 52); glow(target, sign[0], sign[1], 90, 50, '80,220,140', .35);
    target.fillStyle = 'rgba(230,255,240,.9)'; target.font = 'bold 28px sans-serif'; target.textAlign = 'center'; target.textBaseline = 'middle'; target.fillText('M', sign[0], sign[1]);
    // drips from the canopy lip into a puddle at the top step
    for (const d of lip) {
      const t = (phase * d.turns + d.offset) % 1, top = P([d.x, 2.38, MOUTH - .15]), bot = P([d.x, 0, MOUTH - .25]);
      if (t < .4) { target.fillStyle = 'rgba(210,230,240,.7)'; target.beginPath(); target.arc(top[0], top[1] + 3, 2 + t * 5, 0, TAU); target.fill(); }
      else if (t < .6) { const y = lerp(top[1], bot[1], (t - .4) / .2); target.fillStyle = 'rgba(210,230,240,.8)'; target.fillRect(top[0] - 1.5, y, 3, 12); }
      else { const r = (t - .6) / .4; target.strokeStyle = `rgba(210,230,240,${.5 * (1 - r)})`; target.lineWidth = 1.2; target.beginPath(); target.ellipse(bot[0], bot[1], 4 + r * 30, 1 + r * 6, 0, 0, TAU); target.stroke(); }
    }
    target.save(); target.beginPath(); target.rect(0, 0, W, canopy); target.clip(); rain.draw(target, phase, '180,190,210'); target.restore();
  };
}

module.exports = {
  title: '지하철 입구에 남은 형광등',
  slug: 'blue-light-down-the-stairs',
  sound: 'drips',
  createScene,
};

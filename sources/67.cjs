'use strict';

// 67 · 산마루 텐트 너머의 별
// A small orange tent pitched on a grassy saddle between two summits, late at night. The tent glows from a
// headlamp inside, its fabric showing the shadow of the poles; guy lines run out to stones. Beyond it the
// land drops into a deep dark valley and rises again to a far range edged in faint starlight. The Milky Way
// stands over the far range. Close by, a few boulders and the boots left outside the door. The tent's
// light breathes as the person inside moves; a gust shivers the fly sheet.
// The tent is 3D: a ridge tent whose orange fly glows from the headlamp inside, the pole arcs showing
// through it, the door open on the near gable, guy lines out to their pegs, the boots by the door; so are
// the boulders on the saddle. It is rendered bright and dim and the two are crossfaded as the light breathes.
// The sky, the far range, the grassy saddle and the glow on the grass are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow, shade, camera, noise } = paint;
const { THREE, mat, painted } = stage;

const VIEW = { x: 0, y: 1.6, z: 0, yaw: -.12, pitch: -.06, focal: 1050, cx: 960, cy: 600 };
const cam = camera(VIEW);
const P = p => { const s = cam.project(p); return [s[0], s[1]]; };
const HORIZON = cam.project([Math.sin(-.12) * 1e6, 1.6, Math.cos(-.12) * 1e6])[1];
const TENT = [-1.2, 0, 7.5];

function height(x, z) {
  const saddle = -.05 * (z - 4) - .002 * (z - 4) ** 2 + .02 * x * x * .1;
  const drop = z > 18 ? -Math.pow(z - 18, 1.25) : 0;
  const far = z > 600 ? 260 * noise(x / 400, 1, 7) + 120 : -1e9;
  return Math.max(saddle + drop + .6 * noise(x / 6, z / 6, 3), far);
}

const V3 = ([x, y, z]) => new THREE.Vector3(x, y, -z);

// The tent in its own frame: x along the ridge (running away to the right), y up, z across. The fly is lit
// from inside: its glow is painted brightest round the lamp, with the poles' shadows through it.
function tent(scene, make, rnd, glowing) {
  const g = new THREE.Group(); g.position.copy(V3([TENT[0] - .5, height(TENT[0] - .5, TENT[2]), TENT[2]])); g.rotation.y = 1.3; scene.add(g);
  const L = 2.2, HALF = .85, RIDGE = 1.1;
  const fabric = painted(make, 128, 128, (c, w, h) => {
    const r = c.createRadialGradient(w * .4, h * .7, 4, w * .4, h * .7, w * .8); r.addColorStop(0, '#ffd8a0'); r.addColorStop(.5, '#e08040'); r.addColorStop(1, '#7a3018');
    c.fillStyle = r; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(90,30,10,.55)'; c.lineWidth = 4; for (const x of [.05, .5, .95]) { c.beginPath(); c.moveTo(x * w, 0); c.lineTo(x * w, h); c.stroke(); }
  });
  const fly = new THREE.MeshStandardMaterial({ color: 0x5a2410, emissive: 0xffffff, emissiveMap: fabric, emissiveIntensity: glowing ? .72 : .45, roughness: .8, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const geo = new THREE.BufferGeometry();
    const sag = .06;
    geo.setAttribute('position', new THREE.Float32BufferAttribute([0, RIDGE, 0, L, RIDGE - .12, 0, L, 0, s * HALF, 0, 0, s * HALF, L / 2, RIDGE / 2 - sag, s * HALF / 2], 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0, .5, .5], 2));
    geo.setIndex([0, 4, 1, 1, 4, 2, 2, 4, 3, 3, 4, 0]); geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, fly));
  }
  // the gables: the far one closed, the near one with its door open on the warm inside
  const gable = (x, door) => {
    const shape = new THREE.Shape([[-HALF, 0], [HALF, 0], [0, x ? RIDGE - .12 : RIDGE]].map(([a, b]) => new THREE.Vector2(a, b)));
    if (door) shape.holes.push(new THREE.Path([[-.4, .02], [.38, .02], [-.02, .8]].map(([a, b]) => new THREE.Vector2(a, b))));
    const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), fly); m.rotation.y = Math.PI / 2; m.position.x = x; g.add(m);
  };
  gable(0, true); gable(L, false);
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1), new THREE.MeshBasicMaterial({ color: glowing ? 0xffd296 : 0xd89a60, side: THREE.DoubleSide }));
  inside.rotation.y = Math.PI / 2; inside.position.set(.6, .45, 0); g.add(inside);
  const lamp = new THREE.PointLight(0xffa860, glowing ? 6 : 3.6, 6, 1.6); lamp.position.set(-.6, .4, 0); g.add(lamp);
  // guy lines to pegs, and the boots by the door
  const line = mat(0xc8aa82, { roughness: .9 });
  for (const [from, to] of [[[0, RIDGE, 0], [-1, 0, 0]], [[L, RIDGE - .12, 0], [L + 1, 0, 0]], [[0, .5, HALF * .5], [-.6, 0, HALF + .5]], [[L, .5, -HALF * .5], [L + .6, 0, -HALF - .5]]]) {
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(...from), new THREE.Vector3(...to)), 1, .006, 4), line));
  }
  for (const [x, z, a] of [[-.45, .2, .3], [-.5, -.1, -.2]]) { const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = a; g.add(b); const boot = mat(0x2a2420, { roughness: .8 }); const foot = new THREE.Mesh(new THREE.BoxGeometry(.3, .09, .11), boot); foot.position.y = .045; b.add(foot); const leg = new THREE.Mesh(new THREE.BoxGeometry(.12, .2, .11), boot); leg.position.set(-.08, .18, 0); b.add(leg); }
}

function boulders(scene, rnd) {
  const rock = mat(0x5a6070, { roughness: .95, flatShading: true });
  for (let i = 0; i < 8; i++) {
    const x = (rnd() - .5) * 10, z = 4 + rnd() * 10, r = .2 + rnd() * .5;
    const geo = new THREE.IcosahedronGeometry(1, 1), pos = geo.attributes.position;
    for (let k = 0; k < pos.count; k++) { const f = 1 + .18 * paint.noise(pos.getX(k) * 2 + i, pos.getY(k) * 2, pos.getZ(k) * 2); pos.setXYZ(k, pos.getX(k) * f, pos.getY(k) * f, pos.getZ(k) * f); }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, rock); m.position.copy(V3([x, height(x, z) + r * .15, z])); m.scale.set(r * .8, r * .45, r * .7); m.rotation.y = rnd() * TAU; scene.add(m);
  }
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(67011);
  const plate = make(W, H), ctx = plate.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON); sky.addColorStop(0, '#02040c'); sky.addColorStop(1, '#101a2c');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  const band = t => [lerp(400, 1500, t) + 100 * Math.sin(t * 4), lerp(HORIZON - 60, -100, t)];
  for (let i = 0; i < 260; i++) { const t = rnd(), [x, y] = band(t); glow(ctx, x + (rnd() - .5) * 260, y, 60 + rnd() * 120, 50 + rnd() * 100, rnd() < .7 ? '150,170,210' : '220,200,170', .05); }
  for (let i = 0; i < 2600; i++) { const t = rnd(), [x, y] = band(t); ctx.fillStyle = `rgba(230,236,255,${.15 + rnd() * .5})`; ctx.fillRect(x + (rnd() - .5) * 260, y + (rnd() - .5) * 30, 1, 1); }
  for (let i = 0; i < 20; i++) { const t = .1 + rnd() * .7, [x, y] = band(t); glow(ctx, x + (rnd() - .5) * 40, y, 24, 60, '2,4,10', .16); }
  paint.starfield(ctx, rnd, 1000, HORIZON);
  // far range rim and the dark valley
  const rimY = x => HORIZON - 40 - 70 * noise(x / 260, 2, 7) - 20 * noise(x / 60, 3, 8);
  ctx.fillStyle = '#0a0e18'; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += 8) ctx.lineTo(x, rimY(x)); ctx.lineTo(W, H); ctx.fill();
  ctx.strokeStyle = 'rgba(120,140,180,.25)'; ctx.lineWidth = 1.5; ctx.beginPath(); for (let x = 0; x <= W; x += 8) (x ? ctx.lineTo(x, rimY(x)) : ctx.moveTo(x, rimY(x))); ctx.stroke();
  // our saddle: grass under starlight
  paint.terrain(ctx, cam, height, { z0: 1.5, z1: 60, cols: 140, rows: 120, bias: 1.8, fan: 1.05, cx: 0 }, (p, n) => {
    const lit = .4 + .6 * n[1] + .3 * n[0];
    return shade([24 * lit, 34 * lit, 32 * lit], (noise(p[0] * 1.5, p[2] * 1.5, 4) - .5) * 14);
  });
  paint.applyTexture(ctx, make, 6701, .34, 0, 0, W, H, true);
  // the tent, rendered with the lamp up and the lamp low; the boulders go into the plate
  const view = stage.camera(VIEW);
  const lightNight = scene => { scene.add(new THREE.HemisphereLight(0x5a6a90, 0x101814, 2.4)); const sky = new THREE.DirectionalLight(0x8090c0, .6); sky.position.set(-4, 8, -10); scene.add(sky); };
  const rocks = new THREE.Scene(); lightNight(rocks); boulders(rocks, rnd);
  ctx.drawImage(stage.render(make, rocks, view, { exposure: 1.2 }), 0, 0);
  stage.dispose(rocks);
  const [bright, dim] = [true, false].map(glowing => { const sc = new THREE.Scene(); lightNight(sc); tent(sc, make, paint.seeded(6702), glowing); const out = stage.render(make, sc, view, { exposure: 1.2 }); stage.dispose(sc); return out; });
  const tb = P(TENT), k = cam.focal / cam.project(TENT)[2];

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    const breathe = .85 + .1 * Math.sin(TAU * phase) + .05 * Math.sin(TAU * phase * 3 + 1);
    const flap = Math.sin(TAU * phase * 8) * Math.max(0, Math.sin(TAU * phase * 2)) * .04 * k;
    glow(target, tb[0], tb[1] - .4 * k, 3 * k, 1.6 * k, '255,150,70', .25 * breathe);
    // the tent: the dim render under the bright one, the bright one as strong as the lamp; a gust leans it
    const shear = flap / (1.1 * k);
    target.save(); target.transform(1, 0, shear, 1, -shear * tb[1], 0);
    target.drawImage(dim, 0, 0);
    target.globalAlpha = Math.max(0, Math.min(1, (breathe - .7) / .3)); target.drawImage(bright, 0, 0);
    target.restore();
  };
}

module.exports = {
  title: '산마루 텐트 너머의 별',
  slug: 'small-tent-under-highland-stars',
  sound: 'wind',
  createScene,
};

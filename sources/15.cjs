'use strict';

// 15 · 새벽에 내리는 한 잔의 커피
// Close on a pour-over at a kitchen window before dawn. A ceramic cone dripper sits on a white cup on a
// wooden board; the grounds in its paper filter are dark and wet, and coffee drips from its tip into the
// cup in a slow thread. A gooseneck kettle stands beside it, a bag of beans spilled a little, a spoon. The
// window behind shows the city's roofs going pink under a lavender sky; the glass is fogged at the edges
// with the kitchen's warmth. Steam lifts from the cup; a drop falls every second or so.
// The things on the counter are 3D, lit from the window behind and mirroring it in the glaze and the
// kettle's black enamel; the view through the window, the drips and the steam are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow, shade } = paint;
const { THREE, box, cyl, mat } = stage;

const VIEW = { x: 0, y: .38, z: 0, yaw: 0, pitch: .18, focal: 1500, cx: 960, cy: 540 };
const CUP = [.012, .012, .75], KETTLE = [.33, 0, .82];

function windowView(ctx, rnd) {
  ctx.fillStyle = '#1e1a1e'; ctx.fillRect(0, 0, W, H);
  const x0 = 120, x1 = 1800, y0 = 40, y1 = 640;
  ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
  const g = ctx.createLinearGradient(0, y0, 0, y1); [[0, '#3a3a64'], [.5, '#8a6a8a'], [.85, '#e4a490'], [1, '#f0c0a0']].forEach(([t, c]) => g.addColorStop(t, c));
  ctx.fillStyle = g; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  glow(ctx, 1300, y1, 700, 200, '255,200,160', .35);
  for (let i = 0; i < 26; i++) {
    const x = x0 + i * 70 + (rnd() - .5) * 40, w = 60 + rnd() * 80, h = 40 + rnd() * 120, top = y1 - h;
    ctx.fillStyle = shade([40, 34, 46], (rnd() - .5) * 10);
    ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x, top + 20); ctx.lineTo(x + w * (.3 + rnd() * .4), top); ctx.lineTo(x + w, top + 20); ctx.lineTo(x + w, y1); ctx.fill();
    if (rnd() < .5) { ctx.fillRect(x + w * .7, top - 20, 10, 24); }
    if (rnd() < .3) { ctx.fillStyle = '#f0c088'; ctx.fillRect(x + w * .3, top + 40, 8, 10); }
  }
  const fog = ctx.createRadialGradient(960, 340, 400, 960, 340, 1000);
  fog.addColorStop(0, 'rgba(220,210,214,0)'); fog.addColorStop(1, 'rgba(220,210,214,.45)');
  ctx.fillStyle = fog; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  ctx.restore();
  ctx.strokeStyle = '#d8d0c4'; ctx.lineWidth = 22; ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
  ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(960, y0); ctx.lineTo(960, y1); ctx.stroke();
  ctx.fillStyle = '#c8c0b2'; ctx.beginPath(); ctx.moveTo(60, y1 + 10); ctx.lineTo(1860, y1 + 10); ctx.lineTo(1900, y1 + 50); ctx.lineTo(20, y1 + 50); ctx.fill();
}

// The counter in planks, the cutting board, the bag of beans and the spilled beans, a spoon.
function counter(scene, rnd) {
  for (let z = .15; z < 1.35;) { const w = .09 + rnd() * .04; box(scene, [0, -.03, z + w / 2], [2.4, .03, w - .002], mat(new THREE.Color().setHSL(.07, .4, .3 + (rnd() - .5) * .06), { roughness: .6 })); z += w; }
  box(scene, [CUP[0], 0, CUP[2] - .02], [.42, .012, .26], mat(0xa8804e, { roughness: .55 }));
  const bag = mat(0xb89a70, { roughness: 1 });
  box(scene, [-.42, 0, .86], [.13, .17, .08], bag, { rot: [0, -.25, .05] });
  box(scene, [-.42, .165, .86], [.13, .03, .05], mat(0x9a7e58, { roughness: 1 }), { rot: [-.4, -.25, .05] });
  const beans = new THREE.InstancedMesh(new THREE.SphereGeometry(.007, 8, 6), mat(0x46281a, { roughness: .45 }), 26);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1.25, .7, 1), p = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < 26; i++) { m.compose(p.set(-.36 + rnd() * .16, .005, -(.62 + rnd() * .12)), q.setFromEuler(e.set(0, rnd() * TAU, 0)), s); beans.setMatrixAt(i, m); beans.setColorAt(i, c.setHSL(.06, .45, .14 + (rnd() - .5) * .04)); }
  beans.castShadow = beans.receiveShadow = true; scene.add(beans);
  const steel = mat(0xb8b8b4, { metalness: .9, roughness: .25 });
  box(scene, [-.2, .002, .6], [.11, .004, .012], steel, { rot: [0, .3, 0] });
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(.018, 16, 8, 0, TAU, Math.PI / 2, Math.PI / 2), steel); bowl.scale.set(1.3, .4, 1); scene.add(stage.at(bowl, -.135, .008, .62));
}

// The white cup with its handle, the ribbed ceramic dripper on it, the paper filter and the wet grounds.
function brew(scene) {
  const china = mat(0xf0ece4, { roughness: .2 }), clay = mat(0xd09a7c, { roughness: .35 });
  const [x, y, z] = CUP;
  const cup = [[0, 0], [.04, 0], [.043, .004], [.045, .07], [.047, .09], [.043, .09], [.041, .075], [0, .072]].map(([r, h]) => new THREE.Vector2(r, h));
  scene.add(stage.at(new THREE.Mesh(new THREE.LatheGeometry(cup, 40), china), x, y, z));
  cyl(scene, [x, y + .068, z], { r: .041, h: .002, seg: 32 }, mat(0x2a160c, { roughness: .1 }), { cast: false });
  const handle = new THREE.Mesh(new THREE.TorusGeometry(.022, .006, 8, 20, Math.PI * 1.2), china); handle.rotation.z = -Math.PI * .6; handle.position.set(x + .05, y + .045, -z); handle.castShadow = true; scene.add(handle);
  cyl(scene, [x, y - .006, z], { r: .07, h: .006, seg: 40 }, china);
  const base = y + .09;
  cyl(scene, [x, base, z], { r: .06, h: .006, seg: 40 }, clay);
  const cone = [[.016, 0], [.02, .006], [.062, .085], [.066, .088], [.06, .088], [.016, .008]].map(([r, h]) => new THREE.Vector2(r, h));
  const dripper = new THREE.Mesh(new THREE.LatheGeometry(cone, 48), clay); dripper.castShadow = dripper.receiveShadow = true; scene.add(stage.at(dripper, x, base + .006, z));
  cyl(scene, [x, base + .03, z], { r: .022, rTop: .058, h: .062, seg: 32, open: true }, mat(0xefe6d6, { roughness: 1, side: THREE.DoubleSide }), { cast: false });
  cyl(scene, [x, base + .076, z], { r: .045, h: .004, seg: 32 }, mat(0x3a2418, { roughness: .3 }), { cast: false });
  return [x, base, z];
}

// The gooseneck kettle: a squat black enamel body, a small lid, a long thin spout, a wooden handle.
function kettle(scene) {
  const black = mat(0x1a1a1e, { roughness: .25, metalness: .2 }), [x, y, z] = KETTLE, g = new THREE.Group();
  const body = [[0, 0], [.06, 0], [.085, .02], [.095, .06], [.085, .1], [.05, .115], [.042, .118]].map(([r, h]) => new THREE.Vector2(r, h));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(body, 48), black));
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(.034, .042, .012, 32), mat(0x2c2c30, { roughness: .3 })); lid.position.y = .122; g.add(lid);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.01, 12, 8), mat(0x8a6a4a, { roughness: .5 })); knob.position.y = .135; g.add(knob);
  const neck = new THREE.CatmullRomCurve3([[-.08, .025, 0], [-.12, .04, 0], [-.135, .1, 0], [-.15, .16, 0], [-.185, .19, 0], [-.21, .185, 0]].map(([a, b, c]) => new THREE.Vector3(a, b, c)));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(neck, 40, .0055, 10), black));
  const grip = new THREE.CatmullRomCurve3([[.07, .1, 0], [.14, .105, 0], [.15, .05, 0], [.08, .035, 0]].map(([a, b, c]) => new THREE.Vector3(a, b, c)));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(grip, 24, .009, 10), mat(0x6a4a32, { roughness: .6 })));
  g.traverse(o => { o.castShadow = o.receiveShadow = true; });
  g.position.set(x, y, -z); g.rotation.y = -.25; scene.add(g);
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(15011);
  const scene = new THREE.Scene();
  stage.lights(scene, { sky: 0xb8a4c4, ground: 0x4a3428, hemi: 1.1, moon: { color: 0xffc8b8, intensity: 1.6, from: [.4, 1.4, 3], to: [0, 0, .75], span: .8, far: 8 } });
  stage.lamp(scene, [-.4, .5, .3], { color: 0xd8c8e0, intensity: .5, distance: 2, decay: 1.5 });
  counter(scene, rnd);
  const tip = brew(scene);
  kettle(scene);
  const cam = stage.camera(VIEW);
  const things = stage.render(make, scene, cam, { exposure: 1.15, environment: [[0xf0c0b0, [0, .6, 2.5], 2.5], [0x8a7aa0, [-1, 1.2, 2], 1], [0xf0e0d8, [1, .8, 2], 1.2]] });
  stage.dispose(scene);
  const plate = make(W, H), ctx = plate.getContext('2d');
  windowView(ctx, rnd);
  ctx.drawImage(things, 0, 0);
  const drip = stage.toScreen(cam, [tip[0], tip[1] - .002, tip[2]]), surface = stage.toScreen(cam, [CUP[0], CUP[1] + .07, CUP[2]])[1];
  const k = stage.toScreen(cam, [CUP[0] + .045, CUP[1] + .07, CUP[2]])[0] - drip[0];

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    // drips from the dripper's tip into the cup: several per loop
    {
      const t = (phase * 6) % 1;
      const y = lerp(drip[1], surface, Math.min(1, t * 2.2));
      if (t < .45) { target.fillStyle = 'rgba(60,30,16,.9)'; target.beginPath(); target.ellipse(drip[0], y, 4, 7, 0, 0, TAU); target.fill(); }
      else { const r = (t - .45) / .55; target.strokeStyle = `rgba(200,150,110,${.5 * (1 - r)})`; target.lineWidth = 1.5; target.beginPath(); target.ellipse(drip[0], surface, 8 + r * k * .8, 2 + r * k * .14, 0, 0, TAU); target.stroke(); }
    }
    // steam from the cup and from the grounds, curling as it climbs past the window
    for (let i = 0; i < 10; i++) {
      const t = (phase * 2 + i / 10) % 1, a = .16 * (1 - t);
      if (a < .002) continue;
      glow(target, drip[0] + Math.sin(t * 6 + i) * 40 * t + (i % 2 ? 60 : -60) * t, surface - 220 - t * 400, 20 + t * 60, 14 + t * 40, '240,236,236', a);
    }
  };
}

module.exports = {
  title: '새벽에 내리는 한 잔의 커피',
  slug: 'predawn-coffee-dripper',
  sound: 'rain-room',
  createScene,
};

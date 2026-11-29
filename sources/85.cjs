'use strict';

// 85 · 골목 끝 자판기의 불빛
// The dead end of a narrow back lane in the rain. Against a crumbling concrete wall at the end stand three
// vending machines side by side, each its own colour: a red drinks machine with rows of bottles behind its
// lit window, a blue one with cans, a small white coffee machine. They are the only light; it pours out
// across the soaked lane, glazing every puddle, picking out the drainpipe, the AC units and tangled wires
// on the side walls, a stack of crates, a bicycle. Moths circle the lit fronts. Rain falls steadily.
// The lane, its walls with their AC units, pipes and wires, the end wall, the three machines (their lit
// displays painted and glowing), the crates and the bicycle are 3D, lit only by the machines. The long
// coloured reflections, the moths and the rain are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow } = paint;
const { THREE, box, cyl, mat, painted } = stage;

const VIEW = { x: .2, y: 1.5, z: 0, yaw: 0, pitch: .04, focal: 1050, cx: 960, cy: 520 };
const END = 11, HALF = 1.9;
const MACHINES = [{ x: -1.15, w: .5, body: [180, 40, 40], items: 'bottle' }, { x: -.1, w: .5, body: [40, 80, 160], items: 'can' }, { x: .9, w: .38, body: [220, 220, 214], items: 'coffee' }];

// An old rendered wall: patches, stains and streaks.
const render = (make, rnd, base) => painted(make, 256, 256, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) glow(c, rnd() * w, rnd() * h, 10 + rnd() * 50, 10 + rnd() * 40, rnd() < .6 ? '0,0,0' : '200,190,170', .08 + rnd() * .06); for (let i = 0; i < 24; i++) { const x = rnd() * w; c.strokeStyle = `rgba(0,0,0,${.1 + rnd() * .15})`; c.lineWidth = 1 + rnd() * 3; c.beginPath(); c.moveTo(x, rnd() * h * .4); c.lineTo(x, h * (.5 + rnd() * .5)); c.stroke(); } });

function lane(scene, make, rnd) {
  box(scene, [0, -.05, END / 2], [HALF * 2, .05, END + 2], mat(0x3a3634, { roughness: .45, metalness: .05 }));
  box(scene, [0, -.045, END / 2], [.3, .05, END + 2], mat(0x1a1a1c, { roughness: .1 }), { cast: false });
  for (const s of [-1, 1]) {
    box(scene, [s * (HALF + .15), 0, END / 2], [.3, 7, END + 2], new THREE.MeshStandardMaterial({ map: render(make, rnd, s < 0 ? '#5a5650' : '#4e5458'), roughness: .95 }));
    for (const [z, y] of [[3, 2.6], [6.5, 3.4], [8.5, 2.2]]) { box(scene, [s * (HALF - .25), y, z], [.48, .5, .8], mat(0x8a8c88, { roughness: .6 })); box(scene, [s * (HALF - .49), y + .1, z], [.01, .3, .6], mat(0x2a2c2a), { cast: false }); }
    cyl(scene, [s * (HALF - .06), 0, 4.5 + s], { r: .04, h: 7, seg: 8 }, mat(0x2a2c30, { metalness: .5 }));
  }
  // wires slung across the lane, sagging
  for (let i = 0; i < 6; i++) {
    const z = 2 + i * 1.6, y = 4.4 + rnd() * 2;
    const wire = new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, t) => new THREE.Vector3(lerp(-HALF, HALF, t / 12), y - .5 * Math.sin(Math.PI * t / 12), -(z + (rnd() - .5) * .1))));
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(wire, 24, .008, 4), mat(0x0a0a0e)));
  }
  box(scene, [0, 0, END + .15], [HALF * 2, 6, .3], new THREE.MeshStandardMaterial({ map: render(make, rnd, '#5a5854'), roughness: 1 }));
}

// One machine: its coloured body, the lit display of products, a strip of buttons, the dispensing bay.
function machine(scene, make, rnd, m) {
  const z = END - .45, col = new THREE.Color().setRGB(...m.body.map(c => c / 255));
  box(scene, [m.x, 0, z], [m.w * 2, 1.85, .8], mat(col, { roughness: .35, metalness: .2 }));
  const coffee = m.items === 'coffee', rows = coffee ? 2 : 4, cols = coffee ? 3 : 6;
  const display = painted(make, 256, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f4f8f8'); g.addColorStop(1, '#c8d8e0'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const x = (k + .5) / cols * w, y = (r + .7) / rows * h, pc = [[220, 80, 60], [60, 160, 90], [240, 200, 60], [80, 120, 220], [230, 230, 230], [120, 60, 40]][Math.floor(rnd() * 6)];
      c.fillStyle = `rgb(${pc.join(',')})`;
      if (m.items === 'bottle') { c.fillRect(x - 6, y - 30, 12, 30); c.fillRect(x - 3, y - 38, 6, 9); } else if (m.items === 'can') c.fillRect(x - 8, y - 24, 16, 24); else c.fillRect(x - 15, y - 36, 30, 36);
      c.fillStyle = '#2a2a2a'; c.fillRect(x - 10, y + 2, 20, 6);
    }
  });
  const ww = (m.w * 2 - .12) * (coffee ? .92 : .68), wh = 1.65 * (coffee ? .37 : .52), wx = m.x - m.w + .06 + (m.w * 2 - .12) * .04 + ww / 2;
  box(scene, [wx, 1.75 - .05 - wh, z - .41], [ww, wh, .01], new THREE.MeshBasicMaterial({ map: display, color: 0xa8b0b4 }), { cast: false });
  if (!coffee) for (let r = 0; r < 4; r++) box(scene, [m.x + m.w * .72, 1.5 - r * .2, z - .41], [.06, .04, .01], mat(0xe8e4d0), { cast: false });
  box(scene, [m.x, .25, z - .41], [m.w * 1.2, .22, .02], mat(0x141416, { roughness: .3 }), { cast: false });
  stage.lamp(scene, [wx, 1.3, z - 1], { color: new THREE.Color().setRGB(...m.body.map(c => Math.min(1, .6 + c / 400))), intensity: 1.6, distance: 9, decay: 1.4 }).castShadow = m.items === 'can';
  return { c: [wx, 1.75 - .05 - wh / 2, z - .42], w: ww, h: wh, col: m.body };
}

// Crates stacked by the right wall and a bicycle leaning on the left.
function clutter(scene) {
  [[60, 100, 60], [200, 120, 40], [40, 80, 140]].forEach((c, i) => box(scene, [1.45, i * .32, 8.6], [.6, .3, .44], mat(new THREE.Color().setRGB(...c.map(v => v / 255)), { roughness: .8 })));
  const iron = mat(0x141418, { metalness: .5, roughness: .4 });
  for (const dz of [-.5, .5]) { const w = new THREE.Mesh(new THREE.TorusGeometry(.33, .015, 6, 30), iron); w.rotation.y = Math.PI / 2; w.position.set(-1.6, .35, -(6.5 + dz)); w.castShadow = true; scene.add(w); }
  const frame = new THREE.CatmullRomCurve3([[-1.6, .35, 6], [-1.6, .85, 6.4], [-1.6, .35, 7], [-1.6, .85, 6.4], [-1.6, .95, 6.9]].map(([x, y, z]) => new THREE.Vector3(x, y, -z)), false, 'catmullrom', 0);
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(frame, 30, .015, 5), iron));
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(85011);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0x2a3040, 0x0a0b10, .6));
  lane(scene, make, rnd);
  const fronts3 = MACHINES.map(m => machine(scene, make, rnd, m));
  clutter(scene);
  const cam = stage.camera(VIEW);
  const P = p => stage.toScreen(cam, p);
  const alley = stage.render(make, scene, cam, { exposure: 1.2, environment: MACHINES.map(m => [new THREE.Color().setRGB(...m.body.map(c => c / 255)).getHex(), [m.x, 1.2, END - 1], 1.5]) });
  stage.dispose(scene);
  const plate = make(W, H), ctx = plate.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, 300); sky.addColorStop(0, '#0c0e18'); sky.addColorStop(1, '#1a1c28');
  ctx.fillStyle = '#0a0b10'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 300);
  ctx.drawImage(alley, 0, 0);
  const fronts = fronts3.map(f => { const c = P(f.c), e = P([f.c[0] + f.w / 2, f.c[1] + f.h / 2, f.c[2]]); return { c, w: (e[0] - c[0]) * 2, h: (c[1] - e[1]) * 2, col: f.col }; });
  // the wet ground holds long coloured reflections of the machine fronts
  const refl = make(W, H), rc = refl.getContext('2d');
  const ground = P([0, 0, END - .4])[1];
  for (const f of fronts) for (let i = 0; i < 20; i++) glow(rc, f.c[0], ground + 20 + i * 22, f.w * .4, 20, f.col.map(c => Math.round(140 + c * .45)).join(','), .3 * (1 - i / 20));
  const rain = paint.particles(rnd, 300, { kind: 'rain', near: .2, slant: .06, speed: 1 });
  const moths = Array.from({ length: 7 }, (_, i) => ({ f: fronts[i % 3], r: 40 + rnd() * 90, a: rnd() * TAU, turns: (1 + Math.floor(rnd() * 3)) * (rnd() < .5 ? 1 : -1) }));

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    target.save(); target.beginPath(); target.rect(0, ground, W, H - ground); target.clip(); target.globalCompositeOperation = 'lighter';
    paint.ripple(target, refl, ground, phase, { bands: 3, amp: .7, speed: 3 });
    target.restore();
    for (const f of fronts) glow(target, f.c[0], f.c[1], f.w * .9, f.h * .9, '230,240,250', .06 + .02 * Math.sin(TAU * phase * 6));
    for (const m of moths) { const a = m.a + TAU * phase * m.turns, x = m.f.c[0] + Math.cos(a) * m.r + Math.sin(a * 3) * 10, y = m.f.c[1] + Math.sin(a) * m.r * .6; target.fillStyle = 'rgba(230,220,200,.8)'; target.beginPath(); target.ellipse(x, y, 3, 1.5 + Math.abs(Math.sin(TAU * phase * 40 + m.a)) * 2.5, 0, 0, TAU); target.fill(); }
    rain.draw(target, phase, '190,200,220');
  };
}

module.exports = {
  title: '골목 끝 자판기의 불빛',
  slug: 'vending-machines-at-the-lane-end',
  sound: 'rain-street',
  createScene,
};

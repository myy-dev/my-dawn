'use strict';

// 83 · 새벽 세탁방의 돌아가는 드럼
// Inside a coin laundromat at four in the morning, rain on the big front window. A row of front-loading
// washers runs along the left wall, their round glass doors showing clothes tumbling in soapy water; two
// are running, one has finished with its door ajar. Above them a shelf of detergent boxes and a hand-
// written notice; across the room a bench of moulded chairs, a folding table with a basket, a vending
// machine of soap. The fluorescent ceiling is a little greenish. Outside the window, the wet dark street.
// The room is 3D: chequered vinyl, tiled and painted walls, the notice board and clock, the ceiling tubes
// (lighting it greenish), the washers with chrome door rings (one door open), chairs, table and basket.
// The washing tumbling behind the glass, the timers, the street through the window and its rain are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow, pathOf, shade } = paint;
const { THREE, box, cyl, mat, painted } = stage;

const VIEW = { x: .8, y: 1.55, z: 0, yaw: -.08, pitch: .1, focal: 950, cx: 960, cy: 540 };
const WALL = -1.8, BACK = 6.2, RIGHT = 3.2, CEIL = 2.8;

function room(scene, make, rnd) {
  const vinyl = painted(make, 64, 64, (c, w, h) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#787a70' : '#323c3a'; c.fillRect(i * 32, j * 32, 32, 32); } });
  vinyl.wrapS = vinyl.wrapT = THREE.RepeatWrapping; vinyl.repeat.set((RIGHT - WALL) / .8, BACK / .8);
  box(scene, [(WALL + RIGHT) / 2, -.02, BACK / 2], [RIGHT - WALL, .02, BACK], new THREE.MeshStandardMaterial({ map: vinyl, roughness: .35 }));
  box(scene, [WALL - .05, 0, BACK / 2], [.1, CEIL, BACK], mat(0xb0b09c, { roughness: .9 }));
  box(scene, [WALL + .005, 0, BACK / 2], [.01, 1.2, BACK], mat(0x7a9486, { roughness: .4 }));
  box(scene, [(WALL + RIGHT) / 2, 0, BACK + .05], [RIGHT - WALL, CEIL, .1], mat(0xa4a492, { roughness: .9 }));
  box(scene, [(WALL + RIGHT) / 2, CEIL, BACK / 2], [RIGHT - WALL, .05, BACK], mat(0x8a8a80, { roughness: 1 }));
  // the notice board with its papers, and the clock
  box(scene, [-.1, 1.3, BACK - .01], [1, .7, .02], mat(0xa8804e, { roughness: 1 }));
  for (let i = 0; i < 6; i++) box(scene, [-.39 + (i % 3) * .3, 1.68 - Math.floor(i / 3) * .3, BACK - .025], [.22, .22, .005], mat([0xf0ece0, 0xf0e8a0, 0xe8f0f0][i % 3], { roughness: 1 }), { rot: [0, 0, (rnd() - .5) * .1] });
  const face = painted(make, 64, 64, (c, w) => { c.fillStyle = '#f0f0ea'; c.beginPath(); c.arc(32, 32, 31, 0, TAU); c.fill(); c.strokeStyle = '#222'; c.lineWidth = 3; c.beginPath(); c.moveTo(32, 32); c.lineTo(32, 12); c.moveTo(32, 32); c.lineTo(46, 38); c.stroke(); void w; });
  cyl(scene, [1.8, 2.2, BACK - .02], { r: .2, h: .03, seg: 32 }, [mat(0x2a2a2a), new THREE.MeshStandardMaterial({ map: face, roughness: .5 }), mat(0x2a2a2a)], { rot: [-Math.PI / 2, 0, 0] });
  // the front wall on the right with its big window, and the sill
  const front = new THREE.Shape([new THREE.Vector2(.5, 0), new THREE.Vector2(BACK, 0), new THREE.Vector2(BACK, CEIL), new THREE.Vector2(.5, CEIL)]);
  front.holes.push(new THREE.Path([new THREE.Vector2(.6, .5), new THREE.Vector2(.6, 2.6), new THREE.Vector2(BACK - .5, 2.6), new THREE.Vector2(BACK - .5, .5)]));
  const fw = new THREE.Mesh(new THREE.ExtrudeGeometry(front, { depth: .1, bevelEnabled: false }), mat(0x5a6260, { roughness: .8 })); fw.rotation.y = Math.PI / 2; fw.position.x = RIGHT + .1; scene.add(fw);
  for (let m = 1; m < 4; m++) box(scene, [RIGHT, .5, lerp(.6, BACK - .5, m / 4)], [.06, 2.1, .06], mat(0x3a4040, { metalness: .5 }));
  // the tubes along the ceiling: a cold, slightly green light
  for (let z = 2; z < BACK; z += 2.2) {
    box(scene, [-.2, CEIL - .06, z + .6], [.12, .05, 1.2], mat(0xd8dcd8));
    box(scene, [-.2, CEIL - .065, z + .6], [.06, .01, 1.1], new THREE.MeshBasicMaterial({ color: 0xf4fff4 }), { cast: false });
    stage.lamp(scene, [-.2, CEIL - .3, z + .6], { color: 0xdcf4e0, intensity: 2.4, distance: 6, decay: 1.5 });
  }
  // chairs along the window, the folding table with its basket of washing
  for (let i = 0; i < 4; i++) { const z = 1.6 + i * .6; box(scene, [RIGHT - .4, .42, z], [.44, .05, .48], mat(0xd8783a, { roughness: .4 })); box(scene, [RIGHT - .2, .47, z], [.06, .4, .48], mat(0xd8783a, { roughness: .4 }), { rot: [0, 0, -.12] }); }
  box(scene, [RIGHT - .4, 0, 2.5], [.4, .42, 2.3], mat(0x3a3e40, { metalness: .5 }));
  box(scene, [1.4, .75, 3.8], [1, .04, 1.6], mat(0xd8d8d0, { roughness: .5 }));
  for (const [dx, dz] of [[-.45, -.75], [.45, -.75], [-.45, .75], [.45, .75]]) cyl(scene, [1.4 + dx, 0, 3.8 + dz], { r: .015, h: .75, seg: 6 }, mat(0x6a6a66, { metalness: .6 }));
  box(scene, [1.3, .79, 3.7], [.5, .22, .36], mat(0x3a5a8a, { roughness: .6 }));
  for (let f = 0; f < 6; f++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.06, 10, 6), mat([0xe8e4dc, 0xc84a4a, 0x4a6a9a][f % 3], { roughness: 1 })); b.scale.y = .5; scene.add(stage.at(b, 1.12 + f * .07, 1.02, 3.7 + (f % 2 - .5) * .1)); }
}

// The washers: white boxes along the back with a control strip, a chrome ring round each round door,
// the dark glass, one door swung open. Returns where each door sits on screen.
function washers(scene, rnd) {
  const out = [], chrome = mat(0xb8bec2, { metalness: .9, roughness: .25 });
  for (let i = 0; i < 6; i++) {
    const x = WALL + .5 + i * .76, z = BACK - .4, done = i === 5;
    box(scene, [x, 0, z], [.68, .92, .68], mat(0xc8cac4, { roughness: .4 }));
    box(scene, [x, .8, z - .345], [.66, .1, .01], mat(0x9a9e9a, { roughness: .5 }), { cast: false });
    box(scene, [x - .2, .82, z - .352], [.08, .04, .01], mat(0x5a5e62));
    box(scene, [x + .12, .82, z - .352], [.1, .05, .01], mat(0x2a0a0a));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.23, .035, 10, 40), chrome);
    if (done) { const hinge = new THREE.Group(); hinge.position.set(x + .23, .48, -(z - .36)); hinge.rotation.y = -1.1; ring.position.set(-.23, 0, 0); hinge.add(ring); scene.add(hinge); }
    else { ring.position.set(x, .48, -(z - .36)); scene.add(ring); }
    cyl(scene, [x, .48, z - .345], { r: .21, h: .01, seg: 32 }, mat(done ? 0x2a2e30 : 0x1a2024, { roughness: .1, metalness: .3 }), { rot: [-Math.PI / 2, 0, 0], cast: false });
    out.push({ at: [x, .48, z - .36], disp: [x + .12, .82, z - .36], run: i === 1 || i === 3 || i === 4, done, rate: 2 + i % 2, cols: [[200, 60, 60], [60, 90, 160], [230, 220, 200], [80, 120, 80]].sort(() => rnd() - .5) });
  }
  return out;
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(83011);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xd8e4d8, 0x3a3e38, .8));
  room(scene, make, rnd);
  const ws = washers(scene, rnd);
  const cam = stage.camera(VIEW);
  const P = p => stage.toScreen(cam, p);
  const inside = stage.render(make, scene, cam, { exposure: 1.1, environment: [[0xf4fff4, [-.2, CEIL, 3], 1.5], [0x1a2228, [RIGHT + 2, 1.5, 3], .6]] });
  stage.dispose(scene);
  // the wet street beyond the window, under the room
  const winQuad = [P([RIGHT, 2.6, .6]), P([RIGHT, 2.6, BACK - .5]), P([RIGHT, .5, BACK - .5]), P([RIGHT, .5, .6])];
  const plate = make(W, H), ctx = plate.getContext('2d');
  ctx.fillStyle = '#1a1e1e'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#0e1218'; pathOf(ctx, winQuad); ctx.fill();
  for (let i = 0; i < 6; i++) { const p = P([RIGHT + 4, lerp(1.8, 1.2, i % 2), lerp(1, BACK - 1, (i + .5) / 6)]); glow(ctx, p[0], p[1], 50, 30, i % 3 ? '255,180,110' : '160,200,255', .35); }
  ctx.drawImage(inside, 0, 0);
  const doors = ws.map(w => { const c = P(w.at), e = P([w.at[0] + .21, w.at[1], w.at[2]]), t = P([w.at[0], w.at[1] + .21, w.at[2]]); return { ...w, c, rx: e[0] - c[0], ry: c[1] - t[1], disp: P(w.disp), k: VIEW.focal / w.at[2] }; });
  const rain = Array.from({ length: 50 }, () => ({ u: rnd(), v: rnd(), turns: 1 + Math.floor(rnd() * 2), len: 10 + rnd() * 30 }));
  const xs = winQuad.map(p => p[0]), ys = winQuad.map(p => p[1]);

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    for (const w of doors) {
      const { c, rx, ry } = w;
      if (!w.run) continue;
      target.save(); target.beginPath(); target.ellipse(c[0], c[1], rx, ry, 0, 0, TAU); target.clip();
      // water level sloshing, clothes tumbling round with the drum (integer turns per loop)
      const a = TAU * phase * w.rate * 3;
      target.fillStyle = 'rgba(160,190,210,.5)'; target.fillRect(c[0] - rx, c[1] + ry * (.1 + .08 * Math.sin(a * 2)), rx * 2, ry * 2);
      w.cols.forEach((col, i) => { const t = a + i * 1.6, r = ry * .5; target.fillStyle = shade(col, -10); target.beginPath(); target.ellipse(c[0] + Math.cos(t) * r * .5, c[1] + Math.sin(t) * r, rx * .5, ry * .3, t, 0, TAU); target.fill(); });
      for (let b = 0; b < 8; b++) { const t = (phase * 4 + b / 8) % 1; target.fillStyle = 'rgba(255,255,255,.5)'; target.beginPath(); target.arc(c[0] + Math.sin(b * 3) * rx * .6, c[1] + ry * (.8 - t * 1.4), 2 + b % 3, 0, TAU); target.fill(); }
      target.fillStyle = 'rgba(200,230,240,.12)'; target.beginPath(); target.ellipse(c[0] - rx * .3, c[1] - ry * .4, rx * .3, ry * .2, -.4, 0, TAU); target.fill();
      target.restore();
      target.fillStyle = '#ff4a3a'; target.font = `${Math.round(.04 * w.k)}px monospace`; target.textAlign = 'center'; target.textBaseline = 'middle'; target.fillText(String(12 + (w.rate % 3) * 7).padStart(2, '0'), w.disp[0], w.disp[1]);
    }
    // rain streaming on the front window
    target.save(); pathOf(target, winQuad); target.clip();
    for (const r of rain) { const x = lerp(Math.min(...xs), Math.max(...xs), r.u), y = lerp(Math.min(...ys) - 40, Math.max(...ys), (r.v + phase * r.turns) % 1); target.strokeStyle = 'rgba(190,210,230,.35)'; target.lineWidth = 1.2; target.beginPath(); target.moveTo(x, y); target.lineTo(x + 1, y + r.len); target.stroke(); }
    target.restore();
  };
}

module.exports = {
  title: '새벽 세탁방의 돌아가는 드럼',
  slug: 'spinning-drums-in-a-laundromat',
  sound: 'laundry',
  createScene,
};

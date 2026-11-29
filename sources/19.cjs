'use strict';

// 19 · 빈 상영실의 작은 영사기
// A small screening room, empty, before dawn. From the back, past rows of worn velvet seats, a 16mm
// projector on a stand throws its cone of light across the dark toward a screen; the beam is full of
// drifting dust, and on the screen a pale, flickering image of the sea plays to no one. The projector's
// reels turn and its little lamp housing glows; the beam flickers with the shutter. Exit lights glow red.
// The room, seats and projector are 3D (rendered each frame so the reels turn), lit by the screen's spill
// and the exit signs. The film on the screen, the beam, its dust and the vents' glow are 2D on top.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow, pathOf } = paint;
const { THREE, box, cyl, panel, mat } = stage;

const VIEW = { x: 0, y: 1.7, z: 0, yaw: 0, pitch: .06, focal: 900, cx: 960, cy: 540 };
const LENS = [.9, 1.35, 2.6], SCREEN = { x0: -2.6, x1: 2.4, y0: 1.1, y1: 3.9, z: 14 };

// Walls, stepped floor, the acoustic panels, the screen's black masking and the exit signs.
function room(scene) {
  const dark = mat(0x2e2228, { roughness: 1 });
  panel(scene, [-4, 1], [-4, 14.2], { top: 5 }, dark);
  panel(scene, [4, 14.2], [4, 1], { top: 5 }, dark);
  panel(scene, [-4, 14.2], [4, 14.2], { top: 5 }, mat(0x0a080a, { roughness: 1 }));
  for (let i = 0; i < 6; i++) box(scene, [-3.94, 1, 2.8 + i * 2], [.06, 2.6, 1.6], mat(0x4a2a34, { roughness: 1 }));
  for (let i = 0; i < 6; i++) box(scene, [3.94, 1, 2.8 + i * 2], [.06, 2.6, 1.6], mat(0x44262e, { roughness: 1 }));
  for (let r = 0; r <= 8; r++) box(scene, [0, -.2, 2 + r * 1.3], [8, .2 + .55 - r * .05, 1.3], mat(0x2a2024, { roughness: 1 }));
  box(scene, [(SCREEN.x0 + SCREEN.x1) / 2, SCREEN.y0 - .2, SCREEN.z - .02], [SCREEN.x1 - SCREEN.x0 + .4, SCREEN.y1 - SCREEN.y0 + .4, .04], mat(0x020203, { roughness: 1 }));
  for (const x of [-3.6, 3.6]) {
    box(scene, [x, 3.1, 13.9], [.44, .18, .06], mat(0x3a0a0a));
    box(scene, [x, 3.15, 13.86], [.32, .08, .01], new THREE.MeshBasicMaterial({ color: 0xff5a4a }), { cast: false });
    stage.lamp(scene, [x, 3.1, 13.6], { color: 0xff4a3a, intensity: 1.2, distance: 4, decay: 2 });
  }
}

// Rows of velvet seats stepping down toward the screen: a padded back with rounded shoulders, a folded
// seat, wooden armrests between, each a little different in tone.
function seats(scene, rnd) {
  const spots = [];
  for (let r = 0; r < 8; r++) for (let c = -6; c <= 6; c++) if (c) spots.push([c * .62, .55 - r * .05, 2.6 + r * 1.3]);
  const back = new THREE.CapsuleGeometry(.24, .3, 6, 16); back.scale(1, 1, .3); back.translate(0, .55, 0);
  const seat = new THREE.BoxGeometry(.48, .12, .42); seat.translate(0, .1, -.2);
  const arm = new THREE.BoxGeometry(.05, .06, .45); arm.translate(.31, .3, -.18);
  const velvet = mat(0xffffff, { roughness: .95 }), wood = mat(0x1a120e, { roughness: .6 });
  const backs = new THREE.InstancedMesh(back, velvet, spots.length), seatsMesh = new THREE.InstancedMesh(seat, velvet, spots.length), arms = new THREE.InstancedMesh(arm, wood, spots.length);
  const m = new THREE.Matrix4(), c = new THREE.Color();
  spots.forEach(([x, y, z], i) => {
    m.makeTranslation(x, y, -z);
    for (const im of [backs, seatsMesh, arms]) im.setMatrixAt(i, m);
    c.setHSL(.97, .5, .3 + (rnd() - .5) * .05); backs.setColorAt(i, c); seatsMesh.setColorAt(i, c.multiplyScalar(.8));
  });
  for (const im of [backs, seatsMesh, arms]) { im.castShadow = im.receiveShadow = true; scene.add(im); }
}

// The projector on its stand: a dark body with the lens forward, the lamp housing above, two reels on arms.
function projector(scene) {
  const [lx, ly, lz] = LENS, body = mat(0x2a2c30, { roughness: .5, metalness: .4 });
  box(scene, [lx + .32, ly - .16, lz + .12], [.5, .34, .42], body);
  box(scene, [lx + .45, ly + .18, lz + .14], [.24, .18, .3], mat(0x3a3c42, { roughness: .5, metalness: .4 }));
  cyl(scene, [lx, ly, lz - .02], { r: .055, h: .16, seg: 24 }, mat(0x1a1a1e, { metalness: .6, roughness: .3 }), { rot: [-Math.PI / 2, 0, 0] });
  cyl(scene, [lx, ly, lz - .025], { r: .042, h: .005, seg: 24 }, new THREE.MeshBasicMaterial({ color: 0xc8d8f0 }), { rot: [-Math.PI / 2, 0, 0], cast: false });
  for (const [dx, dz] of [[.15, -.05], [.55, -.05], [.35, .45]]) cyl(scene, [lx + dx, 0, lz + dz], { r: .018, h: ly - .16, seg: 8 }, mat(0x1a1a1e, { metalness: .5 }));
  const reels = [];
  for (const [dx, dy, r] of [[.2, .62, .3], [.62, .56, .28]]) {
    box(scene, [lx + .35 + (dx - .35) * .5, ly + .1, lz + .14], [.03, dy + .02, .03], body, { rot: [0, 0, (dx - .4) * 1.2] });
    const reel = new THREE.Group(); reel.position.set(lx + dx, ly + dy, -(lz + .14)); scene.add(reel);
    reel.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, .02, 40).rotateZ(Math.PI / 2), mat(0x1e1e22, { metalness: .5, roughness: .4 })));
    reel.add(new THREE.Mesh(new THREE.CylinderGeometry(r * .7, r * .7, .024, 40).rotateZ(Math.PI / 2), mat(0x3a2a20, { roughness: .6 })));
    for (let s = 0; s < 3; s++) { const hole = new THREE.Mesh(new THREE.CylinderGeometry(r * .16, r * .16, .03, 16).rotateZ(Math.PI / 2), mat(0x0a0a0c)); hole.position.set(0, Math.cos(s * TAU / 3) * r * .38, Math.sin(s * TAU / 3) * r * .38); reel.add(hole); }
    reel.traverse(o => { o.castShadow = true; });
    reels.push(reel);
  }
  return reels;
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(19011);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0x5a5a78, 0x140a0a, .9));
  // the screen's spill back over the seats, and the projector's own lamp light around it
  stage.spot(scene, [0, 2.5, 13.7], [0, .6, 3], { color: 0x9aa4c0, intensity: 60, angle: 1.1, penumbra: 1, decay: 2 });
  stage.lamp(scene, [LENS[0] + .45, LENS[1] + .35, LENS[2] + .1], { color: 0xffbe80, intensity: .6, distance: 2.5, decay: 2 });
  room(scene);
  seats(scene, rnd);
  const reels = projector(scene);
  const cam = stage.camera(VIEW);
  const P = p => stage.toScreen(cam, p);
  const scr = [P([SCREEN.x0, SCREEN.y1, SCREEN.z]), P([SCREEN.x1, SCREEN.y1, SCREEN.z]), P([SCREEN.x1, SCREEN.y0, SCREEN.z]), P([SCREEN.x0, SCREEN.y0, SCREEN.z])];
  const lens = P(LENS), vents = Array.from({ length: 4 }, (_, v) => P([LENS[0] + .37 + v * .055, LENS[1] + .27, LENS[2] - .01]));
  const motes = Array.from({ length: 90 }, () => ({ t: rnd(), off: (rnd() - .5) * .9, v: (rnd() - .5) * .9, turns: 1 + Math.floor(rnd() * 2), lag: rnd() * TAU }));
  const room3d = make(W, H);

  return (target, input) => {
    const phase = input - Math.floor(input);
    const flicker = .88 + .06 * Math.sin(TAU * phase * 48) + .04 * Math.sin(TAU * phase * 31);
    for (const reel of reels) reel.rotation.x = -TAU * phase * 3;
    stage.render(make, scene, cam, { exposure: 1.5, into: room3d });
    target.fillStyle = '#000'; target.fillRect(0, 0, W, H);
    target.drawImage(room3d, 0, 0);
    // the image on the screen: a pale sea with a horizon and slow waves
    target.save(); pathOf(target, scr); target.clip();
    const [sx0, sy0] = scr[0], [sx1, sy1] = scr[2];
    const g = target.createLinearGradient(0, sy0, 0, sy1); g.addColorStop(0, '#9aa4b4'); g.addColorStop(.45, '#c8ccd2'); g.addColorStop(.5, '#6a7486'); g.addColorStop(1, '#3a4252');
    target.globalAlpha = flicker; target.fillStyle = g; target.fillRect(sx0, sy0, sx1 - sx0, sy1 - sy0);
    for (let i = 0; i < 12; i++) { const y = lerp(sy0, sy1, .52 + i * .04), lap = ((i * 97 + phase * (sx1 - sx0) * (i % 2 ? 1 : 2)) % (sx1 - sx0)) / (sx1 - sx0), x = sx0 + lap * (sx1 - sx0); const a = .5 * Math.min(1, Math.sin(Math.PI * lap) * 4); if (a < .01) continue; target.strokeStyle = `rgba(220,226,236,${a})`; target.lineWidth = 2; target.beginPath(); target.moveTo(x - 60, y); target.quadraticCurveTo(x, y - 4, x + 60, y); target.stroke(); }
    target.globalAlpha = 1; target.restore();
    glow(target, (sx0 + sx1) / 2, sy1 + 40, (sx1 - sx0) * .7, 120, '160,170,190', .12 * flicker);
    // the beam: a cone from the lens to the screen's corners, brighter near the lens
    target.save(); target.globalCompositeOperation = 'lighter';
    const beam = target.createLinearGradient(lens[0], lens[1], (sx0 + sx1) / 2, (sy0 + sy1) / 2);
    beam.addColorStop(0, `rgba(210,220,245,${.32 * flicker})`); beam.addColorStop(1, `rgba(210,220,245,${.04 * flicker})`);
    target.fillStyle = beam;
    target.beginPath(); target.moveTo(...lens); target.lineTo(...scr[0]); target.lineTo(...scr[3]); target.closePath(); target.fill();
    target.beginPath(); target.moveTo(...lens); target.lineTo(...scr[1]); target.lineTo(...scr[2]); target.closePath(); target.fill();
    target.beginPath(); target.moveTo(...lens); target.lineTo(...scr[0]); target.lineTo(...scr[1]); target.closePath(); target.fill();
    for (const m of motes) {
      const t = (m.t + phase * m.turns) % 1, cx = lerp(lens[0], (sx0 + sx1) / 2, t), cy = lerp(lens[1], (sy0 + sy1) / 2, t);
      const spread = t * (sy1 - sy0) * .5, x = cx + m.off * spread * .3 + Math.sin(TAU * phase * m.turns + m.lag) * 6, y = cy + m.v * spread;
      glow(target, x, y, 2 + (1 - t) * 3, 2 + (1 - t) * 3, '230,236,255', .55 * (1 - t) * flicker);
    }
    target.restore();
    for (const [x, y] of vents) glow(target, x, y, 10, 22, '255,190,120', .6 * flicker);
    glow(target, lens[0], lens[1], 60, 60, '220,230,255', .6 * flicker);
  };
}

module.exports = {
  title: '빈 상영실의 작은 영사기',
  slug: 'empty-room-projector',
  sound: 'mechanism',
  createScene,
};

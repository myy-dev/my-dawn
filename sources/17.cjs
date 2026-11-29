'use strict';

// 17 · 오래된 턴테이블의 한 바퀴
// Seen from a little above, a record player on a low teak sideboard in a living room before dawn. The
// black disc turns, its grooves catching the lamp in a pair of soft bright wedges that stay put while the
// record spins under them; the paper label with its print goes round. The tonearm rests in the groove,
// rising and falling a hair with the record's warp. Beside it a stack of sleeves leans, a glass of water,
// a small lamp with a fabric shade; behind, the window's blinds let in thin blue bars of early light.
// Everything is 3D and rendered each frame (the record turns, the arm rides the warp); the label is a
// painted texture on the disc. The groove sheen, the dawn behind the blinds and the dust are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, glow } = paint;
const { THREE, box, cyl, panel, mat } = stage;

const VIEW = { x: -.02, y: 1.25, z: .2, yaw: 0, pitch: .5, focal: 1500, cx: 960, cy: 600 };
const TOP = .6, REC = [-.03, TOP + .085, 1.0], R = .15;                // sideboard top; record centre and radius

// The record's face: grooves in rings, a few darker bands between tracks, a cream label with a red band.
function recordFace(make, rnd) {
  const s = 512, c = make(s, s), x = c.getContext('2d'), o = s / 2, r = s / 2;
  x.fillStyle = '#0e0e10'; x.fillRect(0, 0, s, s);
  for (let q = r * .38; q < r - 4; q += 1.6) { x.strokeStyle = `rgba(${40 + rnd() * 30},${40 + rnd() * 30},${44 + rnd() * 30},.5)`; x.lineWidth = 1; x.beginPath(); x.arc(o, o, q, 0, TAU); x.stroke(); }
  for (const q of [r * .55, r * .72, r * .86]) { x.strokeStyle = '#060608'; x.lineWidth = 3; x.beginPath(); x.arc(o, o, q, 0, TAU); x.stroke(); }
  x.fillStyle = '#e4d6b4'; x.beginPath(); x.arc(o, o, r * .34, 0, TAU); x.fill();
  x.fillStyle = '#b83a2e'; x.beginPath(); x.arc(o, o, r * .34, -1.1, .4); x.arc(o, o, r * .2, .4, -1.1, true); x.fill();
  x.fillStyle = '#2a2420'; for (let l = 0; l < 4; l++) x.fillRect(o - 34 + l * 4, o + 20 + l * 8, 60 - l * 9, 3);
  x.font = 'bold 15px serif'; x.textAlign = 'center'; x.fillText('SIDE B', o, o - 26);
  x.fillStyle = '#c8c4bc'; x.beginPath(); x.arc(o, o, 5, 0, TAU); x.fill();
  return c;
}

// The room behind: a teak sideboard top in planks, the wall, the window with its blinds.
function room(scene, rnd) {
  for (let z = .1, i = 0; z < 1.6; i++) { const w = .12 + rnd() * .04; box(scene, [0, TOP - .04, z + w / 2], [3, .04, w - .003], mat(new THREE.Color().setHSL(.06, .5, .26 + (rnd() - .5) * .05), { roughness: .5 })); z += w; }
  panel(scene, [-1.6, 1.62], [1.6, 1.62], { bottom: TOP, top: 2.4, holes: [[1.75, .95, 2.7, 1.8]] }, mat(0x2a2a34, { roughness: 1 }));
  for (let i = 0; i < 22; i++) box(scene, [.62, .95 + i * .04, 1.58], [.98, .022, .03], mat(0x30323c, { roughness: .8 }), { rot: [.6, 0, 0] });
}

// The deck: a teak plinth with a dark top panel, the aluminium platter, knobs and a little speed lamp.
function deck(scene) {
  box(scene, [-.0, TOP, 1.0], [.5, .06, .38], mat(0x7a4e2c, { roughness: .75 }));
  box(scene, [-.0, TOP + .06, 1.0], [.47, .004, .35], mat(0x262224, { roughness: .85 }));
  cyl(scene, [REC[0], TOP + .064, REC[2]], { r: R + .01, h: .018, seg: 64 }, mat(0x9a9a9e, { metalness: .9, roughness: .3 }));
  for (const x of [.17, .2]) cyl(scene, [x, TOP + .064, .86], { r: .012, h: .012, seg: 16 }, mat(0xc8c4bc, { metalness: .2, roughness: .6 }));
  cyl(scene, [-.2, TOP + .064, .85], { r: .004, h: .003, seg: 10 }, new THREE.MeshBasicMaterial({ color: 0xff8a4a }), { cast: false });
}

// The tonearm on its pivot at the right rear: an S-curved silver tube out to a dark headshell in the groove.
function tonearm(scene) {
  const base = [REC[0] + .2, TOP + .064, REC[2] + .12];
  cyl(scene, base, { r: .025, h: .025, seg: 24 }, mat(0x9a9a9e, { metalness: .8, roughness: .35 }));
  const pivot = new THREE.Group(); pivot.position.set(base[0], base[1] + .04, -base[2]); scene.add(pivot);
  cyl(pivot, [0, -.02, 0], { r: .008, h: .03, seg: 10 }, mat(0x6a6a6e, { metalness: .8, roughness: .3 }));
  box(pivot, [.035, -.008, -.02], [.03, .03, .03], mat(0x3a3a3e, { metalness: .6, roughness: .4 }));          // counterweight
  const head = [REC[0] + .075 - base[0], REC[1] + .012 - base[1] - .04, -(REC[2] - .095 - base[2])];
  const tube = new THREE.CubicBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(-.03, 0, .1), new THREE.Vector3(head[0] + .05, head[1] * .5, head[2] - .04), new THREE.Vector3(head[0], head[1], head[2]));
  const arm = new THREE.Mesh(new THREE.TubeGeometry(tube, 32, .0045, 8), mat(0xd0d0d4, { metalness: .9, roughness: .25 }));
  arm.castShadow = true; pivot.add(arm);
  const shell = new THREE.Mesh(new THREE.BoxGeometry(.028, .01, .045), mat(0x2a2a2e, { roughness: .5 }));
  shell.position.set(head[0], head[1] - .004, head[2]); shell.rotation.y = .5; shell.castShadow = true; pivot.add(shell);
  return pivot;
}

// Sleeves leaning against the wall on the left, a glass of water on the right, the lamp's drum shade above.
function things(scene, rnd) {
  const tints = [0xb43c32, 0x28507a, 0xc8b48c, 0x3c3c3c, 0x788c5a];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group();
    box(g, [0, 0, 0], [.31, .31, .004], mat(tints[i], { roughness: .7 }));
    box(g, [.02, .12, -.003], [.12, .12, .001], mat(0xf4ecdc, { roughness: .7, transparent: true, opacity: .15 }), { cast: false });
    g.position.set(-.62 + i * .025, TOP, -(1.45 - i * .02)); g.rotation.x = .22 + i * .02;
    g.traverse(o => { o.castShadow = o.receiveShadow = true; });
    scene.add(g);
  }
  const glass = mat(0xdce6f0, { roughness: .05, transparent: true, opacity: .22, side: THREE.DoubleSide });
  cyl(scene, [.42, TOP, .9], { r: .035, rTop: .04, h: .12, seg: 28, open: true }, glass, { cast: false });
  cyl(scene, [.42, TOP + .002, .9], { r: .033, rTop: .036, h: .065, seg: 28 }, mat(0xa8c0d8, { roughness: .05, transparent: true, opacity: .35 }), { cast: false });
  // the lamp: a pale fabric drum on a dark stem, lit from inside
  cyl(scene, [.42, TOP, 1.42], { r: .07, h: .02, seg: 24 }, mat(0x2a2a2a));
  cyl(scene, [.42, TOP + .02, 1.42], { r: .008, h: .45, seg: 8 }, mat(0x3a2a1a));
  cyl(scene, [.42, TOP + .42, 1.42], { r: .16, rTop: .13, h: .2, seg: 32, open: true }, mat(0xf0d0a0, { roughness: 1, side: THREE.DoubleSide, emissive: 0xc08a50, emissiveIntensity: .9 }), { cast: false });
  stage.lamp(scene, [.42, TOP + .5, 1.42], { color: 0xffc890, intensity: 1.4, distance: 4, decay: 1.6 }).castShadow = true;
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(17011);
  const scene = new THREE.Scene();
  stage.lights(scene, { sky: 0x4a5070, ground: 0x2a1c14, hemi: .55, moon: { color: 0x8aa0d0, intensity: .5, from: [.6, 1.6, 3.5], to: [0, TOP, 1], span: 1.5, far: 10 } });
  room(scene, rnd);
  deck(scene);
  const face = new THREE.CanvasTexture(recordFace(make, rnd)); face.colorSpace = THREE.SRGBColorSpace;
  const vinyl = mat(0x101012, { roughness: .35 });
  const disc = cyl(scene, [REC[0], REC[1] - .003, REC[2]], { r: R, h: .003, seg: 96 }, [vinyl, new THREE.MeshStandardMaterial({ map: face, roughness: .4 }), vinyl]);
  const arm = tonearm(scene);
  things(scene, rnd);
  const cam = stage.camera(VIEW);
  const centre = stage.toScreen(cam, REC), rim = stage.toScreen(cam, [REC[0] + R, REC[1], REC[2]]), far = stage.toScreen(cam, [REC[0], REC[1], REC[2] + R]);
  const rx = rim[0] - centre[0], ry = centre[1] - far[1];
  const led = stage.toScreen(cam, [-.2, TOP + .068, .85]), shade = stage.toScreen(cam, [.42, TOP + .52, 1.42]);
  // the dawn behind the blinds, under the room
  const back = make(W, H), bc = back.getContext('2d');
  const [bx0, by0] = stage.toScreen(cam, [.15, 1.8, 1.62]), [bx1, by1] = stage.toScreen(cam, [1.1, .95, 1.62]);
  bc.fillStyle = '#6a88b8'; bc.fillRect(bx0 - 20, by0 - 20, bx1 - bx0 + 40, by1 - by0 + 40);
  const room3d = make(W, H);

  return (target, input) => {
    const phase = input - Math.floor(input);
    disc.rotation.y = -TAU * phase * 4;                                  // 4 turns a loop, clockwise from above
    arm.rotation.x = Math.sin(TAU * phase * 4) * .006;                  // the warp lifting the arm a hair
    stage.render(make, scene, cam, { exposure: 1.2, into: room3d });
    target.drawImage(back, 0, 0);
    target.drawImage(room3d, 0, 0);
    // the stationary sheen: two lit wedges of the grooves toward the lamp
    target.save(); target.globalCompositeOperation = 'lighter';
    for (const a of [-.85, -.85 + Math.PI]) {
      const g = target.createRadialGradient(centre[0], centre[1], rx * .4, centre[0], centre[1], rx);
      g.addColorStop(0, 'rgba(120,110,100,0)'); g.addColorStop(.6, 'rgba(120,110,100,.16)'); g.addColorStop(1, 'rgba(120,110,100,0)');
      target.fillStyle = g; target.beginPath(); target.moveTo(centre[0], centre[1]);
      target.ellipse(centre[0], centre[1], rx, ry, 0, a - .22, a + .22); target.fill();
    }
    target.restore();
    glow(target, led[0], led[1], 8, 6, '255,150,90', .5 + .05 * Math.sin(TAU * phase * 8));
    // dust motes in the lamp light
    for (let i = 0; i < 24; i++) { const lap = ((i * 47 + phase * 600) % 600) / 600, x = shade[0] - 300 + Math.sin(i * 3.1 + TAU * phase) * 300, y = shade[1] + lap * 600; const a = .5 * Math.sin(Math.PI * lap); if (a > .01) glow(target, x, y, 3, 3, '255,230,190', a); }
  };
}

module.exports = {
  title: '오래된 턴테이블의 한 바퀴',
  slug: 'turntable-last-side',
  sound: 'record',
  createScene,
};

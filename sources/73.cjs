'use strict';

// 73 · 문을 닫은 새벽 꽃집
// A small flower shop on a corner, closed, at the grey end of a rainy night. A green-and-cream striped
// canvas awning, heavy with water, sags between its arms and its scalloped edge drips steadily onto the
// pavement. Behind the big window the shop is dim; only a cooler glows, lighting buckets of roses, tulips
// and eucalyptus through misted glass. Outside, under the awning, galvanised buckets of chrysanthemums
// wait to be taken in. The pale painted shopfront, a brass handle, a chalkboard sign leaning by the door.
// The building, shopfront, the shop inside (cooler and buckets), the sagging awning, the pavement, the
// buckets outside and the sign are 3D, lit by the cooler and a street lamp off to the left. The pavement's
// reflection, the drips from the awning's hem and the rain are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp } = paint;
const { THREE, box, cyl, mat, painted } = stage;

const VIEW = { x: -.6, y: 1.5, z: 0, yaw: .22, pitch: .02, focal: 1100, cx: 960, cy: 560 };
const FRONT = 5.2;                                                        // the shopfront plane, x -2.2 .. 5.2
const AWN = { x0: -2.2, x1: 3.4, out: 1.5, drop: .7, sag: .14, top: 2.7 };
const awningAt = (u, v) => [lerp(AWN.x0, AWN.x1, u), AWN.top - AWN.drop * v - AWN.sag * Math.sin(Math.PI * u) * v, FRONT - AWN.out * v];

// Flowers as one instanced mesh of small blooms (or leaf sprigs), each with its own colour.
function blooms(scene, list) {
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mat(0xffffff, { roughness: .7 }), list.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  list.forEach(([x, y, z, r, col], i) => { m.compose(p.set(x, y, -z), q, s.set(r, r * .8, r)); mesh.setMatrixAt(i, m); mesh.setColorAt(i, c.set(col)); });
  mesh.castShadow = true; scene.add(mesh);
}
function bucket(scene, rnd, [x, y, z], palette, list, scale = 1) {
  cyl(scene, [x, y, z], { r: .11 * scale, rTop: .14 * scale, h: .3 * scale, seg: 18 }, mat(0x7a8288, { metalness: .7, roughness: .35 }));
  for (let f = 0; f < 16; f++) {
    const a = rnd() * TAU, r = rnd() * .12 * scale, h = (.3 + .16 + rnd() * .18) * scale;
    cyl(scene, [x + Math.cos(a) * r * .5, y + .25 * scale, z + Math.sin(a) * r * .5], { r: .004, h: h - .25 * scale, seg: 4 }, mat(0x3a5a3a), { cast: false, rot: [Math.sin(a) * .2, 0, -Math.cos(a) * .2] });
    const col = new THREE.Color(palette[Math.floor(rnd() * palette.length)]).offsetHSL(0, 0, (rnd() - .5) * .08);
    list.push([x + Math.cos(a) * r, y + h, z + Math.sin(a) * r, (.035 + rnd() * .015) * scale, col]);
  }
}

function building(scene, make, rnd) {
  const brick = painted(make, 256, 128, (c, w, h) => { c.fillStyle = '#3c3836'; c.fillRect(0, 0, w, h); for (let r = 0; r < 16; r++) for (let x = (r % 2) * -10; x < w; x += 20 + rnd() * 4) { c.fillStyle = `rgb(${92 + (rnd() - .5) * 30},${70 + (rnd() - .5) * 20},${62 + (rnd() - .5) * 16})`; c.fillRect(x + 1, r * 8 + 1, 18, 6); } });
  brick.wrapS = brick.wrapT = THREE.RepeatWrapping; brick.repeat.set(4, 2);
  box(scene, [1.5, 3.1, FRONT + .2], [9, 3.9, .4], new THREE.MeshStandardMaterial({ map: brick, roughness: 1 }));
  box(scene, [1.4, 4.4, FRONT - .01], [1.6, 1.8, .02], mat(0x1a1e28, { roughness: .2, metalness: .3 }));
  for (const [x, y, w, h] of [[1.4, 6.18, 1.7, .06], [1.4, 4.36, 1.7, .06], [.6, 4.4, .06, 1.8], [2.2, 4.4, .06, 1.8], [1.4, 5.28, 1.6, .05]]) box(scene, [x, y, FRONT - .03], [w, h, .05], mat(0xc8c4b8, { roughness: .6 }));
  // painted timber front with the window and door cut through it
  const timber = mat(0xa8b0a4, { roughness: .6 });
  const face = new THREE.Shape([new THREE.Vector2(-2.2, 0), new THREE.Vector2(5.2, 0), new THREE.Vector2(5.2, 3.1), new THREE.Vector2(-2.2, 3.1)]);
  for (const [x0, y0, x1, y1] of [[-1.6, .55, 3.3, 2.5], [3.9, 0, 4.7, 2.4]]) face.holes.push(new THREE.Path([new THREE.Vector2(x0, y0), new THREE.Vector2(x0, y1), new THREE.Vector2(x1, y1), new THREE.Vector2(x1, y0)]));
  const front = new THREE.Mesh(new THREE.ExtrudeGeometry(face, { depth: .12, bevelEnabled: false }), timber); front.position.z = -(FRONT + .12); front.castShadow = front.receiveShadow = true; scene.add(front);
  const fascia = painted(make, 512, 40, (c, w, h) => { c.fillStyle = '#2e4a3c'; c.fillRect(0, 0, w, h); c.fillStyle = '#d8c890'; c.font = 'italic 26px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Hollyhock · Flowers', w / 2, h / 2); });
  box(scene, [1.5, 2.6, FRONT - .04], [7.4, .5, .08], [mat(0x2e4a3c), mat(0x2e4a3c), mat(0x2e4a3c), mat(0x2e4a3c), new THREE.MeshStandardMaterial({ map: fascia, roughness: .6 }), mat(0x2e4a3c)]);
  for (const x of [-2.2, -1.7, 3.3, 3.8, 4.7]) box(scene, [x + .07, 0, FRONT - .04], [.14, 2.6, .08], mat(0xb8c0b4, { roughness: .6 }));
  box(scene, [.85, .55, FRONT - .02], [.06, 1.95, .05], mat(0xb8c0b4));
  box(scene, [4.3, 0, FRONT + .05], [.8, 1.2, .05], mat(0x2e4a3c, { roughness: .6 }));
  box(scene, [4.3, 1.2, FRONT + .05], [.8, 1.2, .05], mat(0x141a1c, { roughness: .1, metalness: .3, transparent: true, opacity: .7 }));
  box(scene, [4.05, 1.0, FRONT - .02], [.03, .2, .03], mat(0xc8a050, { metalness: .9, roughness: .3 }));
  box(scene, [-.15, .55, FRONT - .015], [4.9, 1.95, .01], mat(0xaab4be, { roughness: .05, transparent: true, opacity: .12 }), { cast: false });   // misted glass
}

// Inside: the floor, a back wall, the glowing cooler with shelves and its buckets, more buckets by the window.
function inside(scene, rnd, list) {
  box(scene, [1, -.01, FRONT + 2], [7, .01, 4], mat(0x1a1c1e, { roughness: .8 }));
  box(scene, [1, 0, FRONT + 3.3], [7, 3, .1], mat(0x1e2224, { roughness: 1 }));
  box(scene, [.6, .1, FRONT + 3.2], [2, 2.1, .05], new THREE.MeshBasicMaterial({ color: 0x9ac8b8 }), { cast: false });
  for (let s = 1; s < 4; s++) box(scene, [.6, .1 + s * .52, FRONT + 3.1], [2, .03, .3], mat(0x3a4a46));
  stage.lamp(scene, [.6, 1.2, FRONT + 2.6], { color: 0xaee6d2, intensity: 5, distance: 5, decay: 1.4 });
  const kinds = [['#c83a4a', '#a8283a'], ['#e8c040', '#f0d060'], ['#f0e8e0', '#e8dcd0'], ['#7a9a8a', '#8aaa9a'], ['#d86aa0', '#c85a90'], ['#8a3aa8', '#7a2a98']];
  for (let i = 0; i < 6; i++) bucket(scene, rnd, [lerp(-.25, 1.45, (i % 3) / 2), i < 3 ? 1.15 : .15, FRONT + 2.95], kinds[i], list, .9);
  for (let i = 0; i < 6; i++) bucket(scene, rnd, [lerp(-1.3, 3, i / 5) + (rnd() - .5) * .2, 0, FRONT + .8 + (i % 2) * .4], kinds[(i + 2) % 6], list);
}

// The awning: striped canvas sloping out and sagging between its arms, a scalloped valance, iron arms.
function awning(scene, make) {
  const stripes = painted(make, 280, 16, (c, w, h) => { for (let s = 0; s < 14; s++) { c.fillStyle = s % 2 ? '#d8d4c0' : '#2e5a44'; c.fillRect(s * 20, 0, 20, h); } });
  const g = new THREE.PlaneGeometry(1, 1, 28, 6), pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) { const u = pos.getX(i) + .5, v = .5 - pos.getY(i), [x, y, z] = awningAt(u, v); pos.setXYZ(i, x, y, -z); }
  g.computeVertexNormals();
  const canvas = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: stripes, roughness: .85, side: THREE.DoubleSide })); canvas.castShadow = canvas.receiveShadow = true; scene.add(canvas);
  const scallop = painted(make, 280, 32, (c, w, h) => { for (let s = 0; s < 14; s++) { c.fillStyle = s % 2 ? '#c8c4b0' : '#244a38'; c.beginPath(); c.moveTo(s * 20, 0); c.lineTo(s * 20 + 20, 0); c.lineTo(s * 20 + 20, h * .6); c.quadraticCurveTo(s * 20 + 10, h * 1.25, s * 20, h * .6); c.fill(); } });
  const vg = new THREE.PlaneGeometry(1, 1, 28, 1), vp = vg.attributes.position;
  for (let i = 0; i < vp.count; i++) { const u = vp.getX(i) + .5, top = vp.getY(i) > 0, [x, y, z] = awningAt(u, 1); vp.setXYZ(i, x, top ? y : y - .26, -z); }
  vg.computeVertexNormals();
  const valance = new THREE.Mesh(vg, new THREE.MeshStandardMaterial({ map: scallop, transparent: true, alphaTest: .5, roughness: .85, side: THREE.DoubleSide })); valance.castShadow = true; scene.add(valance);
  for (const u of [.02, .98]) { const [x, y, z] = awningAt(u, 1); const arm = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(x, 2.0, -FRONT), new THREE.Vector3(x, y, -z)), 1, .015, 6), mat(0x1a1a1e, { metalness: .6 })); scene.add(arm); }
}

function street(scene, make, rnd, list) {
  const flags = painted(make, 64, 64, (c, w, h) => { c.fillStyle = '#2a2e34'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(0, 0, w, 2); c.fillRect(0, 0, 2, h); });
  flags.wrapS = flags.wrapT = THREE.RepeatWrapping; flags.repeat.set(20, 10);
  box(scene, [2, -.05, FRONT / 2 - 1], [12, .05, FRONT + 4], new THREE.MeshStandardMaterial({ map: flags, roughness: .2, metalness: .15 }));
  const mums = [['#e6c850', '#f0d868'], ['#f0ece0', '#e8e4d4'], ['#c85a3c', '#d86a4a'], ['#dc8ca0', '#e8a0b0']];
  for (let i = 0; i < 4; i++) bucket(scene, rnd, [-1.4 + i * .55, 0, FRONT - .45], mums[i], list, 1.2);
  // the chalkboard A-frame by the door
  const chalk = painted(make, 128, 192, (c, w, h) => { c.fillStyle = '#1e2420'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(230,230,220,.8)'; c.font = '20px serif'; c.textAlign = 'center'; ['tulips', 'peonies', 'open 7am'].forEach((t, i) => c.fillText(t, w / 2, 50 + i * 40)); });
  const sign = new THREE.Group();
  const board = new THREE.Mesh(new THREE.BoxGeometry(.5, .8, .03), [mat(0x5a3e26), mat(0x5a3e26), mat(0x5a3e26), mat(0x5a3e26), new THREE.MeshStandardMaterial({ map: chalk, roughness: .9 }), mat(0x5a3e26)]);
  board.position.set(0, .4, .12); board.rotation.x = -.18; sign.add(board);
  const back = new THREE.Mesh(new THREE.BoxGeometry(.5, .8, .03), mat(0x5a3e26)); back.position.set(0, .4, -.12); back.rotation.x = .18; sign.add(back);
  sign.traverse(o => { o.castShadow = o.receiveShadow = true; });
  sign.position.set(3.2, 0, -(FRONT - .7)); sign.rotation.y = .3; scene.add(sign);
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(73011);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0x6a7488, 0x1a1c20, 1.5));
  stage.spot(scene, [-7, 5.5, 1], [1, 0, FRONT - .5], { color: 0xffb060, intensity: 160, angle: .7, penumbra: .8, decay: 2 }).shadow.mapSize.set(2048, 2048);
  const list = [];
  building(scene, make, rnd);
  inside(scene, rnd, list);
  awning(scene, make);
  street(scene, make, rnd, list);
  blooms(scene, list);
  const cam = stage.camera(VIEW);
  const shop = stage.render(make, scene, cam, { exposure: 1.25, environment: [[0xaee6d2, [.6, 1.2, FRONT + 2.5], 1.2], [0xffb060, [-7, 5, 1], 1.5]] });
  stage.dispose(scene);
  const plate = make(W, H), ctx = plate.getContext('2d');
  ctx.fillStyle = '#16181e'; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(shop, 0, 0);
  // reflection of the lit window in the wet pavement
  const top = stage.toScreen(cam, [0, 0, FRONT])[1];
  const refl = make(W, H), rc = refl.getContext('2d');
  rc.save(); rc.translate(0, top * 2); rc.scale(1, -1); rc.globalAlpha = .28; rc.drawImage(plate, 0, 0); rc.restore();
  const drops = Array.from({ length: 14 }, (_, i) => { const p = stage.toScreen(cam, (([x, y, z]) => [x, y - .24, z])(awningAt((i + .5) / 14, 1))); return { x: p[0], y: p[1], offset: rnd(), turns: 3 + Math.floor(rnd() * 4) }; });
  const rain = paint.particles(rnd, 260, { kind: 'rain', near: .15, slant: .1, speed: 1 });

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    target.save(); target.beginPath(); target.rect(0, top, W, H - top); target.clip(); target.globalCompositeOperation = 'lighter';
    paint.ripple(target, refl, top, phase, { bands: 3, amp: .6, speed: 3 });
    target.restore();
    // drops gathering at the hem's points and falling to the pavement, a ring where they land
    for (const d of drops) {
      const t = (phase * d.turns + d.offset) % 1, ground = d.y + (H - d.y) * .55;
      if (t < .5) { const sz = 2 + t * 4; target.fillStyle = 'rgba(200,214,230,.7)'; target.beginPath(); target.ellipse(d.x, d.y + 3, sz * .7, sz, 0, 0, TAU); target.fill(); }
      else if (t < .7) { const y = lerp(d.y, ground, (t - .5) / .2); target.fillStyle = 'rgba(200,214,230,.7)'; target.fillRect(d.x - 1, y, 2, 10); }
      else { const r = (t - .7) / .3; target.strokeStyle = `rgba(200,214,230,${.5 * (1 - r)})`; target.lineWidth = 1; target.beginPath(); target.ellipse(d.x, ground, 4 + r * 22, 1 + r * 5, 0, 0, TAU); target.stroke(); }
    }
    rain.draw(target, phase, '190,200,216');
  };
}

module.exports = {
  title: '문을 닫은 새벽 꽃집',
  slug: 'closed-flower-shop-before-dawn',
  sound: 'rain-street',
  createScene,
};

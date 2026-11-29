'use strict';

// 12 · 청록빛이 감도는 수초 수조
// A planted aquarium glowing in a dark room before dawn. The long glass tank stands on a dark wooden
// cabinet; inside, a landscape of sand, stones and driftwood is grown over with stem plants, ribbon grass
// and carpeting moss, all swaying in the filter's current. A small school of tetras moves through, light
// rippling down from the surface in caustic patterns onto the sand and spilling teal onto the wall and
// the room. Bubbles rise from the corner.
// The cabinet, the tank's frame, the sand, stones, driftwood and moss are 3D, lit from the hood above and
// spilling teal on the wall; the water's depth is a painted backdrop inside the tank. The swaying plants,
// the fish, caustics, bubbles and the surface are 2D on top.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow, shade } = paint;
const { THREE, box, cyl, panel, mat } = stage;

const VIEW = { x: 0, y: 1.15, z: 0, yaw: 0, pitch: 0, focal: 2200, cx: 960, cy: 490 };
const T = { x0: -.6, x1: .6, y0: .905, y1: 1.395, z0: 2.0, z1: 2.45 };    // the tank in metres

// The water seen to the back of the tank: teal depth, the far planting softened, the glow under the surface.
function backdrop(make, rnd) {
  const w = 1024, h = 420, c = make(w, h), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2a7a74'); g.addColorStop(.6, '#1a5a5a'); g.addColorStop(1, '#0e3a3a');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  glow(x, w / 2, 30, 600, 100, '170,230,210', .3);
  for (let i = 0; i < 80; i++) { const px = rnd() * w, ph = 100 + rnd() * 220; x.strokeStyle = shade([60, 120, 90], (rnd() - .5) * 30, .5); x.lineWidth = 3; x.beginPath(); x.moveTo(px, h - 40); x.quadraticCurveTo(px + 16, h - 40 - ph * .6, px + (rnd() - .5) * 34, h - 40 - ph); x.stroke(); }
  return c;
}

function tank(scene, make, rnd) {
  // the cabinet, its top, door pulls; the wall behind and the floor
  panel(scene, [-3, 2.8], [3, 2.8], { top: 3 }, mat(0x2a3234, { roughness: 1 }));
  box(scene, [0, 0, 2.25], [1.42, T.y0 - .04, .56], mat(0x6a4c3a, { roughness: .6 }));
  box(scene, [0, T.y0 - .04, 2.22], [1.46, .035, .6], mat(0x4a3628, { roughness: .5 }));
  for (const x of [-.33, 0, .33]) box(scene, [x, .72, 1.94], [.04, .006, .01], mat(0x8a7a60, { metalness: .7, roughness: .35 }));
  // the painted water at the back of the tank, unlit so it glows
  const tex = new THREE.CanvasTexture(backdrop(make, rnd)); tex.colorSpace = THREE.SRGBColorSpace;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(T.x1 - T.x0, T.y1 - T.y0), new THREE.MeshBasicMaterial({ map: tex }));
  back.position.set(0, (T.y0 + T.y1) / 2, -(T.z1 - .01)); scene.add(back);
  for (const sd of [-1, 1]) {                                                // the same water seen through the end panes
    const end = new THREE.Mesh(new THREE.PlaneGeometry(T.z1 - T.z0, T.y1 - T.y0), new THREE.MeshBasicMaterial({ map: tex, color: 0xb0c8c8 }));
    end.rotation.y = -sd * Math.PI / 2; end.position.set(sd * (T.x1 - .005), (T.y0 + T.y1) / 2, -(T.z0 + T.z1) / 2); scene.add(end);
  }
  // the sand bed rising toward the back, stones, a driftwood branch, a carpet of moss
  const sand = new THREE.PlaneGeometry(T.x1 - T.x0 - .01, T.z1 - T.z0 - .01, 40, 12); sand.rotateX(-Math.PI / 2);
  const pos = sand.attributes.position;
  for (let i = 0; i < pos.count; i++) { const sx = pos.getX(i), sz = -pos.getZ(i) + (T.z0 + T.z1) / 2; pos.setY(i, T.y0 + .03 + (sz - T.z0) * .12 + .008 * paint.noise(sx * 20, sz * 20, 2)); }
  sand.computeVertexNormals();
  const bed = new THREE.Mesh(sand, mat(0xa89a76, { roughness: 1 })); bed.position.z = -(T.z0 + T.z1) / 2; bed.receiveShadow = true; scene.add(bed);
  for (let i = 0; i < 9; i++) {
    const r = .02 + rnd() * .045, g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) p.setXYZ(k, p.getX(k) * 1.3, p.getY(k) * .75, p.getZ(k) * (1 + .15 * paint.noise(k, i, 3)));
    g.computeVertexNormals();
    const stone = new THREE.Mesh(g, mat(new THREE.Color().setHSL(.45, .04, .32 + (rnd() - .5) * .1), { roughness: .8, flatShading: true }));
    stone.castShadow = stone.receiveShadow = true;
    scene.add(stage.at(stone, lerp(T.x0 + .08, T.x1 - .08, rnd()), T.y0 + .04 + r * .3, lerp(T.z0 + .1, T.z1 - .08, rnd())));
  }
  const wood = mat(0x3a2a1e, { roughness: .9 });
  const limb = (from, a, len, w, d) => {
    const to = new THREE.Vector3(from.x + Math.cos(a) * len, from.y + Math.sin(a) * len * .8, from.z - .02);
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(from, to), 2, w, 6), wood); m.castShadow = true; scene.add(m);
    if (d) for (let k = 0; k < 2; k++) limb(to, a + (rnd() - .5) * 1.2, len * .65, w * .6, d - 1);
  };
  limb(new THREE.Vector3(-.12, T.y0 + .05, -(T.z0 + .25)), 1.2, .14, .011, 3);
  const moss = new THREE.InstancedMesh(new THREE.SphereGeometry(.006, 5, 4), mat(0xffffff, { roughness: .9 }), 1500);
  const m = new THREE.Matrix4(), col = new THREE.Color();
  for (let i = 0; i < 1500; i++) { const sx = lerp(T.x0 + .01, T.x1 - .01, rnd()), sz = T.z0 + .02 + rnd() * .12; m.makeTranslation(sx, T.y0 + .033 + (sz - T.z0) * .12, -sz); moss.setMatrixAt(i, m); moss.setColorAt(i, col.setHSL(.3, .45, .28 + (rnd() - .5) * .1)); }
  scene.add(moss);
  // the black frame round the glass and the hood with its light strip
  const black = mat(0x1a1e20, { roughness: .5 });
  for (const [x, y, w, h] of [[0, T.y0 - .006, T.x1 - T.x0 + .02, .012], [T.x0 - .004, T.y0, .008, T.y1 - T.y0], [T.x1 + .004, T.y0, .008, T.y1 - T.y0]]) box(scene, [x, y, T.z0 - .004], [w, h, .008], black);
  box(scene, [0, T.y1, (T.z0 + T.z1) / 2], [T.x1 - T.x0 + .02, .02, T.z1 - T.z0 + .02], mat(0x14181a, { roughness: .6 }));
  box(scene, [0, T.y1 - .004, (T.z0 + T.z1) / 2], [T.x1 - T.x0 - .04, .003, .06], new THREE.MeshBasicMaterial({ color: 0xd8fff0 }), { cast: false });
}

function plant(ctx, R, p, sway) {
  const base = [p.x, R.bottom - 50];
  const at = t => [base[0] + Math.sin(sway + t * 2) * 18 * t * t, base[1] - p.h * t];
  if (p.kind === 0) {           // stem plant: a stalk with whorls of small leaves
    ctx.strokeStyle = '#3a7a4a'; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i <= 10; i++) { const q = at(i / 10); i ? ctx.lineTo(...q) : ctx.moveTo(...q); } ctx.stroke();
    for (let i = 1; i <= 10; i++) { const q = at(i / 10); for (const s of [-1, 1]) { ctx.fillStyle = p.tone < .3 ? '#a8503a' : shade([80, 160, 80], i * 3); ctx.beginPath(); ctx.ellipse(q[0] + s * 10, q[1], 10, 4, s * .4, 0, TAU); ctx.fill(); } }
  } else if (p.kind === 1) {    // ribbon grass: long flat blades bending in the current
    for (let b = 0; b < 4; b++) { ctx.strokeStyle = shade([60, 130, 80], b * 8, .85); ctx.lineWidth = 5; ctx.beginPath(); for (let i = 0; i <= 10; i++) { const t = i / 10, q = [base[0] + b * 6 + Math.sin(sway + t * 3 + b) * 30 * t, base[1] - p.h * .8 * t]; i ? ctx.lineTo(...q) : ctx.moveTo(...q); } ctx.stroke(); }
  } else {                      // broad-leaved rosette
    for (let l = 0; l < 7; l++) { const a = -Math.PI / 2 + (l - 3) * .35 + Math.sin(sway) * .1, len = p.h * .35; ctx.fillStyle = shade([50, 120, 70], l * 4, .9); ctx.beginPath(); ctx.ellipse(base[0] + Math.cos(a) * len * .5, base[1] + Math.sin(a) * len * .5, len * .5, len * .14, a, 0, TAU); ctx.fill(); }
  }
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(12011);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0x3a5a60, 0x0a0c0e, .5));
  const hood = new THREE.DirectionalLight(0xd8fff0, 2.2); hood.position.set(.1, 4, -2.1); hood.target.position.set(0, T.y0, -2.25);
  hood.castShadow = true; hood.shadow.mapSize.set(1024, 1024); hood.shadow.bias = -.0005; Object.assign(hood.shadow.camera, { left: -.8, right: .8, top: .8, bottom: -.8, near: 1, far: 6 });
  scene.add(hood, hood.target);
  stage.lamp(scene, [0, 1.15, 2.3], { color: 0x3ab0a8, intensity: 2.2, distance: 4, decay: 1.4 });     // teal spilling out of the water
  stage.lamp(scene, [0, 1.0, 1.5], { color: 0x2a8a88, intensity: 2, distance: 2.5, decay: 1.4 });
  tank(scene, make, rnd);
  const cam = stage.camera(VIEW);
  const room = stage.render(make, scene, cam, { exposure: 1.2 });
  stage.dispose(scene);
  const [x0, top] = stage.toScreen(cam, [T.x0, T.y1, T.z0]), [x1, bottom] = stage.toScreen(cam, [T.x1, T.y0, T.z0]);
  const R = { x0, x1, top, bottom, surface: top + 42 };
  const plants = Array.from({ length: 34 }, () => ({ x: x0 + 40 + rnd() * (x1 - x0 - 80), h: 200 + rnd() * 300, kind: Math.floor(rnd() * 3), lag: rnd() * TAU, tone: rnd() }));
  const fish = Array.from({ length: 14 }, (_, i) => ({ offset: i * .04 + rnd() * .02, dy: (rnd() - .5) * 60, dz: rnd() }));
  const bubbles = Array.from({ length: 30 }, () => ({ x: x1 - 60 + (rnd() - .5) * 16, offset: rnd(), r: 2 + rnd() * 4 }));
  const cx = (x0 + x1) / 2, cy = (top + bottom) / 2, rx = (x1 - x0) * .39;

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(room, 0, 0);
    target.save(); target.beginPath(); target.rect(x0, top, x1 - x0, bottom - top); target.clip();
    for (const p of plants) plant(target, R, p, Math.sin(TAU * phase * 2 + p.lag) * .5);
    // the school: tetras with a red stripe, swimming a loop around the tank once per cycle
    for (const f of fish) {
      const t = (phase + f.offset) % 1, a = TAU * t;
      const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a * 2) * 80 + f.dy, dir = -Math.sin(a) > 0 ? 1 : -1, s = 10 + f.dz * 6;
      target.fillStyle = 'rgba(180,200,210,.9)'; target.beginPath(); target.ellipse(x, y, s * 1.6, s * .55, 0, 0, TAU); target.fill();
      target.fillStyle = '#c83a3a'; target.fillRect(x - s * .8 * dir, y - s * .1, s * 1.2 * dir, s * .2);
      target.fillStyle = 'rgba(80,200,220,.9)'; target.fillRect(x - s * .6 * dir, y - s * .3, s * 1.1 * dir, s * .12);
      target.fillStyle = 'rgba(180,200,210,.7)'; target.beginPath(); target.moveTo(x - s * 1.5 * dir, y); target.lineTo(x - s * 2.3 * dir, y - s * .5); target.lineTo(x - s * 2.3 * dir, y + s * .5); target.fill();
    }
    // caustics: wavering bright lines on the sand from the rippling surface
    for (let i = 0; i < 40; i++) {
      const x = x0 + (i / 40) * (x1 - x0) + Math.sin(TAU * (phase * 2 + i * .3)) * 30, y = bottom - 60 + Math.sin(i * 1.7) * 20;
      target.strokeStyle = `rgba(200,250,230,${.12 + .1 * Math.sin(TAU * (phase * 3 + i * .5))})`; target.lineWidth = 2;
      target.beginPath(); target.moveTo(x, y); target.quadraticCurveTo(x + 30, y - 10, x + 60, y); target.stroke();
    }
    for (const b of bubbles) { const t = (phase * 2 + b.offset) % 1, y = lerp(bottom - 60, R.surface, t); target.strokeStyle = 'rgba(220,250,240,.7)'; target.lineWidth = 1.2; target.beginPath(); target.arc(b.x + Math.sin(t * 20) * 3, y, b.r, 0, TAU); target.stroke(); }
    // the surface seen from below: a bright wavering line
    target.strokeStyle = 'rgba(220,250,240,.6)'; target.lineWidth = 2; target.beginPath();
    for (let x = x0; x <= x1; x += 20) target.lineTo(x, R.surface + 3 * Math.sin(x * .02 + TAU * phase * 3)); target.stroke();
    target.restore();
  };
}

module.exports = {
  title: '청록빛이 감도는 수초 수조',
  slug: 'quiet-aquarium-plants',
  sound: 'lake',
  createScene,
};

'use strict';

// 27 · 작은 어항에 잠든 배들
// A small fishing harbour at night. Wooden boats lie moored at their own angles inside the breakwater:
// rounded hulls with rubbing strakes, little wheelhouses, a mast or two, buoys and coiled rope, one with a
// lamp left burning. A stone quay with bollards and a single lamp post runs along the left; behind, the
// village climbs the hill, a few windows lit. The harbour water holds all of it upside down, broken by a
// slow swell; the boats rise and fall gently, each in its own time.
// The quay (masonry wall, coping, bollards, lamp post) and the boats (planked hulls with gunwale and rubbing
// strake, deck, wheelhouse, mast and stays, buoy, rope) are 3D; each boat is rendered on its own so it can
// bob, and the reflection is the same scene rendered upside down. The sky, the village and the water are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, edge, glow, pathOf, shade, camera } = paint;
const { THREE, box, cyl, mat, painted } = stage;

const VIEW = { x: 0, y: 3, z: 0, yaw: .05, pitch: .05, focal: 1150, cx: 960, cy: 520 };
const cam = camera(VIEW);
const P = p => { const s = cam.project(p); return [s[0], s[1]]; };
const M = paint.mirrorOf(cam, 0);
const HORIZON = cam.project([0, 3, 1e6])[1];

function fill(ctx, points, style) { pathOf(ctx, points); ctx.fillStyle = style; ctx.fill(); }
function vertical(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([t, c]) => g.addColorStop(t, c));
  return g;
}

// The village on the hill behind the harbour, drawn for both the camera and its reflection.
function village(ctx, rnd, Q) {
  const hill = [];
  for (let x = -120; x <= 140; x += 4) hill.push(Q([x, 14 + 10 * Math.sin(x * .03) + 4 * edge(x * 3, 271), 120]));
  hill.push(Q([140, 0, 120]), Q([-120, 0, 120]));
  fill(ctx, hill, '#141a24');
  for (let i = 0; i < 60; i++) {
    const x = -90 + rnd() * 200, z = 100 + rnd() * 20, y = 1 + rnd() * 14, w = 3 + rnd() * 3, h = 3 + rnd() * 2;
    const q = [Q([x, y + h, z]), Q([x + w, y + h, z]), Q([x + w, y, z]), Q([x, y, z])];
    fill(ctx, q, shade([34, 38, 48], (rnd() - .5) * 14));
    fill(ctx, [Q([x - .3, y + h, z]), Q([x + w / 2, y + h + 1.6, z]), Q([x + w + .3, y + h, z])], '#1e222c');
    if (rnd() < .25) { const c = Q([x + w * .5, y + h * .5, z]); glow(ctx, c[0], c[1], 5, 4, '255,196,120', .9); ctx.fillStyle = '#ffcc88'; ctx.fillRect(c[0] - 1.5, c[1] - 1.5, 3, 3); }
  }
}

// The quay: a stone wall along the left, its coping, bollards along the edge and a lamp post.
function quay(group, make, rnd) {
  const top = 1.4;
  const stones = painted(make, 512, 128, (c, w, h) => {
    c.fillStyle = '#1c1c20'; c.fillRect(0, 0, w, h);
    const rows = 5, rh = h / rows;
    for (let r = 0; r < rows; r++) for (let x = -rnd() * 60; x < w; ) {
      const l = 50 + rnd() * 60, v = 120 + (rnd() - .5) * 30 - r * 8;
      c.fillStyle = shade([v, v, v + 4]); c.fillRect(x + 2, r * rh + 2, l - 4, rh - 4);
      c.fillStyle = 'rgba(20,24,22,.25)'; c.fillRect(x + 2, r * rh + rh * .6, l - 4, rh * .4 - 2);
      x += l;
    }
    const wet = c.createLinearGradient(0, h * .5, 0, h); wet.addColorStop(0, 'rgba(10,14,16,0)'); wet.addColorStop(1, 'rgba(10,14,16,.55)');
    c.fillStyle = wet; c.fillRect(0, 0, w, h);
  });
  stones.wrapS = THREE.RepeatWrapping; stones.repeat.set(76 / 5.6, 1);
  const coping = mat(0x3a3a40, { roughness: .9 }), face = new THREE.MeshStandardMaterial({ map: stones, roughness: .7 });
  box(group, [-9.4, 0, 42], [5.2, top, 76], [face, coping, coping, coping, coping, coping]);
  box(group, [-7.4, top, 42], [1.4, .12, 76], coping);
  const iron = mat(0x1c1c20, { roughness: .5, metalness: .4 });
  for (let z = 8; z < 70; z += 9) { cyl(group, [-7.4, top + .12, z], { r: .16, rTop: .13, h: .42, seg: 14 }, iron); cyl(group, [-7.4, top + .52, z], { r: .2, h: .07, seg: 14 }, iron); }
}
function lampPost(scene) {
  const iron = mat(0x141418, { roughness: .6, metalness: .3 }), base = [-7.6, 1.52, 22];
  cyl(scene, base, { r: .1, rTop: .06, h: 3.9, seg: 10 }, iron);
  box(scene, [base[0], base[1] + 3.9, base[2]], [.4, .5, .4], new THREE.MeshBasicMaterial({ color: 0xffd08a }), { cast: false });
  box(scene, [base[0], base[1] + 4.4, base[2]], [.55, .1, .55], iron);
  const lamp = stage.lamp(scene, [base[0], base[1] + 4.1, base[2]], { color: 0xffb870, intensity: 14, distance: 22, decay: 1.4 });
  lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024);
  return [base[0], base[1] + 4.15, base[2]];
}

// A boat in its own frame (x along the keel, y up, z across): a planked hull whose sides flare from a flat
// run at the waterline to the gunwale, which sheers up to the bow; deck, wheelhouse aft, mast and stays.
const NU = 28, SECTION = [[1, 1], [.99, .78], [.96, .55], [.9, .3], [.8, .1], [.62, 0], [.3, 0], [0, 0]];
function hull(make, b, rnd) {
  const half = b.len / 2, beam = b.beam / 2;
  const width = t => beam * Math.sin(Math.PI * Math.min(1, t * 1.1 + .05)) ** .5, sheer = t => .7 + .35 * t ** 2;
  const sec = SECTION.map(([z, y]) => [-z, y]).concat(SECTION.slice(0, -1).reverse().map(([z, y]) => [z, y]));
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= NU; i++) {
    const t = i / NU, w = width(t), top = sheer(t);
    sec.forEach(([z, y], j) => { pos.push(lerp(-half, half, t), y * top, z * w); uv.push(t, j / (sec.length - 1)); });
  }
  const n = sec.length;
  for (let i = 0; i < NU; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, c = a + n; idx.push(a, a + 1, c, a + 1, c + 1, c); }
  const transom = pos.length / 3; pos.push(-half, sheer(0) * .45, 0); uv.push(0, .5);
  for (let j = 0; j < n - 1; j++) idx.push(transom, j, j + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  const [r0, g0, b0] = b.color;
  const planks = painted(make, 256, 256, (c, w, h) => {
    c.fillStyle = shade(b.color); c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 12) {
      c.fillStyle = shade([r0, g0, b0], (rnd() - .5) * 18); c.fillRect(0, y + 1, w, 10);
      c.fillStyle = 'rgba(10,10,14,.5)'; c.fillRect(0, y, w, 1.2);
      for (let k = 0; k < 2; k++) { c.fillStyle = 'rgba(16,14,12,.18)'; c.fillRect(rnd() * w, y + 2 + rnd() * 6, 20 + rnd() * 60, 1); }
    }
    for (let k = 0; k < 4; k++) { const x = rnd() * w; c.fillStyle = 'rgba(30,24,20,.2)'; c.fillRect(x, 0, 3 + rnd() * 6, h); }
  });
  return { geo: g, planks, width, sheer, half, beam };
}

function boat(make, b, rnd) {
  const g = new THREE.Group(), { geo, planks, width, sheer, half, beam } = hull(make, b, rnd);
  g.position.set(b.pos[0], 0, -b.pos[2]); g.rotation.y = b.heading;
  const add = (m, cast = true) => { m.castShadow = cast; m.receiveShadow = true; g.add(m); return m; };
  add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: planks, roughness: .75, side: THREE.DoubleSide })));
  const trim = mat(new THREE.Color().setRGB(...b.trim.map(v => (v / 255) ** 2.2)), { roughness: .6 });
  const along = (f, out, dy) => new THREE.CatmullRomCurve3(Array.from({ length: 17 }, (_, i) => { const t = i / 16; return new THREE.Vector3(lerp(-half, half, t), sheer(t) + dy, f * width(t) * out); }));
  for (const f of [-1, 1]) {
    add(new THREE.Mesh(new THREE.TubeGeometry(along(f, 1, 0), 40, .06, 6), trim));
    add(new THREE.Mesh(new THREE.TubeGeometry(along(f, .985, -.3), 40, .045, 6), mat(new THREE.Color().setRGB(...b.color.map(v => (v / 255 * .5) ** 2.2)))));
  }
  const outline = [];
  for (let i = 0; i <= 20; i++) { const t = i / 20; outline.push(new THREE.Vector2(lerp(-half, half, t), width(t) * .92)); }
  for (let i = 20; i >= 0; i--) { const t = i / 20; outline.push(new THREE.Vector2(lerp(-half, half, t), -width(t) * .92)); }
  const deck = add(new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(outline)).rotateX(-Math.PI / 2), mat(new THREE.Color().setRGB(.06, .05, .045), { roughness: .9 })), false);
  deck.position.y = .5;
  // the wheelhouse aft, with windows all round, lit if someone left the lamp burning
  const cab = mat(new THREE.Color().setRGB(...b.cabin.map(v => (v / 255) ** 2.2)), { roughness: .8 });
  const x0 = -half * .55, x1 = -half * .15, cw = beam * 1.2, cx = (x0 + x1) / 2;
  const house = add(new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 1.7, cw), cab)); house.position.set(cx, .5 + .85, 0);
  const roof = add(new THREE.Mesh(new THREE.BoxGeometry(x1 - x0 + .3, .1, cw + .3), mat(0x2a2a2e))); roof.position.set(cx, 2.25, 0);
  const glass = b.lit ? new THREE.MeshBasicMaterial({ color: 0xe8b070 }) : mat(0x141c28, { roughness: .15, metalness: .4 });
  for (const f of [-1, 1]) { const w = add(new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 - .5, .5), glass), false); w.position.set(cx, 1.75, f * (cw / 2 + .01)); w.rotation.y = f > 0 ? 0 : Math.PI; }
  const front = add(new THREE.Mesh(new THREE.PlaneGeometry(cw - .4, .5), glass), false); front.position.set(x1 + .01, 1.75, 0); front.rotation.y = Math.PI / 2;
  if (b.lit) { const l = new THREE.PointLight(0xffb468, 4, 9, 1.5); l.position.set(cx, 2.6, 0); g.add(l); }
  // mast and stays, a buoy hung over each side, a coil of rope on the foredeck
  const mx = half * .2, top = new THREE.Vector3(mx, .5 + b.mast, 0), dark = mat(0x1c1a1c, { roughness: .7 });
  const mast = add(new THREE.Mesh(new THREE.CylinderGeometry(.045, .07, b.mast, 8), dark)); mast.position.set(mx, .5 + b.mast / 2, 0);
  for (const end of [new THREE.Vector3(half * .84, sheer(.92), 0), new THREE.Vector3(-half, sheer(0), 0)]) add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(top, end), 1, .012, 4), dark), false);
  const buoyMat = mat(new THREE.Color(b.buoy), { roughness: .5 });
  for (const f of [-1, 1]) { const by = add(new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), buoyMat)); by.scale.set(.22, .32, .22); by.position.set(-.2, .45, f * (width(.45) + .2)); }
  const coil = add(new THREE.Mesh(new THREE.TorusGeometry(.26, .06, 6, 18), mat(0x8a7656, { roughness: 1 }))); coil.rotation.x = Math.PI / 2; coil.position.set(half * .45, .56, .1);
  g.updateMatrixWorld(true);
  return { group: g, light: b.lit ? new THREE.Vector3(cx, 2.4, 0).applyMatrix4(g.matrixWorld) : null };
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(27011);
  const plate = make(W, H), ctx = plate.getContext('2d');
  ctx.fillStyle = vertical(ctx, 0, HORIZON, [[0, '#080c18'], [1, '#1e2638']]);
  ctx.fillRect(0, 0, W, HORIZON + 2);
  paint.starfield(ctx, rnd, 200, HORIZON);
  ctx.fillStyle = vertical(ctx, HORIZON, H, [[0, '#121a28'], [1, '#05080e']]);
  ctx.fillRect(0, HORIZON, W, H - HORIZON);
  village(ctx, paint.seeded(2702), P);
  const boats = [
    { pos: [-3.8, 0, 14], heading: .3, len: 7, beam: 2.4, color: [60, 90, 110], trim: [200, 190, 170], cabin: [120, 118, 112], mast: 4, lit: true, buoy: '#c0402a' },
    { pos: [3.6, 0, 18], heading: -.5, len: 8, beam: 2.6, color: [150, 60, 46], trim: [220, 214, 200], cabin: [128, 126, 120], mast: 5, lit: false, buoy: '#d8c040' },
    { pos: [-.6, 0, 26], heading: 1.2, len: 6.5, beam: 2.2, color: [70, 110, 80], trim: [190, 180, 160], cabin: [112, 108, 100], mast: 3.4, lit: false, buoy: '#c0402a' },
    { pos: [7.5, 0, 32], heading: .1, len: 9, beam: 2.8, color: [44, 50, 70], trim: [200, 196, 180], cabin: [108, 106, 100], mast: 6, lit: true, buoy: '#e0e0e0' },
    { pos: [-6.2, 0, 40], heading: -1, len: 6, beam: 2.1, color: [120, 110, 90], trim: [210, 200, 180], cabin: [118, 114, 106], mast: 3, lit: false, buoy: '#c0402a' },
  ].sort((a, b) => b.pos[2] - a.pos[2]);

  // the 3D harbour: quay and lamp post, the boats each in a group of its own
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0x7a8ab0, 0x202430, 2.6));
  const sky = new THREE.DirectionalLight(0x9aaad0, 1.6); sky.position.set(-30, 40, 20); sky.target.position.set(0, 0, -20); scene.add(sky, sky.target);
  const quayG = new THREE.Group(); scene.add(quayG);
  quay(quayG, make, paint.seeded(2703));
  const lampTop3 = lampPost(quayG);
  const built = boats.map((b, i) => { const r = boat(make, b, paint.seeded(2710 + i)); scene.add(r.group); return r; });
  const view = stage.camera(VIEW);
  scene.scale.y = -1;                                                      // the whole harbour upside down: its reflection
  const mirrored = stage.render(make, scene, view, { exposure: 1.1 });
  scene.scale.y = 1;
  for (const b of built) b.group.visible = false;
  const harbour = stage.render(make, scene, view, { exposure: 1.4 });
  ctx.drawImage(harbour, 0, 0);
  const below = make(W, H); below.getContext('2d').drawImage(harbour, 0, HORIZON, W, H - HORIZON, 0, HORIZON, W, H - HORIZON);
  quayG.visible = false;
  const sprites = built.map((b, i) => {
    built.forEach((o, j) => { o.group.visible = i === j; });
    return { c: stage.render(make, scene, view, { exposure: 1.4 }), light: b.light, lag: i * 1.7, z: boats[i].pos[2] };
  });
  stage.dispose(scene);

  // the reflection layer: the village through the mirror and the mirrored harbour, darkened and softened
  const refl = make(W, H), rc = refl.getContext('2d');
  village(rc, paint.seeded(2702), M);
  rc.drawImage(mirrored, 0, 0);
  rc.globalCompositeOperation = 'source-atop'; rc.fillStyle = 'rgba(6,10,18,.45)'; rc.fillRect(0, 0, W, H);
  const soft = make(W, H), sc = soft.getContext('2d'); sc.filter = 'blur(1.4px)'; sc.drawImage(refl, 0, 0);
  paint.applyTexture(ctx, make, 2701, .32, 0, 0, W, H, true);
  const lights = sprites.filter(s => s.light).map(s => stage.toScreen(view, s.light)).concat([stage.toScreen(view, lampTop3)]);

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    paint.ripple(target, soft, HORIZON, phase, { amp: 1.2 });
    target.drawImage(below, 0, 0);                                        // the quay stands in front of its reflection
    for (const l of lights) for (let i = 0; i < 14; i++) {
      const y = 2 * HORIZON - l[1] + 30 + i * 10, x = l[0] + Math.sin(TAU * (phase * 2 + i * .4)) * (4 + i);
      if (y > H) break;
      target.fillStyle = `rgba(255,190,120,${.32 * (1 - i / 14)})`; target.fillRect(x - 10, y, 20, 2);
    }
    for (const s of sprites) {
      const bob = 3 * Math.sin(TAU * phase * 2 + s.lag) * (22 / s.z), roll = .006 * Math.sin(TAU * phase * 2 + s.lag + 1);
      target.save(); target.translate(W / 2, H / 2 + bob); target.rotate(roll); target.drawImage(s.c, -W / 2, -H / 2); target.restore();
    }
    for (const l of lights) glow(target, l[0], l[1], 50, 50, '255,196,120', .55);
  };
}

module.exports = {
  title: '작은 어항에 잠든 배들',
  slug: 'sleeping-boats-in-the-harbor',
  sound: 'lake',
  createScene,
};

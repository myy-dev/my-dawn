'use strict';

// 33 · 잔물결 위에 불 켠 보트 창고
// A weathered boathouse standing on pilings in a still lake at night, built in metres and seen from low on
// the water. Its long side faces us, one window lit; the gable end turns toward the moon with the boat bay
// open onto the water and a lantern hung above it. The ridge has settled, the eave dips between rafters,
// the pilings lean. A plank dock runs out from the left and a rowboat lies tied off by the bay. The water is
// a true mirror: everything is drawn a second time below the surface, then broken up by ripples.
// The boathouse (clapboard walls, the gable with its bay, the sagging shingled roof, the recessed lit
// window, lantern and stovepipe), its pilings and bracing, the dock and the rowboat are 3D, lit by the moon,
// the window and the lantern; the mirror is the same scene rendered upside down. The sky, the far shore,
// the moon's glade, the rope and the glows are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, edge, glow, shade, camera } = paint;
const { THREE, mat, painted } = stage;

const VIEW = { x: 0, y: 1.5, z: 0, yaw: .04, pitch: .015, focal: 1150, cx: 960, cy: 560 };
const cam = camera(VIEW);
const project = p => { const s = cam.project(p); return [s[0], s[1]]; };
const mirror = p => project([p[0], -p[1], p[2]]);
const HORIZON = Math.round(cam.project([0, 1.5, 1e6])[1]);
const MOON = [1560, 190];
const TO_MOON = [.7, .45, .55];

const add = (...vs) => vs.reduce((s, v) => [s[0] + v[0], s[1] + v[1], s[2] + v[2]], [0, 0, 0]);
const mul = (v, k) => [v[0] * k, v[1] * k, v[2] * k];
const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const UP = [0, 1, 0];

function vertical(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([t, c]) => g.addColorStop(t, c));
  return g;
}

// ---- the boathouse, in metres ----
const T = -.62, A = [Math.cos(T), 0, Math.sin(T)], B = [-Math.sin(T), 0, Math.cos(T)];
const FLOOR = .9, O = [-5.2, FLOOR, 18.5];          // back-left corner of the long wall, at floor level
const LEN = 7.6, WIDTH = 5.2, WALL = 2.5, RIDGE = 4.3, EAVE_OUT = .45, RAKE_OUT = .3;
const SLOPE = (RIDGE - WALL) / (WIDTH / 2);
const sag = u => Math.sin(Math.PI * u ** 1.15);

function sky(ctx, rnd) {
  ctx.fillStyle = vertical(ctx, 0, HORIZON, [[0, '#080d1a'], [.55, '#18223a'], [1, '#3a4258']]);
  ctx.fillRect(0, 0, W, HORIZON + 4);
  for (let i = 0; i < 320; i++) {
    const x = rnd() * W, y = rnd() ** 1.5 * HORIZON * .85, r = rnd();
    ctx.fillStyle = `rgba(220,228,244,${.12 + r * .55 * (1 - y / HORIZON)})`;
    ctx.fillRect(x, y, r > .93 ? 2 : 1.1, r > .93 ? 2 : 1.1);
  }
  for (let i = 0; i < 18; i++) glow(ctx, rnd() * W, 120 + rnd() * 300, 200 + rnd() * 300, 8 + rnd() * 16, '90,100,130', .14);
  glow(ctx, ...MOON, 260, 260, '200,210,230', .28);
  glow(ctx, ...MOON, 60, 60, '230,236,246', .5);
  ctx.fillStyle = '#e8ecf2'; ctx.beginPath(); ctx.arc(...MOON, 22, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(160,170,190,.35)'; ctx.beginPath(); ctx.arc(MOON[0] - 6, MOON[1] + 4, 6, 0, TAU); ctx.arc(MOON[0] + 8, MOON[1] - 6, 4, 0, TAU); ctx.fill();
}

function shore(ctx) {
  const layers = [[HORIZON - 8, 64, [44, 54, 72], 61, [[300, 1], [60, .6], [14, .5], [5, .3]]],
    [HORIZON + 1, 40, [24, 32, 42], 62, [[200, 1], [40, .7], [11, .6], [4, .35]]]];
  for (const [base, amp, color, seed, scales] of layers) {
    ctx.beginPath(); ctx.moveTo(0, HORIZON + 2);
    for (let x = 0; x <= W; x += 3) ctx.lineTo(x, base - amp * (.5 + edge(x, seed, scales)));
    ctx.lineTo(W, HORIZON + 2); ctx.closePath(); ctx.fillStyle = shade(color); ctx.fill();
  }
  glow(ctx, 1320, HORIZON - 6, 10, 8, '255,190,120', .9);
  ctx.fillStyle = '#ffcf8a'; ctx.fillRect(1318, HORIZON - 8, 4, 3);
}

// ---- the boathouse in 3D ----
const V3 = ([x, y, z]) => new THREE.Vector3(x, y, -z);
const lin = rgb => new THREE.Color().setRGB(...rgb.map(v => (v / 255) ** 2.2));
const boards = (make, rnd, base, n, vertical = false) => painted(make, 256, 256, (c, w, h) => {
  const step = (vertical ? w : h) / n;
  for (let i = 0; i < n; i++) {
    c.fillStyle = shade(base, (rnd() - .5) * 18); vertical ? c.fillRect(i * step, 0, step, h) : c.fillRect(0, i * step, w, step);
    c.fillStyle = 'rgba(8,10,12,.55)'; vertical ? c.fillRect(i * step, 0, 1.5, h) : c.fillRect(0, i * step + step - 2, w, 2);
    for (let k = 0; k < 4; k++) { c.fillStyle = `rgba(20,24,22,${.1 + rnd() * .15})`; vertical ? c.fillRect(i * step + rnd() * step, rnd() * h, 1, 20 + rnd() * 60) : c.fillRect(rnd() * w, i * step + rnd() * step, 20 + rnd() * 60, 1); }
  }
});
// a surface over (u, v) in [0,1]², from a function that gives its scene point
function sheet(f, nu, nv, material) {
  const g = new THREE.PlaneGeometry(1, 1, nu, nv), pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, ...V3(f(uv.getX(i), 1 - uv.getY(i))).toArray());
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, material); m.castShadow = m.receiveShadow = true;
  return m;
}
const tube = (pts, r, material, seg = 40) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V3)), seg, r, 6), material); m.castShadow = m.receiveShadow = true; return m; };

function boathouse(scene, make, rnd) {
  const g = new THREE.Group(); scene.add(g);
  const frame = new THREE.Group(); frame.matrixAutoUpdate = false; g.add(frame);
  frame.matrix.makeBasis(V3(A), new THREE.Vector3(0, 1, 0), V3(B)).setPosition(V3(O));
  const local = (geo, material, [a, h, b] = [0, 0, 0], cast = true) => { const m = new THREE.Mesh(geo, material); m.position.set(a, h, b); m.castShadow = cast; m.receiveShadow = true; frame.add(m); return m; };
  const block = ([a0, a1], [h0, h1], [b0, b1], material, cast) => local(new THREE.BoxGeometry(a1 - a0, h1 - h0, b1 - b0), material, [(a0 + a1) / 2, (h0 + h1) / 2, (b0 + b1) / 2], cast);
  const clap = boards(make, rnd, [84, 98, 92], 18), gableBoards = boards(make, rnd, [92, 106, 100], 26, true);
  clap.wrapS = clap.wrapT = THREE.RepeatWrapping; clap.repeat.set(.35, .4);
  gableBoards.wrapS = gableBoards.wrapT = THREE.RepeatWrapping; gableBoards.repeat.set(.4, .25);
  const trim = mat(0x8a8e86, { roughness: .8 }), dark = mat(0x2a2a2c, { roughness: .9 });
  // the long wall facing us, with the window cut through it, bowed a little at the middle
  const wallShape = new THREE.Shape([[0, -.25], [LEN, -.25], [LEN, WALL], [0, WALL]].map(([x, y]) => new THREE.Vector2(x, y)));
  wallShape.holes.push(new THREE.Path([[.5 * LEN, .42 * WALL], [.5 * LEN, .74 * WALL], [.64 * LEN, .74 * WALL], [.64 * LEN, .42 * WALL]].map(([x, y]) => new THREE.Vector2(x, y))));
  const wallGeo = new THREE.ExtrudeGeometry(wallShape, { depth: .1, bevelEnabled: false, curveSegments: 1 });
  const wp = wallGeo.attributes.position;
  for (let i = 0; i < wp.count; i++) { const u = wp.getX(i) / LEN, v = 1 - wp.getY(i) / WALL; wp.setZ(i, wp.getZ(i) - .05 * sag(u) * (1 - v * .5)); wp.setY(i, wp.getY(i) - .12 * sag(u) * (1 - v)); }
  wallGeo.computeVertexNormals();
  local(wallGeo, new THREE.MeshStandardMaterial({ map: clap, roughness: .85 }));
  block([0, LEN], [-.25, WALL], [WIDTH - .1, WIDTH], new THREE.MeshStandardMaterial({ map: clap, roughness: .85, color: 0x9a9a9a }));
  block([0, LEN], [-.25, 0], [-.04, .04], dark);
  // the gables: boards up to the roof line, the near one with the boat bay cut out of its foot
  const base = -FLOOR * .65, bay = [.2 * WIDTH, .8 * WIDTH], bayTop = base + (RIDGE - base) * .48;
  for (const [a, cut] of [[.1, false], [LEN + .1, true]]) {
    const pts = cut ? [[0, base], [bay[0], base], [bay[0], bayTop], [bay[1], bayTop], [bay[1], base], [WIDTH, base], [WIDTH, WALL], [WIDTH / 2, RIDGE], [0, WALL]] : [[0, 0], [WIDTH, 0], [WIDTH, WALL], [WIDTH / 2, RIDGE], [0, WALL]];
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: .1, bevelEnabled: false }); geo.rotateY(-Math.PI / 2);
    local(geo, new THREE.MeshStandardMaterial({ map: gableBoards, roughness: .85 }), [a, 0, 0]);
  }
  // the bay: a pale frame round the opening, and a moored bow just showing inside
  for (const [aa, hh, bb] of [[[LEN, LEN + .08], [bayTop, bayTop + .12], [bay[0] - .1, bay[1] + .1]], [[LEN, LEN + .08], [base, bayTop], [bay[0] - .1, bay[0]]], [[LEN, LEN + .08], [base, bayTop], [bay[1], bay[1] + .1]]]) block(aa, hh, bb, trim);
  block([LEN - 2.4, LEN - .5], [-.55, -.15], [bay[0] + .4, bay[0] + 1.6], mat(0x3c3430));
  block([LEN - .02, LEN + .1], [-.2, WALL - .12], [-.06, .06], trim);
  // the window: frame proud of the wall, the warm room behind the glass, sash bars, a lamp inside
  const wa = [.5 * LEN, .64 * LEN], wh = [.42 * WALL, .74 * WALL];
  for (const [aa, hh] of [[[wa[0] - .07, wa[1] + .07], [wh[1], wh[1] + .07]], [[wa[0] - .07, wa[1] + .07], [wh[0] - .07, wh[0]]], [[wa[0] - .07, wa[0]], wh], [[wa[1], wa[1] + .07], wh]]) block(aa, hh, [-.04, .02], trim);
  const room = painted(make, 64, 64, (c, w, h) => { const r = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w * .7); r.addColorStop(0, '#ffdca0'); r.addColorStop(.6, '#e49a54'); r.addColorStop(1, '#7a4426'); c.fillStyle = r; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(40,50,24,.85)'; c.fillRect(w * .12, h * .55, w * .22, h * .45); });
  const pane = local(new THREE.PlaneGeometry(wa[1] - wa[0], wh[1] - wh[0]), new THREE.MeshBasicMaterial({ map: room }), [(wa[0] + wa[1]) / 2, (wh[0] + wh[1]) / 2, .14], false); pane.rotation.y = Math.PI;
  block([(wa[0] + wa[1]) / 2 - .03, (wa[0] + wa[1]) / 2 + .03], wh, [.1, .13], trim, false);
  block(wa, [(wh[0] + wh[1]) / 2 - .03, (wh[0] + wh[1]) / 2 + .03], [.1, .13], trim, false);
  const inside = new THREE.PointLight(0xffb468, 3, 3.5, 1.6); inside.position.set((wa[0] + wa[1]) / 2, (wh[0] + wh[1]) / 2, .45); frame.add(inside);
  // the lantern on its bracket over the bay
  const lh = base + (RIDGE - base) * .54, lb = WIDTH / 2;
  block([LEN + .1, LEN + .4], [lh + .32, lh + .36], [lb - .02, lb + .02], dark);
  block([LEN + .26, LEN + .54], [lh - .2, lh + .16], [lb - .14, lb + .14], dark);
  block([LEN + .3, LEN + .5], [lh - .16, lh + .12], [lb - .1, lb + .1], new THREE.MeshBasicMaterial({ color: 0xffd48e }), false);
  const lamp = new THREE.PointLight(0xffc078, 5, 10, 1.5); lamp.position.set(LEN + .9, lh, lb); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); frame.add(lamp);
  frame.updateMatrixWorld(true);

  // the roof: two slopes of mossy shingles that sag between the gables, fascia and rake boards
  const shingles = painted(make, 256, 256, (c, w, h) => {
    c.fillStyle = '#1c1b1e'; c.fillRect(0, 0, w, h);
    const rows = 13;
    for (let r = 0; r < rows; r++) for (let x = -(r % 2) * 10; x < w; x += 20) {
      const moss = r / rows > .5 && rnd() < (r / rows - .4) * 1.4;
      c.fillStyle = moss ? shade([74, 92, 58], (rnd() - .5) * 20) : shade([78, 76, 84], (rnd() - .5) * 20); c.fillRect(x + 1, r * h / rows, 18, h / rows - 2);
    }
  });
  const roofAt = (side, lift = 0) => (u, v) => {
    const along = -RAKE_OUT + u * (LEN + 2 * RAKE_OUT), across = side < 0 ? lerp(WIDTH / 2, -EAVE_OUT, v) : lerp(WIDTH / 2, WIDTH + EAVE_OUT, v);
    return add(O, mul(A, along), mul(B, across), mul(UP, RIDGE - SLOPE * Math.abs(across - WIDTH / 2) - .3 * sag(u) * (1 - v) - .16 * sag(u) * v - .04 * Math.abs(Math.sin(u * Math.PI * 7)) * v + lift));
  };
  for (const side of [-1, 1]) g.add(sheet(roofAt(side), 24, 8, new THREE.MeshStandardMaterial({ map: shingles, roughness: .95, side: THREE.DoubleSide })));
  const fasciaMat = mat(0x2a2828, { roughness: .9 });
  for (const side of [-1, 1]) g.add(tube(Array.from({ length: 25 }, (_, i) => add(roofAt(side)(i / 24, 1), [0, -.06, 0])), .08, fasciaMat));
  for (const end of [0, 1]) g.add(tube(Array.from({ length: 17 }, (_, i) => { const t = i / 16; return i < 8 ? roofAt(-1)(end, 1 - t * 2) : roofAt(1)(end, t * 2 - 1); }).map(p => add(p, [0, -.04, 0])), .07, fasciaMat, 32));
  const pipe = roofAt(-1)(.3, .4);
  const stove = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, 1, 10), mat(0x24232a, { roughness: .6, metalness: .3 })); stove.position.copy(V3(add(pipe, [0, .3, 0]))); stove.castShadow = true; g.add(stove);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(.06, .18, .12, 10), mat(0x1a191e)); cap.position.copy(V3(add(pipe, [0, .85, 0]))); g.add(cap);

  // the pilings under the long wall and the gable, leaning a little, bracing between them, wet at the foot
  const posts = [], gableCorner3 = add(O, mul(A, LEN));
  for (let u = 0; u <= 1.001; u += .19 + rnd() * .05) posts.push(add(O, mul(A, u * LEN), mul(B, .05)));
  for (let u = .22; u <= 1.001; u += .3 + rnd() * .06) posts.push(add(gableCorner3, mul(B, u * WIDTH)));
  const pile = mat(0x3a302a, { roughness: .95 }), wet = mat(0x161e18, { roughness: .6 });
  for (let i = 1; i < posts.length; i++) {
    const a = posts[i - 1], b = posts[i];
    if (Math.hypot(a[0] - b[0], a[2] - b[2]) > 2.2) continue;
    g.add(tube([add(a, [0, -.1, 0]), [b[0], .02, b[2]]], .04, mat(0x1c1a1c), 2), tube([add(b, [0, -.1, 0]), [a[0], .02, a[2]]], .04, mat(0x1c1a1c), 2));
  }
  for (const p of posts) {
    const lean = [(rnd() - .5) * .06, 0, (rnd() - .5) * .06], r = .1 + rnd() * .04;
    const foot = add([p[0], 0, p[2]], lean);
    g.add(tube([foot, add(foot, [0, .35, 0])], r + .01, wet, 2), tube([add(foot, [0, .3, 0]), p], r, pile, 2));
  }

  // the dock: a plank deck on posts running in from the left, its edge board
  const deck = [[-7.6, .72, 5.6], [-6.3, .72, 6], [-4.6, .75, 17], [-5.8, .75, 16.8]];
  const deckBoards = boards(make, rnd, [96, 86, 76], 40);
  const deckAt = (u, v) => lerp3(lerp3(deck[0], deck[3], u), lerp3(deck[1], deck[2], u), v);
  g.add(sheet(deckAt, 1, 1, new THREE.MeshStandardMaterial({ map: deckBoards, roughness: .9, side: THREE.DoubleSide })));
  g.add(tube([deck[1], deck[2]].map(p => add(p, [0, -.07, 0])), .07, mat(0x241e1c), 2));
  for (let s = 0; s <= 1.001; s += .14) for (const side of [0, 1]) { const p = deckAt(s, side); g.add(tube([[p[0], 0, p[2]], p], .07, mat(0x2e2724), 2)); }

  // the rowboat tied off by the bay: a hull lofted from a gunwale curve down to the waterline, two thwarts
  const bc = [3.6, 0, 11.2], bAxis = [.96, 0, .28], bSide = [.28, 0, -.96];
  const hullAt = (u, v) => {
    const t = u, s = Math.sin(Math.PI * t) ** .7, along = (t - .5) * 3.4, sheer = .38 + .16 * (2 * t - 1) ** 2;
    const ring = [[-.62, sheer], [-.5, .02], [0, -.05], [.5, .02], [.62, sheer]], k = v * 4, i = Math.min(3, Math.floor(k)), f = k - i;
    const [w, y] = [lerp(ring[i][0], ring[i + 1][0], f), lerp(ring[i][1], ring[i + 1][1], f)];
    return add(bc, mul(bAxis, along * (y < .1 ? .94 : 1)), mul(bSide, w * s), [0, Math.max(.02, y), 0]);
  };
  const hullBoards = boards(make, rnd, [96, 74, 58], 6, true);
  g.add(sheet(hullAt, 20, 8, new THREE.MeshStandardMaterial({ map: hullBoards, roughness: .85, side: THREE.DoubleSide })));
  for (const t of [.38, .64]) g.add(tube([hullAt(t, .02), hullAt(t, .98)].map(p => add(p, [0, -.03, 0])), .04, mat(0x6a5444), 2));
  return {
    window: V3(add(O, mul(A, (wa[0] + wa[1]) / 2), [0, (wh[0] + wh[1]) / 2, 0])),
    lantern: new THREE.Vector3(LEN + .4, lh, lb).applyMatrix4(frame.matrixWorld),
    bow: V3(hullAt(0, .5)), pile: V3(add(gableCorner3, mul(B, WIDTH), [0, .2, 0])), coil: [-6.6, .73, 7.6],
  };
}

function createScene(createCanvas) {
  const make = createCanvas;
  // above the water: the far scene, mirrored about the shoreline; the near scenery, drawn a second time
  // through the mirrored camera so its reflection shows what the water really sees (the soffit, the
  // underside of the boat), then cooled, darkened and softened
  const far = make(W, H), fc = far.getContext('2d');
  sky(fc, paint.seeded(33071)); shore(fc);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0x6a7aa0, 0x181c24, 3));
  const front = new THREE.DirectionalLight(0x8a9ac0, 1.1); front.position.set(-8, 10, 20); scene.add(front);
  const moon = new THREE.DirectionalLight(0xc8d4f0, 1.6); moon.position.copy(V3(mul(TO_MOON, 80))).add(new THREE.Vector3(0, 0, -16)); moon.target.position.set(0, 0, -16);
  moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); moon.shadow.radius = 3; moon.shadow.bias = -.0008; Object.assign(moon.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 20, far: 200 });
  scene.add(moon, moon.target);
  const at3 = boathouse(scene, make, paint.seeded(33072));
  const view = stage.camera(VIEW);
  const near = stage.render(make, scene, view, { exposure: 1.3 });
  scene.scale.y = -1;
  const nearMirror = stage.render(make, scene, view, { exposure: 1.1 });
  stage.dispose(scene);
  const S = p => stage.toScreen(view, p);
  const spots = { window: S(at3.window), lantern: S(at3.lantern) };
  // the rope: coiled on the dock, and the rowboat's line running off to a pile
  const nc = near.getContext('2d'), coil = project(at3.coil);
  nc.strokeStyle = 'rgba(170,150,110,.9)'; nc.lineWidth = 2.2;
  for (let r = 0; r < 4; r++) { nc.beginPath(); nc.ellipse(coil[0], coil[1], 26 - r * 5, 6 - r, -.1, 0, TAU); nc.stroke(); }
  const bowTip = S(at3.bow), pile = S(at3.pile);
  nc.strokeStyle = 'rgba(160,140,100,.9)'; nc.lineWidth = 1.6;
  nc.beginPath(); nc.moveTo(...bowTip); nc.quadraticCurveTo((bowTip[0] + pile[0]) / 2, Math.max(bowTip[1], pile[1]) + 30, ...pile); nc.stroke();
  const cool = (canvas, top) => {
    const c = canvas.getContext('2d');
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = vertical(c, top, H, [[0, 'rgba(10,20,34,.45)'], [1, 'rgba(6,12,22,.85)']]);
    c.fillRect(0, top, W, H - top);
    const soft = make(W, H), s = soft.getContext('2d');
    s.filter = 'blur(1.6px)'; s.drawImage(canvas, 0, 0);
    return soft;
  };
  const farMirror = make(W, H), fm = farMirror.getContext('2d');
  fm.translate(0, HORIZON * 2); fm.scale(1, -1); fm.drawImage(far, 0, 0, W, HORIZON + 2, 0, 0, W, HORIZON + 2);
  // both reflections merged into one layer, so each frame only slices one image into ripple bands
  const reflection = cool(farMirror, HORIZON);
  reflection.getContext('2d').drawImage(cool(nearMirror, HORIZON), 0, 0);
  const water = make(W, H), wc = water.getContext('2d');
  wc.fillStyle = vertical(wc, HORIZON, H, [[0, '#1c2436'], [.4, '#121a2a'], [1, '#070b14']]);
  wc.fillRect(0, HORIZON, W, H - HORIZON);
  // the water hides everything of the near layer that is below the surface (y < 0 is drawn by the mirror)
  const waterline = make(W, H), wl = waterline.getContext('2d');
  wl.drawImage(near, 0, 0);
  const light = paint.lighting(make, {
    skyline: HORIZON, ambient: [.82, .84, .92],
    lights: [paint.LIGHT.lamp(spots.window[0], spots.window[1] + 60, .55, 300, 260), paint.LIGHT.lamp(spots.lantern[0], spots.lantern[1] + 60, .35, 260, 220),
      paint.LIGHT.glade(MOON[0], HORIZON, .3, 420, 600)],
  });
  const bands = 4;

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(water, 0, 0);
    for (let y = HORIZON; y < H; y += bands) {
      const depth = (y - HORIZON) / (H - HORIZON);
      const off = (Math.sin(TAU * (phase * 2 + y * .021)) * (1 + depth * 8) + Math.sin(TAU * (phase * 3 + y * .047 + .3)) * depth * 4) * 1.3;
      target.drawImage(reflection, 0, y, W, bands, off, y, W, bands);
    }
    for (let i = 0; i < 70; i++) {
      const y = HORIZON + 16 + (i / 70) ** 1.3 * (H - HORIZON - 16), spread = 10 + (y - HORIZON) * .35;
      const x = MOON[0] + Math.sin(TAU * (phase * 2 + i * .37)) * spread * .5, a = (.5 + .5 * Math.sin(TAU * (phase * 3 + i * .61))) * .35;
      target.fillStyle = `rgba(210,220,236,${a})`; target.fillRect(x - spread * .3, y, spread * .6, 1.6);
    }
    target.drawImage(far, 0, 0, W, HORIZON + 2, 0, 0, W, HORIZON + 2);
    target.drawImage(waterline, 0, 0);
    light(target);
    const flicker = 1 + .1 * paint.loopNoise(phase, 5, 9);
    glow(target, ...spots.lantern, 70, 70, '255,190,110', .5 * flicker);
    glow(target, ...spots.window, 120, 100, '255,180,100', .16 * flicker);
    for (let i = 0; i < 22; i++) {
      const y = mirror([0, 0, 15])[1] + 20 + i * 12, x = spots.window[0] + Math.sin(TAU * (phase * 2 + i * .53)) * (8 + i * 1.4);
      const a = (.5 + .5 * Math.sin(TAU * (phase * 4 + i * .29))) * .35 * (1 - i / 22);
      target.fillStyle = `rgba(255,190,110,${a})`; target.fillRect(x - 18, y, 36, 2);
    }
  };
}

module.exports = {
  title: '잔물결 위에 불 켠 보트 창고',
  slug: 'window-of-the-quiet-boathouse',
  sound: 'lake',
  createScene,
};

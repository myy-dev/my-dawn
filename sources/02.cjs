'use strict';

// 02 · 비에 잠긴 골목의 책방
// A crooked old alley after midnight in steady rain, and halfway along it a small secondhand bookshop that
// has left its lights on. Its timber bay window bows out into the lane on three faces of small panes, every
// pane showing books — stacked, leaning, face-out — in warm lamplight; a hand-painted sign hangs on an iron
// bracket; the door's glass reads 'closed'. The houses lean in over the lane with deep eaves dripping, a
// drainpipe gurgling. The wet cobbles take the shop's light in long gold smears. Rain falls through it.
// The lane, the leaning houses with their eaves and windows, and the bookshop with its three-faced bay of
// small panes full of lit books are 3D; the shop's warm light falls on the wet cobbles. The swinging sign,
// the gold smears in the cobbles, the drips and the rain are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, glow, pathOf } = paint;
const { THREE, box, cyl, mat, painted } = stage;

const VIEW = { x: -1.9, y: 1.6, z: 0, yaw: .5, pitch: .02, focal: 1000, cx: 960, cy: 540 };
const LEFT = -2.6, RIGHT = 2.4, FAR = 40;
const SHOP = { z0: 4.6, z1: 8.8 };

function fill(ctx, points, style) { pathOf(ctx, points); ctx.fillStyle = style; ctx.fill(); }
const plasterTex = (make, rnd, tone) => painted(make, 128, 128, (c, w, h) => { c.fillStyle = `rgb(${tone.join(',')})`; c.fillRect(0, 0, w, h); for (let i = 0; i < 30; i++) glow(c, rnd() * w, rnd() * h, 8 + rnd() * 30, 8 + rnd() * 26, rnd() < .6 ? '0,0,0' : '230,210,190', .08); for (let i = 0; i < 16; i++) { const x = rnd() * w; c.strokeStyle = `rgba(0,0,0,${.08 + rnd() * .12})`; c.lineWidth = 1 + rnd() * 2; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h * (.3 + rnd() * .6)); c.stroke(); } });

// A leaning house front on side s from z0 to z1: plaster, two upstairs windows (sometimes lit), deep eaves.
function house(scene, make, rnd, s, z0, z1, tone, eaves) {
  const x = s < 0 ? LEFT : RIGHT, len = z1 - z0, g = new THREE.Group();
  g.position.set(x + s * 2, 0, -(z0 + len / 2)); g.rotation.z = s * .025 * Math.sin(z0);
  box(g, [0, 0, 0], [4, eaves, len - .04], new THREE.MeshStandardMaterial({ map: plasterTex(make, rnd, tone), roughness: .95 }));
  for (const u of [.25, .7]) {
    const lit = rnd() < .25, z = (u - .5) * len, y = eaves * .58;
    box(g, [-s * 2.01, y, z], [.02, eaves * .22, len * .22], lit ? new THREE.MeshBasicMaterial({ color: 0xc8884a }) : mat(0x10141c, { roughness: .2 }), { cast: false });
    box(g, [-s * 2.03, y - .04, z], [.04, .05, len * .26], mat(0x2a2420));
    if (lit) { const l = new THREE.PointLight(0xffb070, 1.2, 5, 1.6); l.position.set(-s * 2.6, y + .4, z); g.add(l); }
  }
  box(g, [-s * 2.3, eaves, 0], [.8, .12, len + .2], mat(0x16120f, { roughness: 1 }), { rot: [0, 0, s * .3] });
  g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  scene.add(g);
  return [x - s * .7, eaves - .05, z0 + len / 2];
}

// Shelves of books seen through a pane: rows of spines in many colours, some leaning, warm-lit.
const booksTex = (make, rnd) => painted(make, 256, 256, (c, w, h) => {
  c.fillStyle = '#3a2214'; c.fillRect(0, 0, w, h);
  for (let row = 0; row < 5; row++) {
    const base = (row + .95) / 5 * h;
    for (let x = 0; x < w;) { const bw = 3 + rnd() * 8, bh = 26 + rnd() * 14, col = [[140, 50, 40], [40, 70, 110], [180, 150, 90], [60, 90, 60], [200, 190, 170], [110, 70, 40], [90, 40, 70]][Math.floor(rnd() * 7)]; c.fillStyle = `rgb(${col.map(v => Math.round(v * (.8 + rnd() * .4))).join(',')})`; c.save(); c.translate(x, base); if (rnd() < .1) c.rotate(.25); c.fillRect(0, -bh, bw, bh); c.restore(); x += bw + 1; }
    c.fillStyle = '#2a1a10'; c.fillRect(0, base, w, 4);
  }
  const g = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * .7); g.addColorStop(0, 'rgba(255,200,120,.35)'); g.addColorStop(1, 'rgba(255,200,120,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
});

// The bookshop's ground floor: a dark green front, its name board, the bay bowing out on three faces of
// small panes, a stall riser and a little roof over each face, the door with its lit glass.
function shop(scene, make, rnd) {
  const { z0, z1 } = SHOP, x = RIGHT, green = mat(0x2a3a34, { roughness: .7 }), bars = mat(0x1e2a26, { roughness: .6 });
  box(scene, [x + .05, 0, (z0 + z1) / 2], [.1, 3, z1 - z0], green);
  box(scene, [x - .02, 2.55, (z0 + z1) / 2], [.04, .45, z1 - z0 - .4], new THREE.MeshStandardMaterial({ map: painted(make, 256, 32, (c, w, h) => { c.fillStyle = '#1e2a24'; c.fillRect(0, 0, w, h); c.fillStyle = '#d8b870'; c.font = 'italic 20px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Second-hand Books', w / 2, h / 2); }), roughness: .6 }));
  const out = .55, b0 = z0 + .5, b1 = b0 + .5, b2 = b1 + 2, b3 = b2 + .5, yb = .55, yt = 2.35;
  const lights = [];
  for (const [[xa, za], [xb, zb]] of [[[x, b0], [x - out, b1]], [[x - out, b1], [x - out, b2]], [[x - out, b2], [x, b3]]]) {
    const len = Math.hypot(xb - xa, zb - za), mid = [(xa + xb) / 2, (za + zb) / 2];
    const g = new THREE.Group(); g.position.set(mid[0], 0, -mid[1]); g.rotation.y = Math.atan2(zb - za, xb - xa) + Math.PI; scene.add(g);   // along a→b, facing the lane
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(len, yt - yb), new THREE.MeshBasicMaterial({ map: booksTex(make, rnd), color: 0xe0c8a8, side: THREE.DoubleSide })); pane.position.y = (yt + yb) / 2; g.add(pane);
    for (let i = 0; i <= 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.03, yt - yb, .04), bars); b.position.set((i / 4 - .5) * len, (yt + yb) / 2, 0); g.add(b); }
    for (let j = 0; j <= 5; j++) { const b = new THREE.Mesh(new THREE.BoxGeometry(len, .03, .04), bars); b.position.set(0, yb + j / 5 * (yt - yb), 0); g.add(b); }
    const riser = new THREE.Mesh(new THREE.BoxGeometry(len, yb, .08), mat(0x24322c, { roughness: .7 })); riser.position.y = yb / 2; g.add(riser);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(len + .1, .08, .35), mat(0x1a2420)); hood.position.set(0, yt + .1, .12); hood.rotation.x = .4; g.add(hood);
    g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    lights.push([mid[0] + .6, 1.4, mid[1]]);
  }
  box(scene, [x + .05, yt + .22, (b0 + b3) / 2], [out * 2 + .1, .06, b3 - b0], mat(0x1a2420), { cast: false });
  box(scene, [x - .01, 0, b3 + .75], [.04, 2.2, .9], mat(0x24302a, { roughness: .6 }));
  box(scene, [x - .03, 1.1, b3 + .75], [.02, 1, .62], new THREE.MeshBasicMaterial({ map: painted(make, 64, 96, (c, w, h) => { c.fillStyle = '#c8884a'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a2214'; c.font = 'bold 13px sans-serif'; c.textAlign = 'center'; c.fillText('CLOSED', w / 2, h / 2); }) }), { cast: false });
  cyl(scene, [x - .45, 2.75, z0 - .2], { r: .015, h: .9, seg: 6 }, mat(0x141414, { metalness: .5 }), { rot: [0, 0, Math.PI / 2] });
  for (const l of lights) stage.lamp(scene, l, { color: 0xffb870, intensity: 4, distance: 8, decay: 1.5 });
  return lights;
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(2011);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x1a1e28, .03);
  scene.add(new THREE.HemisphereLight(0x3a4258, 0x121216, 1.4));
  const cobbles = painted(make, 64, 64, (c, w, h) => { c.fillStyle = '#1c1c22'; c.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let x = (r % 2) * 4; x < w; x += 8) { const v = 40 + (rnd() - .5) * 26; c.fillStyle = `rgb(${v},${v},${v + 4})`; c.beginPath(); c.ellipse(x + 4, r * 8 + 4, 3.5, 3, 0, 0, TAU); c.fill(); } });
  cobbles.wrapS = cobbles.wrapT = THREE.RepeatWrapping; cobbles.repeat.set(7, 60);
  box(scene, [(LEFT + RIGHT) / 2, -.05, FAR / 2], [RIGHT - LEFT + 1, .05, FAR + 2], new THREE.MeshStandardMaterial({ map: cobbles, roughness: .42, metalness: .1 }));
  const eaves = [];
  for (let z = FAR; z > 1.5;) {
    const len = 3 + rnd() * 3;
    for (const s of [-1, 1]) if (!(s > 0 && z - len < 9.1 && z > 4.1)) eaves.push(house(scene, make, rnd, s, z - len < 1.5 ? -3 : z - len, z, [[120, 106, 92], [96, 100, 104], [128, 114, 96], [104, 92, 84]][Math.floor(rnd() * 4)].map(c => Math.round(c * .7)), 5 + rnd() * 1.5));
    z -= len + .05;
  }
  const upper = new THREE.Group(); upper.position.set(RIGHT + 2, 3, -(SHOP.z0 + SHOP.z1) / 2); box(upper, [0, 0, 0], [4, 3.2, SHOP.z1 - SHOP.z0 + .4], new THREE.MeshStandardMaterial({ map: plasterTex(make, rnd, [63, 67, 64]), roughness: .95 })); scene.add(upper);
  const panes = shop(scene, make, rnd);
  const cam = stage.camera(VIEW);
  const P = p => stage.toScreen(cam, p);
  const lane = stage.render(make, scene, cam, { exposure: 1.25 });
  stage.dispose(scene);
  const plate = make(W, H), ctx = plate.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, 500); sky.addColorStop(0, '#0c1018'); sky.addColorStop(1, '#232838');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(lane, 0, 0);
  // reflections on the cobbles under the shop
  const refl = make(W, H), rc = refl.getContext('2d');
  const top = P([0, 0, FAR])[1];
  for (const p of panes.map(P)) for (let i = 0; i < 18; i++) glow(rc, p[0] - 40 - i * 6, p[1] + 200 + i * 22, 50, 18, '255,190,110', .15 * (1 - i / 18));
  const rain = paint.particles(rnd, 340, { kind: 'rain', near: .2, slant: .06, speed: 1 });
  const drips = eaves.slice(-6).map(e => ({ at: P(e), lag: rnd(), turns: 3 + Math.floor(rnd() * 3) }));
  const sign = [P([RIGHT - .75, 2.7, SHOP.z0 - .2]), P([RIGHT - .25, 2.7, SHOP.z0 - .2])];

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    target.save(); target.beginPath(); target.rect(0, top, W, H - top); target.clip(); target.globalCompositeOperation = 'lighter';
    paint.ripple(target, refl, top, phase, { bands: 3, amp: .8, speed: 3 });
    target.restore();
    // the sign swinging a little on its chains
    const sw = Math.sin(TAU * phase * 2) * .06, [a, b] = sign, w = b[0] - a[0];
    target.save(); target.translate((a[0] + b[0]) / 2, a[1]); target.rotate(sw);
    target.strokeStyle = '#141414'; target.lineWidth = 2; target.beginPath(); target.moveTo(-w * .4, 0); target.lineTo(-w * .4, 20); target.moveTo(w * .4, 0); target.lineTo(w * .4, 20); target.stroke();
    fill(target, [[-w * .5, 20], [w * .5, 20], [w * .5, 20 + w * .7], [-w * .5, 20 + w * .7]], '#2a3a34');
    target.fillStyle = '#d8b870'; target.font = `italic ${Math.round(w * .16)}px serif`; target.textAlign = 'center'; target.textBaseline = 'middle';
    target.fillText('Books', 0, 20 + w * .25); target.fillText('& Paper', 0, 20 + w * .47);
    target.restore();
    for (const d of drips) { const t = (phase * d.turns + d.lag) % 1, y = d.at[1] + t * t * 600; target.fillStyle = `rgba(200,210,230,${.7 * (1 - t)})`; target.fillRect(d.at[0], y, 2, 8); }
    rain.draw(target, phase, '190,198,220');
  };
}

module.exports = {
  title: '비에 잠긴 골목의 책방',
  slug: 'bookshop-after-the-rain',
  sound: 'rain-street',
  createScene,
};

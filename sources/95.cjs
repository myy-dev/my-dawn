'use strict';

// 95 · 소나기 뒤 쟁기 옆 웅덩이
// The edge of a ploughed field just after a shower, at first light. An old horse-drawn plough has been
// left where it stopped: an iron beam curving down to the share, the twisted moldboard that turns the
// sod, a small gauge wheel, two worn wooden handles. Rust runs down it. Beside it a puddle lies in the
// furrows and holds the sky, which is breaking open in pale gold behind slate cloud. The last drops are
// still falling; a farmhouse and a shed stand along the far hedge.
// The plough is 3D: the beam, the twisted moldboard, the share, the gauge wheel and the handles, rusted and
// lit from the bright horizon behind it, its shadow on the mud. The sky, the ploughed field, the puddle and
// its rings and the last drops are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow, pathOf, shade, camera, wobble, v3 } = paint;
const { add, mul } = v3;
const { THREE, mat, painted } = stage;

const VIEW = { x: 0, y: 1.3, z: 0, yaw: -.06, pitch: -.05, focal: 1150, cx: 960, cy: 560 };
const cam = camera(VIEW);
const V3 = ([x, y, z]) => new THREE.Vector3(x, y, -z);
const P = p => { const s = cam.project(p); return [s[0], s[1]]; };
const HORIZON = cam.project([0, 1.3, 1e6])[1];
const furrow = (x, z) => .09 * Math.sin(x * 9.5 + z * .25) * Math.min(1, z / 3);

function fill(ctx, points, style) { pathOf(ctx, points); ctx.fillStyle = style; ctx.fill(); }
function vertical(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([t, c]) => g.addColorStop(t, c));
  return g;
}

function sky(ctx, rnd) {
  ctx.fillStyle = vertical(ctx, 0, HORIZON + 10, [[0, '#2a3446'], [.5, '#55606e'], [.85, '#c4a884'], [1, '#e4c89c']]);
  ctx.fillRect(0, 0, W, HORIZON + 10);
  // slate cloud breaking up: heavy masses above, torn edges lit gold from below near the horizon
  for (let i = 0; i < 50; i++) {
    const y = 40 + rnd() ** 1.3 * (HORIZON - 120), x = rnd() * W, w = 200 + rnd() * 400, h = 20 + rnd() * 50, low = y / HORIZON;
    glow(ctx, x, y, w, h, low > .6 ? '120,100,96' : '46,54,70', .35);
    if (low > .45) glow(ctx, x, y + h * .5, w * .8, h * .25, '240,200,150', .25 * low);
  }
}

function farmEdge(ctx) {
  paint.ridgeline(ctx, HORIZON + 4, 26, [40, 46, 40], 141, [[200, 1], [40, .7], [9, .5], [3, .3]], HORIZON + 40);
  const h = P([-26, 0, 90]), s = P([-14, 0, 96]);
  fill(ctx, [[h[0] - 40, h[1]], [h[0] + 30, h[1]], [h[0] + 30, h[1] - 28], [h[0] - 5, h[1] - 48], [h[0] - 40, h[1] - 28]], '#2a2c2c');
  fill(ctx, [[h[0] + 12, h[1] - 40], [h[0] + 18, h[1] - 40], [h[0] + 18, h[1] - 54], [h[0] + 12, h[1] - 54]], '#2a2c2c');
  glow(ctx, h[0] - 18, h[1] - 14, 12, 9, '255,190,120', .7);
  fill(ctx, [[s[0] - 20, s[1]], [s[0] + 24, s[1]], [s[0] + 24, s[1] - 18], [s[0] - 20, s[1] - 24]], '#34342e');
}

// Ploughed earth: ridges and troughs running away from us, wet and shining in the troughs.
function field(ctx, rnd) {
  ctx.fillStyle = vertical(ctx, HORIZON, H, [[0, '#4a3e34'], [.4, '#3a2e26'], [1, '#1e1814']]);
  ctx.fillRect(0, HORIZON + 4, W, H);
  for (let r = -22; r <= 22; r++) {
    const x = r * .66, top = [], low = [];
    for (let i = 0; i <= 30; i++) {
      const z = 1.2 + (i / 30) ** 1.6 * 90;
      top.push(P([x + .02 * Math.sin(z * .3), .12, z])); low.push(P([x + .33, -.02, z]));
    }
    // the lit face of each ridge toward the bright sky, the shaded face behind it
    fill(ctx, top.concat(low.slice().reverse()), 'rgba(110,90,72,.35)');
    ctx.strokeStyle = 'rgba(20,14,10,.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); low.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.stroke();
    ctx.strokeStyle = 'rgba(220,190,150,.12)'; ctx.lineWidth = 1; ctx.beginPath(); top.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.stroke();
  }
  // clods and stones in the near furrows
  for (let i = 0; i < 1400; i++) {
    const z = 1 + rnd() ** 2 * 14, x = (rnd() - .5) * z * 2.6, s = cam.project([x, .08, z]); if (s[2] <= 0) continue;
    const k = cam.focal / s[2], r = (.02 + rnd() * .05) * k;
    ctx.fillStyle = shade([70, 56, 44], (rnd() - .5) * 30, .8); ctx.beginPath(); ctx.ellipse(s[0], s[1], r, r * .6, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(230,200,160,.18)'; ctx.beginPath(); ctx.ellipse(s[0] - r * .2, s[1] - r * .3, r * .5, r * .2, 0, 0, TAU); ctx.fill();
  }
}

// The puddle: an irregular sheet of water across several furrows, reflecting the sky flipped about its edge.
function puddle(ctx, rnd) {
  const centre = [1.9, 0, 6.4], pts = [];
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, r = .8 + .3 * Math.sin(a * 3 + 1) + rnd() * .12; pts.push(P(add(centre, [Math.cos(a) * r * 1.3, 0, Math.sin(a) * r * 2.2]))); }
  const shape = wobble(pts, 2, 951, 6);
  // still water gives back the sky upside down: the bright gold of the horizon at its far edge, the
  // slate cloud overhead at its near edge, with a torn cloud edge lying across it
  const ys = shape.map(p => p[1]), top = Math.min(...ys), bottom = Math.max(...ys);
  fill(ctx, shape, vertical(ctx, top, bottom, [[0, '#8a765c'], [.35, '#4a4448'], [1, '#1e222e']]));
  ctx.save(); pathOf(ctx, shape); ctx.clip();
  for (let i = 0; i < 6; i++) glow(ctx, lerp(Math.min(...shape.map(p => p[0])), Math.max(...shape.map(p => p[0])), rnd()), lerp(top, bottom, .2 + rnd() * .5), 80 + rnd() * 120, 6 + rnd() * 8, '70,72,84', .5);
  ctx.restore();
  ctx.strokeStyle = 'rgba(30,22,18,.8)'; ctx.lineWidth = 2; pathOf(ctx, shape); ctx.stroke();
  return { shape, centre };
}

// The plough, in metres: the curving iron beam, the twisted moldboard, the share with its worn bright edge,
// the spoked gauge wheel half sunk in the mud, and the two worn wooden handles with their rung.
function plough(scene, make, rnd) {
  const O = [-.7, 0, 3.1], A = v3.unit([.85, 0, .5]), S = v3.unit([-.5, 0, .85]);
  const at = (a, s, y) => V3(add(O, mul(A, a), mul(S, s), [0, y, 0]));
  const rustTex = painted(make, 128, 128, (c, w, h) => { c.fillStyle = '#5a3422'; c.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { c.fillStyle = shade(rnd() < .5 ? [120, 64, 36] : [44, 30, 24], (rnd() - .5) * 30, .6); c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 4, 1 + rnd() * 6); } });
  rustTex.wrapS = rustTex.wrapT = THREE.RepeatWrapping;
  const rust = new THREE.MeshStandardMaterial({ map: rustTex, roughness: .8, metalness: .3 });
  const add3 = m => { m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  const beam = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return at(lerp(1.9, -.2, t), 0, .55 + .25 * Math.sin(t * Math.PI) - t * .35); }));
  add3(new THREE.Mesh(new THREE.TubeGeometry(beam, 32, .045, 8), rust));
  // the moldboard: a grid whose rows turn from upright to laid over as it runs back
  const mg = new THREE.PlaneGeometry(1, 1, 12, 8), mp = mg.attributes.position, muv = mg.attributes.uv;
  for (let i = 0; i < mp.count; i++) { const u = muv.getX(i), v = muv.getY(i), twist = u * 1.1; mp.setXYZ(i, ...at(-.35 + u * .9, -.05 - Math.sin(twist) * v * .45, .05 + Math.cos(twist) * v * .42).toArray()); }
  mg.computeVertexNormals();
  add3(new THREE.Mesh(mg, new THREE.MeshStandardMaterial({ map: rustTex, roughness: .6, metalness: .2, emissive: 0x2a160c, side: THREE.DoubleSide })));
  // the share's polished edge where the soil wore off the rust
  add3(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(at(-.4, -.02, .04), at(.5, -.2, .03)), 1, .022, 6), mat(0xb8b8c0, { roughness: .25, metalness: .9 })));
  // the gauge wheel at the front: rim and spokes, its lower part sunk below the mud
  const hub = at(1.7, .25, .28), wheel = new THREE.Group(); wheel.position.copy(hub);
  wheel.lookAt(hub.clone().add(V3(S)));
  wheel.add(new THREE.Mesh(new THREE.TorusGeometry(.28, .022, 6, 32), rust));
  for (let i = 0; i < 6; i++) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(.01, .01, .56, 5), rust); sp.rotation.z = i / 6 * Math.PI; wheel.add(sp); }
  wheel.traverse(m => { m.castShadow = true; }); scene.add(wheel);
  add3(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(at(1.7, 0, .5), hub), 1, .02, 5), rust));
  // the handles: worn ash poles rising back toward us, grey where hands polished them, and their rung
  const ash = painted(make, 16, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#9a8c74'); g.addColorStop(.3, '#5a4a3a'); g.addColorStop(1, '#4a3c30'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const wood = new THREE.MeshStandardMaterial({ map: ash, roughness: .7 });
  for (const s2 of [-.28, .3]) add3(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(at(-1.5, s2, 1.05), at(-.1, s2 * .4, .45)), 1, .035, 8), wood));
  add3(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(at(-1.1, -.21, .9), at(-1.1, .22, .9)), 1, .022, 6), wood));
  return at(.3, 0, 0);
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(95011);
  const plate = make(W, H), ctx = plate.getContext('2d');
  sky(ctx, rnd);
  farmEdge(ctx);
  field(ctx, rnd);
  const pd = puddle(ctx, rnd);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xa0a8b8, 0x5a4636, 2.4));
  const fill = new THREE.DirectionalLight(0x9aa4b8, .9); fill.position.set(2, 8, 6); scene.add(fill);
  const dawn = new THREE.DirectionalLight(0xffd0a0, 2.2); dawn.position.set(-10, 6, -80); dawn.target.position.set(0, 0, -4);
  dawn.castShadow = true; dawn.shadow.mapSize.set(2048, 2048); dawn.shadow.radius = 3; Object.assign(dawn.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 200 });
  scene.add(dawn, dawn.target);
  const mud = new THREE.Mesh(new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: 0x140c08, opacity: .45 }));
  mud.position.z = -10; mud.receiveShadow = true; scene.add(mud);
  const stain = plough(scene, make, rnd);
  ctx.drawImage(stage.render(make, scene, stage.camera(VIEW), { exposure: 1.2, environment: [[0xe4c89c, [0, 4, 80], 3], [0x2a3446, [0, 40, 0], 1]] }), 0, 0);
  stage.dispose(scene);
  // rust run-off staining the mud under it
  glow(ctx, ...P([stain.x, stain.y, -stain.z]), 140, 26, '60,30,16', .3);
  paint.applyTexture(ctx, make, 9501, .4, 0, 0, W, H, true);
  paint.lighting(make, { skyline: HORIZON, ambient: [.78, .76, .8], lights: [paint.LIGHT.dawn(HORIZON, .25, 1100, 1200)] })(ctx);
  const drops = paint.particles(rnd, 90, { kind: 'rain', near: .3, slant: .05, speed: .8 });
  const c = cam.project(pd.centre), k = cam.focal / c[2];
  const rings = Array.from({ length: 14 }, () => ({ x: c[0] + (rnd() - .5) * 2.4 * k, y: c[1] + (rnd() - .5) * .8 * k * .5, offset: rnd(), turns: 1 + Math.floor(rnd() * 3) }));

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    target.save(); pathOf(target, pd.shape); target.clip();
    for (const r of rings) {
      const age = (phase * r.turns + r.offset) % 1;
      target.strokeStyle = `rgba(240,220,190,${.45 * (1 - age)})`; target.lineWidth = 1.2;
      target.beginPath(); target.ellipse(r.x, r.y, 3 + age * 40, 1 + age * 9, 0, 0, TAU); target.stroke();
    }
    target.restore();
    drops.draw(target, phase, '200,196,190');
  };
}

module.exports = {
  title: '소나기 뒤 쟁기 옆 웅덩이',
  slug: 'puddle-by-a-plow-after-rain',
  sound: 'rain-street',
  createScene,
};

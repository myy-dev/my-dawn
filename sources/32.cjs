'use strict';

// 32 · 돌다리 밑으로 흐르는 밤 운하
// An old city canal after midnight, seen from water level. Tall houses of stone and stucco rise straight
// from the water on both sides, their foundations dark and weedy, a few windows lit high up. A humpbacked
// stone bridge crosses ahead, its arch and keystone picked out by two iron lamps at either end. Moored
// boats under tarpaulins line one bank. The water carries every light in long trembling columns, and the
// arch's reflection completes a full circle with the bridge.
// The houses (each its own height, colour and rows of windows, a weedy foundation), the humpbacked bridge
// (arch, voussoirs, parapet), its two iron lamps and the boats under tarpaulins are 3D, lit by the lamps; the
// reflection is the same scene upside down, so the arch closes its circle. The sky and the trembling columns
// of light on the water are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, glow, shade, camera } = paint;
const { THREE, box, cyl, mat, painted } = stage;

const VIEW = { x: 0, y: 1.3, z: 0, yaw: 0, pitch: .04, focal: 1100, cx: 960, cy: 600 };
const cam = camera(VIEW);
const HORIZON = cam.project([0, 1.3, 1e6])[1];
const BRIDGE = 34, HALF = 7, RISE = 4.2, DECK = 5.4;
const lin = rgb => new THREE.Color().setRGB(...rgb.map(v => (v / 255) ** 2.2));

function vertical(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([t, c]) => g.addColorStop(t, c));
  return g;
}

// The houses along one side: a run of facades, each its own height, colour and window rhythm.
function facades(scene, plaster, rnd, side, lit) {
  const glass = mat(0x0c1018, { roughness: .2, metalness: .3 }), warm = new THREE.MeshBasicMaterial({ color: 0xf0c088 });
  const weed = mat(0x1a221a, { roughness: 1 });
  let z = 3;
  while (z < 90) {
    const w = 5 + rnd() * 5, h = 9 + rnd() * 8, x = side * HALF, tone = [[150, 130, 110], [120, 110, 100], [160, 140, 120], [110, 100, 96], [140, 120, 100]][Math.floor(rnd() * 5)];
    const wall = new THREE.MeshStandardMaterial({ map: plaster, color: lin(tone.map(c => c * .7)).offsetHSL(0, 0, (rnd() - .5) * .03), roughness: .9 });
    box(scene, [x + side * 3, 0, z + w / 2], [6, h, w - .02], wall);
    box(scene, [x + side * 2.9, 0, z + w / 2], [6, 1.4, w], weed);
    box(scene, [x + side * 2.85, h - .1, z + w / 2], [6.3, .3, w + .1], mat(lin(tone.map(c => c * .45))));
    const cols = Math.max(2, Math.round(w / 1.6)), rows = Math.floor((h - 2) / 2.6);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const u = (c + .5) / cols, y = 2.2 + r * 2.6 + .75, on = rnd() < .14;
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(w / cols * .4, 1.5), on ? warm : glass);
      pane.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; pane.position.set(x - side * .03, y, -(z + u * w)); scene.add(pane);
      box(scene, [x - side * .06, y - .85, z + u * w], [.14, .1, w / cols * .5], mat(lin(tone.map(c => c * .5))), { cast: false });
      if (on) lit.push(new THREE.Vector3(x, y, -(z + u * w)));
    }
    z += w;
  }
}

// The bridge: a humpbacked span with a round arch, a ring of voussoirs proud of its face and a parapet.
function bridge(scene, stone, rnd) {
  const span = HALF * .85, shape = new THREE.Shape([[-HALF - 3, 0], [-span, 0], ...Array.from({ length: 31 }, (_, i) => { const a = Math.PI * (1 - (i + 1) / 32); return [Math.cos(a) * span, Math.sin(a) * RISE]; }), [span, 0], [HALF + 3, 0], [HALF + 3, DECK - .3], [0, DECK + .2], [-HALF - 3, DECK - .3]].map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: 3.4, bevelEnabled: false }); g.translate(0, 0, -BRIDGE - 3.4);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: stone, roughness: .9 })); m.castShadow = m.receiveShadow = true; scene.add(m);
  const ring = (r0, r1, a0, a1) => new THREE.Shape([...Array.from({ length: 5 }, (_, i) => { const a = a0 + (a1 - a0) * i / 4; return new THREE.Vector2(Math.cos(a) * span * r0, Math.sin(a) * RISE * r0); }), ...Array.from({ length: 5 }, (_, i) => { const a = a1 - (a1 - a0) * i / 4; return new THREE.Vector2(Math.cos(a) * span * r1, Math.sin(a) * RISE * r1 + (r1 - 1) * 1.4); })]);
  for (let i = 0; i < 23; i++) {
    const a0 = Math.PI * i / 23, a1 = Math.PI * (i + 1) / 23 - .012, key = i === 11;
    const vg = new THREE.ExtrudeGeometry(ring(1, key ? 1.24 : 1.17, a0, a1), { depth: .14, bevelEnabled: false }); vg.translate(0, 0, -BRIDGE + .1);
    const v = new THREE.Mesh(vg, mat(lin([150, 140, 126]).offsetHSL(0, 0, (rnd() - .5) * .04 + (key ? .03 : 0)), { roughness: .85 }));
    v.castShadow = v.receiveShadow = true; scene.add(v);
  }
  // the parapet along the crown, stepped down to the ends, with a coping
  const top = new THREE.Shape([[-HALF - 3, DECK - .3], [0, DECK + .2], [HALF + 3, DECK - .3], [HALF + 3, DECK + .6], [0, DECK + 1.1], [-HALF - 3, DECK + .6]].map(([x, y]) => new THREE.Vector2(x, y)));
  const pg = new THREE.ExtrudeGeometry(top, { depth: .5, bevelEnabled: false }); pg.translate(0, 0, -BRIDGE + .05);
  const par = new THREE.Mesh(pg, mat(0x4a4640, { roughness: .9 })); par.castShadow = par.receiveShadow = true; scene.add(par);
  const iron = mat(0x121214, { roughness: .5, metalness: .4 }), out = [];
  for (const sx of [-1, 1]) {
    const x = sx * (HALF - .7), y = DECK + .6 - .06 - .5 * (HALF - .7) / (HALF + 3);
    cyl(scene, [x, y, BRIDGE - .2], { r: .07, rTop: .05, h: 1.7, seg: 8 }, iron);
    box(scene, [x, y + 1.7, BRIDGE - .2], [.42, .55, .42], new THREE.MeshBasicMaterial({ color: 0xffd898 }), { cast: false });
    box(scene, [x, y + 2.25, BRIDGE - .2], [.56, .1, .56], iron);
    const p = new THREE.Vector3(x, y + 1.98, -(BRIDGE - .2)), l = stage.lamp(scene, p.clone().add(new THREE.Vector3(-Math.sign(p.x) * 1.2, -1.2, 2.2)), { color: 0xffc078, intensity: 60, distance: 40, decay: 1.5 });
    l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -.002;
    out.push(p);
  }
  return out;
}

function boats(scene) {
  for (let i = 0; i < 4; i++) {
    const z = 8 + i * 6.5, x = -HALF + 1.2;
    box(scene, [x, 0, z + 2.5], [1.8, .5, 5], mat(lin([[58, 74, 90], [90, 58, 48], [42, 58, 48], [74, 74, 80]][i]), { roughness: .7 }));
    const tarp = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, 4.6, 16, 1, false, 0, Math.PI), mat(lin([[74, 106, 122], [122, 74, 58], [58, 90, 68], [90, 90, 100]][i]), { roughness: 1 }));
    tarp.rotation.set(Math.PI / 2, 0, Math.PI / 2); tarp.scale.set(1, 1, .45); tarp.position.set(x, .5, -(z + 2.5)); tarp.castShadow = tarp.receiveShadow = true; scene.add(tarp);
  }
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(32011);
  const plate = make(W, H), ctx = plate.getContext('2d');
  ctx.fillStyle = vertical(ctx, 0, HORIZON, [[0, '#06080e'], [1, '#141a26']]);
  ctx.fillRect(0, 0, W, HORIZON + 2);
  ctx.fillStyle = vertical(ctx, HORIZON, H, [[0, '#0e1218'], [1, '#04060a']]);
  ctx.fillRect(0, HORIZON, W, H - HORIZON);

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0x6a7aa0, 0x181a1e, 4.5));
  const plaster = painted(make, 256, 256, (c, w, h) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(${rnd() < .5 ? '60,56,50' : '255,250,240'},${.05 + rnd() * .08})`; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 4 + rnd() * 18, 3 + rnd() * 12, rnd() * 3, 0, TAU); c.fill(); }
    for (let i = 0; i < 30; i++) { c.fillStyle = 'rgba(40,40,36,.12)'; c.fillRect(rnd() * w, h * .5 + rnd() * h * .5, 2 + rnd() * 4, h); }
  });
  plaster.wrapS = plaster.wrapT = THREE.RepeatWrapping;
  const stone = painted(make, 256, 128, (c, w, h) => {
    c.fillStyle = '#3a3630'; c.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++) for (let x = -rnd() * 30; x < w; ) { const l = 24 + rnd() * 30; c.fillStyle = shade([150, 142, 128], (rnd() - .5) * 26); c.fillRect(x + 1, r * 16 + 1, l - 2, 14); x += l; }
  });
  stone.wrapS = stone.wrapT = THREE.RepeatWrapping; stone.repeat.set(.12, .2);
  const lit = [];
  for (const side of [-1, 1]) facades(scene, plaster, paint.seeded(3200 + side), side, lit);
  const lamps = bridge(scene, stone, paint.seeded(3203));
  for (const p of lit.filter((_, i) => i % 2 === 0).slice(0, 8)) stage.lamp(scene, p.clone().add(new THREE.Vector3(-Math.sign(p.x) * .8, 0, 0)), { color: 0xffb870, intensity: 3, distance: 7 });
  boats(scene);
  const view = stage.camera(VIEW);
  const built = stage.render(make, scene, view, { exposure: 1.3 });
  scene.scale.y = -1;
  const mirrored = stage.render(make, scene, view, { exposure: 1.1 });
  stage.dispose(scene);
  ctx.drawImage(built, 0, 0);
  const below = make(W, H); below.getContext('2d').drawImage(built, 0, HORIZON, W, H - HORIZON, 0, HORIZON, W, H - HORIZON);
  const refl = make(W, H), rc = refl.getContext('2d');
  rc.drawImage(mirrored, 0, 0);
  rc.globalCompositeOperation = 'source-atop'; rc.fillStyle = 'rgba(4,8,14,.4)'; rc.fillRect(0, 0, W, H);
  paint.applyTexture(ctx, make, 3201, .32, 0, 0, W, H, true);
  const lampAt = lamps.map(p => stage.toScreen(view, p));
  const lights = lit.map(p => stage.toScreen(view, p)).concat(lampAt);

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    paint.ripple(target, refl, HORIZON, phase, { amp: .9, bands: 3 });
    target.drawImage(below, 0, 0);                                          // what stands in the water stands in front of its reflection
    // every light trembles on the water as a broken column
    for (const l of lights) {
      const y0 = 2 * HORIZON - l[1];
      for (let i = 0; i < 16; i++) {
        const y = y0 + (i - 4) * 6, x = l[0] + Math.sin(TAU * (phase * 3 + i * .5 + l[0] * .01)) * (2 + i * .6);
        if (y < HORIZON || y > H) continue;
        target.fillStyle = `rgba(255,200,130,${.32 * (1 - Math.abs(i - 4) / 12)})`; target.fillRect(x - 5, y, 10, 2);
      }
    }
    for (const l of lampAt) glow(target, l[0], l[1], 60, 60, '255,210,150', .55);
  };
}

module.exports = {
  title: '돌다리 밑으로 흐르는 밤 운하',
  slug: 'old-stone-canal-after-midnight',
  sound: 'lake',
  createScene,
};

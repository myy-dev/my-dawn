'use strict';

// 55 · 불 하나 켜진 숲속 정자
// A small hexagonal pavilion of the old style at the edge of a pond in the woods, before dawn. Six round
// red-brown pillars on stone footings hold a deep tiled roof whose eaves sweep up at the corners; a railing
// runs between the pillars and a single paper lantern hangs from the beam, lit. The pond in front holds its
// reflection, broken by slow ripples; the woods behind are dark masses against a sky just starting to pale.
// The pavilion is 3D: the stone base, pillars and footings, railings, beams, and the six-sided roof with
// its eaves swept up at the corners, lit by the lantern. Its reflection is the same scene rendered upside
// down. The woods, the ripples, the swaying lantern and its light on the water are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow } = paint;
const { THREE, cyl, mat } = stage;

const VIEW = { x: 0, y: 1.4, z: 0, yaw: .02, pitch: .03, focal: 1150, cx: 960, cy: 560 };
const C = [1.2, .5, 16], R = 2.6, PILLAR = 2.6;                          // the pavilion's centre at floor level

const corner = (i, y, out = 0) => { const a = i / 6 * TAU + .25; return [C[0] + Math.cos(a) * R * (1 + out), C[1] + y, C[2] + Math.sin(a) * R * (1 + out)]; };
const V = ([x, y, z]) => new THREE.Vector3(x, y, -z);

function woods(ctx, rnd, horizon) {
  const g = ctx.createLinearGradient(0, 0, 0, horizon + 40); [[0, '#0a1018'], [.7, '#1a2430'], [1, '#2a3440']].forEach(([t, c]) => g.addColorStop(t, c));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, horizon + 40);
  paint.starfield(ctx, rnd, 120, 360);
  for (let i = 0; i < 70; i++) {
    const x = rnd() * W, base = horizon + 30 + rnd() * 30, h = 260 + rnd() * 300, w = 60 + rnd() * 90;
    ctx.strokeStyle = '#0c1210'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x, base); ctx.lineTo(x + (rnd() - .5) * 20, base - h); ctx.stroke();
    for (let c = 0; c < 8; c++) glow(ctx, x + (rnd() - .5) * w, base - h * (.4 + rnd() * .6), w * (.4 + rnd() * .4), w * (.25 + rnd() * .3), rnd() < .2 ? '40,22,24' : '14,22,20', .9);
  }
  glow(ctx, W / 2, horizon + 30, 1200, 50, '60,70,84', .5);
}

function pavilion(scene) {
  const g = new THREE.Group(); scene.add(g);
  const add = m => { m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const stone = mat(0x3a3834, { roughness: .9 }), red = mat(0x7a3a26, { roughness: .6 }), dark = mat(0x3a1c14, { roughness: .7 });
  const base = add(new THREE.Mesh(new THREE.CylinderGeometry(R * 1.12, R * 1.14, .5, 6), stone)); base.rotation.y = -.25; base.position.copy(V([C[0], C[1] - .25, C[2]]));
  for (let i = 0; i < 6; i++) {
    const [x, , z] = corner(i, 0);
    cyl(g, [x, C[1], z], { r: .18, rTop: .15, h: .14, seg: 12 }, mat(0x5a5850, { roughness: .9 }));
    cyl(g, [x, C[1] + .14, z], { r: .12, rTop: .11, h: PILLAR - .14, seg: 16 }, red);
    const a = V(corner(i, PILLAR)), b = V(corner(i + 1, PILLAR));
    add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, .09, 6), dark));
  }
  for (const [i, j] of [[0, 1], [1, 2], [5, 0]]) for (const h of [.5, .8]) add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(V(corner(i, h)), V(corner(j, h))), 1, .025, 5), mat(0x4a2418)));
  // the roof: six faces from an eave swept up at the corners to the finial, rafter ends under the eave
  const apex = [C[0], C[1] + PILLAR + 2.1, C[2]];
  const eave = (i, t) => { const a = corner(i, PILLAR + .25, .42), b = corner(i + 1, PILLAR + .25, .42), lift = .7 * (Math.abs(t - .5) * 2) ** 5; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t) + lift, lerp(a[2], b[2], t)]; };
  const tiles = mat(0x30323a, { roughness: .8, side: THREE.DoubleSide });
  for (let i = 0; i < 6; i++) {
    const geo = new THREE.PlaneGeometry(1, 1, 12, 8), pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let k = 0; k < pos.count; k++) {
      const t = uv.getX(k), v = uv.getY(k), e = eave(i, t), sag = .25 * Math.sin(Math.PI * v) * (1 - Math.abs(t - .5));
      pos.setXYZ(k, lerp(e[0], apex[0], v), lerp(e[1], apex[1], v ** 1.15) - sag, -lerp(e[2], apex[2], v));
    }
    geo.computeVertexNormals();
    add(new THREE.Mesh(geo, tiles));
    add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, k) => V(eave(i, k / 12)))), 24, .07, 5), mat(0x1c1414)));
    const hip = new THREE.QuadraticBezierCurve3(V(eave(i, 0)), V([lerp(eave(i, 0)[0], apex[0], .5), lerp(eave(i, 0)[1], apex[1], .5) - .2, lerp(eave(i, 0)[2], apex[2], .5)]), V(apex));
    add(new THREE.Mesh(new THREE.TubeGeometry(hip, 16, .06, 6), mat(0x1a1a1e)));
    for (let k = 1; k < 12; k++) { const p = eave(i, k / 12); cyl(g, [p[0], p[1] - .14, p[2]], { r: .025, h: .1, seg: 5 }, mat(0x5a2a1e), { cast: false }); }
  }
  cyl(g, apex, { r: .04, h: .5, seg: 6 }, mat(0x2a2420));
  // the lantern's light, from under the beam
  const lamp = new THREE.PointLight(0xffb468, 6, 10, 1.6); lamp.position.copy(V([C[0], C[1] + PILLAR - .55, C[2]])); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); scene.add(lamp);
  return [C[0], C[1] + PILLAR - .55, C[2]];
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(55011);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0x4a5468, 0x101418, 1.2));
  const sky = new THREE.DirectionalLight(0x6a7a98, .5); sky.position.set(-4, 8, 20); scene.add(sky);
  const lantern3 = pavilion(scene);
  const cam = stage.camera(VIEW);
  const P = p => stage.toScreen(cam, p);
  const built = stage.render(make, scene, cam, { exposure: 1.3 });
  scene.scale.y = -1;                                                     // the same pavilion upside down: its reflection
  const reflection = stage.render(make, scene, cam, { exposure: 1.1 });
  stage.dispose(scene);
  const rc = reflection.getContext('2d'); rc.globalCompositeOperation = 'source-atop'; rc.fillStyle = 'rgba(6,10,16,.5)'; rc.fillRect(0, 0, W, H);
  const horizon = P([0, VIEW.y, 1e5])[1];
  const plate = make(W, H), ctx = plate.getContext('2d');
  woods(ctx, rnd, horizon);
  const pond = ctx.createLinearGradient(0, horizon, 0, H); pond.addColorStop(0, '#1a2228'); pond.addColorStop(1, '#06090c');
  ctx.fillStyle = pond; ctx.fillRect(0, horizon + 30, W, H);
  ctx.drawImage(built, 0, 0);
  for (let i = 0; i < 400; i++) { const x = rnd() * W, y = horizon + 26 + rnd() * 12, h = 6 + rnd() * 20; ctx.strokeStyle = 'rgba(20,30,24,.9)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rnd() - .5) * 6, y - h); ctx.stroke(); }
  const L = P(lantern3), hook = P([lantern3[0], lantern3[1] + .45, lantern3[2]]), Lm = P([lantern3[0], -lantern3[1], lantern3[2]]);
  const waterTop = horizon + 30;

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    for (let y = waterTop; y < H; y += 3) {
      const d = (y - waterTop) / (H - waterTop), off = Math.sin(TAU * (phase * 2 + y * .03)) * (1 + d * 7);
      target.drawImage(reflection, 0, y, W, 3, off, y, W, 3);
    }
    // the lantern's light on the water in broken bars
    for (let i = 0; i < 18; i++) {
      const y = Lm[1] - 60 + i * 9, x = Lm[0] + Math.sin(TAU * (phase * 3 + i * .4)) * (6 + i);
      target.fillStyle = `rgba(255,190,120,${.3 * (1 - i / 18)})`; target.fillRect(x - 14, y, 28, 2);
    }
    // the lantern: a paper globe on its cord, swaying
    const sw = .05 * Math.sin(TAU * phase * 2), lx = hook[0] + Math.sin(sw) * (L[1] - hook[1]), ly = hook[1] + Math.cos(sw) * (L[1] - hook[1]);
    target.strokeStyle = '#1a1210'; target.lineWidth = 1.5; target.beginPath(); target.moveTo(...hook); target.lineTo(lx, ly - 14); target.stroke();
    const g = target.createRadialGradient(lx, ly, 2, lx, ly, 18);
    g.addColorStop(0, '#fff0c0'); g.addColorStop(.7, '#ffb060'); g.addColorStop(1, '#c05a30');
    target.fillStyle = g; target.beginPath(); target.ellipse(lx, ly, 14, 18, sw, 0, TAU); target.fill();
    target.strokeStyle = 'rgba(120,50,20,.5)'; for (let r = -1; r <= 1; r++) { target.beginPath(); target.ellipse(lx, ly, 14 * Math.cos(r * .5), 18, sw, 0, TAU); target.stroke(); }
    const flicker = 1 + .08 * paint.loopNoise(phase, 2, 8);
    glow(target, lx, ly, 120, 110, '255,180,100', .35 * flicker);
  };
}

module.exports = {
  title: '불 하나 켜진 숲속 정자',
  slug: 'the-garden-pavilion-lamp',
  sound: 'forest',
  createScene,
};

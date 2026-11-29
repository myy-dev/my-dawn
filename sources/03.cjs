'use strict';

// 03 · 안개 낀 곶의 등대
// A rocky headland at night in sea fog, seen from the water's edge across a small cove. The land runs out
// from the left in stepped cliffs of dark fractured rock, each step a ledge with a lip of grass; at its tip
// stands a white lighthouse with a black gallery and a red-domed lantern, a keeper's cottage crouched
// beside it with one lit window. The lamp turns: its beam sweeps through the fog as a broad pale shaft,
// brightening as it swings toward us. Below, swells roll in and break white over the rocks at the foot.
// The headland is 3D, from near the water: the cliff (its profile extruded back into the land, faceted rock
// below a grassy top, rocks at its foot), the lighthouse and the cottage, lit by the lantern and the fog's
// glow. The camera sits so the old pixel layout maps to metres at the headland. The sea, the fog, the
// turning beam and the surf are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow, noise } = paint;
const { THREE, cyl, mat } = stage;

const D = 120, FOCAL = 1100, S = FOCAL / D, EYE = 3, SEA = 690;           // the headland's distance; px per metre there
const VIEW = { x: 0, y: EYE, z: 0, yaw: 0, pitch: 0, focal: FOCAL, cx: 960, cy: SEA };
const mx = px => (px - 960) / S, my = py => EYE + (SEA - py) / S;
const TOWER = { x: 1180, base: 340, h: 230, rb: 40, rt: 28 };
const topY = x => x < 1320 ? 330 + 20 * noise(x / 120, 1, 3) + (x < 300 ? -60 + x * .2 : 0) : 330 + (x - 1320) * 2.2;

// The cliff: its outline seen from the cove, extruded back into the land; rock face in front, grass on top.
function cliff(scene, rnd) {
  const pts = [new THREE.Vector2(mx(-60), 0)];
  for (let i = 0; i <= 80; i++) { const x = lerp(-60, 1460, i / 80); pts.push(new THREE.Vector2(mx(x), Math.max(.5, my(topY(x))))); }
  pts.push(new THREE.Vector2(mx(1460), 0));
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 80, bevelEnabled: false, steps: 1 });
  const land = new THREE.Mesh(geo, [mat(0x1c1e26, { roughness: 1, flatShading: true }), mat(0x2a3c2e, { roughness: 1 })]);
  land.position.z = -(D + 80); land.castShadow = land.receiveShadow = true; scene.add(land);
  // facets: slabs of fractured rock standing on the face, each tilted its own way
  const slabs = [];
  for (let i = 0; i < 520; i++) {
    const x = rnd() * 1460, yTop = topY(x) + 6, y = lerp(yTop, SEA, rnd()), w = 12 + rnd() * 22, h = 90 + rnd() * 180;
    if (y + h > SEA + 10 || x + w > 1460 - (1460 - 1320) * (y - 330) / 330) continue;
    slabs.push([mx(x + w / 2), my(y + h / 2), w / S, h / S, rnd()]);
  }
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat(0xffffff, { roughness: 1, flatShading: true }), slabs.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  slabs.forEach(([x, y, w, h, f], i) => { m.compose(p.set(x, y, -(D - .5 - f * 1.5)), q.setFromEuler(e.set((f - .5) * .4, (f - .5) * .9, (f - .5) * .1)), s.set(w, h, 1.5)); mesh.setMatrixAt(i, m); const v = .1 + .14 * f; mesh.setColorAt(i, c.setRGB(v, v * 1.05, v * 1.3)); });
  mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh);
  // grass lips on the ledges, and boulders at the foot
  for (let l = 0; l < 6; l++) { const y0 = 380 + l * 50 + rnd() * 20, x0 = rnd() * 400, x1 = x0 + 300 + rnd() * 600; cyl(scene, [mx(x0), my(y0), D - 1.6], { r: .5, h: (x1 - x0) / S, seg: 6 }, mat(0x46583c, { roughness: 1 }), { rot: [0, 0, -Math.PI / 2] }); }
  for (let i = 0; i < 26; i++) {
    const r = (14 + rnd() * 40) / S, rock = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), mat(new THREE.Color().setRGB(.1, .1, .13).offsetHSL(0, 0, (rnd() - .5) * .04), { roughness: .8, flatShading: true }));
    rock.scale.set(1.4, .6, 1); rock.position.set(mx(100 + rnd() * 1400), r * .3, -(D - 3 - rnd() * 4)); rock.rotation.y = rnd() * 3; rock.castShadow = rock.receiveShadow = true; scene.add(rock);
  }
}

// The lighthouse: a tapered white tower with small dark windows, the black gallery and its railing, the
// lantern room's lit glass and mullions, a red dome and the vent ball.
function lighthouse(scene) {
  const { x, base, h, rb, rt } = TOWER, X = mx(x), Y0 = my(base), H3 = h / S, R0 = rb / S, R1 = rt / S, z = D - 4;
  cyl(scene, [X, Y0, z], { r: R0, rTop: R1, h: H3, seg: 32 }, mat(0xe4e8e8, { roughness: .6 }));
  for (let w = 1; w < 4; w++) cyl(scene, [X, Y0 + H3 * w / 4 - 1, z - R0 * .92 + w * .15], { r: .5, h: 2, seg: 8 }, mat(0x1a1e22), { cast: false });
  cyl(scene, [X, Y0 + H3, z], { r: R1 + 1.6, h: .8, seg: 32 }, mat(0x16181c, { metalness: .5 }));
  for (let r = 0; r < 24; r++) { const a = r / 24 * TAU; cyl(scene, [X + Math.cos(a) * (R1 + 1.3), Y0 + H3 + .8, z + Math.sin(a) * (R1 + 1.3)], { r: .06, h: 2.2, seg: 4 }, mat(0x16181c), { cast: false }); }
  cyl(scene, [X, Y0 + H3 + 2.9, z], { r: R1 + 1.32, h: .1, seg: 32, open: true }, mat(0x16181c, { side: THREE.DoubleSide }), { cast: false });
  cyl(scene, [X, Y0 + H3 + .8, z], { r: R1 - .4, h: 50 / S, seg: 16 }, new THREE.MeshBasicMaterial({ color: 0xf0dca0 }), { cast: false });
  for (let m = 0; m < 8; m++) { const a = m / 8 * TAU; cyl(scene, [X + Math.cos(a) * (R1 - .35), Y0 + H3 + .8, z + Math.sin(a) * (R1 - .35)], { r: .08, h: 50 / S, seg: 4 }, mat(0x2a2420), { cast: false }); }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(R1, 24, 12, 0, TAU, 0, Math.PI / 2), mat(0x8a2a22, { roughness: .4, metalness: .3 })); dome.scale.y = .8;
  scene.add(stage.at(dome, X, Y0 + H3 + .8 + 50 / S, z));
  scene.add(stage.at(new THREE.Mesh(new THREE.SphereGeometry(.5, 10, 8), mat(0x16181c)), X, Y0 + H3 + .8 + 50 / S + R1 * .8 + .3, z));
  const lamp = new THREE.PointLight(0xffe8b0, 40, 60, 1.6); lamp.position.set(X, Y0 + H3 + 3.5, -(z - 1)); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); scene.add(lamp);
  return [X, Y0 + H3 + .8 + 25 / S, z];
}

// The keeper's cottage beside the tower: whitewashed walls, a dark slate roof, a chimney, one lit window.
function cottage(scene) {
  const cx = mx(1010), y = my(TOWER.base + 4), z = D - 6, w = 160 / S, hgt = 70 / S;
  const house = new THREE.Group(); house.position.set(cx - 10 / S, y, -z); scene.add(house);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(w, hgt, 8), mat(0xa0a6a8, { roughness: .9 })); wall.position.y = hgt / 2; house.add(wall);
  const roofShape = new THREE.Shape([new THREE.Vector2(-w / 2 - .6, 0), new THREE.Vector2(w / 2 + .6, 0), new THREE.Vector2(0, 48 / S)]);
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(roofShape, { depth: 8.6, bevelEnabled: false }), mat(0x2a2c32, { roughness: .8 })); roof.position.set(0, hgt, -4.3); house.add(roof);
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.5, 1.4), mat(0x3a3c42)); chimney.position.set(w / 2 - 2.5, hgt + 2.6, 1); house.add(chimney);
  const win = new THREE.Mesh(new THREE.BoxGeometry(24 / S, 24 / S, .1), new THREE.MeshBasicMaterial({ color: 0xe8a860 })); win.position.set(-40 / S - 1, hgt * .55, 4.05); house.add(win);
  const glowLight = new THREE.PointLight(0xffb46e, 6, 12, 1.6); glowLight.position.set(-40 / S - 1, hgt * .55, 6); house.add(glowLight);
  house.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(3011);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x2c3844, 80, 260);
  scene.add(new THREE.HemisphereLight(0x5a6a80, 0x101418, 1.6));
  const fogLight = new THREE.DirectionalLight(0x8a9ab0, .8); fogLight.position.set(-60, 40, 40); scene.add(fogLight);   // the fog's glow from the left
  cliff(scene, rnd);
  const lantern3 = lighthouse(scene);
  cottage(scene);
  const cam = stage.camera(VIEW);
  const headland = stage.render(make, scene, cam, { exposure: 1.3 });
  stage.dispose(scene);
  const plate = make(W, H), ctx = plate.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, SEA); sky.addColorStop(0, '#0a1018'); sky.addColorStop(1, '#2c3844');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  paint.starfield(ctx, rnd, 60, 300);
  const sea = ctx.createLinearGradient(0, 600, 0, H); sea.addColorStop(0, '#2a3640'); sea.addColorStop(1, '#080c12');
  ctx.fillStyle = sea; ctx.fillRect(0, SEA, W, H);
  for (let i = 0; i < 40; i++) { const y = lerp(SEA + 4, H, (i / 40) ** 1.5); ctx.strokeStyle = `rgba(150,170,180,${.05 + .05 * rnd()})`; ctx.lineWidth = 1 + i * .08; ctx.beginPath(); for (let x = -1; x <= W + 1; x += 40) ctx.lineTo(x, y + Math.sin(x * .006 + i * 1.3) * (2 + i * .3)); ctx.stroke(); }
  ctx.drawImage(headland, 0, 0);
  const lantern = stage.toScreen(cam, lantern3);
  const foot = Array.from({ length: 30 }, () => ({ x: 80 + rnd() * 1420, lag: rnd(), w: 30 + rnd() * 70 }));
  const fogBands = Array.from({ length: 10 }, () => ({ y: lerp(250, H, rnd()), lag: rnd(), w: 600 + rnd() * 600 }));

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    for (const f of foot) { const t = (phase * 2 + f.lag) % 1, burst = t < .35 ? Math.sin(Math.PI * t / .35) : 0, drain = t >= .35 ? 1 - (t - .35) / .65 : 0; glow(target, f.x, SEA - burst * 26, f.w * (1 + burst), 8 + burst * 30, '220,230,236', .45 * burst + .12 * drain); }
    for (const fb of fogBands) glow(target, ((phase + fb.lag) % 1) * (W + 1200) - 600, fb.y, fb.w, 60, '150,164,176', .08);
    // the beam: two opposite shafts on a turning lamp — seen from the side, each swings across and back
    const a = TAU * phase;
    target.save(); target.globalCompositeOperation = 'lighter';
    for (const off of [0, Math.PI]) {
      const ang = a + off, side = Math.sin(ang), toward = Math.cos(ang);
      const len = 1900 * Math.abs(side) + 120, spread = 40 + 220 * Math.max(0, toward);
      const ex = lantern[0] + side * len, ey = lantern[1] + 30 * Math.max(0, toward);
      const gb = target.createLinearGradient(...lantern, ex, ey); gb.addColorStop(0, `rgba(255,240,200,${.28 + .3 * Math.max(0, toward)})`); gb.addColorStop(1, 'rgba(255,240,200,0)');
      target.fillStyle = gb; target.beginPath(); target.moveTo(lantern[0], lantern[1] - 6); target.lineTo(ex, ey - spread); target.lineTo(ex, ey + spread); target.lineTo(lantern[0], lantern[1] + 6); target.fill();
    }
    target.restore();
    const flash = Math.max(0, Math.cos(a)) ** 30 + Math.max(0, Math.cos(a + Math.PI)) ** 30;
    glow(target, lantern[0], lantern[1], 24 + 220 * flash, 24 + 220 * flash, '255,240,200', .6 + .4 * flash);
  };
}

module.exports = {
  title: '안개 낀 곶의 등대',
  slug: 'beacon-on-the-headland',
  sound: 'sea',
  createScene,
};

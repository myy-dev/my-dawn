'use strict';

// Shared 3D stage (three.js) for the scenes' objects. Scenes keep their coordinates in metres as paint.camera
// uses them (x right, y up, z away from the viewer); three is right-handed and looks down -z, so z is flipped
// on the way in and x stays. stage.camera projects exactly like
// paint.camera, so 2D life (smoke, glows, particles) drawn at stage.toScreen positions sits on the 3D.
// One WebGL renderer serves every scene; render() copies its picture out at once onto a fresh 2D canvas.
// Without WebGL (Node tests) render() hands back a blank canvas, so scenes still build and draw.
const THREE = require('three/src/Three.js');
const paint = require('../lib/paint.cjs');                      // same key as the scenes use in the built page
const { W, H, TAU } = paint;

const toThree = ([x, y, z]) => new THREE.Vector3(x, y, -z);

function at(mesh, x, y, z, { cast = true, receive = true } = {}) {
  mesh.position.set(x, y, -z); mesh.castShadow = cast; mesh.receiveShadow = receive;
  return mesh;
}

// The paint.camera basis (right, up, forward) carried into three's frame, as a camera looking down its -z.
function camera({ x = 0, y = 1.6, z = 0, yaw = 0, pitch = 0, focal = 1200, cx = W / 2, cy = H / 2, near = .1, far = 400 } = {}) {
  const cY = Math.cos(yaw), sY = Math.sin(yaw), cP = Math.cos(pitch), sP = Math.sin(pitch);
  const right = toThree([cY, 0, -sY]), up = toThree([sY * sP, cP, cY * sP]), forward = toThree([sY * cP, -sP, cY * cP]);
  const cam = new THREE.PerspectiveCamera(2 * Math.atan(H / 2 / focal) * 180 / Math.PI, W / H, near, far);
  cam.position.copy(toThree([x, y, z]));
  cam.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, forward.negate()));
  if (cx !== W / 2 || cy !== H / 2) cam.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H);
  cam.updateMatrixWorld(true);
  return cam;
}

function toScreen(cam, p) {
  const v = (p.isVector3 ? p.clone() : toThree(p)).project(cam);
  return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H];
}

// Soft-edged shadows: r187 dropped PCFSoftShadowMap; PCF filters over each light's shadow.radius instead.
const SHADOW_MAP = THREE.PCFShadowMap;

let shared;                                                                // undefined: not tried yet; null: none
function renderer() {
  if (shared !== undefined) return shared;
  shared = null;
  if (typeof document === 'undefined') return shared;                      // Node: blank 3D, quietly
  try {
    const canvas = document.createElement('canvas');
    const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    gl.setPixelRatio(1);
    gl.setSize(W, H, false);
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = SHADOW_MAP;
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    // a lost context is given up on: the next scene built makes a fresh renderer
    canvas.addEventListener('webglcontextlost', () => {
      if (shared === gl) shared = undefined;
      console.warn('stage: the WebGL context was lost, so 3D objects are missing until the scene is built again');
    });
    shared = gl;
  } catch (e) {
    console.warn('stage: WebGL is unavailable, so 3D objects are left out of the scenes (' + e.message + ')');
  }
  return shared;
}
const available = () => !!renderer();

// environment: bright patches [color, [x, y, z], strength] around a dim room, blurred into the reflections that
// metal and gloss pick up (a copper kettle needs something to mirror); built for this render and released after.
// into: draw over this canvas (cleared first) instead of a new one, for 3D that changes every frame.
function render(make, scene, cam, { exposure = 1.15, environment = null, into = null } = {}) {
  const out = into || make(W, H), gl = renderer();
  if (!gl) return out;
  if (gl.getContext().isContextLost()) console.warn('stage: the WebGL context was lost, so this 3D render is blank');
  let env = null, pmrem = null;
  if (environment) {
    const room = new THREE.Scene();
    room.add(new THREE.Mesh(new THREE.BoxGeometry(12, 6, 12), new THREE.MeshBasicMaterial({ color: 0x18161a, side: THREE.BackSide })));
    for (const [color, p, strength] of environment) {
      const patch = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 1.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength) }));
      patch.position.copy(toThree(p)); room.add(patch);
    }
    pmrem = new THREE.PMREMGenerator(gl);
    env = pmrem.fromScene(room, .04);
    dispose(room);
    scene.environment = env.texture;
  }
  gl.toneMappingExposure = exposure;
  gl.setClearColor(0x000000, 0);
  gl.render(scene, cam);
  const ctx = out.getContext('2d');
  if (into) ctx.clearRect(0, 0, W, H);
  ctx.drawImage(gl.domElement, 0, 0, W, H);
  if (env) { scene.environment = null; env.dispose(); pmrem.dispose(); }
  return out;
}

function dispose(scene) {
  scene.traverse(o => {
    if (o.isLight && o.shadow) o.shadow.dispose();                         // the shadow map's GPU texture
    if (o.isInstancedMesh) o.dispose();                                     // the per-instance buffers
    if (o.geometry) o.geometry.dispose();
    for (const m of [].concat(o.material || [])) m.dispose();
  });
}

// ---- light and material

// A texture painted with the 2D canvas: draw(ctx, w, h) on a fresh canvas from make, used as sRGB colour.
function painted(make, w, h, draw) {
  const c = make(w, h);
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function mat(color, opts = {}) { return new THREE.MeshStandardMaterial({ color, roughness: .85, metalness: 0, ...opts }); }

// Sky fill from above and the ground's bounce below, plus a shadow-casting moon (or sun) from `from` to `to`.
function lights(scene, { sky = 0x4a5a8a, ground = 0x1a2234, hemi = .9, moon = {} } = {}) {
  const { color = 0xb8c8ff, intensity = 1.3, from = [-30, 40, 60], to = [0, 0, 18], span = 40, far = 160 } = moon;
  scene.add(new THREE.HemisphereLight(sky, ground, hemi));
  const light = new THREE.DirectionalLight(color, intensity);
  light.position.copy(toThree(from)); light.target.position.copy(toThree(to));
  light.castShadow = true; light.shadow.mapSize.set(2048, 2048); light.shadow.bias = -.0008; light.shadow.radius = 3;
  Object.assign(light.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far });
  scene.add(light, light.target);
  return { moon: light };
}

function lamp(scene, p, { color = 0xffa850, intensity = 6, distance = 14, decay = 1.6 } = {}) {
  const light = new THREE.PointLight(color, intensity, distance, decay);
  light.position.copy(p.isVector3 ? p : toThree(p));
  scene.add(light);
  return light;
}

// A spot light from one scene point aimed at another, casting soft shadows.
function spot(scene, from, to, { color = 0xffd8a8, intensity = 8, angle = .6, penumbra = .6, distance = 0, decay = 2, shadow = true } = {}) {
  const light = new THREE.SpotLight(color, intensity, distance, angle, penumbra, decay);
  light.position.copy(toThree(from)); light.target.position.copy(toThree(to));
  if (shadow) { light.castShadow = true; light.shadow.mapSize.set(1024, 1024); light.shadow.bias = -.0005; light.shadow.radius = 3; }
  scene.add(light, light.target);
  return light;
}

// ---- shapes

// Rolling snow from the viewer out to a far rise; snowHeight gives its surface height at a scene point.
const snowHeight = (x, z) => .35 * paint.noise(x / 9, z / 9, 3) + .12 * paint.noise(x / 2.5, z / 2.5, 4) - .2 + Math.max(0, (z - 40) / 60) * 3 * paint.noise(x / 30, 1, 5);
function snowfield(scene, { size = 240, segments = 160, color = 0xdde4f4 } = {}) {
  const g = new THREE.PlaneGeometry(size, size, segments, segments);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, snowHeight(pos.getX(i), -pos.getZ(i)));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat(color, { roughness: .95 }));
  m.receiveShadow = true;
  scene.add(m);
  return m;
}

// A log cabin facing the viewer: interlocking round logs, plank gables, a snow-laden pitched roof with icicles,
// two lit windows, a door with a lantern on its left, a stone chimney at the back right and a woodpile on the left side. Returns where its lights and smoke belong.
function logCabin(scene, rnd, { x = 0, z = 16, w = 6, d = 4.4, wall = 2.6, ridge = 4.6 } = {}) {
  const group = new THREE.Group(), logs = 9, r = wall / logs / 2, snowy = () => mat(0xeef2fb, { roughness: 1 });
  const logMat = () => mat(new THREE.Color().setHSL(.07, .45, .2 + rnd() * .06));
  for (let l = 0; l < logs; l++) {
    const y = r + l * 2 * r;
    for (const zz of [z, z + d]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w + .5, 14), logMat()); c.rotation.z = Math.PI / 2; group.add(at(c, x, y, zz)); }
    for (const xx of [x - w / 2, x + w / 2]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d + .5, 14), logMat()); c.rotation.x = Math.PI / 2; group.add(at(c, xx, y + r, z + d / 2)); }
  }
  const tri = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, ridge - wall)]);
  for (const zz of [z - .05, z + d + .05]) group.add(at(new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: .15, bevelEnabled: false }), mat(0x5a3a26)), x, wall, zz));
  // roof slabs, each under a thick blanket of snow (offset along the slab's normal) with a rounded lip at the eave
  const pitch = Math.atan2(ridge - wall, w / 2), half = Math.hypot(w / 2 + .6, ridge - wall + .3);
  for (const s of [-1, 1]) {
    const rot = -s * pitch, cx = x + s * (w / 4 + .15), cy = (wall + ridge) / 2 + .12, cz = -(z + d / 2);
    const nx = -Math.sin(rot), ny = Math.cos(rot), out = (half + .25) / 2 * s;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(half, .14, d + 1.2), mat(0x2a2224));
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(half + .25, .34, d + 1.45), snowy());
    const lip = new THREE.Mesh(new THREE.CylinderGeometry(.19, .19, d + 1.45, 16), snowy());
    slab.rotation.z = blanket.rotation.z = rot; lip.rotation.x = Math.PI / 2;
    slab.position.set(cx, cy, cz);
    blanket.position.set(cx + nx * .24, cy + ny * .24, cz);
    lip.position.set(cx + Math.cos(rot) * out + nx * .2, cy + Math.sin(rot) * out + ny * .2, cz);
    for (const m of [slab, blanket, lip]) { m.castShadow = m.receiveShadow = true; group.add(m); }
  }
  const ridgeSnow = new THREE.Mesh(new THREE.CylinderGeometry(.26, .26, d + 1.45, 16), snowy());
  ridgeSnow.rotation.x = Math.PI / 2; group.add(at(ridgeSnow, x, ridge + .42, z + d / 2));
  for (let i = 0; i < 16; i++) { const ic = new THREE.Mesh(new THREE.ConeGeometry(.03, .2 + rnd() * .35, 6), mat(0xcfe0f4, { roughness: .2, metalness: .1 })); ic.rotation.x = Math.PI; group.add(at(ic, x - w / 2 - .4 + i * (w + .8) / 15, wall - .1, z - .55, { cast: false })); }
  const pane = new THREE.MeshBasicMaterial({ color: 0xffb35a });
  for (const u of [-.32, .32]) {
    group.add(at(new THREE.Mesh(new THREE.PlaneGeometry(.85, .85), pane), x + u * w, 1.35, z - .17, { cast: false }));
    for (const [sx, sy, px, py] of [[.95, .08, 0, .45], [.95, .08, 0, -.45], [.08, .95, .45, 0], [.08, .95, -.45, 0], [.06, .85, 0, 0], [.85, .06, 0, 0]]) group.add(at(new THREE.Mesh(new THREE.BoxGeometry(sx, sy, .06), mat(0x2a1a10)), x + u * w + px, 1.35 + py, z - .19));
    group.add(at(new THREE.Mesh(new THREE.BoxGeometry(1.05, .08, .25), snowy()), x + u * w, .88, z - .25));
  }
  group.add(at(new THREE.Mesh(new THREE.BoxGeometry(1, 2, .1), mat(0x3a2416)), x, 1, z - .18));
  group.add(at(new THREE.Mesh(new THREE.BoxGeometry(.7, 2.2, .7), mat(0x5a5a62)), x + 1.6, ridge - .2, z + d - .9));
  group.add(at(new THREE.Mesh(new THREE.BoxGeometry(.8, .12, .8), snowy()), x + 1.6, ridge + .95, z + d - .9));
  for (let row = 0; row < 4; row++) for (let c = 0; c < 9; c++) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .5, 10), mat(new THREE.Color().setHSL(.08, .4, .32 + rnd() * .1))); lg.rotation.x = Math.PI / 2; group.add(at(lg, x - w / 2 - .45, .12 + row * .19, z + .7 + c * .19 + (row % 2) * .09)); }
  scene.add(group);
  return {
    chimneyTop: toThree([x + 1.6, ridge + 1.05, z + d - .9]),
    lantern: toThree([x - .85, 1.9, z - .25]),
    windows: [-.32, .32].map(u => toThree([x + u * w, 1.35, z - .5])),
  };
}

// Spruces as instanced cone tiers on trunks, one per spot [x, z, height]; with snow, each tier carries a pale load.
function conifers(scene, rnd, spots, { snow = false, needles = 0x13251e, tiers = 7 } = {}) {
  const n = spots.length * tiers, cone = () => new THREE.ConeGeometry(1, 1, 10, 1, true);
  const green = new THREE.InstancedMesh(cone(), mat(needles, { side: THREE.DoubleSide }), n);
  const white = snow ? new THREE.InstancedMesh(cone(), mat(0xe6ecf8, { roughness: 1, side: THREE.DoubleSide }), n) : null;
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(.12, .16, 1, 8), mat(0x2a1e16), spots.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), upAxis = new THREE.Vector3(0, 1, 0);
  let k = 0;
  spots.forEach(([x, z, h], t) => {
    m.compose(p.set(x, .5, -z), q.identity(), s.set(1, 1, 1)); trunk.setMatrixAt(t, m);
    for (let i = 0; i < tiers; i++, k++) {
      const u = i / tiers, r = (1 - u) * h * .3 + .25, th = h / tiers * 1.7, y = .8 + u * (h - 1) + th / 2;
      m.compose(p.set(x, y, -z), q.setFromAxisAngle(upAxis, rnd() * TAU), s.set(r, th, r)); green.setMatrixAt(k, m);
      if (white) { m.compose(p.set(x, y + th * .14, -z), q, s.set(r * .82, th * .7, r * .82)); white.setMatrixAt(k, m); }
    }
  });
  for (const im of [green, white, trunk]) if (im) { im.castShadow = im.receiveShadow = true; scene.add(im); }
}

// ---- building blocks (scene metres; boxes and cylinders stand on the given point)

// A rotation given in scene terms [pitch about x, yaw about y, roll about z]; yaw matches paint.camera's yaw.
// Flipping z turns scene rotations about x and y the other way in three.
function turn(mesh, [rx = 0, ry = 0, rz = 0] = []) { mesh.rotation.set(-rx, -ry, rz, 'YXZ'); return mesh; }

function box(parent, [x, y, z], [w, h, d], material, { rot, cast = true, receive = true } = {}) {
  const geometry = new THREE.BoxGeometry(w, h, d);
  geometry.translate(0, h / 2, 0);
  const mesh = turn(at(new THREE.Mesh(geometry, material), x, y, z, { cast, receive }), rot);
  parent.add(mesh);
  return mesh;
}

// A cylinder (or cone, or a slice of one with theta) standing on [x, y, z]; open leaves the ends off.
function cyl(parent, [x, y, z], { r, rTop = r, h, seg = 24, open = false, theta0 = 0, theta = TAU }, material, { rot, cast = true, receive = true } = {}) {
  const geometry = new THREE.CylinderGeometry(rTop, r, h, seg, 1, open, theta0, theta);
  geometry.translate(0, h / 2, 0);
  const mesh = turn(at(new THREE.Mesh(geometry, material), x, y, z, { cast, receive }), rot);
  parent.add(mesh);
  return mesh;
}

// A flat wall from a = [x, z] to b = [x, z] on the floor plan, from bottom to top; its thickness lies to the
// right of a→b as seen from a (toward the viewer for a wall running left to right), with rectangular holes [u0, v0, u1, v1] (u along a→b from a, v up from the floor).
function panel(parent, a, b, { bottom = 0, top = 3, thick = .12, holes = [] } = {}, material, { cast = true, receive = true } = {}) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const shape = new THREE.Shape([new THREE.Vector2(0, bottom), new THREE.Vector2(len, bottom), new THREE.Vector2(len, top), new THREE.Vector2(0, top)]);
  for (const [u0, v0, u1, v1] of holes) shape.holes.push(new THREE.Path([new THREE.Vector2(u0, v0), new THREE.Vector2(u0, v1), new THREE.Vector2(u1, v1), new THREE.Vector2(u1, v0)]));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false });
  const mesh = new THREE.Mesh(geometry, material);
  const dx = b[0] - a[0], dz = -(b[1] - a[1]);                             // a→b in three's frame
  mesh.rotation.y = Math.atan2(-dz, dx);
  mesh.position.set(a[0], 0, -a[1]);
  mesh.castShadow = cast; mesh.receiveShadow = receive;
  parent.add(mesh);
  return mesh;
}

module.exports = { THREE, SHADOW_MAP, at, camera, toScreen, available, render, dispose, painted, mat, lights, lamp, spot, snowfield, snowHeight, logCabin, conifers, turn, box, cyl, panel };

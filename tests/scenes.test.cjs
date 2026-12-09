'use strict';

// Scene-level checks run against a recording canvas: the loop is seamless (the frame just before the end
// of the loop matches the first), a fresh instance draws the same as one that has been used, and no
// drawing coordinate is thrown far off screen by a point behind the camera.
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { createCanvas, frame, frameOn, build, difference } = require('./mockcanvas.cjs');

const scene = id => require(path.join(__dirname, '..', 'sources', id + '.cjs'));

for (const id of ['05', '09', '10', '16', '17', '19', '74', '81', '23', '61', '82']) {
  test(`scene ${id} loops seamlessly`, () => {
    const paint = scene(id).createScene(createCanvas);
    const d = difference(frame(paint, 0), frame(paint, 1 - 1e-7));
    assert.ok(d < .05, `phase 0 and phase 1- differ by ${d}`);
  });
}

test('scene 35 draws the same on a second instance as on the first', () => {
  const first = frame(scene('35').createScene(createCanvas), .37);
  const second = frame(scene('35').createScene(createCanvas), .37);
  assert.strictEqual(difference(first, second), 0);
});

// Count projections of points at or behind the camera while a scene is built: such points land anywhere
// and turn the polygons that use them into wedges across the frame.
const paint = require('../lib/paint.cjs');
const finish = require('../lib/finish.cjs');
function behindCamera(id) {
  const original = paint.camera;
  let behind = 0;
  paint.camera = options => { const cam = original(options), project = cam.project.bind(cam); cam.project = p => { const s = project(p); if (s[2] <= 0) behind++; return s; }; return cam; };
  try {
    const file = path.join(__dirname, '..', 'sources', id + '.cjs');
    delete require.cache[require.resolve(file)];
    build(require(file));
  } finally { paint.camera = original; }
  return behind;
}
for (const id of ['13', '84', '69', '97']) {
  test(`scene ${id} never projects a point behind the camera`, () => {
    assert.strictEqual(behindCamera(id), 0);
  });
}

for (const id of ['07', '33', '61']) {
  test(`scene ${id} draws no non-finite coordinates`, () => {
    const log = [...build(scene(id)), ...frame(scene(id).createScene(createCanvas), .3)];
    const bad = log.filter(([, a]) => a.some(v => !Number.isFinite(v)));
    assert.strictEqual(bad.length, 0, `${bad.length} calls with NaN/Infinity, e.g. ${bad[0] && bad[0][0]}`);
  });
}

// Scenes whose objects are three.js 3D: building them and drawing a frame goes through stage.render.
const stage = require('../lib/stage.cjs');
function stageRenders(id) {
  const original = stage.render;
  let calls = 0;
  stage.render = (...a) => { calls++; return original(...a); };
  try {
    const file = path.join(__dirname, '..', 'sources', id + '.cjs');
    delete require.cache[require.resolve(file)];
    frame(require(file).createScene(createCanvas), .3);
  } finally { stage.render = original; }
  return calls;
}
for (const id of ['01', '02', '03', '05', '06', '08', '27', '28', '32', '33', '39', '40', '60', '62', '63', '67', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '21', '22', '23', '24', '25', '48', '53', '54', '55', '86', '88', '91', '94', '95', '97', '71', '72', '73', '74', '76', '77', '78', '79', '80', '81', '83', '84', '85']) {
  test(`scene ${id} builds its objects through the 3D stage`, () => {
    assert.ok(stageRenders(id) >= 1);
  });
}

// The fireworks show runs 30 minutes without repeating; its sound is built from the same schedule.
test('fireworks show fits its 30-minute loop', () => {
  const { show } = scene('10');
  const timeline = require(path.join(__dirname, '..', 'timeline.json'));
  assert.strictEqual(timeline.scenes.find(e => e.id === '10').cycleSeconds, 1800);
  assert.ok(show.length > 300);
  assert.ok(show.every((b, i) => i === 0 || b.t >= show[i - 1].t), 'shells are in time order');
  // The first launch starts after the loop point and the last smoke clears before it.
  assert.ok(show[0].t - 0.95 > 0);
  assert.ok(show.at(-1).t + 8 < 1800);
  assert.ok(new Set(show.map(b => b.type)).size >= 10);
});

// Fireworks sparks are built and dropped as shells come and go; a used instance must still draw the same.
test('scene 10 draws the same after other moments as a fresh instance', () => {
  const used = scene('10').createScene(createCanvas);
  for (const p of [.05, .5, .9, .36]) frame(used, p);
  assert.strictEqual(difference(frame(used, .37), frame(scene('10').createScene(createCanvas), .37)), 0);
});

// A saturn is a small sphere inside its ring, so its inner sparks fly up and down alike.
test('fireworks saturn shells have a full inner sphere', () => {
  const { show, sparksOf } = scene('10');
  const saturns = show.map((b, i) => i).filter(i => show[i].type === 'saturn');
  assert.ok(saturns.length > 0);
  for (const i of saturns) {
    const core = sparksOf(i).p.filter(q => !q.band);
    const up = core.filter(q => q.uy < 0).length / core.length;
    assert.ok(up > .35 && up < .65, `shell ${i}: ${Math.round(up * 100)}% of the inner sparks go up`);
  }
});

// The sound is built from the schedule; if the schedule changes, build_audio.py must be run again.
test('fireworks sound was built from the current schedule', () => {
  const { show, launchSeconds } = scene('10');
  const crypto = require('node:crypto');
  const fs = require('node:fs');
  const audio = path.join(__dirname, '..', 'assets', 'audio');
  const digest = crypto.createHash('sha256').update(JSON.stringify({ show, launchSeconds })).digest('hex');
  assert.strictEqual(fs.readFileSync(path.join(audio, 'fireworks.show.sha256'), 'utf8').trim(), digest,
    'schedule changed since the sound was built: run build_audio.py');
  // Its length must match the 30-minute loop (checked when ffprobe is installed).
  const probe = require('node:child_process').spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration',
    '-of', 'csv=p=0', path.join(audio, 'fireworks.m4a')], { encoding: 'utf8' });
  if (probe.status === 0) assert.ok(Math.abs(Number(probe.stdout) - 1800) < .01, `m4a lasts ${probe.stdout}`);
});

// Palms have only nine fronds; each shell turns them by its own angle so they don't all look alike.
test('fireworks palms are not all turned the same way', () => {
  const { show, sparksOf } = scene('10');
  const turns = show.map((b, i) => i).filter(i => show[i].type === 'palm')
    .map(i => { const q = sparksOf(i).p[0]; return Math.round(Math.atan2(q.uy, q.ux) * 180 / Math.PI / 10); });
  assert.ok(new Set(turns).size > 10, `first fronds point ${new Set(turns).size} ways`);
});

// A full-frame blur fades to transparent at the canvas edges; scenes that blur their whole background lay
// the sharp picture underneath, so the edges do not darken toward black.
for (const id of ['44', '45', '46', '98']) {
  test(`scene ${id} lays its sharp background under the blurred one`, () => {
    const draws = [];
    const make = (w, h) => {
      const canvas = { width: w, height: h };
      const state = { filter: 'none' };
      const ctx = new Proxy({ canvas }, {
        get(t, k) {
          if (k in t) return t[k];
          if (k in state) return state[k];
          if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern') return () => ({ addColorStop() {} });
          if (k === 'getImageData' || k === 'createImageData') return (...a) => { const [gw, gh] = a.length === 2 ? a : a.slice(2); return { width: gw, height: gh, data: new Uint8ClampedArray(Math.max(0, gw * gh * 4)) }; };
          if (k === 'measureText') return s => ({ width: String(s).length * 8 });
          if (k === 'getLineDash') return () => [];
          if (k === 'drawImage') return (source, x = 0, y = 0) => draws.push({ to: canvas, from: source, filter: state.filter, full: x === 0 && y === 0 && source.width === 1920 && w === 1920 });
          return () => {};
        },
        set(t, k, v) { state[k] = v; return true; },
      });
      canvas.getContext = () => ctx;
      return canvas;
    };
    scene(id).createScene(make);
    const blurred = draws.find(d => d.full && /blur\((1[4-9]|20)px\)/.test(d.filter));
    assert.ok(blurred, 'the background is blurred over the whole frame');
    assert.ok(draws.some(d => d.to === blurred.to && d.from === blurred.from && d.filter === 'none' && draws.indexOf(d) < draws.indexOf(blurred)),
      'the same picture is drawn sharp, first, on the same canvas');
  });
}

// Every finished frame depends only on its phase: drawn on the same canvas after other frames, a used
// instance makes exactly the calls a fresh one makes (no state carried in the scene, the finish or the canvas).
const ids = require('../timeline.json').scenes.map(e => e.id);
test('every scene, finished, draws a frame the same after other frames as a fresh instance does', () => {
  const changed = [];
  for (const id of ids) {
    const finishedScene = finish.finished(scene(id).createScene);
    const ctx = createCanvas(1920, 1080).getContext('2d');
    const used = finishedScene(createCanvas);
    for (const p of [.1, .55, .9]) frameOn(used, ctx, p);
    const again = frameOn(used, ctx, .37);
    const fresh = frameOn(finishedScene(createCanvas), createCanvas(1920, 1080).getContext('2d'), .37);
    if (difference(again, fresh) !== 0) changed.push(id);
  }
  assert.deepStrictEqual(changed, []);
});

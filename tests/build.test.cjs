'use strict';

// three.js comes from npm: Node loads it directly, and the preview build bundles it into the page ahead of
// the shared drawing modules so they can require it.
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { execFileSync } = require('node:child_process');

test('three.js r187 loads in Node', () => {
  const THREE = require('three/src/Three.js');        // the ESM source entry: no CommonJS deprecation warning
  assert.strictEqual(THREE.REVISION, '187');
  assert.strictEqual(typeof THREE.WebGLRenderer, 'function');
});

test('the preview build bundles three ahead of the shared modules', () => {
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'dawn-')), 'out.html');
  execFileSync('python3', [path.join(__dirname, '..', 'build_preview.py'), out], { stdio: 'pipe' });
  const html = fs.readFileSync(out, 'utf8');
  const three = html.indexOf('sharedModules["three/src/Three.js"]'), paint = html.indexOf('sharedModules["../lib/paint.cjs"]');
  assert.ok(three >= 0, 'three is bundled');
  assert.ok(paint > three, 'three comes before paint');
});

test('a failing esbuild run reports esbuild\'s own error', () => {
  const root = path.join(__dirname, '..');
  let message = '';
  try {
    execFileSync('python3', ['-c', 'import build_preview as b; b.THREE = "no-such-module-x"; b.three_bundle()'], { cwd: root, stdio: 'pipe' });
  } catch (e) { message = String(e.stderr); }
  assert.match(message, /no-such-module-x/);
  assert.doesNotMatch(message, /Traceback/);
});

test('package.json states the Node version that can require three', () => {
  assert.strictEqual(require('../package.json').engines.node, '>=22.12');
});

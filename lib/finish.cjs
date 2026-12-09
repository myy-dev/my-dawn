'use strict';

// The finishing pass every scene's frames go through, apart from the drawing helpers in paint.cjs.
// Register new lib files in SHARED in build_preview.py, and require them by '../lib/<name>.cjs', so the
// built page can load them.
const { W, H, makeCanvas } = require('../lib/paint.cjs');      // same key as the scenes use in the built page

// Finishing pass shared by every scene: lens softness, bloom from the bright parts, a lifted cool film
// base, a vignette, and last the pixel-art step (6px grid, a few tone steps, ordered dither). Built for
// real-time use: the per-pixel work runs on small grids (bloom at 1/8, pixel art at 1/6 resolution).
// ---- Pixel art ----
const PIXEL = 6;   // the size of one art pixel on the 1920x1080 frame
// Cut an RGBA buffer down to `levels` tone steps per channel, in place. Steps are spaced in square-root
// space so the dark end (night skies) keeps more of them; a 4x4 ordered (Bayer) dither scaled by `dither`
// of a step, fixed to the pixel's grid position, softens the banding without shimmering over time.
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16 - .5);
function quantizePixels(data, w, h, { levels = 12, dither = .45 } = {}) {
  const n = levels - 1;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
    const t = BAYER4[(y & 3) * 4 + (x & 3)] * dither;
    for (let c = 0; c < 3; c++) {
      const v = Math.sqrt(data[i + c] / 255) * n;
      data[i + c] = Math.round(Math.pow(Math.min(n, Math.max(0, Math.round(v + t))) / n, 2) * 255);
    }
  }
}

function finisher(createCanvas, options = {}) {
  const amount = options.amount ?? 1;
  if (!(amount > 0)) return () => {};
  const half = makeCanvas(createCanvas, W / 2, H / 2), hc = half.getContext('2d');
  const small = makeCanvas(createCanvas, W / 8, H / 8), sc = small.getContext('2d', { willReadFrequently: true });
  const blooms = [[2, .55], [6, .6], [16, .7]].map(([r, a]) => {
    const c = makeCanvas(createCanvas, W / 8, H / 8);
    return { c, x: c.getContext('2d'), r, a };
  });
  const edges = makeCanvas(createCanvas, W / 2, H / 2), ec = edges.getContext('2d');
  const edgeMask = ec.createRadialGradient(W / 4, H / 4, H * .2, W / 4, H / 4, W * .31);
  edgeMask.addColorStop(0, 'rgba(0,0,0,0)');
  edgeMask.addColorStop(1, 'rgba(0,0,0,.85)');
  const PIXEL_W = W / PIXEL, PIXEL_H = H / PIXEL;
  const pixels = makeCanvas(createCanvas, PIXEL_W, PIXEL_H), pc = pixels.getContext('2d', { willReadFrequently: true });
  // made once with the finish (a gradient is not tied to the context it came from), so every frame,
  // the first included, makes the same calls
  const vignette = hc.createRadialGradient(W / 2, H / 2, H * .38, W / 2, H / 2, W * .64);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(.6, 'rgba(0,0,0,.12)');
  vignette.addColorStop(1, 'rgba(0,0,0,.42)');

  return ctx => {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    // 1. lens softness: a slightly blurred copy overall, more of it toward the frame edges. The blurred copy
    // replaces the last one ('copy'): blur leaves the borders part-transparent, and drawn over the old copy
    // they would keep traces of earlier frames, so a frame would depend on what was drawn before it.
    hc.globalCompositeOperation = 'copy';
    hc.filter = 'blur(1.2px)';
    hc.drawImage(ctx.canvas, 0, 0, W / 2, H / 2);
    hc.filter = 'none';
    ctx.globalAlpha = .3 * amount;
    ctx.drawImage(half, 0, 0, W, H);
    ec.globalCompositeOperation = 'copy';
    ec.filter = 'blur(3px)';
    ec.drawImage(half, 0, 0);
    ec.filter = 'none';
    ec.globalCompositeOperation = 'destination-in';
    ec.fillStyle = edgeMask;
    ec.fillRect(0, 0, W / 2, H / 2);
    ctx.globalAlpha = amount;
    ctx.drawImage(edges, 0, 0, W, H);

    // 2. bloom: threshold the frame at 1/8 resolution, blur at three radii, add back warm (the small copy
    // also replaces the last one, so its edges keep nothing of earlier frames)
    sc.globalCompositeOperation = 'copy';
    sc.drawImage(ctx.canvas, 0, 0, W / 8, H / 8);
    const img = sc.getImageData(0, 0, W / 8, H / 8), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const L = (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255;
      const k = Math.max(0, (L - .34) / .66), k2 = k * Math.sqrt(k);
      d[i] *= k2 * 1.12; d[i + 1] *= k2; d[i + 2] *= k2 * .86;
    }
    sc.putImageData(img, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    for (const b of blooms) {
      b.x.globalCompositeOperation = 'copy';
      b.x.filter = 'blur(' + b.r + 'px)';
      b.x.drawImage(small, 0, 0);
      b.x.filter = 'none';
      ctx.globalAlpha = b.a * amount;
      ctx.drawImage(b.c, 0, 0, W, H);
    }

    // 3. film base: lift the blacks a little toward a cool tone so shadows read as air, not ink
    ctx.globalCompositeOperation = 'lighten';
    ctx.globalAlpha = amount;
    ctx.fillStyle = 'rgb(9,12,19)';
    ctx.fillRect(0, 0, W, H);

    // 4. vignette
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = amount;
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, W, H);

    // 5. pixel art: average the frame down to a 6px grid, cut each channel to a few tone steps with a fixed
    // ordered dither, and blow it back up with hard edges
    pc.imageSmoothingEnabled = true; pc.imageSmoothingQuality = 'high';
    pc.globalCompositeOperation = 'copy';
    pc.drawImage(ctx.canvas, 0, 0, PIXEL_W, PIXEL_H);
    const grid = pc.getImageData(0, 0, PIXEL_W, PIXEL_H);
    quantizePixels(grid.data, PIXEL_W, PIXEL_H);
    pc.putImageData(grid, 0, 0);
    ctx.globalCompositeOperation = 'copy';
    ctx.globalAlpha = 1;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(pixels, 0, 0, PIXEL_W, PIXEL_H, 0, 0, W, H);
    ctx.restore();
  };
}

// Wrap a scene factory so every frame goes through the finishing pass.
function finished(createScene, options) {
  return createCanvas => {
    const make = createCanvas || ((w, h) => makeCanvas(null, w, h));
    const painter = createScene(make);
    const finish = finisher(make, options);
    // Every frame depends only on its phase. It starts from black: some scenes leave parts of the canvas
    // not fully painted, and drawn over the last frame those parts would carry earlier frames along. The
    // black is an ordinary opaque fill ('copy' makes Chrome rasterise the frame after it slightly
    // differently now and then). And the scene draws inside save/restore: scenes change line caps, widths
    // and fonts without setting them back. The player and the exporter save and restore around each frame
    // anyway; this also covers callers that do not, such as the stills in tools/lab.js.
    return (ctx, phase) => {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.filter = 'none';
      ctx.shadowColor = 'rgba(0,0,0,0)';
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.restore();
      ctx.save();
      try { painter(ctx, phase); } finally { ctx.restore(); }
      finish(ctx);
    };
  };
}

module.exports = { PIXEL, quantizePixels, finisher, finished };

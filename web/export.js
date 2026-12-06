// Render page for tools/export.cjs: draws frames [from, to) of one scene, exactly as the player draws
// them, and posts each frame's raw RGBA pixels back in order. The query string sets job, scene, fps, from, to
// and loop (frames per loop).
(async () => {
  const query = new URLSearchParams(location.search);
  const entry = scenes.find(s => s.id === query.get('scene'));
  if (!entry) throw new Error('Unknown scene ' + query.get('scene'));
  const job = query.get('job');
  const fps = Number(query.get('fps')), from = Number(query.get('from')), to = Number(query.get('to'));
  const perCycle = Number(query.get('loop'));
  const canvas = document.getElementById('film');
  const context = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
  const makeCanvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
  // Without WebGL, or once its context is lost, the 3D objects are quietly left out (lib/stage.cjs warns);
  // a video must not ship that way, so the export stops at the first such warning.
  let lost = null;
  const warn = console.warn;
  console.warn = (...args) => {
    if (String(args[0]).startsWith('stage:')) lost = lost || String(args[0]);
    warn.apply(console, args);
  };
  const check = () => { if (lost) throw new Error(lost); };
  const paint = entry.scene.createScene(makeCanvas);
  check();
  // A dropped connection is tried again; the server ignores a frame it already has.
  const send = async (url, body) => {
    for (let attempt = 1; ; attempt++) {
      try {
        const response = await fetch(url, { method: 'POST', body });
        if (!response.ok) throw new Error(url + ' refused: ' + response.status);
        return;
      } catch (error) {
        if (attempt === 5 || !(error instanceof TypeError)) throw error;
        await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
      }
    }
  };
  const draw = i => {
    context.save();
    try { paint(context, (i % perCycle) / perCycle); } finally { context.restore(); }
  };
  // A few scenes still draw a frame slightly differently depending on the frame just before it (a few art
  // pixels), so each slice first draws the two frames before its own, as continuous playback would have:
  // slices then join seamlessly, and frame 0 follows the end of the loop, as it does when the video repeats.
  for (const back of [2, 1]) draw((from - back + perCycle) % perCycle);
  for (let i = from; i < to; i++) {
    draw(i);
    check();
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    await send('/frame?job=' + job + '&i=' + i, pixels.buffer);
  }
  await send('/done?job=' + job);
})().catch(error => fetch('/error', { method: 'POST', body: String((error && error.stack) || error) })
  // If the export is gone there is nobody to tell; its watcher shuts this browser down.
  .catch(() => {}));

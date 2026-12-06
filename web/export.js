// Render page for tools/export.cjs: draws frames [from, to) of one scene, exactly as the player draws
// them, and posts each frame's raw RGBA pixels back in order. The query string sets job, scene, fps, from, to.
(async () => {
  const query = new URLSearchParams(location.search);
  const entry = scenes.find(s => s.id === query.get('scene'));
  if (!entry) throw new Error('Unknown scene ' + query.get('scene'));
  const job = query.get('job');
  const fps = Number(query.get('fps')), from = Number(query.get('from')), to = Number(query.get('to'));
  const perCycle = Math.round(entry.cycleSeconds * fps);
  const canvas = document.getElementById('film');
  const context = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
  const makeCanvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
  const paint = entry.scene.createScene(makeCanvas);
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
  for (let i = from; i < to; i++) {
    context.save();
    try { paint(context, (i % perCycle) / perCycle); } finally { context.restore(); }
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    await send('/frame?job=' + job + '&i=' + i, pixels.buffer);
  }
  await send('/done?job=' + job);
})().catch(error => fetch('/error', { method: 'POST', body: String((error && error.stack) || error) }));

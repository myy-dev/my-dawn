'use strict';

// Render one scene to a YouTube-ready video: one full loop of the picture is drawn in headless Chrome by the
// same code the player runs, frame by frame, and encoded at 4K (each pixel doubled, so the pixel art stays
// sharp); its sound is joined, and the loop is repeated to the requested length with a thumbnail beside it.
//
//   node tools/export.cjs <scene> [--hours 8] [--extra 0] [--fps 30] [--jobs 6] [--crf 18] [--preset medium] [--frames N]
//
// Files go to renders/<scene>/: cycle.mp4 (one loop, picture only), sound.wav, thumbnail.jpg and the video,
// named by its length (10-8h.mp4; with --extra 4, 10-8h4s.mp4: 8 h 4 s reads less like a cut).
// --frames renders only the first N frames of the loop to renders/<scene>/trial.mp4, to try settings quickly.
// The loop is drawn again only when the scene or the encoding changed (cycle.json says). Files are written
// under a .partial name and renamed when complete, so a stopped export leaves the previous files intact.
// Needs Google Chrome (or CHROME=<path>), ffmpeg, python3, `npm install` (esbuild for the page) and, for the
// sound of long shows, uv (ambience.py uses numpy).
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const crypto = require('node:crypto');

const ROOT = path.join(__dirname, '..');
const { POSTER_PHASE } = require('../lib/paint.cjs');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const WIDTH = 1920, HEIGHT = 1080, FRAME_BYTES = WIDTH * HEIGHT * 4;
const FADE_SECONDS = 2;  // the sound fades out over the last seconds of the long video

const CORES = Math.max(1, os.availableParallelism?.() || os.cpus().length);
const PRESETS = ['ultrafast', 'superfast', 'veryfast', 'faster', 'fast', 'medium', 'slow', 'slower', 'veryslow', 'placebo'];
function options(argv) {
  const named = { hours: 8, extra: 0, fps: 30, jobs: null, crf: 18, preset: 'medium', frames: null };
  const whole = new Set(['fps', 'jobs', 'frames']), maybeZero = new Set(['hours', 'extra', 'crf']);
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const m = argv[i].match(/^--(\w+)$/);
    if (!m) { rest.push(argv[i]); continue; }
    const name = m[1];
    if (!(name in named)) throw new Error('Unknown option ' + argv[i]);
    const value = argv[++i];
    if (value === undefined) throw new Error(`--${name} needs a value`);
    if (name === 'preset') {
      if (!PRESETS.includes(value)) throw new Error('--preset is one of ' + PRESETS.join(', '));
      named.preset = value;
      continue;
    }
    const number = Number(value);
    if (!Number.isFinite(number) || number < 0 || (number === 0 && !maybeZero.has(name))) throw new Error(`--${name} needs a positive number`);
    if (whole.has(name) && !Number.isInteger(number)) throw new Error(`--${name} needs a whole number`);
    named[name] = number;
  }
  if (named.crf > 51) throw new Error('--crf goes from 0 (lossless) to 51');
  if (named.jobs > CORES) throw new Error(`--jobs is at most ${CORES} (one per processor core)`);
  // Each slice is a Chrome and a 4K x264 encoder, about 3 GB together; the default leaves room for the rest.
  named.jobs ??= Math.max(1, Math.min(6, CORES, Math.floor(os.totalmem() / 2 ** 30 / 3 - 1)));
  if (rest.length !== 1) throw new Error('Usage: node tools/export.cjs <scene> [--hours 8] [--extra 0] [--fps 30] [--jobs 6] [--crf 18] [--preset medium] [--frames N]');
  if (Math.round((named.hours * 3600 + named.extra) * named.fps) < 1) throw new Error('The video needs at least one frame: give --hours or --extra');
  return { scene: rest[0], ...named };
}

const seconds = s => s < 90 ? s.toFixed(0) + 's' : s < 5400 ? (s / 60).toFixed(1) + 'm' : (s / 3600).toFixed(2) + 'h';

// The x264 encoding of the 1080p frames at 4K: each pixel doubled, BT.709 limited range, a keyframe every 2 s.
function encoderArgs({ fps, crf, preset, jobs }) {
  return ['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${WIDTH}x${HEIGHT}`, '-r', String(fps), '-i', '-',
    '-vf', 'scale=3840:2160:flags=neighbor:out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709',
    '-c:v', 'libx264', '-preset', preset, '-crf', String(crf), '-g', String(fps * 2),
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    '-threads', String(Math.max(2, Math.floor(CORES / jobs)))];
}

// A render stops if no frame arrives for this long (a crashed tab leaves its browser process running).
const STALL_MS = 120000;
// Child processes, the scratch folder, unfinished output files and the scene's lock of the export in
// progress, cleaned up however it ends.
const live = { processes: new Set(), work: null, lock: null, partials: new Set() };
// Each child leads its own process group, so Chrome's helper processes go with it.
const kill = child => { try { process.kill(-child.pid, 'SIGKILL'); } catch { child.kill('SIGKILL'); } };
function cleanUp() {
  for (const child of live.processes) kill(child);
  live.processes.clear();
  if (live.work) fs.rmSync(live.work, { recursive: true, force: true });
  for (const file of live.partials) fs.rmSync(file, { force: true });
  live.partials.clear();
  if (live.lock && readLock(live.lock) === process.pid) fs.rmSync(live.lock, { force: true });
  live.work = live.lock = null;
}

// Output files are written under a temporary name and renamed when complete, so an interrupted or
// failed export never leaves a broken file under the real name, nor destroys the previous one.
function partial(file) {
  const temporary = file.replace(/(\.\w+)$/, '.partial$1');
  live.partials.add(temporary);
  return temporary;
}
function complete(temporary, file) {
  fs.renameSync(temporary, file);
  live.partials.delete(temporary);
}
if (require.main === module) {
  for (const [signal, number] of [['SIGINT', 2], ['SIGTERM', 15], ['SIGHUP', 1]]) {
    process.on(signal, () => { cleanUp(); process.exit(128 + number); });
  }
}

// Every child leads its own process group and is watched by a small shell that kills the group, helpers and
// all, as soon as this export is gone, even if it was killed outright and could not clean up: no Chrome or
// ffmpeg keeps running (or writing) after it.
function child(command, args, options) {
  const process_ = spawn(command, args, { cwd: ROOT, ...options, detached: true });
  live.processes.add(process_);
  process_.on('exit', () => live.processes.delete(process_));
  if (process_.pid) {
    const group = -process_.pid;
    spawn('/bin/sh', ['-c', `while kill -0 ${process.pid} 2>/dev/null && kill -0 -- ${group} 2>/dev/null; do sleep 1; done; ` +
      `kill -0 ${process.pid} 2>/dev/null || { kill -0 -- ${group} 2>/dev/null && kill -9 -- ${group} 2>/dev/null; }`], { detached: true, stdio: 'ignore' }).unref();
  }
  return process_;
}

// Run a command to its end. Like every child it is killed if the export is stopped.
function run(command, args, label) {
  return new Promise((resolve, reject) => {
    const process_ = child(command, args, { stdio: ['ignore', 'inherit', 'inherit'] });
    process_.on('error', error => reject(new Error(`${label} failed: ${error.message}`)));
    process_.on('close', code => code === 0 ? resolve() : reject(new Error(`${label} failed (${command} exited ${code})`)));
  });
}

// Draw frames [0, total) in `jobs` slices at once, each slice its own Chrome and its own ffmpeg encoding
// a part file; the parts are then joined without re-encoding. `page` is the render page's HTML.
async function renderLoop(o, page, total, perLoop, out) {
  const work = live.work;
  const count = Math.min(o.jobs, total);
  let fail;
  const failed = new Promise((_, reject) => { fail = reject; });
  failed.catch(() => {});
  const slices = Array.from({ length: count }, (_, j) => {
    const from = Math.floor(total * j / count), to = Math.floor(total * (j + 1) / count);
    const file = path.join(work, `part-${j}.mp4`);
    const encoder = child('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...encoderArgs(o), file],
      { stdio: ['pipe', 'inherit', 'inherit'] });
    encoder.stdin.on('error', error => fail(new Error(`ffmpeg for slice ${j} stopped taking frames: ${error.message}`)));
    encoder.on('error', error => fail(new Error('Could not start ffmpeg: ' + error.message)));
    const finished = new Promise((resolve, reject) => encoder.on('close', code =>
      code === 0 ? resolve() : reject(new Error(`ffmpeg for slice ${j} exited ${code}`))));
    finished.catch(fail);
    return { j, from, to, next: from, file, encoder, finished };
  });

  let done = 0;
  for (const s of slices) s.last = Date.now();
  const started = Date.now();
  let reported = started;
  const server = http.createServer((request, response) => {
    const url = new URL(request.url, 'http://localhost');
    const slice = slices[Number(url.searchParams.get('job'))];
    if (request.method === 'GET' && url.pathname === '/export.html') {
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      return response.end(page);
    }
    if (request.method !== 'POST') return response.writeHead(404).end();
    const chunks = [];
    request.on('data', c => chunks.push(c));
    request.on('end', () => {
      const body = Buffer.concat(chunks);
      if (url.pathname === '/error' || !slice) {
        response.end();
        return fail(new Error('Render page: ' + (body.toString() || request.url)));
      }
      if (url.pathname === '/done') {
        response.end();
        if (slice.next !== slice.to) return fail(new Error(`slice ${slice.j} ended at frame ${slice.next} of ${slice.to}`));
        slice.encoder.stdin.end();
        return;
      }
      if (url.pathname !== '/frame') return response.writeHead(404).end();
      const i = Number(url.searchParams.get('i'));
      if (i === slice.next - 1 && body.length === FRAME_BYTES) return response.end();  // a retry of a frame already taken
      if (i !== slice.next || body.length !== FRAME_BYTES) {
        response.writeHead(400).end();
        return fail(new Error(`slice ${slice.j}: got frame ${i} (${body.length} bytes), expected ${slice.next}`));
      }
      slice.next++;
      done++;
      const now = slice.last = Date.now();
      if (now - reported > 15000 || done === total) {
        reported = now;
        const rate = done / ((now - started) / 1000);
        console.log(`${done}/${total} frames, ${rate.toFixed(1)} fps, ${seconds((total - done) / rate)} left`);
      }
      // Answer only once ffmpeg has taken the frame, so the page never runs ahead of the encoder.
      if (slice.encoder.stdin.write(body)) response.end();
      else slice.encoder.stdin.once('drain', () => response.end());
    });
  });
  const watchdog = setInterval(() => {
    for (const s of slices) {
      if (s.next < s.to && Date.now() - s.last > STALL_MS) fail(new Error(`Slice ${s.j}: no frame for ${STALL_MS / 1000} s (at frame ${s.next}): its render page stalled or crashed`));
    }
  }, 5000);
  server.listen(0, '127.0.0.1', () => {
    const port = server.address().port;
    for (const s of slices) {
      const chrome = child(CHROME, ['--headless=new', `--user-data-dir=${path.join(work, `chrome-${s.j}`)}`,
        '--no-first-run', '--no-default-browser-check', '--disable-background-timer-throttling',
        '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--mute-audio',
        // 2D canvases drawn on the CPU: on the GPU, Chrome now and then rasterises a whole slice a few art
        // pixels differently when several run at once, so slices would not join exactly. About half as fast.
        '--disable-accelerated-2d-canvas',
        `--window-size=${WIDTH},${HEIGHT}`,
        `http://127.0.0.1:${port}/export.html?job=${s.j}&scene=${o.scene}&fps=${o.fps}&from=${s.from}&to=${s.to}&loop=${perLoop}`],
        { stdio: 'ignore' });
      chrome.on('error', error => fail(new Error('Could not start Chrome: ' + error.message)));
      chrome.on('exit', () => { if (s.next < s.to) fail(new Error(`Chrome for slice ${s.j} closed before its last frame (${s.next} of ${s.to})`)); });
      s.chrome = chrome;
    }
  });

  try {
    await Promise.race([Promise.all(slices.map(s => s.finished)), failed]);
  } finally {
    clearInterval(watchdog);
    server.close();
    for (const s of slices) if (s.chrome) kill(s.chrome);
  }
  const list = path.join(work, 'parts.txt');
  fs.writeFileSync(list, slices.map(s => `file '${s.file}'\n`).join(''));
  const joined = partial(out);
  await run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list,
    '-c', 'copy', '-movflags', '+faststart', joined], 'Joining the parts');
  complete(joined, out);
  console.log(`Loop drawn in ${seconds((Date.now() - started) / 1000)}: ${path.relative(ROOT, out)}`);
}

// One export per scene at a time: two would write the same files. The lock holds the owner's process id;
// a lock whose owner is no longer an export is taken over.
const alive = pid => { try { process.kill(pid, 0); return true; } catch (error) { return error.code === 'EPERM'; } };
// A lock's owner is only an export if that process still runs this tool: after a crash and a restart its
// number may belong to anything else.
// If ps cannot answer, the process is taken to be an export: better to refuse than to run twice.
function exporting(pid, scene) {
  if (!alive(pid)) return false;
  const ps = spawnSync('/bin/ps', ['-p', String(pid), '-o', 'command='], { encoding: 'utf8' });
  if (ps.error || (ps.status !== 0 && ps.status !== 1)) return true;
  // node running this tool for this scene (not an editor with the file open, nor another scene's export)
  const words = (ps.stdout || '').trim().split(/\s+/), at = words.findIndex(w => /(^|\/)export\.cjs$/.test(w));
  return at > 0 && /(^|\/)node$/.test(words[0]) && (scene === null || words.slice(at + 1).includes(scene));
}
function readLock(lock) {
  try { return Number(fs.readFileSync(lock, 'utf8').trim()) || null; } catch { return null; }
}
// The lock is read, judged and written only while holding a gate file, created exclusively, holding the
// holder's process id, and removed at once, so two exports starting together can never both take it. A gate
// whose holder has died (killed in that instant) is moved aside and checked: if what was moved is a live
// export's gate after all, it is put back.
const pause = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
function lockScene(dir, scene) {
  const lock = path.join(dir, '.export.lock'), gate = lock + '.gate';
  for (let attempt = 0; attempt < 200; attempt++) {
    let fd;
    try { fd = fs.openSync(gate, 'wx'); } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      const holder = readLock(gate);
      let age = 0;
      try { age = Math.abs(Date.now() - fs.statSync(gate).mtimeMs); } catch {}
      if (holder ? !exporting(holder, null) : age > 5000) {
        const aside = `${gate}.stale-${process.pid}`;
        try {
          fs.renameSync(gate, aside);
          const moved = readLock(aside);
          if (moved && moved !== holder && alive(moved)) fs.linkSync(aside, gate);
        } catch {}
        fs.rmSync(aside, { force: true });
      }
      pause(50);
      continue;
    }
    try {
      fs.writeSync(fd, String(process.pid));
      const owner = fs.existsSync(lock) ? readLock(lock) : null;
      if (owner && owner !== process.pid && exporting(owner, scene)) {
        throw new Error(`Scene already being exported by process ${owner} (if it is not, delete ${path.relative(ROOT, lock)})`);
      }
      fs.writeFileSync(lock, String(process.pid));
      live.lock = lock;
      return;
    } finally {
      fs.closeSync(fd);
      if (readLock(gate) === process.pid) fs.rmSync(gate, { force: true });
    }
  }
  throw new Error(`Could not take the export lock ${path.relative(ROOT, lock)}: if no export is running, delete ${path.relative(ROOT, gate)}`);
}

// Scratch folders of exports that were killed outright (and so could not clean up) are removed.
function clearOldScratch() {
  for (const name of fs.readdirSync(os.tmpdir())) {
    if (!name.startsWith('my-dawn-export-')) continue;
    const folder = path.join(os.tmpdir(), name), owner = readLock(path.join(folder, 'owner'));
    if (owner && alive(owner) && exporting(owner, null)) continue;
    let age = Infinity;
    try { age = Date.now() - fs.statSync(folder).mtimeMs; } catch {}
    if (owner || age > 3600000) fs.rmSync(folder, { recursive: true, force: true });
  }
}

async function main() {
  const o = options(process.argv.slice(2));
  const timeline = JSON.parse(fs.readFileSync(path.join(ROOT, 'timeline.json'), 'utf8'));
  const entry = timeline.scenes.find(e => e.id === o.scene);
  if (!entry) throw new Error('No scene ' + o.scene + ' in timeline.json');
  const scene = require(path.join(ROOT, 'sources', o.scene + '.cjs'));
  const perLoop = Math.round(entry.cycleSeconds * o.fps);
  if (Math.abs(perLoop - entry.cycleSeconds * o.fps) > 1e-6) throw new Error('A loop must last a whole number of frames');
  try { fs.accessSync(CHROME, fs.constants.X_OK); if (!fs.statSync(CHROME).isFile()) throw new Error(); }
  catch { throw new Error(`Chrome not found at ${CHROME} (set CHROME to the program inside the .app, …/Contents/MacOS/Google Chrome)`); }
  const dir = path.join(ROOT, 'renders', o.scene);
  fs.mkdirSync(dir, { recursive: true });
  lockScene(dir, o.scene);
  // Unfinished files of an export that was killed outright; with the lock held, nothing else writes them.
  for (const name of fs.readdirSync(dir)) if (/\.partial\.\w+$/.test(name)) fs.rmSync(path.join(dir, name), { force: true });

  // The render page holds only this scene (and the shared code), built in this export's scratch folder.
  clearOldScratch();
  live.work = fs.mkdtempSync(path.join(os.tmpdir(), 'my-dawn-export-'));
  fs.writeFileSync(path.join(live.work, 'owner'), String(process.pid));
  const pagePath = path.join(live.work, 'export.html');
  await run('python3', ['build_preview.py', '--export', '--scene', o.scene, pagePath], 'Building the render page');
  const page = fs.readFileSync(pagePath);
  if (o.frames) return renderLoop(o, page, Math.min(o.frames, perLoop), perLoop, path.join(dir, 'trial.mp4'));
  // The loop is reused only if it would come out the same: same page, same frame count, same encoding.
  const cycle = path.join(dir, 'cycle.mp4'), stamp = path.join(dir, 'cycle.json');
  const recipe = JSON.stringify({ page: crypto.createHash('sha256').update(page).digest('hex'),
    frames: perLoop, raster: 'cpu', encoder: encoderArgs({ ...o, jobs: 1 }).filter((a, i, all) => all[i - 1] !== '-threads') });
  if (fs.existsSync(cycle) && fs.existsSync(stamp) && fs.readFileSync(stamp, 'utf8') === recipe) console.log('Loop unchanged: reusing cycle.mp4');
  else {
    fs.rmSync(stamp, { force: true });
    await renderLoop(o, page, perLoop, perLoop, cycle);
    fs.writeFileSync(stamp, recipe);
  }

  // The sound, lossless. Short loops are already WAV; long shows are synthesized again, as long as
  // build_audio.py makes them (the longest loop of any scene with this sound).
  const sound = path.join(dir, 'sound.wav');
  const wav = path.join(ROOT, 'assets', 'audio', entry.sound + '.wav');
  const soundSeconds = Math.max(timeline.loopSeconds, ...timeline.scenes.filter(e => e.sound === entry.sound).map(e => e.cycleSeconds));
  const soundPart = partial(sound);
  if (fs.existsSync(wav)) fs.copyFileSync(wav, soundPart);
  else await run('uv', ['run', '--no-project', '--with', 'numpy', 'python', 'ambience.py', entry.sound,
    String(soundSeconds), soundPart], 'Synthesizing the sound');
  complete(soundPart, sound);

  // The moment the player's list shows (tools/lab.js makes the stills at the same phase), as a 1280x720
  // thumbnail. JPEG is BT.601 full range; the video is BT.709 limited range, so the colours are converted,
  // with exact rounding (without it the picture comes out about 2 levels darker).
  const poster = ((scene.posterPhase ?? POSTER_PHASE) % 1) * entry.cycleSeconds;
  const thumbnail = path.join(dir, 'thumbnail.jpg'), thumbPart = partial(thumbnail);
  await run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-ss', poster.toFixed(3), '-i', cycle,
    '-frames:v', '1', '-vf', 'scale=1280:720:flags=area+accurate_rnd+full_chroma_int:out_color_matrix=bt601:out_range=pc',
    '-q:v', '2', thumbPart], 'Thumbnail');
  complete(thumbPart, thumbnail);

  // Repeat picture and sound, each in its own loop, to the full length. The picture is copied as encoded;
  // the sound is encoded once over the whole length, so there is no seam in it, and fades out at the very
  // end. The looped sound is trimmed at the scene's offset, so it starts there and wraps around, as the
  // player does (seeking a looped input instead would break its timestamps at every wrap).
  const frames = Math.round((o.hours * 3600 + o.extra) * o.fps), length = frames / o.fps;
  const long = path.join(dir, `${o.scene}-${o.hours}h${o.extra ? o.extra + 's' : ''}.mp4`);
  const fade = Math.min(FADE_SECONDS, length / 4);
  const longPart = partial(long);
  // The sound's channel layout is stated, so ffmpeg has nothing to guess (and warn about).
  const channels = Number(spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=channels',
    '-of', 'csv=p=0', sound], { encoding: 'utf8' }).stdout) || 2;
  const started = Date.now();
  await run('ffmpeg', ['-hide_banner', '-loglevel', 'warning', '-y',
    '-stream_loop', '-1', '-i', cycle,
    '-stream_loop', '-1', '-ch_layout', channels === 1 ? 'mono' : 'stereo', '-i', sound,
    '-map', '0:v', '-map', '1:a', '-frames:v', String(frames), '-t', length.toFixed(6), '-c:v', 'copy',
    '-af', `atrim=start=${entry.soundOffsetSeconds ?? 0},asetpts=PTS-STARTPTS,aresample=48000,` +
      `afade=t=out:st=${(length - fade).toFixed(6)}:d=${fade.toFixed(6)}`,
    '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', longPart], 'Making the long video');
  complete(longPart, long);
  console.log(`${path.relative(ROOT, long)} made in ${seconds((Date.now() - started) / 1000)}`);
}

if (require.main === module) {
  main().then(cleanUp, error => { cleanUp(); console.error(error.message); process.exit(1); });
}
module.exports = { encoderArgs };

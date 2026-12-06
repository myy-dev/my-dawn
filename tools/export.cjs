'use strict';

// Render one scene to a YouTube-ready video: one full loop of the picture is drawn in headless Chrome by the
// same code the player runs, frame by frame, and encoded at 4K (each pixel doubled, so the pixel art stays
// sharp); its sound is joined, and the loop is repeated to the requested length with a thumbnail beside it.
//
//   node tools/export.cjs <scene> [--hours 8] [--extra 0] [--fps 30] [--jobs 3] [--crf 18] [--preset medium] [--frames N]
//
// Files go to renders/<scene>/: cycle.mp4 (one loop, picture only), sound.wav, thumbnail.jpg and
// <scene>-<hours>h.mp4. --extra adds seconds past the hours (8 h 4 s reads less like a cut). --frames renders only the first N frames of the loop, to try settings quickly.
// The loop is drawn again only when the render page or the encoding changed (cycle.json says).
// Needs Google Chrome, ffmpeg and, for the sound, uv (ambience.py uses numpy).
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const crypto = require('node:crypto');

const ROOT = path.join(__dirname, '..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const WIDTH = 1920, HEIGHT = 1080, FRAME_BYTES = WIDTH * HEIGHT * 4;

function options(argv) {
  const named = { hours: 8, extra: 0, fps: 30, jobs: 3, crf: 18, preset: 'medium', frames: null };
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const m = argv[i].match(/^--(\w+)$/);
    if (!m) { rest.push(argv[i]); continue; }
    if (!(m[1] in named)) throw new Error('Unknown option ' + argv[i]);
    const value = argv[++i];
    if (value === undefined) throw new Error(`--${m[1]} needs a value`);
    named[m[1]] = m[1] === 'preset' ? value : Number(value);
    if (m[1] !== 'preset' && !(named[m[1]] > 0 || (m[1] === 'extra' && named[m[1]] === 0))) throw new Error(`--${m[1]} needs a positive number`);
  }
  if (rest.length !== 1) throw new Error('Usage: node tools/export.cjs <scene> [--hours 8] [--fps 30] [--jobs 3]');
  return { scene: rest[0], ...named };
}

function run(command, args, label) {
  const result = spawnSync(command, args, { cwd: ROOT, stdio: ['ignore', 'inherit', 'inherit'] });
  if (result.status !== 0) throw new Error(`${label} failed (${command} exited ${result.status})`);
}

const seconds = s => s < 90 ? s.toFixed(0) + 's' : s < 5400 ? (s / 60).toFixed(1) + 'm' : (s / 3600).toFixed(2) + 'h';

// The x264 encoding of the 1080p frames at 4K: each pixel doubled, BT.709 limited range, a keyframe every 2 s.
function encoderArgs({ fps, crf, preset, jobs }) {
  return ['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${WIDTH}x${HEIGHT}`, '-r', String(fps), '-i', '-',
    '-vf', 'scale=3840:2160:flags=neighbor:out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709',
    '-c:v', 'libx264', '-preset', preset, '-crf', String(crf), '-g', String(fps * 2),
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    '-threads', String(Math.max(2, Math.floor(os.cpus().length / jobs)))];
}

// A render stops if no frame arrives for this long (a crashed tab leaves its browser process running).
const STALL_MS = 120000;
// Child processes and the scratch folder of the render in progress, cleaned up however it ends.
const live = { processes: new Set(), work: null };
// Each child leads its own process group, so Chrome's helper processes go with it.
const kill = child => { try { process.kill(-child.pid, 'SIGKILL'); } catch { child.kill('SIGKILL'); } };
function cleanUp() {
  for (const child of live.processes) kill(child);
  live.processes.clear();
  if (live.work) fs.rmSync(live.work, { recursive: true, force: true });
  live.work = null;
}
if (require.main === module) {
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { cleanUp(); process.exit(130); });
}

function child(command, args, options) {
  const process_ = spawn(command, args, { ...options, detached: true });
  live.processes.add(process_);
  process_.on('exit', () => live.processes.delete(process_));
  return process_;
}

// Draw frames [0, total) in `jobs` slices at once, each slice its own Chrome and its own ffmpeg encoding
// a part file; the parts are then joined without re-encoding. `page` is the render page's HTML.
async function renderLoop(o, page, total, out) {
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

  let done = 0, lastFrame = Date.now();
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
      const now = lastFrame = Date.now();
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
    if (Date.now() - lastFrame > STALL_MS) fail(new Error(`No frame for ${STALL_MS / 1000} s: a render page stalled or crashed`));
  }, 5000);
  server.listen(0, '127.0.0.1', () => {
    const port = server.address().port;
    for (const s of slices) {
      const chrome = child(CHROME, ['--headless=new', `--user-data-dir=${path.join(work, `chrome-${s.j}`)}`,
        '--no-first-run', '--no-default-browser-check', '--disable-background-timer-throttling',
        '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--mute-audio',
        `--window-size=${WIDTH},${HEIGHT}`,
        `http://127.0.0.1:${port}/export.html?job=${s.j}&scene=${o.scene}&fps=${o.fps}&from=${s.from}&to=${s.to}`],
        { stdio: 'ignore' });
      chrome.on('error', error => fail(new Error(`Could not start Chrome (${CHROME}): ${error.message}`)));
      chrome.on('exit', code => { if (s.next < s.to) fail(new Error(`Chrome for slice ${s.j} exited ${code}`)); });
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
  run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list,
    '-c', 'copy', '-movflags', '+faststart', out], 'Joining the parts');
  console.log(`Loop drawn in ${seconds((Date.now() - started) / 1000)}: ${path.relative(ROOT, out)}`);
}

async function main() {
  const o = options(process.argv.slice(2));
  const timeline = JSON.parse(fs.readFileSync(path.join(ROOT, 'timeline.json'), 'utf8'));
  const entry = timeline.scenes.find(e => e.id === o.scene);
  if (!entry) throw new Error('No scene ' + o.scene + ' in timeline.json');
  const scene = require(path.join(ROOT, 'sources', o.scene + '.cjs'));
  const perLoop = Math.round(entry.cycleSeconds * o.fps);
  if (Math.abs(perLoop - entry.cycleSeconds * o.fps) > 1e-6) throw new Error('A loop must last a whole number of frames');
  const dir = path.join(ROOT, 'renders', o.scene);
  fs.mkdirSync(dir, { recursive: true });

  // Each export builds its own render page in its own scratch folder, so two exports can run at once.
  live.work = fs.mkdtempSync(path.join(os.tmpdir(), 'my-dawn-export-'));
  const pagePath = path.join(live.work, 'export.html');
  run('python3', ['build_preview.py', '--export', pagePath], 'Building the render page');
  const page = fs.readFileSync(pagePath);
  if (o.frames) return renderLoop(o, page, Math.min(o.frames, perLoop), path.join(dir, 'trial.mp4'));
  // The loop is reused only if it would come out the same: same page, same frame count, same encoding.
  const cycle = path.join(dir, 'cycle.mp4'), stamp = path.join(dir, 'cycle.json');
  const recipe = JSON.stringify({ page: crypto.createHash('sha256').update(page).digest('hex'),
    frames: perLoop, encoder: encoderArgs({ ...o, jobs: 1 }).filter((a, i, all) => all[i - 1] !== '-threads') });
  if (fs.existsSync(cycle) && fs.existsSync(stamp) && fs.readFileSync(stamp, 'utf8') === recipe) console.log('Loop unchanged: reusing cycle.mp4');
  else {
    fs.rmSync(stamp, { force: true });
    await renderLoop(o, page, perLoop, cycle);
    fs.writeFileSync(stamp, recipe);
  }

  // The sound, lossless. Short loops are already WAV; long shows are synthesized again for their full length.
  const sound = path.join(dir, 'sound.wav');
  const wav = path.join(ROOT, 'assets', 'audio', entry.sound + '.wav');
  if (fs.existsSync(wav)) fs.copyFileSync(wav, sound);
  else run('uv', ['run', '--no-project', '--with', 'numpy', 'python', 'ambience.py', entry.sound,
    String(Math.max(24, entry.cycleSeconds)), sound], 'Synthesizing the sound');

  // The moment the player's list shows (tools/lab.js makes the stills at the same phase), as a 1280x720
  // thumbnail. JPEG is BT.601 full range; the video is BT.709 limited range, so the colours are converted.
  const poster = ((scene.posterPhase ?? .28) % 1) * entry.cycleSeconds;
  run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-ss', poster.toFixed(3), '-i', cycle,
    '-frames:v', '1', '-vf', 'scale=1280:720:flags=area:out_color_matrix=bt601:out_range=pc',
    '-q:v', '2', path.join(dir, 'thumbnail.jpg')], 'Thumbnail');

  // Repeat picture and sound, each in its own loop, to the full length. The picture is copied as encoded;
  // the sound is encoded once over the whole length, so there is no seam in it. The looped sound is
  // trimmed at the scene's offset, so it starts there and wraps around, as the player does (seeking a
  // looped input instead would break its timestamps at every wrap).
  const long = path.join(dir, `${o.scene}-${o.hours}h.mp4`);
  const length = o.hours * 3600 + o.extra, frames = Math.round(length * o.fps);
  const started = Date.now();
  run('ffmpeg', ['-hide_banner', '-loglevel', 'warning', '-y',
    '-stream_loop', '-1', '-i', cycle,
    '-stream_loop', '-1', '-i', sound,
    '-map', '0:v', '-map', '1:a', '-frames:v', String(frames), '-t', (frames / o.fps).toFixed(6), '-c:v', 'copy',
    '-af', `atrim=start=${entry.soundOffsetSeconds ?? 0},asetpts=PTS-STARTPTS,aresample=48000`, '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', long], 'Making the long video');
  console.log(`${path.relative(ROOT, long)} made in ${seconds((Date.now() - started) / 1000)}`);
}

if (require.main === module) {
  main().then(cleanUp, error => { cleanUp(); console.error(error.message); process.exit(1); });
}
module.exports = { encoderArgs };

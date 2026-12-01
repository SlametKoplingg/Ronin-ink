/* Headless gameplay capture for RONIN INK (fixed-step driver).
   Serves game/, drives chrome-headless-shell via CDP, loads
   index.html?demo=1&manual=1 and advances the game with
   window.__ronin.step(dt) at 30 fps of game time, screenshotting each
   step as JPEG. Node stdlib only. */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GAME_DIR = path.join(ROOT, 'game');
const OUT_DIR = path.join(ROOT, 'video', 'frames');
const PORT = 8471;
const CHROME = '/home/hatch/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell';
const GAME_SECONDS = Number(process.argv[2] || 14);
const STEP_FPS = 30;
const W = 640, H = 360;

fs.mkdirSync(OUT_DIR, { recursive: true });
for (const f of fs.readdirSync(OUT_DIR)) fs.unlinkSync(path.join(OUT_DIR, f));

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const p = path.join(GAME_DIR, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
  if (!p.startsWith(GAME_DIR)) { res.writeHead(403); res.end(); return; }
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  });
});
await new Promise(r => server.listen(PORT, '127.0.0.1', r));

const chrome = spawn(CHROME, [
  '--headless', '--no-sandbox', '--disable-gpu', '--enable-unsafe-swiftshader',
  '--use-gl=angle', '--use-angle=swiftshader',
  '--remote-debugging-port=9222', `--window-size=${W},${H}`, 'about:blank'
], { stdio: 'ignore' });

const sleep = ms => new Promise(r => setTimeout(r, ms));
const withTimeout = (p, ms, what) => Promise.race([p, sleep(ms).then(() => { throw new Error('TIMEOUT ' + what); })]);
let wsUrl = null;
for (let i = 0; i < 30; i++) {
  await sleep(500);
  try {
    const list = await (await fetch('http://127.0.0.1:9222/json')).json();
    const pg = list.find(t => t.type === 'page');
    if (pg) { wsUrl = pg.webSocketDebuggerUrl; break; }
  } catch { /* not up yet */ }
}
if (!wsUrl) { console.error('CDP_NOT_UP'); chrome.kill(); server.close(); process.exit(1); }
const ws = new WebSocket(wsUrl);
await withTimeout(new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('WS_ERROR')); }), 10000, 'ws-open');
let id = 0;
const pending = new Map();
const send = (method, params = {}) => withTimeout(new Promise((res, rej) => {
  const mid = ++id;
  pending.set(mid, { res, rej });
  ws.send(JSON.stringify({ id: mid, method, params }));
}), 60000, method);
ws.onmessage = ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id).res(m.result); pending.delete(m.id); }
};
const evalJs = async expr => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
  return r && r.result ? r.result.value : undefined;
};

await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/index.html?demo=1&manual=1` });
await sleep(4000);
console.log('BOOT', await evalJs(`JSON.stringify({three: typeof THREE, ronin: typeof window.__ronin, state: window.__ronin ? window.__ronin.state() : 'n/a'})`));

const total = Math.floor(GAME_SECONDS * STEP_FPS);
const dt = 1 / STEP_FPS;
const frameTimes = [];
for (let i = 0; i < total; i++) {
  const st = await evalJs(`JSON.stringify(window.__ronin.step(${dt}))`);
  const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 78 });
  if (shot && shot.data) fs.writeFileSync(path.join(OUT_DIR, `frame-${String(i).padStart(4, '0')}.jpg`), Buffer.from(shot.data, 'base64'));
  try { frameTimes.push({ frame: i, ...JSON.parse(st) }); } catch { frameTimes.push({ frame: i }); }
  if (i % 8 === 0) console.log(`frame ${i}/${total}`, st);
}
// Save per-frame game times + the SFX event log (for the video SFX mix).
fs.writeFileSync(path.join(ROOT, 'video', 'frame-times.json'), JSON.stringify(frameTimes));
const sfxLog = await evalJs(`JSON.stringify(window.__ronin.sfx())`);
fs.writeFileSync(path.join(ROOT, 'video', 'sfx-events.json'), sfxLog || '[]');
console.log('SFX events:', sfxLog ? JSON.parse(sfxLog).length : 0);
console.log('FINAL', await evalJs(`JSON.stringify({s: window.__ronin.state(), score: window.__ronin.score(), wave: window.__ronin.wave(), hp: window.__ronin.hp(), foes: window.__ronin.foes()})`));
ws.close();
chrome.kill();
server.close();
console.log('DONE frames=', total);

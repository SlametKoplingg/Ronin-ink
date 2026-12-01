/* SFX track synthesizer for RONIN INK (video edit).
   Reads video/sfx-events.json (game SFX events with game times, logged by
   game.js) + video/frame-times.json (game time per captured frame) and
   synthesizes the exact same sounds the game makes (WebAudio swoosh/thud),
   placed at the matching video times, into video/sfx-track.wav (48 kHz
   stereo) for main.ts to mix under the BGM.
   Video timing: the gameplay clip starts at video time GAMEPLAY_START
   (main.ts: PROMPT_S + WORK_S - 2*XFADE = 3 + 5 - 1 = 7.0 s) and is built
   from frames starting at frame-0007. An event at game time t plays at
   video time GAMEPLAY_START + (clip time of the frame whose game time is t).
   Node stdlib only. Run: node video/sfx-synth.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SR = 48000;
const GAMEPLAY_START = 7.0; // video time where the gameplay clip starts (see main.ts)
const FIRST_FRAME = 7; // gameplay clip starts at frame-0007 (title-screen frames dropped)

const events = JSON.parse(fs.readFileSync(path.join(ROOT, 'video', 'sfx-events.json'), 'utf8'));
const frames = JSON.parse(fs.readFileSync(path.join(ROOT, 'video', 'frame-times.json'), 'utf8'));
if (!Array.isArray(events) || !Array.isArray(frames) || frames.length === 0) {
  console.error('sfx-synth: missing or empty sfx-events.json / frame-times.json');
  process.exit(1);
}
// Game time per frame (index = frame number). Times are monotonic.
const frameTime = new Map(frames.map(f => [f.frame, f.time]));
const lastFrame = frames[frames.length - 1].frame;
const clipFrames = lastFrame - FIRST_FRAME + 1;
const clipDur = clipFrames / 30;
const videoDur = GAMEPLAY_START + clipDur;
const T0 = frameTime.get(FIRST_FRAME);
if (T0 === undefined) { console.error('sfx-synth: no time for frame ' + FIRST_FRAME); process.exit(1); }

// Map a game time to a clip time (seconds into the gameplay clip) by
// interpolating between the recorded per-frame game times. Hit-stop makes
// game time advance slower than frame count, so a plain t - T0 is wrong.
function clipTimeOf(t) {
  if (t < T0) return -1;
  // Find the frame whose time brackets t.
  let lo = FIRST_FRAME, hi = lastFrame;
  if (t > frameTime.get(lastFrame)) return clipDur + 1;
  while (lo < hi) {
    const mid = Math.floor((lo + hi + 1) / 2);
    if (frameTime.get(mid) <= t) lo = mid; else hi = mid - 1;
  }
  const tLo = frameTime.get(lo);
  const tHi = frameTime.get(Math.min(lo + 1, lastFrame));
  const frac = tHi > tLo ? (t - tLo) / (tHi - tLo) : 0;
  return (lo - FIRST_FRAME + frac) / 30;
}

// --- synthesis helpers (mirror game.js WebAudio) ---
function biquadBandpass(f, q) {
  const w0 = 2 * Math.PI * f / SR, alpha = Math.sin(w0) / (2 * q), c = Math.cos(w0);
  const a0 = 1 + alpha;
  return { b0: alpha / a0, b1: 0, b2: -alpha / a0, a1: -2 * c / a0, a2: (1 - alpha) / a0 };
}
function synthSwoosh(ev, mix) {
  const { f0, f1, dur, vol, q } = ev;
  const n = Math.max(1, Math.round(dur * SR));
  const start = Math.round(ev.videoTime * SR);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0, coef = biquadBandpass(f0, q);
  for (let j = 0; j < n; j++) {
    const t = j / SR;
    if (j % 8 === 0) coef = biquadBandpass(f0 * Math.pow(f1 / f0, t / dur), q);
    const x = Math.random() * 2 - 1;
    const y = coef.b0 * x + coef.b1 * x1 + coef.b2 * x2 - coef.a1 * y1 - coef.a2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    const g = t < dur * 0.3
      ? 0.0001 * Math.pow(vol / 0.0001, t / (dur * 0.3))
      : vol * Math.pow(0.0001 / vol, (t - dur * 0.3) / (dur * 0.7));
    const idx = start + j;
    if (idx < mix.length) mix[idx] += y * g;
  }
}
function synthThud(ev, mix) {
  const { f, dur, vol } = ev;
  const n = Math.max(1, Math.round(dur * SR));
  const start = Math.round(ev.videoTime * SR);
  let phase = 0;
  for (let j = 0; j < n; j++) {
    const t = j / SR;
    const freq = f * Math.pow(0.4, t / dur);
    phase += 2 * Math.PI * freq / SR;
    const g = vol * Math.pow(0.0001 / vol, t / dur);
    const idx = start + j;
    if (idx < mix.length) mix[idx] += Math.sin(phase) * g;
  }
}

// Place events on the video timeline.
// The game's quiet cues are masked by the video BGM (volume 0.3): the
// enemy wind-up is vol 0.12 and the dash is bandpassed noise at vol 0.5.
// Bandpassed noise is inherently ~15 dB under the slash thuds, so a small
// boost is not enough: the wind-up needs vol 0.9 and the dash vol 1.0 to
// actually poke through the BGM. The slash sounds stay at the game's own
// levels (already prominent). Peak stays under 1.0; main.ts also limits.
const VOL_BOOST = { '400>900': 7.5, '300>1400': 2.0 };
const mixLen = Math.ceil((videoDur + 0.5) * SR);
const mix = new Float32Array(mixLen);
let placed = 0, dropped = 0;
const counts = {};
for (const ev of events) {
  const ct = clipTimeOf(ev.t);
  const vt = GAMEPLAY_START + ct;
  if (ct < 0 || vt > videoDur) { dropped++; continue; }
  ev.videoTime = vt;
  counts[ev.kind] = (counts[ev.kind] || 0) + 1;
  if (ev.kind === 'swoosh') {
    const b = VOL_BOOST[`${ev.f0}>${ev.f1}`];
    if (b) ev.vol = Math.min(1, ev.vol * b);
    synthSwoosh(ev, mix);
  } else if (ev.kind === 'thud') synthThud(ev, mix);
  placed++;
}

// Peak (for the report) + clamp.
let peak = 0;
for (let i = 0; i < mix.length; i++) { const a = Math.abs(mix[i]); if (a > peak) peak = a; }

// Write 16-bit PCM stereo WAV.
const samples = mix.length;
const dataSize = samples * 2 * 2; // 2 channels x 2 bytes
const buf = Buffer.alloc(44 + dataSize);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + dataSize, 4); buf.write('WAVE', 8);
buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); // PCM
buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28);
buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
buf.write('data', 36); buf.writeUInt32LE(dataSize, 40);
for (let i = 0; i < samples; i++) {
  const v = Math.max(-1, Math.min(1, mix[i]));
  const s = Math.round(v * 32767);
  buf.writeInt16LE(s, 44 + i * 4);
  buf.writeInt16LE(s, 44 + i * 4 + 2);
}
fs.writeFileSync(path.join(ROOT, 'video', 'sfx-track.wav'), buf);
console.log(`sfx-synth: events=${events.length} placed=${placed} dropped=${dropped} counts=${JSON.stringify(counts)} peak=${peak.toFixed(3)} videoDur=${videoDur.toFixed(2)}s wrote video/sfx-track.wav (${buf.length} B)`);

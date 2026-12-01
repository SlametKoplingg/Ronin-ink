/* RONIN INK — adapted build, written in the build session.
   Third-person 3D samurai in a bamboo forest. Three.js r128, vendored
   locally (game/three.min.js). No network at runtime. */
(() => {
'use strict';
const V3 = THREE.Vector3, TAU = Math.PI * 2;
const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU; return d; };
const ARENA = 24, RUN = 7.4, SLASH_DUR = 0.3, SLASH_CD = 0.34, DASH_DUR = 0.2, DASH_CD = 1, DASH_SPEED = 27;
const DEMO = new URLSearchParams(location.search).has('demo');
const MANUAL = new URLSearchParams(location.search).has('manual');

/* ---------- renderer / scene ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);

const FOG = 0xb9d1a2;
const scene = new THREE.Scene();
scene.background = new THREE.Color(FOG);
scene.fog = new THREE.FogExp2(FOG, 0.03);
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 200);
camera.position.set(0, 5, -9);

scene.add(new THREE.HemisphereLight(0xfff6d8, 0x3f5a2c, 0.95));
const sun = new THREE.DirectionalLight(0xfff0c0, 1.15);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
const sc = sun.shadow.camera;
sc.left = sc.bottom = -26; sc.right = sc.top = 26; sc.near = 1; sc.far = 100;
sun.shadow.bias = -0.0006;
scene.add(sun, sun.target);
const SUNDIR = new V3(-0.45, 1, -0.35).normalize();

/* ---------- grass ground ---------- */
{
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#4a7a32'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2800; i++) {
    g.strokeStyle = 'hsla(' + (85 + rand(-12, 15)) + ',' + rand(35, 55) + '%,' + rand(22, 42) + '%,.6)';
    const x = rand(0, 256), y = rand(0, 256);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + rand(-3, 3), y - rand(3, 9)); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(60, 60); t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshLambertMaterial({ map: t }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true; scene.add(m);
}

/* ---------- bamboo forest, grass, sun shafts, leaves ---------- */
const shafts = [];
{
  const bgeo = new THREE.CylinderGeometry(0.1, 0.13, 16, 7, 15, false);
  bgeo.translate(0, 8, 0);
  const bp = bgeo.attributes.position, col = [];
  for (let i = 0; i < bp.count; i++) {
    const row = Math.round(bp.getY(i) / (16 / 15)), k = row % 3 === 0 ? 0.55 : 1;
    col.push(k, k, k);
  }
  bgeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const BN = 1800;
  const bam = new THREE.InstancedMesh(bgeo, new THREE.MeshLambertMaterial({ vertexColors: true }), BN);
  const leafGeo = new THREE.ConeGeometry(0.85, 1.5, 5);
  const leaf = new THREE.InstancedMesh(leafGeo, new THREE.MeshLambertMaterial(), BN * 2);
  const d = new THREE.Object3D(), cc = new THREE.Color();
  for (let i = 0; i < BN; i++) {
    const a = rand(0, TAU), r = ARENA + 1.5 + Math.pow(Math.random(), 1.6) * 72;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, s = rand(0.8, 1.5), ys = rand(0.9, 1.4);
    d.position.set(x, -0.2, z); d.rotation.set(rand(-0.05, 0.05), 0, rand(-0.05, 0.05)); d.scale.set(s, ys, s);
    d.updateMatrix(); bam.setMatrixAt(i, d.matrix);
    cc.setHSL(rand(0.19, 0.27), rand(0.4, 0.6), rand(0.28, 0.42)); bam.setColorAt(i, cc);
    for (let j = 0; j < 2; j++) {
      d.position.set(x + rand(-0.3, 0.3), rand(7, 15.5) * ys, z + rand(-0.3, 0.3));
      d.rotation.set(rand(-0.6, 0.6), rand(0, TAU), rand(-0.6, 0.6)); d.scale.setScalar(rand(0.8, 1.4));
      d.updateMatrix(); leaf.setMatrixAt(i * 2 + j, d.matrix);
      cc.setHSL(rand(0.2, 0.29), rand(0.5, 0.7), rand(0.3, 0.45)); leaf.setColorAt(i * 2 + j, cc);
    }
  }
  bam.castShadow = true; bam.frustumCulled = false; leaf.frustumCulled = false;
  scene.add(bam, leaf);

  const ggeo = new THREE.ConeGeometry(0.07, 0.6, 3); ggeo.translate(0, 0.3, 0);
  const GN = 9000, grass = new THREE.InstancedMesh(ggeo, new THREE.MeshLambertMaterial(), GN);
  for (let i = 0; i < GN; i++) {
    const a = rand(0, TAU), r = Math.sqrt(Math.random()) * 50;
    d.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); d.rotation.set(rand(-0.3, 0.3), rand(0, TAU), rand(-0.3, 0.3));
    d.scale.set(1, rand(0.6, 1.7), 1); d.updateMatrix(); grass.setMatrixAt(i, d.matrix);
    cc.setHSL(rand(0.2, 0.3), rand(0.5, 0.7), rand(0.25, 0.42)); grass.setColorAt(i, cc);
  }
  grass.frustumCulled = false; scene.add(grass);

  const st = document.createElement('canvas'); st.width = 64; st.height = 256;
  const sg = st.getContext('2d');
  let gr = sg.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, 'rgba(255,245,200,.9)'); gr.addColorStop(1, 'rgba(255,245,200,0)');
  sg.fillStyle = gr; sg.fillRect(0, 0, 64, 256);
  gr = sg.createLinearGradient(0, 0, 64, 0);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  sg.globalCompositeOperation = 'destination-in'; sg.fillStyle = gr; sg.fillRect(0, 0, 64, 256);
  const tex = new THREE.CanvasTexture(st);
  const sgeo = new THREE.PlaneGeometry(3.6, 26); sgeo.translate(0, 13, 0);
  for (let i = 0; i < 12; i++) {
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, opacity: 0.3, fog: false });
    const a = rand(0, TAU), r = rand(5, 38), x = Math.cos(a) * r, z = Math.sin(a) * r, s = rand(0.8, 1.6);
    const A = new THREE.Mesh(sgeo, mat); A.position.set(x, 0, z); A.rotation.z = 0.4; A.scale.set(s, 1, 1);
    const B = new THREE.Mesh(sgeo, mat); B.position.set(x, 0, z); B.rotation.set(-0.3, Math.PI / 2, 0); B.scale.set(s, 1, 1);
    A.frustumCulled = B.frustumCulled = false;
    scene.add(A, B); shafts.push({ mat, ph: rand(0, TAU), base: rand(0.2, 0.38) });
  }
}
const LN = 200, leaves = [];
const leafM = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.3, 0.11), new THREE.MeshLambertMaterial({ color: 0xa9c94d, side: THREE.DoubleSide }), LN);
leafM.frustumCulled = false; scene.add(leafM);
for (let i = 0; i < LN; i++) leaves.push({ x: rand(-30, 30), y: rand(0, 16), z: rand(-30, 30), vy: rand(0.6, 1.3), ph: rand(0, TAU), sp: rand(1, 2.4) });

/* ---------- shared geometry / materials ---------- */
const G = {
  leg: new THREE.BoxGeometry(0.2, 0.8, 0.24).translate(0, -0.4, 0),
  torso: new THREE.BoxGeometry(0.56, 0.66, 0.34),
  belt: new THREE.BoxGeometry(0.6, 0.1, 0.38),
  head: new THREE.SphereGeometry(0.17, 10, 8),
  kasa: new THREE.ConeGeometry(0.5, 0.26, 14),
  helm: new THREE.SphereGeometry(0.2, 10, 6, 0, TAU, 0, Math.PI / 2),
  crest: new THREE.BoxGeometry(0.46, 0.05, 0.05),
  eye: new THREE.BoxGeometry(0.2, 0.05, 0.02),
  scarf: new THREE.BoxGeometry(0.36, 0.1, 0.36),
  arm: new THREE.BoxGeometry(0.14, 0.58, 0.14).translate(0, -0.29, 0),
  hilt: new THREE.BoxGeometry(0.055, 0.22, 0.055).translate(0, -0.6, 0),
  guard: new THREE.BoxGeometry(0.15, 0.025, 0.15).translate(0, -0.72, 0),
  blade: new THREE.BoxGeometry(0.03, 1.0, 0.075).translate(0, -1.23, 0),
  blob: new THREE.CircleGeometry(0.6, 12)
};
const M = {
  skin: new THREE.MeshLambertMaterial({ color: 0xe2b890 }),
  straw: new THREE.MeshLambertMaterial({ color: 0xd9c37a }),
  wood: new THREE.MeshLambertMaterial({ color: 0x3a2418 }),
  gold: new THREE.MeshLambertMaterial({ color: 0xc9a24a }),
  steel: new THREE.MeshLambertMaterial({ color: 0xe8eef5, emissive: 0x333b44 }),
  blob: new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false })
};

function makeFighter(o) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const mc = new THREE.MeshLambertMaterial({ color: o.cloth }), ma = new THREE.MeshLambertMaterial({ color: o.accent }), mp = new THREE.MeshLambertMaterial({ color: o.pants });
  const add = (g, m, x, y, z, par) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); (par || body).add(q); return q; };
  const legL = new THREE.Group(), legR = new THREE.Group();
  legL.position.set(-0.14, 0.85, 0); legR.position.set(0.14, 0.85, 0); body.add(legL, legR);
  add(G.leg, mp, 0, 0, 0, legL); add(G.leg, mp, 0, 0, 0, legR);
  add(G.torso, mc, 0, 1.2, 0); add(G.belt, ma, 0, 0.9, 0);
  add(G.head, o.hat === 'hood' ? mc : M.skin, 0, 1.72, 0);
  if (o.hat === 'kasa') add(G.kasa, M.straw, 0, 1.93, 0);
  else if (o.hat === 'kabuto') { add(G.helm, mp, 0, 1.74, 0); add(G.crest, M.gold, 0, 2.02, 0); }
  else { add(G.eye, M.skin, 0, 1.73, 0.15); add(G.scarf, ma, 0, 1.53, 0); }
  const armL = new THREE.Group(), armR = new THREE.Group();
  armL.position.set(-0.37, 1.47, 0); armR.position.set(0.37, 1.47, 0); body.add(armL, armR);
  add(G.arm, mc, 0, 0, 0, armL); add(G.arm, mc, 0, 0, 0, armR);
  add(G.hilt, M.wood, 0, 0, 0, armR); add(G.guard, M.gold, 0, 0, 0, armR); add(G.blade, M.steel, 0, 0, 0, armR);
  return { root, body, legL, legR, armL, armR, mats: [mc, ma], ph: rand(0, 6) };
}
function poseFighter(f, dt, spd) {
  f.ph += dt * (2 + spd * 1.3);
  const s = Math.sin(f.ph) * Math.min(1, spd / 4);
  f.legL.rotation.x = s * 0.8; f.legR.rotation.x = -s * 0.8;
  f.armL.rotation.x = -s * 0.6;
  f.body.position.y = Math.abs(s) * 0.06;
}
function setEm(mats, r, g) { for (const m of mats) m.emissive.setRGB(r, g, g); }

/* ---------- player ---------- */
const P = {
  f: makeFighter({ cloth: 0x2a3560, accent: 0xc0302f, pants: 0x15182b, hat: 'kasa' }),
  pos: new V3(), vel: new V3(), face: 0, hp: 100, slashT: -1, slashCd: 0, sdir: -1, hitDone: true,
  dashT: 0, dashCd: 0, dashDir: new V3(), inv: 0, ghostT: 0, flash: 0
};
P.f.root.traverse(o => { if (o.isMesh) o.castShadow = true; });
scene.add(P.f.root);

/* ---------- particles, decals, ghosts, ink arcs ---------- */
const PN = 900, parts = [];
for (let i = 0; i < PN; i++) parts.push({ life: 0, on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0.1, blood: false });
const pm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), PN);
pm.frustumCulled = false; scene.add(pm);
{ const c = new THREE.Color(1, 1, 1), a = pm.instanceMatrix.array; for (let i = 0; i < PN; i++) { pm.setColorAt(i, c); a[i * 16] = a[i * 16 + 5] = a[i * 16 + 10] = 0; a[i * 16 + 15] = 1; } }
let pp = 0, cDirty = false;
const BC = [0xb30f0f, 0xd81b1b, 0x7d0a0a, 0xe83a2a].map(h => new THREE.Color(h)), INK = new THREE.Color(0x0d0d10);

function emit(x, y, z, vx, vy, vz, col, s, life, blood) {
  const i = pp; pp = (pp + 1) % PN; const p = parts[i];
  p.life = life; p.on = true; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.s = s; p.blood = blood;
  pm.setColorAt(i, col); cDirty = true;
}
function blood(x, y, z, dx, dz, n) {
  for (let i = 0; i < n; i++)
    emit(x, y + rand(-0.3, 0.3), z, dx * rand(2, 8) + rand(-3, 3), rand(1, 7), dz * rand(2, 8) + rand(-3, 3), BC[(Math.random() * 4) | 0], rand(0.07, 0.17), rand(0.6, 1.2), true);
}
const DN = 260, dec = new THREE.InstancedMesh(new THREE.CircleGeometry(0.5, 9).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0x6e0b0b, transparent: true, opacity: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), DN);
dec.frustumCulled = false; scene.add(dec);
{ const a = dec.instanceMatrix.array; for (let i = 0; i < DN; i++) { a[i * 16] = a[i * 16 + 5] = a[i * 16 + 10] = 0; a[i * 16 + 15] = 1; } }
let di = 0; const dd = new THREE.Object3D();
function decal(x, z, s) {
  dd.position.set(x, 0.03, z); dd.rotation.set(0, rand(0, TAU), 0); dd.scale.set(s, 1, s * rand(0.6, 1)); dd.updateMatrix();
  dec.setMatrixAt(di, dd.matrix); di = (di + 1) % DN; dec.instanceMatrix.needsUpdate = true;
}

const GNUM = 14, ghosts = []; let gi = 0;
for (let i = 0; i < GNUM; i++) {
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0x3a4a78, transparent: true, opacity: 0, depthWrite: false });
  const a = (geo, x, y, z, rx) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx || 0; g.add(o); };
  a(G.torso, 0, 1.2, 0); a(G.head, 0, 1.72, 0); a(G.leg, -0.14, 0.85, 0, 0.6); a(G.leg, 0.14, 0.85, 0, -0.6);
  a(G.arm, 0.37, 1.47, 0, -1.2); a(G.blade, 0.37, 1.47, 0, -1.2);
  g.visible = false; scene.add(g); ghosts.push({ g, m, life: 0 });
}
function spawnGhost() {
  const gh = ghosts[gi++ % GNUM];
  gh.g.position.set(P.pos.x, 0, P.pos.z); gh.g.rotation.y = P.face; gh.g.visible = true; gh.life = 0.4;
}

const SEGS = 30;
const arcBase = (() => {
  const pos = [], uv = [], idx = [], span = 2.7, R = 2.3;
  for (let i = 0; i <= SEGS; i++) {
    const t = i / SEGS, a = -span / 2 + span * t, w = 0.08 + 0.62 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.75)), 0.8);
    const r0 = R - w / 2, r1 = R + w / 2, s = Math.sin(a), c = Math.cos(a);
    pos.push(s * r0, 0, c * r0, s * r1, 0, c * r1); uv.push(t, 0, t, 1);
    if (i < SEGS) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); return g;
})();
const inkTex = (() => {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d'), img = g.createImageData(256, 64), d = img.data, rn = [];
  for (let y = 0; y < 64; y++) rn.push(Math.random());
  for (let y = 0; y < 64; y++) for (let x = 0; x < 256; x++) {
    const v = y / 63, edge = Math.min(v, 1 - v) * 2, tx = x / 255;
    const a = clamp(edge * 2.2 - rn[y] * tx * 1.3 + 0.1 - Math.random() * 0.15, 0, 1), i = (y * 256 + x) * 4;
    d[i] = 18; d[i + 1] = 16; d[i + 2] = 20; d[i + 3] = a * 255;
  }
  g.putImageData(img, 0, 0); return new THREE.CanvasTexture(c);
})();
const arcMat = new THREE.MeshBasicMaterial({ map: inkTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
const arcs = [];
function spawnArc() {
  const geo = arcBase.clone(), mat = arcMat.clone(), mesh = new THREE.Mesh(geo, mat);
  mesh.scale.x = -P.sdir; mesh.rotation.z = 0.32; mesh.position.y = 1.15; mesh.renderOrder = 5; mesh.frustumCulled = false;
  const g = new THREE.Group(); g.position.set(P.pos.x, 0, P.pos.z); g.rotation.y = P.face; g.add(mesh); scene.add(g);
  arcs.push({ g, geo, mat, mesh, age: 0 });
  for (let i = 0; i < 14; i++) {
    const a = P.face + rand(-1.2, 1.2);
    emit(P.pos.x + Math.sin(a) * 2.3, 1.1 + rand(-0.3, 0.5), P.pos.z + Math.cos(a) * 2.3, Math.sin(a) * rand(2, 6), rand(0.5, 3), Math.cos(a) * rand(2, 6), INK, rand(0.05, 0.12), rand(0.3, 0.6), false);
  }
}

/* ---------- audio ---------- */
let AC = null, noiseBuf = null;
// SFX event log (for the video edit): every swoosh/thud is recorded with
// its game time + params, even when no AudioContext exists (headless
// capture), so the video can carry the exact same sounds, in sync.
const SFX_LOG = [];
function audio() {
  if (!AC) {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    AC = new C(); const n = AC.sampleRate; noiseBuf = AC.createBuffer(1, n, AC.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  }
  if (AC.state === 'suspended') AC.resume();
}
function swoosh(f0, f1, dur, vol, q) {
  SFX_LOG.push({ t: time, kind: 'swoosh', f0, f1, dur, vol, q: q || 1.2 });
  if (!AC) return; const t = AC.currentTime, s = AC.createBufferSource();
  s.buffer = noiseBuf; const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q || 1.2;
  bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = AC.createGain(); g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(bp); bp.connect(g); g.connect(AC.destination); s.start(t, Math.random() * 0.5, dur + 0.05);
}
function thud(f, dur, vol) {
  SFX_LOG.push({ t: time, kind: 'thud', f, dur, vol });
  if (!AC) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.4, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.02);
}

/* ---------- state ---------- */
const el = { hpf: $('hpf'), dashf: $('dashf'), dasht: $('dasht'), score: $('score'), wave: $('wave'), combo: $('combo'), banner: $('banner'), hurt: $('hurt'), hud: $('hud'), title: $('title'), over: $('over'), overscore: $('overscore'), overinfo: $('overinfo') };
let state = 'title', time = 0, score = 0, wave = 0, combo = 0, comboT = 0, shake = 0, hitStop = 0;
let slashBuf = 0, dashBuf = 0, bannerT = 0, waveDelay = 1, toSpawn = 0, spawnT = 0, spawnGap = 0.6, waveClear = true;
let camYaw = 0, fov = 60, hurtA = 0, foes = 0, best = 0;
try { best = +localStorage.getItem('ronin-ink-best') || 0; } catch (e) {}
const enemies = [], keys = new Set();

function showBanner(t) { el.banner.textContent = t; bannerT = 2.2; }
function removeEnemy(e) {
  scene.remove(e.f.root); e.f.mats.forEach(m => m.dispose());
}
function start() {
  enemies.forEach(removeEnemy); enemies.length = 0;
  arcs.forEach(a => { scene.remove(a.g); a.geo.dispose(); a.mat.dispose(); }); arcs.length = 0;
  for (const p of parts) p.life = 0;
  P.pos.set(0, 0, 0); P.vel.set(0, 0, 0); P.face = 0; P.hp = 100; P.slashT = -1; P.slashCd = 0; P.dashT = 0; P.dashCd = 0; P.inv = 0; P.hitDone = true;
  P.f.root.rotation.x = 0; P.f.root.position.y = 0; P.f.root.visible = true; setEm(P.f.mats, 0, 0);
  score = 0; wave = 0; combo = 0; toSpawn = 0; waveDelay = 1; waveClear = true; hurtA = 0; slashBuf = dashBuf = 0; camYaw = 0;
  state = 'play'; el.title.style.display = 'none'; el.over.style.display = 'none'; el.hud.style.display = 'block';
}
function gameOver() {
  state = 'over'; el.hud.style.display = 'none';
  if (score > best) { best = score; try { localStorage.setItem('ronin-ink-best', best); } catch (e) {} }
  el.overscore.textContent = score.toLocaleString();
  el.overinfo.textContent = 'Reached wave ' + wave + '  ·  Best ' + best.toLocaleString();
  el.over.style.display = 'flex';
}
function nextWave() {
  wave++; waveClear = false; toSpawn = 3 + 2 * (wave - 1);
  spawnGap = Math.max(0.12, 0.7 - 0.03 * wave); spawnT = 0; showBanner('WAVE ' + wave);
}

/* ---------- player actions ---------- */
function hurt(dmg, ex, ez) {
  P.hp -= dmg; P.inv = 0.8; shake = 0.9; P.flash = 0.15; combo = 0; hurtA = 1;
  const dx = P.pos.x - ex, dz = P.pos.z - ez, d = Math.hypot(dx, dz) || 1;
  blood(P.pos.x, 1.2, P.pos.z, dx / d, dz / d, 16);
  P.vel.x += dx / d * 7; P.vel.z += dz / d * 7;
  thud(80, 0.3, 0.9); swoosh(900, 180, 0.25, 0.5);
  if (P.hp <= 0) { P.hp = 0; gameOver(); }
}
function startSlash(mx, mz, moving) {
  let target = null, bd = 5.5;
  for (const e of enemies) if (e.state !== 'dead') {
    const d = Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z);
    if (d < bd) { bd = d; target = e; }
  }
  if (target) P.face = Math.atan2(target.pos.x - P.pos.x, target.pos.z - P.pos.z);
  else if (moving) P.face = Math.atan2(mx, mz);
  P.slashT = 0; P.slashCd = SLASH_CD; P.sdir *= -1; P.hitDone = false;
  P.vel.x += Math.sin(P.face) * 6; P.vel.z += Math.cos(P.face) * 6;
  spawnArc(); swoosh(500, 2600, 0.22, 0.5);
}
function damageEnemy(e, dx, dz) {
  e.hp--; e.flash = 0.12;
  blood(e.pos.x, 1.2, e.pos.z, dx, dz, e.hp <= 0 ? 48 : 22);
  hitStop = e.hp <= 0 ? 0.07 : 0.045; shake = Math.max(shake, 0.25);
  if (e.hp <= 0) {
    e.state = 'dead'; e.dead = 0; e.vel.set(dx * 9, 0, dz * 9); e.blob.visible = false;
    combo++; comboT = 2.5; score += Math.round((e.sam ? 200 : 100) * (1 + Math.min(combo - 1, 20) * 0.1));
  } else { e.state = 'stagger'; e.t = 0; e.vel.set(dx * 10, 0, dz * 10); }
}
function slashHit() {
  let hit = 0;
  for (const e of enemies) {
    if (e.state === 'dead') continue;
    const dx = e.pos.x - P.pos.x, dz = e.pos.z - P.pos.z, d = Math.hypot(dx, dz) || 1e-4;
    if (d > 3.4) continue;
    if (d > 1.1 && Math.abs(angDiff(P.face, Math.atan2(dx, dz))) > 1.35) continue;
    damageEnemy(e, dx / d, dz / d); hit++;
  }
  if (hit) { swoosh(2600, 500, 0.14, 0.7, 2); thud(150, 0.14, 0.7); }
}

function updatePlayer(dt) {
  if (keys.has('KeyQ')) camYaw += 2 * dt;
  if (keys.has('KeyE')) camYaw -= 2 * dt;
  const ix = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  const iz = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
  const fx = Math.sin(camYaw), fz = Math.cos(camYaw);
  let mx = fx * iz - fz * ix, mz = fz * iz + fx * ix; const ml = Math.hypot(mx, mz);
  if (ml > 0) { mx /= ml; mz /= ml; }
  slashBuf -= dt; dashBuf -= dt; P.slashCd -= dt; P.dashCd -= dt; P.inv -= dt; P.flash -= dt;

  if (dashBuf > 0 && P.dashCd <= 0 && P.dashT <= 0) {
    dashBuf = 0;
    const dx = ml > 0 ? mx : Math.sin(P.face), dz = ml > 0 ? mz : Math.cos(P.face);
    P.dashDir.set(dx, 0, dz); P.dashT = DASH_DUR; P.dashCd = DASH_CD; P.inv = Math.max(P.inv, DASH_DUR + 0.1);
    P.face = Math.atan2(dx, dz); P.slashT = -1; P.ghostT = 0; swoosh(300, 1400, 0.3, 0.5, 0.8);
  }
  if (slashBuf > 0 && P.slashCd <= 0 && P.dashT <= 0 && P.slashT < 0) { slashBuf = 0; startSlash(mx, mz, ml > 0); }

  if (P.dashT > 0) {
    P.dashT -= dt;
    const p = 1 - Math.max(0, P.dashT) / DASH_DUR, v = DASH_SPEED * (1 - 0.75 * p * p);
    P.vel.set(P.dashDir.x * v, 0, P.dashDir.z * v);
    P.ghostT -= dt; if (P.ghostT <= 0) { spawnGhost(); P.ghostT = 0.03; }
  } else {
    const sp = P.slashT >= 0 ? RUN * 0.35 : RUN, k = 1 - Math.exp(-(P.slashT >= 0 ? 6 : 16) * dt);
    P.vel.x += (mx * sp - P.vel.x) * k; P.vel.z += (mz * sp - P.vel.z) * k;
    if (P.slashT < 0 && ml > 0) P.face += angDiff(P.face, Math.atan2(mx, mz)) * (1 - Math.exp(-16 * dt));
  }
  P.pos.x += P.vel.x * dt; P.pos.z += P.vel.z * dt;
  const r = Math.hypot(P.pos.x, P.pos.z); if (r > ARENA) { P.pos.x *= ARENA / r; P.pos.z *= ARENA / r; }

  if (P.slashT >= 0) {
    P.slashT += dt;
    if (!P.hitDone && P.slashT >= 0.07) { P.hitDone = true; slashHit(); }
    if (P.slashT >= SLASH_DUR) P.slashT = -1;
  }
}
function poseFor(P_, dt) {
  const f = P_.f; poseFighter(f, dt, P_.vel.length());
  if (P_.slashT >= 0) {
    const u = clamp(P_.slashT / SLASH_DUR, 0, 1), e = 1 - Math.pow(1 - u, 3);
    f.armR.rotation.set(lerp(-2.7, -1.15, e), 0, P_.sdir * lerp(1.3, -1.3, e));
    f.body.rotation.y = P_.sdir * lerp(0.7, -0.7, e);
  } else {
    f.armR.rotation.set(-1.1 + Math.sin(time * 2) * 0.03, 0, -0.2);
    f.body.rotation.y *= 0.8;
  }
  f.body.rotation.x = lerp(f.body.rotation.x, P_.dashT > 0 ? 0.55 : 0, 0.3);
  f.root.position.set(P_.pos.x, f.root.position.y, P_.pos.z); f.root.rotation.y = P_.face;
  f.root.visible = !(P_.inv > 0 && P_.dashT <= 0 && Math.floor(time * 30) % 2 === 0);
  setEm(f.mats, P_.flash > 0 ? 0.7 : 0, 0);
}

/* ---------- enemies ---------- */
function spawnEnemy() {
  const sam = Math.random() < Math.min(0.5, 0.12 + 0.03 * wave);
  const f = makeFighter(sam ? { cloth: Math.random() < 0.5 ? 0x7a2222 : 0x4b2a5c, accent: 0xd2a63c, pants: 0x2a2222, hat: 'kabuto' }
                            : { cloth: 0x18181e, accent: 0xa31d1d, pants: 0x101014, hat: 'hood' });
  const blob = new THREE.Mesh(G.blob, M.blob); blob.rotation.x = -Math.PI / 2; blob.position.y = 0.03; f.root.add(blob);
  f.base = sam ? 1.08 : 1;
  let x, z, tries = 0;
  do { const a = rand(0, TAU), r = rand(27, 31); x = Math.cos(a) * r; z = Math.sin(a) * r; } while (Math.hypot(x - P.pos.x, z - P.pos.z) < 16 && ++tries < 8);
  const W = wave;
  const e = {
    f, sam, blob, pos: new V3(x, 0, z), vel: new V3(), hp: sam ? 2 : 1,
    spd: sam ? Math.min(5, 3.2 + W * 0.07) : Math.min(8.5, 5 + W * 0.09),
    range: sam ? 2.4 : 2, windT: (sam ? 0.6 : 0.4) * Math.max(0.65, 1 - W * 0.02), dmg: sam ? 16 : 9,
    state: 'chase', t: 0, cd: rand(0.3, 1.4), flash: 0, face: Math.atan2(-x, -z), orb: Math.random() < 0.5 ? 1 : -1, hitDone: false, spawn: 0.6, dead: 0
  };
  f.root.position.set(x, 0, z); scene.add(f.root); enemies.push(e);
}
function updateEnemies(dt) {
  let atk = 0, alive = 0;
  for (const e of enemies) if (e.state === 'wind' || e.state === 'strike') atk++;
  const maxAtk = Math.min(7, 3 + Math.floor(wave / 3));
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i], f = e.f;
    if (e.state === 'dead') {
      e.dead += dt; e.pos.addScaledVector(e.vel, dt); e.vel.multiplyScalar(Math.exp(-5 * dt));
      const k = Math.min(1, e.dead / 0.35);
      f.root.rotation.x = -1.5 * k * (2 - k); f.root.position.set(e.pos.x, 0.2 * k, e.pos.z);
      if (e.dead > 1.6) f.root.scale.setScalar(f.base * Math.max(0.001, 1 - (e.dead - 1.6) / 0.5));
      if (e.dead > 2.1) { removeEnemy(e); enemies.splice(i, 1); }
      continue;
    }
    alive++;
    e.spawn = Math.max(0, e.spawn - dt); e.flash = Math.max(0, e.flash - dt);
    const dx = P.pos.x - e.pos.x, dz = P.pos.z - e.pos.z, dist = Math.hypot(dx, dz) || 1e-4, nx = dx / dist, nz = dz / dist, ang = Math.atan2(dx, dz);
    let tx = 0, tz = 0;
    if (e.state === 'chase') {
      e.cd -= dt; e.face += angDiff(e.face, ang) * (1 - Math.exp(-10 * dt));
      if (dist > e.range * 0.8) { tx = nx * e.spd; tz = nz * e.spd; }
      if (dist < e.range * 1.15 && e.cd <= 0 && atk < maxAtk && e.spawn <= 0 && state === 'play') {
        e.state = 'wind'; e.t = 0; e.hitDone = false; atk++; swoosh(400, 900, 0.25, 0.12);
      } else if (dist < e.range + 1.6 && (e.cd > 0 || atk >= maxAtk)) {
        const back = dist < e.range + 0.6 ? -e.spd * 0.4 : 0;
        tx = -nz * e.orb * e.spd * 0.55 + nx * back; tz = nx * e.orb * e.spd * 0.55 + nz * back;
      }
    } else if (e.state === 'wind') {
      e.t += dt; if (e.t < e.windT * 0.7) e.face += angDiff(e.face, ang) * (1 - Math.exp(-12 * dt));
      tx = nx * 1.2; tz = nz * 1.2;
      if (e.t >= e.windT) { e.state = 'strike'; e.t = 0; e.vel.x += Math.sin(e.face) * 6; e.vel.z += Math.cos(e.face) * 6; swoosh(600, 2200, 0.18, 0.3); }
    } else if (e.state === 'strike') {
      e.t += dt;
      if (!e.hitDone && e.t > 0.07) {
        e.hitDone = true;
        if (dist < e.range + 0.6 && P.inv <= 0 && Math.abs(angDiff(e.face, ang)) < 1.1 && state === 'play') hurt(e.dmg, e.pos.x, e.pos.z);
      }
      if (e.t >= 0.2) { e.state = 'recover'; e.t = 0; }
    } else if (e.state === 'recover') {
      e.t += dt; if (e.t >= 0.45) { e.state = 'chase'; e.cd = rand(0.8, 1.8) * Math.max(0.55, 1 - wave * 0.03); }
    } else if (e.state === 'stagger') {
      e.t += dt; if (e.t >= 0.35) { e.state = 'chase'; e.cd = rand(0.2, 0.6); }
    }
    const k = 1 - Math.exp(-(e.state === 'stagger' ? 3 : 12) * dt);
    e.vel.x += (tx - e.vel.x) * k; e.vel.z += (tz - e.vel.z) * k;
    e.pos.addScaledVector(e.vel, dt);
    if (dist < 0.9) { e.pos.x -= nx * (0.9 - dist); e.pos.z -= nz * (0.9 - dist); }
  }
  for (let i = 0; i < enemies.length; i++) {
    const a = enemies[i]; if (a.state === 'dead') continue;
    for (let j = i + 1; j < enemies.length; j++) {
      const b = enemies[j]; if (b.state === 'dead') continue;
      const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d2 = dx * dx + dz * dz;
      if (d2 < 1 && d2 > 1e-6) { const d = Math.sqrt(d2), p = (1 - d) * 0.5 / d; a.pos.x -= dx * p; a.pos.z -= dz * p; b.pos.x += dx * p; b.pos.z += dz * p; }
    }
  }
  for (const e of enemies) {
    if (e.state === 'dead') { setEm(e.f.mats, e.flash > 0 ? 0.6 : 0, e.flash > 0 ? 0.6 : 0); continue; }
    const f = e.f;
    poseFighter(f, dt, e.vel.length());
    if (e.state === 'wind') {
      const u = clamp(e.t / e.windT, 0, 1), k = u * u * (3 - 2 * u);
      f.armR.rotation.set(lerp(-1.1, -2.8, k), 0, lerp(-0.2, 0.6, k)); f.body.rotation.x = -0.15 * k;
    } else if (e.state === 'strike') {
      const u = clamp(e.t / 0.2, 0, 1), k = 1 - (1 - u) * (1 - u);
      f.armR.rotation.set(lerp(-2.8, -1, k), 0, lerp(0.6, -0.5, k)); f.body.rotation.x = 0.3 * k;
    } else { f.armR.rotation.set(-1.1, 0, -0.2); f.body.rotation.x *= 0.8; }
    const sp = 1 - e.spawn / 0.6; f.root.scale.setScalar(f.base * (0.3 + 0.7 * sp));
    f.root.position.set(e.pos.x, 0, e.pos.z); f.root.rotation.y = e.face;
    setEm(f.mats, e.flash > 0 ? 0.8 : (e.state === 'wind' ? 0.3 : 0), e.flash > 0 ? 0.8 : 0);
  }
  foes = alive + toSpawn;
  return alive;
}

/* ---------- fx update ---------- */
function updateFx(dt) {
  const arr = pm.instanceMatrix.array;
  for (let i = 0; i < PN; i++) {
    const p = parts[i], o = i * 16;
    if (p.life <= 0) { if (p.on) { arr[o] = arr[o + 5] = arr[o + 10] = 0; p.on = false; } continue; }
    p.life -= dt; p.vy -= 20 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    if (p.y < 0.04) { if (p.blood && Math.random() < 0.4) decal(p.x, p.z, rand(0.15, 0.55)); p.life = 0; continue; }
    const s = p.s * Math.min(1, p.life / 0.15);
    arr[o] = arr[o + 5] = arr[o + 10] = s; arr[o + 12] = p.x; arr[o + 13] = p.y; arr[o + 14] = p.z; arr[o + 15] = 1;
  }
  pm.instanceMatrix.needsUpdate = true;
  if (cDirty) { pm.instanceColor.needsUpdate = true; cDirty = false; }
  for (const gh of ghosts) if (gh.life > 0) {
    gh.life -= dt;
    if (gh.life <= 0) gh.g.visible = false; else gh.m.opacity = 0.5 * (gh.life / 0.4);
  }
  for (let i = arcs.length - 1; i >= 0; i--) {
    const a = arcs[i]; a.age += dt;
    a.geo.setDrawRange(0, Math.ceil(Math.min(1, a.age / 0.09) * SEGS) * 6);
    a.mat.opacity = a.age < 0.15 ? 1 : Math.max(0, 1 - (a.age - 0.15) / 0.25);
    a.mesh.scale.y = a.mesh.scale.z = 1 + 0.08 * (a.age / 0.4);
    if (a.age > 0.4) { scene.remove(a.g); a.geo.dispose(); a.mat.dispose(); arcs.splice(i, 1); }
  }
  const d = updateFx.d || (updateFx.d = new THREE.Object3D());
  for (let i = 0; i < LN; i++) {
    const l = leaves[i];
    l.y -= l.vy * dt; l.x += (Math.sin(time * l.sp + l.ph) * 1.1 + 0.8) * dt; l.z += Math.cos(time * l.sp * 0.8 + l.ph) * 0.9 * dt;
    if (l.y < 0.05) { l.x = P.pos.x + rand(-32, 32); l.z = P.pos.z + rand(-32, 32); l.y = rand(10, 16); }
    if (l.x - P.pos.x > 34) l.x -= 68; else if (l.x - P.pos.x < -34) l.x += 68;
    if (l.z - P.pos.z > 34) l.z -= 68; else if (l.z - P.pos.z < -34) l.z += 68;
    d.position.set(l.x, l.y, l.z); d.rotation.set(time * l.sp * 1.5 + l.ph, time * 0.7 + l.ph, l.ph); d.updateMatrix();
    leafM.setMatrixAt(i, d.matrix);
  }
  leafM.instanceMatrix.needsUpdate = true;
  for (const s of shafts) s.mat.opacity = s.base * (0.65 + 0.35 * Math.sin(time * 0.6 + s.ph));
}

/* ---------- camera ---------- */
function updateCamera(dt) {
  const fx = Math.sin(camYaw), fz = Math.cos(camYaw), dist = state === 'play' ? 7.4 : 9.5;
  const k = 1 - Math.exp(-9 * dt);
  camera.position.x += (P.pos.x - fx * dist - camera.position.x) * k;
  camera.position.y += (4.4 - camera.position.y) * k;
  camera.position.z += (P.pos.z - fz * dist - camera.position.z) * k;
  shake *= Math.exp(-6 * dt);
  const sx = (Math.random() - 0.5) * shake * 0.35, sy = (Math.random() - 0.5) * shake * 0.35;
  const cp = camera.position.clone(); camera.position.x += sx; camera.position.y += sy;
  camera.lookAt(P.pos.x + fx * 2, 1.3, P.pos.z + fz * 2);
  camera.position.copy(cp);
  const tf = P.dashT > 0 ? 76 : 60; fov += (tf - fov) * (1 - Math.exp(-12 * dt));
  if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  sun.position.set(P.pos.x + SUNDIR.x * 40, SUNDIR.y * 40, P.pos.z + SUNDIR.z * 40); sun.target.position.set(P.pos.x, 0, P.pos.z);
}

/* ---------- HUD ---------- */
function hud(dt) {
  el.hpf.style.width = P.hp + '%';
  const r = 1 - clamp(P.dashCd / DASH_CD, 0, 1);
  el.dashf.style.width = r * 100 + '%'; el.dashf.style.background = r >= 1 ? '#f2e3a8' : '#8f8668';
  el.dasht.textContent = r >= 1 ? 'READY' : '';
  el.score.textContent = score.toLocaleString();
  el.wave.textContent = 'WAVE ' + wave + '  ·  ' + foes + ' FOES';
  el.combo.textContent = combo >= 2 ? 'COMBO ×' + combo : '';
  hurtA = Math.max(0, hurtA - dt * 2.2); el.hurt.style.opacity = hurtA;
  bannerT -= dt; el.banner.style.opacity = clamp(bannerT * 1.5, 0, 1);
}

/* ---------- main update ---------- */
function updatePlay(dt) {
  updatePlayer(dt);
  if (state !== 'play') return;
  comboT -= dt; if (comboT <= 0) combo = 0;
  if (toSpawn > 0) { spawnT -= dt; if (spawnT <= 0) { spawnEnemy(); toSpawn--; spawnT = spawnGap; } }
  const alive = updateEnemies(dt);
  if (toSpawn === 0 && alive === 0) {
    if (!waveClear) {
      waveClear = true; waveDelay = 2.6;
      if (wave > 0) { P.hp = Math.min(100, P.hp + 20); score += wave * 150; showBanner('WAVE CLEARED'); }
    } else { waveDelay -= dt; if (waveDelay <= 0) nextWave(); }
  }
}
const clock = new THREE.Clock();
function tick(dt) {
  if (hitStop > 0) { hitStop -= dt; dt *= 0.12; }
  time += dt;
  if (state === 'play') updatePlay(dt);
  else if (state === 'title') { camYaw += dt * 0.2; P.vel.set(0, 0, 0); }
  else { camYaw += dt * 0.1; updateEnemies(0); }
  if (state === 'over') {
    P.f.root.rotation.x = lerp(P.f.root.rotation.x, -1.5, 1 - Math.exp(-6 * dt)); P.f.root.position.y = lerp(P.f.root.position.y, 0.2, 0.1); P.f.root.visible = true;
  } else poseFor(P, dt);
  if (DEMO) pilotTick(dt);
  updateFx(dt); updateCamera(dt); if (state === 'play') hud(dt);
  renderer.render(scene, camera);
}
function frame() {
  if (!MANUAL) requestAnimationFrame(frame);
  tick(Math.min(clock.getDelta(), 0.05));
}

/* ---------- input ---------- */
let rmb = false;
addEventListener('keydown', e => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code); audio();
  if (state === 'title' && (e.code === 'Enter' || e.code === 'Space')) { start(); return; }
  if (state === 'over' && e.code === 'KeyR') { start(); return; }
  if (state === 'play') {
    if (e.code === 'KeyJ') slashBuf = 0.22;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'Space') dashBuf = 0.2;
  }
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
addEventListener('mousedown', e => {
  audio();
  if (e.button === 2) { rmb = true; return; }
  if (e.button === 0) { if (state === 'title') start(); else if (state === 'play') slashBuf = 0.22; }
});
addEventListener('mouseup', e => { if (e.button === 2) rmb = false; });
addEventListener('mousemove', e => { if (rmb) camYaw -= e.movementX * 0.006; });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
});

/* ---------- demo autopilot (for honest footage capture, ?demo=1) ---------- */
const pilot = { acc: 0, t: 0, dashAt: 4 };
function pilotStep() {
  if (state === 'title') { start(); return; }
  if (state === 'over') { start(); return; }
  if (state !== 'play') return;
  pilot.t += 0.25;
  let near = null, bd = 1e9;
  for (const e of enemies) if (e.state !== 'dead') {
    const d = Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z);
    if (d < bd) { bd = d; near = e; }
  }
  keys.clear();
  if (near) {
    const want = Math.atan2(near.pos.x - P.pos.x, near.pos.z - P.pos.z);
    const dy = angDiff(camYaw, want);
    if (Math.abs(dy) > 0.15) { if (dy > 0) keys.add('KeyQ'); else keys.add('KeyE'); }
    keys.add('KeyW');
    if (bd < 3.2 && P.slashCd <= 0) slashBuf = 0.22;
    if (bd > 6 && pilot.t > pilot.dashAt && P.dashCd <= 0) { dashBuf = 0.2; pilot.dashAt = pilot.t + 5; }
  } else {
    keys.add('KeyW');
  }
}
function pilotTick(dt) {
  pilot.acc += dt;
  while (pilot.acc >= 0.25) { pilot.acc -= 0.25; pilotStep(); }
}
if (DEMO) {
  window.__ronin = {
    state: () => state, score: () => score, wave: () => wave, hp: () => P.hp, foes: () => foes,
    sfx: () => SFX_LOG,
    step: dt => { tick(dt); return { s: state, score, wave, hp: P.hp, foes, time }; }
  };
}

frame();
})();

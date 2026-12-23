import { validateFileMeta, countdown, nextMeeting, clampVolume, mergePrefs, FADE_MS } from './chill-logic.js';

const MEETING_URL = '../';           // écran réunion OptiMIST Monday (à ajuster si besoin)
const DB = 'optimist-monday-chill', STORE = 'kv';
const $ = id => document.getElementById(id);

// ---------- IndexedDB (stockage local uniquement) ----------
function openDB() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function dbOp(mode, fn) {
  const db = await openDB();
  return new Promise((res, rej) => {
    const tx = db.transaction(STORE, mode); const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => res(req && req.result); tx.onerror = () => rej(tx.error);
  });
}
const dbGet = k => dbOp('readonly', s => s.get(k));
const dbSet = (k, v) => dbOp('readwrite', s => s.put(v, k));
const dbDel = k => dbOp('readwrite', s => s.delete(k));

// ---------- État ----------
let prefs = mergePrefs();
let audio = null, ctx = null, gain = null, objectUrl = null, fading = false;

function toast(msg, isError = false) {
  const t = $('mc-status'); t.textContent = msg; t.dataset.error = isError ? '1' : '0';
}

// Vérifie que le navigateur sait décoder le fichier
function probe(blob) {
  return new Promise(resolve => {
    const a = new Audio(); const url = URL.createObjectURL(blob);
    const done = ok => { clearTimeout(timer); URL.revokeObjectURL(url); resolve(ok); };
    const timer = setTimeout(() => done(false), 8000);
    a.preload = 'metadata';
    a.onloadedmetadata = () => done(Number.isFinite(a.duration) && a.duration > 0);
    a.onerror = () => done(false);
    a.src = url;
  });
}

// iOS : audio.volume est en lecture seule -> volume géré par Web Audio (GainNode)
function ensureGraph() {
  if (ctx || !audio) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC(); gain = ctx.createGain();
  ctx.createMediaElementSource(audio).connect(gain).connect(ctx.destination);
}
function targetGain() { return prefs.muted ? 0 : prefs.volume; }
function applyGain() {
  if (gain) gain.gain.setValueAtTime(targetGain(), ctx.currentTime);
  else if (audio) { audio.volume = prefs.volume; audio.muted = prefs.muted; }
}

function loadAudio(blob) {
  if (audio) { audio.pause(); audio.removeAttribute('src'); }
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  if (ctx) { ctx.close(); ctx = null; gain = null; }
  objectUrl = URL.createObjectURL(blob);
  audio = new Audio(objectUrl);
  audio.loop = prefs.loop; audio.preload = 'auto'; audio.playsInline = true;
  audio.onplay = audio.onpause = audio.onended = render;
  audio.onerror = () => toast('Lecture impossible : fichier illisible ou protégé (DRM).', true);
}

async function savePrefs() { await dbSet('prefs', prefs); }

// ---------- Actions ----------
async function importFile(file) {
  const v = validateFileMeta(file.name, file.size);
  if (!v.ok) return toast(v.message, true);
  toast('Vérification du fichier…');
  if (!(await probe(file))) return toast('Fichier illisible. Il est peut-être protégé par DRM ou endommagé.', true);
  const record = { blob: file, name: file.name, type: file.type || 'audio/mp4', size: file.size, importedAt: Date.now() };
  await dbSet('track', record);
  loadAudio(file); $('mc-track').textContent = file.name;
  toast('Musique importée et enregistrée sur cet appareil ✅'); render();
}

async function play() {
  if (!audio) return toast('Importe d’abord ta musique.', true);
  ensureGraph();
  if (ctx && ctx.state === 'suspended') await ctx.resume();
  applyGain();
  try { await audio.play(); } catch { toast('Touchez Lecture pour autoriser le son.', true); }
}
function pause() { audio && audio.pause(); }
function stop() { if (audio) { audio.pause(); audio.currentTime = 0; render(); } }

async function toggleMute() { prefs.muted = !prefs.muted; applyGain(); await savePrefs(); render(); }
async function toggleLoop() { prefs.loop = !prefs.loop; if (audio) audio.loop = prefs.loop; await savePrefs(); render(); }
async function setVolume(v) {
  prefs.volume = clampVolume(v);
  if (prefs.volume > 0 && prefs.muted) prefs.muted = false;
  applyGain(); await savePrefs(); render();
}

async function removeTrack() {
  if (!confirm('Supprimer la musique importée de cet appareil ?')) return;
  stop(); await dbDel('track');
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  audio = null; objectUrl = null; if (ctx) { ctx.close(); ctx = null; gain = null; }
  $('mc-track').textContent = 'Aucune musique importée';
  toast('Musique supprimée.'); render();
}

function fadeOut(ms = FADE_MS) {
  return new Promise(resolve => {
    if (!audio || audio.paused) return resolve();
    fading = true;
    if (gain) {
      const t = ctx.currentTime;
      gain.gain.cancelScheduledValues(t);
      gain.gain.setValueAtTime(gain.gain.value, t);
      gain.gain.linearRampToValueAtTime(0, t + ms / 1000);
    } else {
      const start = audio.volume, t0 = performance.now();
      const step = () => { const k = Math.min(1, (performance.now() - t0) / ms);
        audio.volume = start * (1 - k); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }
    setTimeout(() => { audio.pause(); fading = false; applyGain(); resolve(); }, ms + 50);
  });
}

async function startMeeting() {
  $('mc-start').disabled = true; toast('Fondu sonore…');
  await fadeOut(); window.location.href = MEETING_URL;
}

// ---------- Affichage ----------
const TIPS = ['Innovation is loading…', 'Great ideas start together.', 'Your Monday upgrade is ready.',
  'Let’s make it happen.', 'Café servi, idées en route.', 'Data + équipe = décisions.', 'Lean mode : activé.'];
let tipIdx = 0;

function render() {
  const has = !!audio, playing = has && !audio.paused;
  ['mc-play', 'mc-pause', 'mc-stop', 'mc-remove'].forEach(id => $(id).disabled = !has);
  $('mc-play').hidden = playing; $('mc-pause').hidden = !playing;
  $('mc-mute').textContent = prefs.muted ? '🔇 Son coupé' : '🔊 Son activé';
  $('mc-mute').setAttribute('aria-pressed', String(!prefs.muted));
  $('mc-loop').textContent = prefs.loop ? '🔁 Boucle : oui' : '➡️ Boucle : non';
  $('mc-loop').setAttribute('aria-pressed', String(prefs.loop));
  $('mc-vol').value = Math.round(prefs.volume * 100);
  $('mc-vol-val').textContent = Math.round(prefs.volume * 100) + ' %';
  document.querySelector('.mc-root').classList.toggle('mc-playing', playing);
}

function tick() {
  const now = new Date(), c = countdown(now, nextMeeting(now));
  $('mc-count').textContent = c.label;
  $('mc-count').classList.toggle('mc-ready', c.ready);
  const t = nextMeeting(now);
  $('mc-date').textContent = t.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) + ' · 09h30';
}

// ---------- Initialisation ----------
async function init() {
  prefs = mergePrefs(await dbGet('prefs').catch(() => null));
  const rec = await dbGet('track').catch(() => null);
  if (rec && rec.blob) { loadAudio(rec.blob); $('mc-track').textContent = rec.name; }
  $('mc-file').addEventListener('change', e => { const f = e.target.files[0]; if (f) importFile(f); e.target.value = ''; });
  $('mc-import').addEventListener('click', () => $('mc-file').click());
  $('mc-play').addEventListener('click', play);
  $('mc-pause').addEventListener('click', pause);
  $('mc-stop').addEventListener('click', stop);
  $('mc-mute').addEventListener('click', toggleMute);
  $('mc-loop').addEventListener('click', toggleLoop);
  $('mc-vol').addEventListener('input', e => setVolume(e.target.value / 100));
  $('mc-remove').addEventListener('click', removeTrack);
  $('mc-start').addEventListener('click', startMeeting);
  setInterval(() => { tipIdx = (tipIdx + 1) % TIPS.length; $('mc-tip').textContent = TIPS[tipIdx]; }, 5000);
  tick(); setInterval(tick, 1000); render();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./chill-sw.js', { scope: './' }).catch(() => {});
}
init();

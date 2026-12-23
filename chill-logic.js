// Logique pure Monday Chill (testable sans navigateur)
export const ACCEPTED_EXT = ['m4a', 'mp3', 'aac'];
export const MAX_SIZE = 50 * 1024 * 1024; // 50 Mo
export const FADE_MS = 2000;

export function getExtension(name = '') {
  const i = name.lastIndexOf('.');
  return i < 0 ? '' : name.slice(i + 1).toLowerCase();
}

// Vérification avant décodage : extension, DRM, taille
export function validateFileMeta(name, size) {
  const ext = getExtension(name);
  if (ext === 'm4p') return { ok: false, code: 'DRM',
    message: 'Ce fichier (.m4p) est protégé par DRM et ne peut pas être lu par l’application.' };
  if (!ACCEPTED_EXT.includes(ext)) return { ok: false, code: 'FORMAT',
    message: 'Format non pris en charge. Formats acceptés : .m4a, .mp3, .aac.' };
  if (!size || size <= 0) return { ok: false, code: 'EMPTY', message: 'Le fichier est vide.' };
  if (size > MAX_SIZE) return { ok: false, code: 'SIZE', message: 'Fichier trop volumineux (50 Mo maximum).' };
  return { ok: true, code: 'OK', ext };
}

// Prochain lundi 09:30 (heure locale de l'appareil). Si on est lundi
// entre 09:30 et 10:30, la réunion est "en cours" : on renvoie celle du jour.
export function nextMeeting(now = new Date(), hour = 9, minute = 30, graceMin = 60) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute, 0, 0);
  const diff = (1 - d.getDay() + 7) % 7; // 1 = lundi
  d.setDate(d.getDate() + diff);
  if (diff === 0 && now.getTime() > d.getTime() + graceMin * 60000) d.setDate(d.getDate() + 7);
  return d;
}

export function countdown(now = new Date(), target = nextMeeting(now)) {
  const ms = target.getTime() - now.getTime();
  if (ms <= 0) return { ready: true, label: 'READY TO START' };
  const s = Math.floor(ms / 1000);
  const days = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600),
        m = Math.floor((s % 3600) / 60), sec = s % 60;
  const p = n => String(n).padStart(2, '0');
  return { ready: false, days, label: (days > 0 ? `${days} j ` : '') + `${p(h)}:${p(m)}:${p(sec)}` };
}

export function clampVolume(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0.7;
  return Math.min(1, Math.max(0, n));
}

// Valeurs de gain pour un fondu linéaire
export function fadeSteps(from, steps = 20) {
  const f = clampVolume(from);
  return Array.from({ length: steps + 1 }, (_, i) => +(f * (1 - i / steps)).toFixed(4));
}

export const DEFAULT_PREFS = Object.freeze({ volume: 0.7, muted: true, loop: true });
export function mergePrefs(saved) {
  const p = { ...DEFAULT_PREFS, ...(saved || {}) };
  return { volume: clampVolume(p.volume), muted: !!p.muted, loop: p.loop !== false };
}

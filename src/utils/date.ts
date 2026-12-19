/** Utilitaires de dates — fuseau Europe/Paris, indépendant du fuseau de l'appareil. */
export const TZ = 'Europe/Paris';

export interface ZonedParts { year: number; month: number; day: number; hour: number; minute: number; second: number; weekday: number }

const dtf = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', weekday: 'short',
});
const WD: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

export function parisParts(date: Date): ZonedParts {
  const p: Record<string, string> = {};
  for (const part of dtf.formatToParts(date)) p[part.type] = part.value;
  return {
    year: +p.year, month: +p.month, day: +p.day,
    hour: +p.hour % 24, minute: +p.minute, second: +p.second, weekday: WD[p.weekday] ?? 0,
  };
}

const pad = (n: number) => String(n).padStart(2, '0');
export const isoFrom = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;

export function parseIso(iso: string): { y: number; m: number; d: number } {
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m, d };
}

export function addDays(iso: string, days: number): string {
  const { y, m, d } = parseIso(iso);
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return isoFrom(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}

export function weekdayOf(iso: string): number {
  const { y, m, d } = parseIso(iso);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function todayParis(now: Date = new Date()): string {
  const p = parisParts(now);
  return isoFrom(p.year, p.month, p.day);
}

/** Décalage (ms) entre l'heure de Paris et UTC à un instant donné. */
function offsetAt(instant: number): number {
  const p = parisParts(new Date(instant));
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(instant / 1000) * 1000;
}

/** Convertit une heure murale de Paris (date ISO + HH:MM) en instant UTC (gère l'heure d'été). */
export function parisWallTimeToDate(iso: string, hhmm: string): Date {
  const { y, m, d } = parseIso(iso);
  const [hh, mm] = hhmm.split(':').map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  let ts = guess - offsetAt(guess);
  ts = guess - offsetAt(ts);
  return new Date(ts);
}

/**
 * Date de la prochaine réunion : aujourd'hui si nous sommes lundi et que la
 * réunion n'est pas terminée (heure de réunion + 3 h), sinon le lundi suivant.
 */
export function nextMeetingDate(now: Date = new Date(), meetingTime = '09:30', graceMinutes = 180): string {
  const p = parisParts(now);
  const today = isoFrom(p.year, p.month, p.day);
  const [hh, mm] = meetingTime.split(':').map(Number);
  if (p.weekday === 1 && p.hour * 60 + p.minute < hh * 60 + mm + graceMinutes) return today;
  const delta = (8 - p.weekday) % 7 || 7;
  return addDays(today, delta);
}

export function formatLongDate(iso: string): string {
  const { y, m, d } = parseIso(iso);
  return new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(Date.UTC(y, m - 1, d)));
}

export const capitalizeFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function formatShortDate(iso: string): string {
  const { y, m, d } = parseIso(iso);
  return new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function formatClock(date: Date): string {
  return new Intl.DateTimeFormat('fr-FR', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }).format(date);
}

export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export interface Countdown { days: number; hours: number; minutes: number; seconds: number; past: boolean }
export function countdownTo(target: Date, now: Date = new Date()): Countdown {
  const diff = target.getTime() - now.getTime();
  const t = Math.max(0, Math.floor(diff / 1000));
  return { days: Math.floor(t / 86400), hours: Math.floor((t % 86400) / 3600), minutes: Math.floor((t % 3600) / 60), seconds: t % 60, past: diff <= 0 };
}

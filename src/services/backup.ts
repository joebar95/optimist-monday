import { DATA_SCHEMA_VERSION, DEFAULT_SETTINGS, EMPTY_FAVORITES, IDEA_CATEGORIES, IDEA_STATUSES, type BackupFile, type Favorites, type Idea, type Member, type Settings } from '../models/types';
import { normalizeMeeting } from './meetings';
import type { AppData } from './repository';

export function buildBackup(data: AppData, appVersion: string, now = new Date()): BackupFile {
  return { app: 'optimist-monday', schemaVersion: DATA_SCHEMA_VERSION, exportedAt: now.toISOString(), appVersion, data: structuredCloneSafe(data) };
}

function structuredCloneSafe<T>(v: T): T { return JSON.parse(JSON.stringify(v)) as T; }

export function backupFileName(now = new Date()): string {
  const d = now.toISOString().slice(0, 16).replace('T', '_').replace(':', 'h');
  return `optimist-monday-sauvegarde-${d}.json`;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

export function normalizeMember(raw: unknown): Member {
  const r = (isObj(raw) ? raw : {}) as Partial<Member>;
  return { id: String(r.id), name: String(r.name ?? '').trim() || 'Sans nom', active: r.active !== false, deleted: !!r.deleted, createdAt: r.createdAt ?? new Date().toISOString() };
}

export function normalizeIdea(raw: unknown): Idea {
  const r = (isObj(raw) ? raw : {}) as Partial<Idea>;
  const status = (IDEA_STATUSES as readonly string[]).includes(r.status as string) ? (r.status as Idea['status']) : 'Nouvelle';
  const category = (IDEA_CATEGORIES as readonly string[]).includes(r.category as string) ? (r.category as Idea['category']) : 'Autre';
  const date = r.date ?? new Date().toISOString();
  return {
    id: String(r.id), title: String(r.title ?? '').trim() || 'Idée sans titre', description: String(r.description ?? ''),
    date, category, status, meetingId: r.meetingId ?? null,
    history: Array.isArray(r.history) && r.history.length ? r.history : [{ at: date, status }],
    updatedAt: r.updatedAt ?? date,
  };
}

/**
 * Migrations du format d'export. Chaque fonction fait passer le fichier d'une version
 * à la suivante. Version 0 = fichiers sans numéro de schéma (préversion) dont les réunions
 * utilisaient `quoteId` / `icebreakerId` et les idées n'avaient pas d'historique.
 */
const MIGRATIONS: Record<number, (d: Record<string, unknown>) => Record<string, unknown>> = {
  0: (d) => d, // la normalisation ci-dessous complète les champs manquants
};

export type ValidationResult =
  | { ok: true; data: AppData; warnings: string[]; summary: { members: number; meetings: number; ideas: number; schemaVersion: number; exportedAt: string | null } }
  | { ok: false; errors: string[] };

export function validateBackup(input: unknown): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!isObj(input)) return { ok: false, errors: ['Le fichier ne contient pas un objet JSON valide.'] };
  if (input.app !== undefined && input.app !== 'optimist-monday') errors.push("Ce fichier ne provient pas d'OptiMIST Monday.");
  let version = typeof input.schemaVersion === 'number' ? input.schemaVersion : 0;
  if (version > DATA_SCHEMA_VERSION) errors.push(`Ce fichier a été créé par une version plus récente de l'application (schéma ${version}). Mettez l'application à jour avant de le restaurer.`);
  let data = isObj(input.data) ? input.data : null;
  if (!data) errors.push('Section « data » absente.');
  if (errors.length || !data) return { ok: false, errors };

  while (version < DATA_SCHEMA_VERSION) {
    data = MIGRATIONS[version](data);
    warnings.push(`Format migré du schéma ${version} vers ${version + 1}.`);
    version += 1;
  }

  const arr = (k: string) => {
    const v = data![k];
    if (v === undefined) { warnings.push(`« ${k} » absent : liste vide utilisée.`); return []; }
    if (!Array.isArray(v)) { errors.push(`« ${k} » doit être une liste.`); return []; }
    return v as unknown[];
  };
  const membersRaw = arr('members');
  const meetingsRaw = arr('meetings');
  const ideasRaw = arr('ideas');

  membersRaw.forEach((m, i) => {
    if (!isObj(m) || !isStr(m.id) || !isStr(m.name)) errors.push(`Membre n°${i + 1} invalide (id et nom requis).`);
  });
  meetingsRaw.forEach((m, i) => {
    if (!isObj(m) || !isStr(m.id) || !ISO_DAY.test(m.id)) errors.push(`Réunion n°${i + 1} invalide (date AAAA-MM-JJ requise).`);
    else if (m.mood !== undefined && (!Array.isArray(m.mood) || m.mood.length !== 5 || m.mood.some((n) => typeof n !== 'number' || n < 0))) errors.push(`Réunion du ${m.id} : Mood Meter invalide.`);
  });
  ideasRaw.forEach((x, i) => {
    if (!isObj(x) || !isStr(x.id) || !isStr(x.title)) errors.push(`Idée n°${i + 1} invalide (id et titre requis).`);
  });
  const dup = (list: unknown[], label: string) => {
    const ids = list.filter(isObj).map((x) => x.id);
    if (new Set(ids).size !== ids.length) errors.push(`Identifiants en double dans « ${label} ».`);
  };
  dup(membersRaw, 'members'); dup(meetingsRaw, 'meetings'); dup(ideasRaw, 'ideas');
  if (errors.length) return { ok: false, errors };

  const settings: Settings = { ...DEFAULT_SETTINGS, ...(isObj(data.settings) ? (data.settings as Partial<Settings>) : {}) };
  const favRaw = isObj(data.favorites) ? (data.favorites as Partial<Favorites>) : {};
  const favorites: Favorites = {
    quotes: Array.isArray(favRaw.quotes) ? favRaw.quotes.filter(isStr) : [],
    icebreakers: Array.isArray(favRaw.icebreakers) ? favRaw.icebreakers.filter(isStr) : [],
    questions: Array.isArray(favRaw.questions) ? favRaw.questions.filter(isStr) : [],
  };
  const result: AppData = {
    members: membersRaw.map(normalizeMember),
    meetings: meetingsRaw.map((m) => normalizeMeeting(m as never)),
    ideas: ideasRaw.map(normalizeIdea),
    settings, favorites: { ...EMPTY_FAVORITES, ...favorites },
  };
  return {
    ok: true, data: result, warnings,
    summary: { members: result.members.length, meetings: result.meetings.length, ideas: result.ideas.length, schemaVersion: typeof input.schemaVersion === 'number' ? input.schemaVersion : 0, exportedAt: isStr(input.exportedAt) ? input.exportedAt : null },
  };
}

export function parseBackupText(text: string): ValidationResult {
  try { return validateBackup(JSON.parse(text)); }
  catch { return { ok: false, errors: ["Le fichier n'est pas un JSON lisible."] }; }
}

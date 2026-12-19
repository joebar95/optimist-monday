/** Modèles de données OptiMIST Monday (schéma de données v1). */

export const DATA_SCHEMA_VERSION = 1;

export type RoleKey = 'scribe' | 'decision' | 'timekeeper' | 'coach';
export const ROLE_KEYS: RoleKey[] = ['scribe', 'decision', 'timekeeper', 'coach'];

export interface RoleInfo { key: RoleKey; label: string; short: string; description: string; emoji: string; gradient: string }

export const ROLES: Record<RoleKey, RoleInfo> = {
  scribe: { key: 'scribe', label: 'Scribe', short: 'Scribe', emoji: '✍️', description: 'Prend les notes et formalise les décisions.', gradient: 'from-[#3478F6] to-[#5B93F8]' },
  decision: { key: 'decision', label: 'Pousse-décision', short: 'Décision', emoji: '🎯', description: 'Favorise les arbitrages et les prises de décision.', gradient: 'from-[#7856FF] to-[#9F86FF]' },
  timekeeper: { key: 'timekeeper', label: 'Timekeeper', short: 'Temps', emoji: '⏱️', description: 'Veille au respect du temps.', gradient: 'from-[#0EA5A4] to-[#34C3B5]' },
  coach: { key: 'coach', label: 'Coach', short: 'Coach', emoji: '🤝', description: 'Encourage la participation et les échanges constructifs.', gradient: 'from-[#F2994A] to-[#F7B267]' },
};

export type RoleAssignment = Record<RoleKey, string | null>;

export interface Member {
  id: string;
  name: string;
  active: boolean;
  /** Suppression logique : le membre disparaît des listes mais son historique est conservé. */
  deleted: boolean;
  createdAt: string;
}

export type MeetingStatus = 'prepared' | 'in_progress' | 'closed';

/** Comptage anonyme : index 0 = niveau 1 … index 4 = niveau 5. Jamais de nom associé. */
export type MoodCounts = [number, number, number, number, number];

export interface Meeting {
  /** Date du lundi au format AAAA-MM-JJ (fuseau Europe/Paris). */
  id: string;
  status: MeetingStatus;
  absentIds: string[];
  roles: RoleAssignment;
  rolesValidated: boolean;
  /** Nombre de redistributions demandées (graine déterministe). */
  shuffleCount: number;
  quoteTrail: string[];
  quoteIndex: number;
  quoteValidated: boolean;
  icebreakerTrail: string[];
  icebreakerIndex: number;
  icebreakerDone: boolean;
  mood: MoodCounts;
  surpriseIds: string[];
  /** Instantané des participants à la clôture (noms conservés même si un membre est supprimé). */
  participants: { id: string; name: string }[];
  absents: { id: string; name: string }[];
  step: number;
  startedAt?: string;
  closedAt?: string;
  notes: string;
  createdAt: string;
}

export const IDEA_CATEGORIES = ['Innovation', 'Digital & Data', 'Lean', 'Process', 'Organisation', 'Autre'] as const;
export type IdeaCategory = (typeof IDEA_CATEGORIES)[number];
export const IDEA_STATUSES = ['Nouvelle', 'À approfondir', 'En cours', 'Réalisée', 'Abandonnée'] as const;
export type IdeaStatus = (typeof IDEA_STATUSES)[number];

export interface Idea {
  id: string;
  title: string;
  description: string;
  date: string;
  category: IdeaCategory;
  status: IdeaStatus;
  meetingId: string | null;
  history: { at: string; status: IdeaStatus; note?: string }[];
  updatedAt: string;
}

export interface Settings {
  theme: 'system' | 'light' | 'dark';
  meetingTime: string;
  shakeEnabled: boolean;
  haptics: boolean;
  lastBackupAt: string | null;
}

export interface Favorites { quotes: string[]; icebreakers: string[]; questions: string[] }

export const DEFAULT_SETTINGS: Settings = { theme: 'system', meetingTime: '09:30', shakeEnabled: false, haptics: true, lastBackupAt: null };
export const EMPTY_FAVORITES: Favorites = { quotes: [], icebreakers: [], questions: [] };

/** Contenus des bibliothèques */
export type QuoteTheme = 'Innovation' | 'Change Management' | 'Digital Transformation' | 'Data' | 'Intelligence artificielle' | 'Lean Management' | 'Leadership' | 'Créativité' | 'Intelligence collective' | 'Amélioration continue';
export interface Quote { id: string; text: string; theme: QuoteTheme; author: string | null; source?: string }

export type IcebreakerCategory = 'Créativité' | 'Innovation' | 'Cohésion' | 'Change Management' | 'Digital & Data' | 'Lean Management' | 'Intelligence collective';
export interface Icebreaker {
  id: string; title: string; category: IcebreakerCategory; family: string;
  objective: string; duration: number; instruction: string; steps: string[]; conclusion: string;
}

export type QuestionTheme = 'Innovation' | 'Créativité' | 'Digital' | 'Intelligence artificielle' | 'Collaboration' | 'Lean' | 'Futur du travail' | 'Cohésion';
export interface SurpriseQuestion { id: string; text: string; theme: QuestionTheme }

/** Format d'export JSON */
export interface BackupFile {
  app: 'optimist-monday';
  schemaVersion: number;
  exportedAt: string;
  appVersion: string;
  data: { members: Member[]; meetings: Meeting[]; ideas: Idea[]; settings: Settings; favorites: Favorites };
}

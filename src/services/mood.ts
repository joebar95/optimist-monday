import type { MoodCounts } from '../models/types';

export const MOOD_LEVELS = [
  { value: 1, label: 'Très faible', color: '#FF5A5F', emoji: '😴' },
  { value: 2, label: 'Faible', color: '#FF9F43', emoji: '😕' },
  { value: 3, label: 'Moyenne', color: '#F7C948', emoji: '🙂' },
  { value: 4, label: 'Bonne', color: '#3DD68C', emoji: '😃' },
  { value: 5, label: 'Excellente', color: '#3478F6', emoji: '🚀' },
] as const;

export const emptyMood = (): MoodCounts => [0, 0, 0, 0, 0];

export function addMood(counts: MoodCounts, level: number): MoodCounts {
  if (!Number.isInteger(level) || level < 1 || level > 5) return counts;
  const next = [...counts] as MoodCounts;
  next[level - 1] += 1;
  return next;
}

export function removeMood(counts: MoodCounts, level: number): MoodCounts {
  if (!Number.isInteger(level) || level < 1 || level > 5 || counts[level - 1] === 0) return counts;
  const next = [...counts] as MoodCounts;
  next[level - 1] -= 1;
  return next;
}

export interface MoodStats { count: number; average: number | null; distribution: number[]; label: string; color: string }

export function moodStats(counts: MoodCounts): MoodStats {
  const count = counts.reduce((a, b) => a + b, 0);
  const sum = counts.reduce((a, c, i) => a + c * (i + 1), 0);
  const average = count ? Math.round((sum / count) * 100) / 100 : null;
  const distribution = counts.map((c) => (count ? Math.round((c / count) * 1000) / 10 : 0));
  const lvl = average === null ? null : MOOD_LEVELS[Math.min(4, Math.max(0, Math.round(average) - 1))];
  return { count, average, distribution, label: lvl ? lvl.label : 'Aucune réponse', color: lvl ? lvl.color : '#8E9AB8' };
}

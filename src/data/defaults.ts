import type { Member } from '../models/types';

export const DEFAULT_MEMBER_NAMES = ['Olivier', 'Fahri', 'Christopher', 'Tony', 'Laura', 'Estelle', 'Eléonore', 'Jade', 'Niron'];

export function defaultMembers(now = new Date().toISOString()): Member[] {
  return DEFAULT_MEMBER_NAMES.map((name, i) => ({ id: `m${i + 1}`, name, active: true, deleted: false, createdAt: now }));
}

export const APP_NAME = 'OptiMIST Monday';
export const APP_SLOGAN = 'Make Mondays Matter.';

import type { Idea, IdeaCategory, IdeaStatus } from '../models/types';
import { uid } from '../utils/random';

export function createIdea(input: { title: string; description?: string; category?: IdeaCategory; status?: IdeaStatus; meetingId?: string | null }, now = new Date()): Idea {
  const title = input.title.trim();
  if (!title) throw new Error('Le titre est obligatoire.');
  const status = input.status ?? 'Nouvelle';
  const iso = now.toISOString();
  return {
    id: uid('idea'), title, description: (input.description ?? '').trim(), date: iso,
    category: input.category ?? 'Innovation', status, meetingId: input.meetingId ?? null,
    history: [{ at: iso, status, note: 'Création' }], updatedAt: iso,
  };
}

export function changeIdeaStatus(idea: Idea, status: IdeaStatus, now = new Date()): Idea {
  if (idea.status === status) return idea;
  const iso = now.toISOString();
  return { ...idea, status, updatedAt: iso, history: [...idea.history, { at: iso, status }] };
}

export function editIdea(idea: Idea, patch: Partial<Pick<Idea, 'title' | 'description' | 'category' | 'status'>>, now = new Date()): Idea {
  let next: Idea = { ...idea };
  if (patch.title !== undefined) {
    if (!patch.title.trim()) throw new Error('Le titre est obligatoire.');
    next.title = patch.title.trim();
  }
  if (patch.description !== undefined) next.description = patch.description.trim();
  if (patch.category) next.category = patch.category;
  next.updatedAt = now.toISOString();
  if (patch.status && patch.status !== idea.status) next = changeIdeaStatus(next, patch.status, now);
  return next;
}

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function filterIdeas(ideas: Idea[], q: { search?: string; category?: IdeaCategory | 'Toutes'; status?: IdeaStatus | 'Tous' }): Idea[] {
  const term = fold(q.search?.trim() ?? '');
  return ideas
    .filter((i) => (!q.category || q.category === 'Toutes' || i.category === q.category))
    .filter((i) => (!q.status || q.status === 'Tous' || i.status === q.status))
    .filter((i) => !term || fold(`${i.title} ${i.description} ${i.category}`).includes(term))
    .sort((a, b) => b.date.localeCompare(a.date));
}

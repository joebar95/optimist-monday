import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { type BackupFile, type Favorites, type Idea, type IdeaCategory, type IdeaStatus, type Meeting, type Member, type RoleKey, type Settings, type SurpriseQuestion } from '../models/types';
import { Repository, type AppData } from '../services/repository';
import { availableMemberIds, closeMeetingSnapshot, createMeeting, proposeIcebreaker, proposeQuestion, proposeQuote, proposeRoles } from '../services/meetings';
import { changeIdeaStatus, createIdea, editIdea } from '../services/ideas';
import { addMood, emptyMood, removeMood } from '../services/mood';
import { setRoleWithSwap, swapRoles } from '../services/rotation';
import { buildBackup } from '../services/backup';
import { addDays, nextMeetingDate } from '../utils/date';
import { uid } from '../utils/random';
import { ROLE_KEYS } from '../models/types';

export function resolveCurrentMeetingId(meetings: Meeting[], now: Date, time: string): string {
  const live = meetings.find((m) => m.status === 'in_progress');
  if (live) return live.id;
  let id = nextMeetingDate(now, time);
  while (meetings.find((m) => m.id === id)?.status === 'closed') id = addDays(id, 7);
  return id;
}

type FavKind = keyof Favorites;

export interface StoreValue extends AppData {
  ready: boolean;
  error: string | null;
  currentMeeting: Meeting | null;
  liveMeeting: Meeting | null;
  actions: ReturnType<typeof makeActions>;
}

const StoreContext = createContext<StoreValue | null>(null);

function makeActions(ctx: {
  get: () => AppData;
  set: (d: AppData) => void;
  repo: () => Repository;
  currentId: () => string;
  onError: (e: unknown) => void;
}) {
  const save = (p: Promise<unknown>) => { p.catch(ctx.onError); };
  const updateMeeting = (id: string, fn: (m: Meeting, d: AppData) => Meeting) => {
    const d = ctx.get();
    const m = d.meetings.find((x) => x.id === id);
    if (!m) return;
    const next = fn(m, d);
    if (next === m) return;
    ctx.set({ ...d, meetings: d.meetings.map((x) => (x.id === id ? next : x)) });
    save(ctx.repo().putMeeting(next));
  };
  const cur = (fn: (m: Meeting, d: AppData) => Meeting) => updateMeeting(ctx.currentId(), fn);

  /** Si des titulaires de rôle ne sont plus disponibles et que les rôles ne sont pas validés, on recalcule. */
  const refreshRolesIfNeeded = (m: Meeting, d: AppData, force = false): Meeting => {
    const available = new Set(availableMemberIds(d.members, m.absentIds));
    const broken = ROLE_KEYS.some((r) => m.roles[r] && !available.has(m.roles[r]!));
    if (!force && !broken) return m;
    if (m.rolesValidated && !broken) return m;
    return { ...m, rolesValidated: false, roles: proposeRoles(d.meetings, d.members, m.id, m.absentIds, m.shuffleCount) };
  };

  const putMember = (member: Member) => {
    const d = ctx.get();
    const exists = d.members.some((m) => m.id === member.id);
    const members = exists ? d.members.map((m) => (m.id === member.id ? member : m)) : [...d.members, member];
    ctx.set({ ...d, members });
    save(ctx.repo().putMember(member));
    // Réunion préparée non validée : on garde des attributions cohérentes
    const mid = ctx.currentId();
    const meeting = ctx.get().meetings.find((m) => m.id === mid);
    if (meeting && meeting.status !== 'closed') cur((m, dd) => refreshRolesIfNeeded(m, dd));
  };

  return {
    // ——— Réunion : absences et rôles
    setAbsent(memberId: string, absent: boolean) {
      cur((m, d) => {
        const set = new Set(m.absentIds);
        if (absent) set.add(memberId); else set.delete(memberId);
        const next = { ...m, absentIds: [...set] };
        return refreshRolesIfNeeded(next, d, !m.rolesValidated);
      });
    },
    shuffleRoles() {
      cur((m, d) => {
        const shuffleCount = m.shuffleCount + 1;
        return { ...m, shuffleCount, rolesValidated: false, roles: proposeRoles(d.meetings, d.members, m.id, m.absentIds, shuffleCount, m.roles) };
      });
    },
    assignRole(role: RoleKey, memberId: string | null) {
      cur((m) => ({ ...m, rolesValidated: false, roles: setRoleWithSwap(m.roles, role, memberId) }));
    },
    swapRoles(a: RoleKey, b: RoleKey) {
      cur((m) => ({ ...m, rolesValidated: false, roles: swapRoles(m.roles, a, b) }));
    },
    validateRoles(valid = true) { cur((m) => ({ ...m, rolesValidated: valid })); },

    // ——— Citation
    quoteNext() {
      cur((m, d) => {
        if (m.quoteIndex < m.quoteTrail.length - 1) return { ...m, quoteIndex: m.quoteIndex + 1, quoteValidated: false };
        const q = proposeQuote(d.meetings, m.id, m.quoteTrail, `${m.id}|quote|${m.quoteTrail.length}`);
        return { ...m, quoteTrail: [...m.quoteTrail, q.id], quoteIndex: m.quoteTrail.length, quoteValidated: false };
      });
    },
    quotePrev() { cur((m) => (m.quoteIndex > 0 ? { ...m, quoteIndex: m.quoteIndex - 1, quoteValidated: false } : m)); },
    quoteShuffle() {
      cur((m, d) => {
        const q = proposeQuote(d.meetings, m.id, m.quoteTrail, `${m.id}|quote|${m.quoteTrail.length}|${Date.now()}`);
        return { ...m, quoteTrail: [...m.quoteTrail, q.id], quoteIndex: m.quoteTrail.length, quoteValidated: false };
      });
    },
    validateQuote(valid = true) { cur((m) => ({ ...m, quoteValidated: valid })); },

    // ——— Icebreaker
    icebreakerNext() {
      cur((m, d) => {
        if (m.icebreakerIndex < m.icebreakerTrail.length - 1) return { ...m, icebreakerIndex: m.icebreakerIndex + 1, icebreakerDone: false };
        const b = proposeIcebreaker(d.meetings, m.id, m.icebreakerTrail, `${m.id}|ice|${m.icebreakerTrail.length}`);
        return { ...m, icebreakerTrail: [...m.icebreakerTrail, b.id], icebreakerIndex: m.icebreakerTrail.length, icebreakerDone: false };
      });
    },
    icebreakerPrev() { cur((m) => (m.icebreakerIndex > 0 ? { ...m, icebreakerIndex: m.icebreakerIndex - 1, icebreakerDone: false } : m)); },
    icebreakerShuffle() {
      cur((m, d) => {
        const b = proposeIcebreaker(d.meetings, m.id, m.icebreakerTrail, `${m.id}|ice|${m.icebreakerTrail.length}|${Date.now()}`);
        return { ...m, icebreakerTrail: [...m.icebreakerTrail, b.id], icebreakerIndex: m.icebreakerTrail.length, icebreakerDone: false };
      });
    },
    setIcebreakerDone(done = true) { cur((m) => ({ ...m, icebreakerDone: done })); },

    // ——— Mood Meter (anonyme)
    moodAdd(level: number) { cur((m) => ({ ...m, mood: addMood(m.mood, level) })); },
    moodRemove(level: number) { cur((m) => ({ ...m, mood: removeMood(m.mood, level) })); },
    moodReset() { cur((m) => ({ ...m, mood: emptyMood() })); },

    // ——— Question surprise
    drawQuestion(): SurpriseQuestion {
      const d = ctx.get();
      const id = ctx.currentId();
      const m = d.meetings.find((x) => x.id === id);
      const q = proposeQuestion(d.meetings, id, `${id}|sq|${m?.surpriseIds.length ?? 0}|${Date.now()}`);
      cur((mm) => ({ ...mm, surpriseIds: [...mm.surpriseIds, q.id] }));
      return q;
    },

    // ——— Déroulé de la réunion
    startMeeting() { cur((m) => ({ ...m, status: 'in_progress', startedAt: m.startedAt ?? new Date().toISOString() })); },
    setStep(step: number) { cur((m) => (m.step === step ? m : { ...m, step })); },
    setNotes(notes: string) { cur((m) => ({ ...m, notes })); },
    closeMeeting() { cur((m, d) => closeMeetingSnapshot(m, d.members)); },

    // ——— Idées
    addIdea(input: { title: string; description?: string; category?: IdeaCategory; status?: IdeaStatus }): Idea {
      const d = ctx.get();
      const live = d.meetings.find((m) => m.status === 'in_progress');
      const idea = createIdea({ ...input, meetingId: live?.id ?? null });
      ctx.set({ ...d, ideas: [idea, ...d.ideas] });
      save(ctx.repo().putIdea(idea));
      return idea;
    },
    updateIdea(id: string, patch: Partial<Pick<Idea, 'title' | 'description' | 'category' | 'status'>>) {
      const d = ctx.get();
      const idea = d.ideas.find((i) => i.id === id);
      if (!idea) return;
      const next = editIdea(idea, patch);
      ctx.set({ ...d, ideas: d.ideas.map((i) => (i.id === id ? next : i)) });
      save(ctx.repo().putIdea(next));
    },
    setIdeaStatus(id: string, status: IdeaStatus) {
      const d = ctx.get();
      const idea = d.ideas.find((i) => i.id === id);
      if (!idea) return;
      const next = changeIdeaStatus(idea, status);
      ctx.set({ ...d, ideas: d.ideas.map((i) => (i.id === id ? next : i)) });
      save(ctx.repo().putIdea(next));
    },
    deleteIdea(id: string) {
      const d = ctx.get();
      ctx.set({ ...d, ideas: d.ideas.filter((i) => i.id !== id) });
      save(ctx.repo().deleteIdea(id));
    },

    // ——— Membres
    addMember(name: string) {
      const clean = name.trim();
      if (!clean) return;
      putMember({ id: uid('m'), name: clean, active: true, deleted: false, createdAt: new Date().toISOString() });
    },
    renameMember(id: string, name: string) {
      const m = ctx.get().members.find((x) => x.id === id);
      if (m && name.trim()) putMember({ ...m, name: name.trim() });
    },
    setMemberActive(id: string, active: boolean) {
      const m = ctx.get().members.find((x) => x.id === id);
      if (m) putMember({ ...m, active });
    },
    deleteMember(id: string) {
      const m = ctx.get().members.find((x) => x.id === id);
      if (m) putMember({ ...m, deleted: true, active: false });
    },

    // ——— Paramètres et favoris
    updateSettings(patch: Partial<Settings>) {
      const d = ctx.get();
      const settings = { ...d.settings, ...patch };
      ctx.set({ ...d, settings });
      save(ctx.repo().putSettings(settings));
    },
    toggleFavorite(kind: FavKind, id: string) {
      const d = ctx.get();
      const list = d.favorites[kind];
      const favorites = { ...d.favorites, [kind]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] };
      ctx.set({ ...d, favorites });
      save(ctx.repo().putFavorites(favorites));
    },

    // ——— Sauvegarde / restauration
    exportBackup(): BackupFile { return buildBackup(ctx.get(), __APP_VERSION__); },
    async restore(data: AppData) {
      await ctx.repo().replaceAll(data);
      ctx.set(await ctx.repo().loadAll());
    },
  };
}

export function StoreProvider({ children, dbName, onError }: { children: ReactNode; dbName?: string; onError?: (msg: string) => void }) {
  const [data, setData] = useState<AppData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());
  const ref = useRef<AppData | null>(null);
  const repoRef = useRef<Repository | null>(null);
  const errRef = useRef(onError);
  errRef.current = onError;

  useEffect(() => {
    let cancelled = false;
    Repository.open(dbName)
      .then(async (repo) => {
        if (cancelled) { repo.close(); return; }
        repoRef.current = repo;
        const loaded = await repo.loadAll();
        ref.current = loaded;
        setData(loaded);
        // Demande de stockage persistant (limite les purges automatiques du navigateur)
        try { await navigator.storage?.persist?.(); } catch { /* facultatif */ }
      })
      .catch((e) => setError(`Impossible d'ouvrir le stockage local : ${String(e?.message ?? e)}`));
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => { cancelled = true; clearInterval(t); repoRef.current?.close(); };
  }, [dbName]);

  const currentId = useMemo(() => (data ? resolveCurrentMeetingId(data.meetings, now, data.settings.meetingTime) : ''), [data, now]);
  const currentIdRef = useRef(currentId);
  currentIdRef.current = currentId;

  // Préparation automatique de la réunion courante (une seule fois : elle est ensuite figée)
  useEffect(() => {
    const d = ref.current;
    if (!d || !currentId || d.meetings.some((m) => m.id === currentId)) return;
    const meeting = createMeeting(currentId, d.meetings, d.members);
    const next = { ...d, meetings: [...d.meetings, meeting] };
    ref.current = next;
    setData(next);
    repoRef.current?.putMeeting(meeting).catch((e) => errRef.current?.(String(e)));
  }, [currentId, data]);

  const actions = useMemo(() => makeActions({
    get: () => ref.current!,
    set: (d) => { ref.current = d; setData(d); },
    repo: () => repoRef.current!,
    currentId: () => currentIdRef.current,
    onError: (e) => errRef.current?.(`Enregistrement impossible : ${String((e as Error)?.message ?? e)}`),
  }), []);

  const value = useMemo<StoreValue | null>(() => {
    if (!data) return null;
    return {
      ...data, ready: true, error,
      currentMeeting: data.meetings.find((m) => m.id === currentId) ?? null,
      liveMeeting: data.meetings.find((m) => m.status === 'in_progress') ?? null,
      actions,
    };
  }, [data, error, currentId, actions]);

  if (error) return <div className="flex min-h-[100dvh] items-center justify-center p-8 text-center text-white bg-night">{error}</div>;
  if (!value) return <div className="flex min-h-[100dvh] items-center justify-center bg-night text-white/70" aria-busy="true">Chargement…</div>;
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const v = useContext(StoreContext);
  if (!v) throw new Error('useStore doit être utilisé dans StoreProvider');
  return v;
}

export function useCurrentMeeting(): Meeting | null {
  return useStore().currentMeeting;
}

export const useActions = () => useStore().actions;

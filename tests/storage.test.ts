import { describe, expect, it } from 'vitest';
import { openDB } from 'idb';
import { DATA_SCHEMA_VERSION } from '../src/models/types';
import { Repository } from '../src/services/repository';
import { buildBackup, parseBackupText, validateBackup } from '../src/services/backup';
import { closeMeetingSnapshot, createMeeting } from '../src/services/meetings';
import { createIdea } from '../src/services/ideas';
import { computeStats } from '../src/services/stats';
import { addMood, emptyMood } from '../src/services/mood';

let n = 0;
const dbName = () => `test-db-${++n}-${Date.now()}`;

describe('Stockage local IndexedDB', () => {
  it('préconfigure les 9 membres au premier lancement', async () => {
    const repo = await Repository.open(dbName());
    const data = await repo.loadAll();
    expect(data.members.map((m) => m.name)).toEqual(['Olivier', 'Fahri', 'Christopher', 'Tony', 'Laura', 'Estelle', 'Eléonore', 'Jade', 'Niron']);
    repo.close();
  });

  it('les données survivent à la fermeture / réouverture et la réunion préparée ne change pas', async () => {
    const name = dbName();
    let repo = await Repository.open(name);
    let data = await repo.loadAll();
    const meeting = createMeeting('2027-01-04', data.meetings, data.members);
    await repo.putMeeting(meeting);
    await repo.putIdea(createIdea({ title: 'Idée persistante' }));
    repo.close();

    repo = await Repository.open(name);
    data = await repo.loadAll();
    expect(data.ideas[0].title).toBe('Idée persistante');
    expect(data.meetings[0].roles).toEqual(meeting.roles);
    expect(data.meetings[0].quoteTrail).toEqual(meeting.quoteTrail);
    // un nouveau lancement ne ré-ensemence pas les membres
    expect(data.members.length).toBe(9);
    repo.close();
  });

  it("supprimer un membre conserve son historique", async () => {
    const repo = await Repository.open(dbName());
    const data = await repo.loadAll();
    let m = createMeeting('2027-01-04', [], data.members);
    m = closeMeetingSnapshot({ ...m, rolesValidated: true }, data.members);
    await repo.putMeeting(m);
    const holder = data.members.find((x) => x.id === m.roles.scribe)!;
    await repo.putMember({ ...holder, deleted: true, active: false });
    const after = await repo.loadAll();
    const stats = computeStats(after.meetings, after.members);
    expect(stats.lastAssignment.scribe?.name).toBe(holder.name);
    expect(stats.roleDistribution.find((r) => r.memberId === holder.id)?.removed).toBe(true);
    expect(after.meetings[0].participants.some((p) => p.name === holder.name)).toBe(true);
    repo.close();
  });

  it('migration : les enregistrements anciens sont normalisés sans perte', async () => {
    const name = dbName();
    const repo = await Repository.open(name);
    repo.close();
    // Simule des données d'une préversion (schéma 0)
    const raw = await openDB(name, 1);
    await raw.put('meetings', { id: '2026-11-30', status: 'closed', quoteId: 'q001', icebreakerId: 'ib001', roles: { scribe: 'm1' }, rolesValidated: true });
    await raw.put('ideas', { id: 'old1', title: 'Ancienne idée', status: 'En cours' });
    await raw.put('kv', { key: 'schemaVersion', value: 0 });
    raw.close();

    const migrated = await Repository.open(name);
    const data = await migrated.loadAll();
    const meeting = data.meetings.find((m) => m.id === '2026-11-30')!;
    expect(meeting.quoteTrail).toEqual(['q001']);
    expect(meeting.icebreakerTrail).toEqual(['ib001']);
    expect(meeting.mood).toEqual([0, 0, 0, 0, 0]);
    expect(meeting.roles).toEqual({ scribe: 'm1', decision: null, timekeeper: null, coach: null });
    const idea = data.ideas.find((i) => i.id === 'old1')!;
    expect(idea.history.length).toBe(1);
    expect(idea.category).toBe('Autre');
    migrated.close();
    const check = await openDB(name, 1);
    expect((await check.get('kv', 'schemaVersion'))?.value).toBe(DATA_SCHEMA_VERSION);
    check.close();
  });
});

describe('Sauvegarde et restauration JSON', () => {
  it('export → import : aller-retour identique', async () => {
    const repo = await Repository.open(dbName());
    const data = await repo.loadAll();
    const m = { ...createMeeting('2027-01-04', [], data.members), mood: addMood(addMood(emptyMood(), 4), 5) };
    await repo.putMeeting(m);
    await repo.putIdea(createIdea({ title: 'Idée à sauvegarder', category: 'Lean' }));
    await repo.putFavorites({ quotes: ['q001'], icebreakers: [], questions: ['sq101'] });
    const before = await repo.loadAll();
    const file = buildBackup(before, '1.0.0');
    const text = JSON.stringify(file);
    repo.close();

    const target = await Repository.open(dbName());
    const res = parseBackupText(text);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.summary).toMatchObject({ members: 9, meetings: 1, ideas: 1 });
    await target.replaceAll(res.data);
    const after = await target.loadAll();
    expect(after.meetings).toEqual(before.meetings);
    expect(after.ideas).toEqual(before.ideas);
    expect(after.favorites).toEqual(before.favorites);
    expect([...after.members].sort((a, b) => a.id.localeCompare(b.id))).toEqual([...before.members].sort((a, b) => a.id.localeCompare(b.id)));
    target.close();
  });

  it('refuse les fichiers invalides avec des messages explicites', () => {
    expect(parseBackupText('pas du json').ok).toBe(false);
    expect(validateBackup([]).ok).toBe(false);
    expect(validateBackup({ app: 'autre', data: {} }).ok).toBe(false);
    const bad = validateBackup({ app: 'optimist-monday', schemaVersion: 1, data: { members: [{ id: 1 }], meetings: [{ id: '04/01/2027' }], ideas: 'x' } });
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.errors.length).toBeGreaterThanOrEqual(3);
    const future = validateBackup({ app: 'optimist-monday', schemaVersion: 99, data: {} });
    expect(future.ok).toBe(false);
    const dup = validateBackup({ app: 'optimist-monday', schemaVersion: 1, data: { members: [{ id: 'a', name: 'A' }, { id: 'a', name: 'B' }] } });
    expect(dup.ok).toBe(false);
  });

  it("migre un fichier d'export de préversion (sans numéro de schéma)", () => {
    const res = validateBackup({ data: { members: [{ id: 'm1', name: 'Olivier' }], meetings: [{ id: '2026-11-30', quoteId: 'q002' }], ideas: [] } });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.warnings.join(' ')).toMatch(/migré/);
      expect(res.data.meetings[0].quoteTrail).toEqual(['q002']);
    }
  });

  it("le fichier d'export ne contient pas les réponses nominatives du Mood Meter", async () => {
    const repo = await Repository.open(dbName());
    const data = await repo.loadAll();
    const m = { ...createMeeting('2027-01-04', [], data.members), mood: addMood(emptyMood(), 3) };
    const file = buildBackup({ ...data, meetings: [m] }, '1.0.0');
    expect(file.data.meetings[0].mood).toEqual([0, 0, 1, 0, 0]);
    repo.close();
  });
});

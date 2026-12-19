import { defaultMembers } from '../data/defaults';
import { DATA_SCHEMA_VERSION, DEFAULT_SETTINGS, EMPTY_FAVORITES, type Favorites, type Idea, type Meeting, type Member, type Settings } from '../models/types';
import { openDatabase, type DB } from './db';
import { normalizeMeeting } from './meetings';
import { normalizeIdea, normalizeMember } from './backup';

export interface AppData { members: Member[]; meetings: Meeting[]; ideas: Idea[]; settings: Settings; favorites: Favorites }

export class Repository {
  constructor(private readonly db: DB) {}

  static async open(name?: string): Promise<Repository> {
    const repo = new Repository(await openDatabase(name));
    await repo.initialise();
    return repo;
  }

  close() { this.db.close(); }

  /** Premier lancement : membres préconfigurés. Migration des enregistrements si le schéma a évolué. */
  private async initialise() {
    const initialised = await this.db.get('kv', 'initialised');
    if (!initialised) {
      const tx = this.db.transaction(['members', 'kv'], 'readwrite');
      for (const m of defaultMembers()) await tx.objectStore('members').put(m);
      await tx.objectStore('kv').put({ key: 'initialised', value: new Date().toISOString() });
      await tx.objectStore('kv').put({ key: 'schemaVersion', value: DATA_SCHEMA_VERSION });
      await tx.done;
      return;
    }
    const version = Number((await this.db.get('kv', 'schemaVersion'))?.value ?? 0);
    if (version < DATA_SCHEMA_VERSION) await this.migrateRecords(version);
  }

  /** Migration des données : normalise chaque enregistrement vers le schéma courant, sans rien supprimer. */
  async migrateRecords(fromVersion: number) {
    const tx = this.db.transaction(['members', 'meetings', 'ideas', 'kv'], 'readwrite');
    for (const m of await tx.objectStore('members').getAll()) await tx.objectStore('members').put(normalizeMember(m));
    for (const m of await tx.objectStore('meetings').getAll()) await tx.objectStore('meetings').put(normalizeMeeting(m));
    for (const i of await tx.objectStore('ideas').getAll()) await tx.objectStore('ideas').put(normalizeIdea(i));
    await tx.objectStore('kv').put({ key: 'schemaVersion', value: DATA_SCHEMA_VERSION });
    await tx.objectStore('kv').put({ key: 'lastMigration', value: { from: fromVersion, to: DATA_SCHEMA_VERSION, at: new Date().toISOString() } });
    await tx.done;
  }

  async loadAll(): Promise<AppData> {
    const [members, meetings, ideas, settings, favorites] = await Promise.all([
      this.db.getAll('members'), this.db.getAll('meetings'), this.db.getAll('ideas'),
      this.db.get('kv', 'settings'), this.db.get('kv', 'favorites'),
    ]);
    return {
      members, meetings: meetings.map(normalizeMeeting), ideas,
      settings: { ...DEFAULT_SETTINGS, ...((settings?.value as Partial<Settings>) ?? {}) },
      favorites: { ...EMPTY_FAVORITES, ...((favorites?.value as Partial<Favorites>) ?? {}) },
    };
  }

  putMember(m: Member) { return this.db.put('members', m); }
  putMeeting(m: Meeting) { return this.db.put('meetings', m); }
  putIdea(i: Idea) { return this.db.put('ideas', i); }
  deleteIdea(id: string) { return this.db.delete('ideas', id); }
  putSettings(s: Settings) { return this.db.put('kv', { key: 'settings', value: s }); }
  putFavorites(f: Favorites) { return this.db.put('kv', { key: 'favorites', value: f }); }

  /** Remplacement complet (restauration) en une seule transaction : tout ou rien. */
  async replaceAll(data: AppData) {
    const tx = this.db.transaction(['members', 'meetings', 'ideas', 'kv'], 'readwrite');
    await Promise.all([tx.objectStore('members').clear(), tx.objectStore('meetings').clear(), tx.objectStore('ideas').clear()]);
    for (const m of data.members) await tx.objectStore('members').put(m);
    for (const m of data.meetings) await tx.objectStore('meetings').put(m);
    for (const i of data.ideas) await tx.objectStore('ideas').put(i);
    await tx.objectStore('kv').put({ key: 'settings', value: data.settings });
    await tx.objectStore('kv').put({ key: 'favorites', value: data.favorites });
    await tx.objectStore('kv').put({ key: 'schemaVersion', value: DATA_SCHEMA_VERSION });
    await tx.objectStore('kv').put({ key: 'initialised', value: new Date().toISOString() });
    await tx.done;
  }
}

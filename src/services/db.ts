import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Idea, Meeting, Member } from '../models/types';

export const DB_NAME = 'optimist-monday';
/** Version de la structure IndexedDB (magasins / index). Ne jamais la diminuer. */
export const DB_VERSION = 1;

export interface KvRecord { key: string; value: unknown }

export interface OptimistDB extends DBSchema {
  members: { key: string; value: Member };
  meetings: { key: string; value: Meeting; indexes: { 'by-status': string } };
  ideas: { key: string; value: Idea; indexes: { 'by-date': string } };
  kv: { key: string; value: KvRecord };
}

export type DB = IDBPDatabase<OptimistDB>;

/**
 * Migrations de structure : chaque palier est appliqué une seule fois, dans l'ordre.
 * Aucune migration ne supprime de magasin existant : les données sont conservées
 * lors des mises à jour de l'application.
 */
export function openDatabase(name = DB_NAME): Promise<DB> {
  return openDB<OptimistDB>(name, DB_VERSION, {
    upgrade(db, oldVersion) {
      if (oldVersion < 1) {
        db.createObjectStore('members', { keyPath: 'id' });
        db.createObjectStore('meetings', { keyPath: 'id' }).createIndex('by-status', 'status');
        db.createObjectStore('ideas', { keyPath: 'id' }).createIndex('by-date', 'date');
        db.createObjectStore('kv', { keyPath: 'key' });
      }
      // Futures versions : if (oldVersion < 2) { … } — ajout uniquement, jamais d'effacement.
    },
    blocked() { /* une autre fenêtre utilise une ancienne version : elle sera rechargée */ },
    blocking() { /* rien : on laisse l'autre onglet se mettre à jour au prochain lancement */ },
  });
}

import * as SQLite from 'expo-sqlite';
import type { OfflineItem } from './model';

/**
 * Offline index (SQLite). Same contract as the web `lg_offline` list: signed-in only, one row per
 * saved song, plus cached lyrics so the player works with no network. Rows are tied to the account
 * that saved them (`owner`); signing out or switching accounts clears everything.
 */
let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

function open(): Promise<SQLite.SQLiteDatabase> {
  dbPromise ??= (async () => {
    const db = await SQLite.openDatabaseAsync('geet-offline.db');
    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS downloads (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        artist TEXT NOT NULL,
        album TEXT,
        language TEXT,
        duration_ms INTEGER,
        waveform TEXT,
        audio_uri TEXT NOT NULL,
        cover_uri TEXT,
        bytes INTEGER NOT NULL DEFAULT 0,
        saved_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS lyrics (track_id TEXT PRIMARY KEY NOT NULL, json TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
    `);
    return db;
  })();
  return dbPromise;
}

interface Row {
  id: string;
  title: string;
  artist: string;
  album: string | null;
  language: string | null;
  duration_ms: number | null;
  waveform: string | null;
  audio_uri: string;
  cover_uri: string | null;
  bytes: number;
  saved_at: string;
}

const fromRow = (r: Row): OfflineItem => ({
  id: r.id,
  title: r.title,
  artist: r.artist,
  album: r.album,
  language: r.language,
  durationMs: r.duration_ms,
  waveform: r.waveform ? (JSON.parse(r.waveform) as number[]) : null,
  audioUri: r.audio_uri,
  coverUri: r.cover_uri,
  bytes: r.bytes,
  savedAt: r.saved_at,
});

export const offlineDb = {
  async all(): Promise<OfflineItem[]> {
    const db = await open();
    return (await db.getAllAsync<Row>('SELECT * FROM downloads ORDER BY saved_at DESC')).map(
      fromRow,
    );
  },
  async put(item: OfflineItem): Promise<void> {
    const db = await open();
    await db.runAsync(
      `INSERT OR REPLACE INTO downloads (id,title,artist,album,language,duration_ms,waveform,audio_uri,cover_uri,bytes,saved_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      item.id,
      item.title,
      item.artist,
      item.album,
      item.language,
      item.durationMs,
      item.waveform ? JSON.stringify(item.waveform) : null,
      item.audioUri,
      item.coverUri,
      item.bytes,
      item.savedAt,
    );
  },
  async remove(id: string): Promise<void> {
    const db = await open();
    await db.runAsync('DELETE FROM downloads WHERE id = ?', id);
    await db.runAsync('DELETE FROM lyrics WHERE track_id = ?', id);
  },
  async clear(): Promise<void> {
    const db = await open();
    await db.execAsync('DELETE FROM downloads; DELETE FROM lyrics;');
  },
  async totalBytes(): Promise<number> {
    const db = await open();
    const row = await db.getFirstAsync<{ n: number | null }>(
      'SELECT SUM(bytes) AS n FROM downloads',
    );
    return row?.n ?? 0;
  },
  async getLyrics(trackId: string): Promise<string | null> {
    const db = await open();
    return (
      (
        await db.getFirstAsync<{ json: string }>(
          'SELECT json FROM lyrics WHERE track_id = ?',
          trackId,
        )
      )?.json ?? null
    );
  },
  async putLyrics(trackId: string, json: string): Promise<void> {
    const db = await open();
    await db.runAsync(
      'INSERT OR REPLACE INTO lyrics (track_id, json) VALUES (?, ?)',
      trackId,
      json,
    );
  },
  async getMeta(key: string): Promise<string | null> {
    const db = await open();
    return (
      (await db.getFirstAsync<{ value: string }>('SELECT value FROM meta WHERE key = ?', key))
        ?.value ?? null
    );
  },
  async setMeta(key: string, value: string): Promise<void> {
    const db = await open();
    await db.runAsync('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)', key, value);
  },
};

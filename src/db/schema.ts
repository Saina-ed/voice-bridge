import type { SQLiteDatabase } from 'expo-sqlite';
import { FOLDER_LINKS, STARTER_BOARDS, STARTER_CONCEPTS } from '../data/vocabulary';

export const DATABASE_NAME = 'mosaicvoice.db';

/**
 * All data lives in this one on-device SQLite file. Nothing here is ever sent
 * to a server. Buttons store a position and a concept, never a word, which is
 * what keeps the layout identical when the language changes.
 */
const MIGRATIONS: ((db: SQLiteDatabase) => Promise<void>)[] = [
  // v1: initial schema + starter vocabulary
  async (db) => {
    await db.execAsync(`
      CREATE TABLE concepts (
        id TEXT PRIMARY KEY NOT NULL,
        word_type TEXT NOT NULL,
        emoji TEXT NOT NULL DEFAULT '',
        symbol TEXT,
        photo TEXT,
        tags TEXT NOT NULL DEFAULT '[]',
        is_custom INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE words (
        concept_id TEXT NOT NULL REFERENCES concepts(id) ON DELETE CASCADE,
        lang TEXT NOT NULL,
        entry TEXT NOT NULL,           -- JSON WordEntry (text, forms, grammar flags)
        source TEXT NOT NULL,          -- starter | person | ai_confirmed
        PRIMARY KEY (concept_id, lang)
      );
      CREATE TABLE boards (
        id TEXT PRIMARY KEY NOT NULL,
        title_concept_id TEXT NOT NULL REFERENCES concepts(id),
        rows INTEGER NOT NULL,
        cols INTEGER NOT NULL,
        mirrored INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE buttons (
        id TEXT PRIMARY KEY NOT NULL,
        board_id TEXT NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
        row INTEGER NOT NULL,
        col INTEGER NOT NULL,
        concept_id TEXT NOT NULL REFERENCES concepts(id),
        links_to TEXT REFERENCES boards(id),
        hidden INTEGER NOT NULL DEFAULT 0,
        UNIQUE (board_id, row, col)
      );
      CREATE TABLE settings (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );
    `);
    await seedStarterContent(db);
  },
];

export async function migrateDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  while (version < MIGRATIONS.length) {
    const migrate = MIGRATIONS[version];
    await db.withTransactionAsync(async () => {
      await migrate(db);
    });
    version += 1;
    await db.execAsync(`PRAGMA user_version = ${version}`);
  }
}

async function seedStarterContent(db: SQLiteDatabase): Promise<void> {
  for (const c of STARTER_CONCEPTS) {
    await db.runAsync(
      'INSERT INTO concepts (id, word_type, emoji, symbol, tags, is_custom) VALUES (?, ?, ?, ?, ?, 0)',
      c.id,
      c.type,
      c.emoji,
      c.symbol ?? null,
      JSON.stringify(c.tags ?? []),
    );
    for (const [lang, entry] of Object.entries(c.words)) {
      await db.runAsync(
        'INSERT INTO words (concept_id, lang, entry, source) VALUES (?, ?, ?, ?)',
        c.id,
        lang,
        JSON.stringify(entry),
        'starter',
      );
    }
  }
  for (const b of STARTER_BOARDS) {
    await db.runAsync(
      'INSERT INTO boards (id, title_concept_id, rows, cols, mirrored) VALUES (?, ?, ?, ?, 0)',
      b.id,
      b.titleConceptId,
      b.rows,
      b.cols,
    );
  }
  for (const b of STARTER_BOARDS) {
    for (let r = 0; r < b.rows; r++) {
      for (let col = 0; col < b.cols; col++) {
        const conceptId = b.cells[r]?.[col];
        if (!conceptId) continue;
        await db.runAsync(
          'INSERT INTO buttons (id, board_id, row, col, concept_id, links_to, hidden) VALUES (?, ?, ?, ?, ?, ?, 0)',
          `${b.id}:${r}:${col}`,
          b.id,
          r,
          col,
          conceptId,
          FOLDER_LINKS[conceptId] ?? null,
        );
      }
    }
  }
}

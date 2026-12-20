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
  // v2: clothes and weather pages that link to each other, plus "wear".
  // Only the new words are added, so buttons a family removed stay removed.
  async (db) => {
    const newConcepts = new Set(V2_CONCEPTS);
    await seedStarterContent(db, {
      concepts: newConcepts,
      boards: new Set(['clothes', 'weather']),
    });
    // Home gains a 6th column for the new buttons; nothing already there moves.
    await db.runAsync("UPDATE boards SET cols = 6 WHERE id = 'home' AND cols < 6");
  },
];

/** Concepts added in schema v2. */
const V2_CONCEPTS = [
  'f_clothes', 'f_weather', 'wear', 'shirt', 'trousers', 'dress', 'shorts', 'shoes', 'socks',
  'jacket', 'hat', 'pyjamas', 'swimsuit', 'sunglasses', 'umbrella',
  'sunny', 'rainy', 'windy', 'cloudy', 'dusty',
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

/**
 * Insert starter words, pages and buttons. With `only`, insert just those
 * concepts, just those whole pages, and on other pages just the buttons for
 * those concepts (used by later migrations). Existing rows are never changed.
 */
async function seedStarterContent(
  db: SQLiteDatabase,
  only?: { concepts: Set<string>; boards: Set<string> },
): Promise<void> {
  const mirror = await db.getFirstAsync<{ m: number | null }>('SELECT MAX(mirrored) AS m FROM boards');
  for (const c of STARTER_CONCEPTS) {
    if (only && !only.concepts.has(c.id)) continue;
    await db.runAsync(
      'INSERT OR IGNORE INTO concepts (id, word_type, emoji, symbol, tags, is_custom) VALUES (?, ?, ?, ?, ?, 0)',
      c.id,
      c.type,
      c.emoji,
      c.symbol ?? null,
      JSON.stringify(c.tags ?? []),
    );
    for (const [lang, entry] of Object.entries(c.words)) {
      await db.runAsync(
        'INSERT OR IGNORE INTO words (concept_id, lang, entry, source) VALUES (?, ?, ?, ?)',
        c.id,
        lang,
        JSON.stringify(entry),
        'starter',
      );
    }
  }
  for (const b of STARTER_BOARDS) {
    if (only && !only.boards.has(b.id)) continue;
    await db.runAsync(
      'INSERT OR IGNORE INTO boards (id, title_concept_id, rows, cols, mirrored) VALUES (?, ?, ?, ?, ?)',
      b.id,
      b.titleConceptId,
      b.rows,
      b.cols,
      mirror?.m ?? 0,
    );
  }
  for (const b of STARTER_BOARDS) {
    for (let r = 0; r < b.rows; r++) {
      for (let col = 0; col < b.cols; col++) {
        const conceptId = b.cells[r]?.[col];
        if (!conceptId) continue;
        if (only && !only.boards.has(b.id) && !only.concepts.has(conceptId)) continue;
        await db.runAsync(
          'INSERT OR IGNORE INTO buttons (id, board_id, row, col, concept_id, links_to, hidden) VALUES (?, ?, ?, ?, ?, ?, 0)',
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

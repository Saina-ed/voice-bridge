import type { SQLiteDatabase } from 'expo-sqlite';
import { isLangCode, type LangCode } from '../i18n/languages';
import type {
  Board,
  ButtonCell,
  Concept,
  ConceptTag,
  Settings,
  WordEntry,
  WordSource,
  WordType,
} from '../types';

export const DEFAULT_SETTINGS: Settings = {
  language: 'en',
  speakerGender: 'm',
  listenerGender: 'm',
  speakEachWord: true,
  speechRate: 0.9,
  grammarHelp: true,
  aiEnabled: false,
  aiConsentAt: null,
  pinHash: null,
  pinSalt: null,
};

interface ConceptRow {
  id: string;
  word_type: WordType;
  emoji: string;
  symbol: string | null;
  photo: string | null;
  tags: string;
}
interface WordRow {
  concept_id: string;
  lang: string;
  entry: string;
  source: WordSource;
}
interface BoardRow {
  id: string;
  title_concept_id: string;
  rows: number;
  cols: number;
  mirrored: number;
}
interface ButtonRow {
  id: string;
  board_id: string;
  row: number;
  col: number;
  concept_id: string;
  links_to: string | null;
  hidden: number;
}

export interface AppData {
  concepts: Map<string, Concept>;
  boards: Map<string, Board>;
  buttons: ButtonCell[];
}

export async function loadAppData(db: SQLiteDatabase): Promise<AppData> {
  const [conceptRows, wordRows, boardRows, buttonRows] = await Promise.all([
    db.getAllAsync<ConceptRow>('SELECT id, word_type, emoji, symbol, photo, tags FROM concepts'),
    db.getAllAsync<WordRow>('SELECT concept_id, lang, entry, source FROM words'),
    db.getAllAsync<BoardRow>('SELECT id, title_concept_id, rows, cols, mirrored FROM boards'),
    db.getAllAsync<ButtonRow>(
      'SELECT id, board_id, row, col, concept_id, links_to, hidden FROM buttons',
    ),
  ]);

  const concepts = new Map<string, Concept>();
  for (const r of conceptRows) {
    concepts.set(r.id, {
      id: r.id,
      type: r.word_type,
      emoji: r.emoji,
      symbol: r.symbol,
      photo: r.photo,
      tags: safeJson<ConceptTag[]>(r.tags, []),
      words: {},
      sources: {},
    });
  }
  for (const w of wordRows) {
    const c = concepts.get(w.concept_id);
    if (!c || !isLangCode(w.lang)) continue;
    c.words[w.lang] = safeJson<WordEntry>(w.entry, { text: '' });
    c.sources![w.lang] = w.source;
  }

  const boards = new Map<string, Board>();
  for (const b of boardRows) {
    boards.set(b.id, {
      id: b.id,
      titleConceptId: b.title_concept_id,
      rows: b.rows,
      cols: b.cols,
      mirrored: b.mirrored === 1,
    });
  }

  const buttons: ButtonCell[] = buttonRows.map((b) => ({
    id: b.id,
    boardId: b.board_id,
    row: b.row,
    col: b.col,
    conceptId: b.concept_id,
    linksTo: b.links_to,
    hidden: b.hidden === 1,
  }));

  return { concepts, boards, buttons };
}

export async function loadSettings(db: SQLiteDatabase): Promise<Settings> {
  const rows = await db.getAllAsync<{ key: string; value: string }>(
    'SELECT key, value FROM settings',
  );
  const settings: Settings = { ...DEFAULT_SETTINGS };
  for (const { key, value } of rows) {
    if (key in settings) {
      (settings as unknown as Record<string, unknown>)[key] = safeJson(value, null);
    }
  }
  if (!isLangCode(settings.language)) settings.language = 'en';
  return settings;
}

export async function saveSettings(db: SQLiteDatabase, patch: Partial<Settings>): Promise<void> {
  await db.withTransactionAsync(async () => {
    for (const [key, value] of Object.entries(patch)) {
      await db.runAsync(
        'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
        key,
        JSON.stringify(value ?? null),
      );
    }
  });
}

/** Create or update a concept and its words. */
export async function saveConcept(db: SQLiteDatabase, concept: Concept, isCustom: boolean) {
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO concepts (id, word_type, emoji, symbol, photo, tags, is_custom)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET word_type = excluded.word_type, emoji = excluded.emoji,
         symbol = excluded.symbol, photo = excluded.photo, tags = excluded.tags`,
      concept.id,
      concept.type,
      concept.emoji,
      concept.symbol ?? null,
      concept.photo ?? null,
      JSON.stringify(concept.tags ?? []),
      isCustom ? 1 : 0,
    );
    for (const [lang, entry] of Object.entries(concept.words) as [LangCode, WordEntry][]) {
      if (!entry || !entry.text.trim()) {
        await db.runAsync('DELETE FROM words WHERE concept_id = ? AND lang = ?', concept.id, lang);
        continue;
      }
      await db.runAsync(
        `INSERT INTO words (concept_id, lang, entry, source) VALUES (?, ?, ?, ?)
         ON CONFLICT(concept_id, lang) DO UPDATE SET entry = excluded.entry, source = excluded.source`,
        concept.id,
        lang,
        JSON.stringify(entry),
        concept.sources?.[lang] ?? 'person',
      );
    }
  });
}

/** Put a concept on a board cell (replacing whatever was there). */
export async function placeButton(
  db: SQLiteDatabase,
  boardId: string,
  row: number,
  col: number,
  conceptId: string,
  linksTo: string | null = null,
) {
  await db.runAsync(
    `INSERT INTO buttons (id, board_id, row, col, concept_id, links_to, hidden)
     VALUES (?, ?, ?, ?, ?, ?, 0)
     ON CONFLICT(board_id, row, col) DO UPDATE SET concept_id = excluded.concept_id,
       links_to = excluded.links_to, hidden = 0`,
    `${boardId}:${row}:${col}`,
    boardId,
    row,
    col,
    conceptId,
    linksTo,
  );
}

export async function setButtonHidden(db: SQLiteDatabase, buttonId: string, hidden: boolean) {
  await db.runAsync('UPDATE buttons SET hidden = ? WHERE id = ?', hidden ? 1 : 0, buttonId);
}

export async function removeButton(db: SQLiteDatabase, buttonId: string) {
  await db.runAsync('DELETE FROM buttons WHERE id = ?', buttonId);
}

export async function setBoardMirrored(db: SQLiteDatabase, boardId: string, mirrored: boolean) {
  await db.runAsync('UPDATE boards SET mirrored = ? WHERE id = ?', mirrored ? 1 : 0, boardId);
}

/** Create a new, empty page. Mirroring follows the other pages so layouts stay consistent. */
export async function createBoard(
  db: SQLiteDatabase,
  id: string,
  titleConceptId: string,
  rows: number,
  cols: number,
) {
  const mirror = await db.getFirstAsync<{ m: number }>('SELECT MAX(mirrored) AS m FROM boards');
  await db.runAsync(
    'INSERT INTO boards (id, title_concept_id, rows, cols, mirrored) VALUES (?, ?, ?, ?, ?)',
    id,
    titleConceptId,
    rows,
    cols,
    mirror?.m ?? 0,
  );
}

/** Make a button open a page (or stop opening one), keeping everything else about it. */
export async function setButtonLink(db: SQLiteDatabase, buttonId: string, linksTo: string | null) {
  await db.runAsync('UPDATE buttons SET links_to = ? WHERE id = ?', linksTo, buttonId);
}

/**
 * Change how many buttons a page shows. Buttons keep their row and column, so
 * nothing moves: making a page smaller only hides buttons past the new edge,
 * and they come back if it is made bigger again.
 */
export async function setBoardSize(db: SQLiteDatabase, boardId: string, rows: number, cols: number) {
  await db.runAsync('UPDATE boards SET rows = ?, cols = ? WHERE id = ?', rows, cols, boardId);
}

function safeJson<T>(text: string, fallback: T): T {
  try {
    return JSON.parse(text) as T;
  } catch {
    return fallback;
  }
}

/** Mirroring is one decision for the whole set of boards, so layouts stay consistent. */
export async function setAllBoardsMirrored(db: SQLiteDatabase, mirrored: boolean) {
  await db.runAsync('UPDATE boards SET mirrored = ?', mirrored ? 1 : 0);
}

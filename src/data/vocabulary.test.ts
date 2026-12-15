import { describe, expect, it } from 'vitest';
import { FOLDER_LINKS, STARTER_BOARDS, STARTER_CONCEPTS } from './vocabulary';

const ids = new Set(STARTER_CONCEPTS.map((c) => c.id));
const boardIds = new Set(STARTER_BOARDS.map((b) => b.id));

describe('starter boards', () => {
  it('have unique concept ids', () => {
    expect(ids.size).toBe(STARTER_CONCEPTS.length);
  });

  it('only use concepts that exist, inside the grid size', () => {
    for (const b of STARTER_BOARDS) {
      expect(ids.has(b.titleConceptId), b.id).toBe(true);
      expect(b.cells.length).toBe(b.rows);
      for (const row of b.cells) {
        expect(row.length).toBe(b.cols);
        for (const cell of row) if (cell) expect(ids.has(cell), cell).toBe(true);
      }
    }
  });

  it('link every folder to a real board', () => {
    for (const [concept, board] of Object.entries(FOLDER_LINKS)) {
      expect(ids.has(concept)).toBe(true);
      expect(boardIds.has(board)).toBe(true);
    }
  });

  it('keep the core words on the home board', () => {
    const home = STARTER_BOARDS.find((b) => b.id === 'home')!.cells.flat();
    for (const core of ['i', 'want', 'go', 'more', 'stop', 'help']) expect(home).toContain(core);
  });
});

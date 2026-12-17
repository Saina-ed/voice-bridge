import React, { useMemo, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import { buttonLabel } from '../grammar';
import type { LangCode } from '../i18n/languages';
import type { Board, ButtonCell, Concept, Gender } from '../types';
import { SymbolView } from './SymbolView';
import { COLORS, FONT, WORD_COLORS } from './theme';

const GAP = 6;

interface Props {
  board: Board;
  buttons: ButtonCell[];
  concepts: Map<string, Concept>;
  lang: LangCode;
  speakerGender: Gender;
  listenerGender: Gender;
  editMode: boolean;
  openLabel: string;
  onPressButton: (cell: ButtonCell, concept: Concept) => void;
  onPressEmpty: (row: number, col: number) => void;
  onOpenFolder: (cell: ButtonCell) => void;
}

/**
 * The communication grid. Positions come from the database (row, col), never
 * from the language, so a button is in the same place in English, Arabic and
 * Hindi. The board's `mirrored` flag flips columns once, for families who
 * want a right-to-left layout; switching language never moves anything.
 */
export function BoardGrid(props: Props) {
  const { board, buttons, concepts, lang, editMode } = props;
  const [size, setSize] = useState({ width: 0, height: 0 });

  const cellMap = useMemo(() => {
    const m = new Map<string, ButtonCell>();
    for (const b of buttons) if (b.boardId === board.id) m.set(`${b.row}:${b.col}`, b);
    return m;
  }, [buttons, board.id]);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize({ width, height });
  };

  const cellW = (size.width - GAP * (board.cols + 1)) / board.cols;
  const cellH = (size.height - GAP * (board.rows + 1)) / board.rows;
  // Bigger buttons (fewer per page) get bigger words too.
  const labelSize = Math.min(34, Math.max(FONT.button, Math.min(cellW, cellH) * 0.12));
  const picture = Math.max(16, Math.min(cellW * 0.62, cellH - labelSize * 2 - 8));

  const rows = [];
  for (let r = 0; r < board.rows; r++) {
    const cells = [];
    for (let visual = 0; visual < board.cols; visual++) {
      const col = board.mirrored ? board.cols - 1 - visual : visual;
      const cell = cellMap.get(`${r}:${col}`);
      const concept = cell ? concepts.get(cell.conceptId) : undefined;
      cells.push(
        <Cell
          key={`${r}:${col}`}
          {...props}
          row={r}
          col={col}
          cell={cell}
          concept={concept}
          width={cellW}
          height={cellH}
          picture={picture}
          labelSize={labelSize}
          lang={lang}
          editMode={editMode}
        />,
      );
    }
    rows.push(
      <View key={r} style={styles.row}>
        {cells}
      </View>,
    );
  }

  return (
    <View style={styles.grid} onLayout={onLayout}>
      {size.width > 0 ? rows : null}
    </View>
  );
}

function Cell(
  p: Props & {
    row: number;
    col: number;
    cell?: ButtonCell;
    concept?: Concept;
    width: number;
    height: number;
    picture: number;
    labelSize: number;
  },
) {
  const { cell, concept, width, height, editMode } = p;
  const dims = { width, height, marginLeft: GAP };

  if (!cell || !concept || (cell.hidden && !editMode)) {
    // Empty or hidden: keep the space so nothing else moves.
    return editMode ? (
      <Pressable
        style={[styles.cell, styles.empty, dims]}
        onPress={() => p.onPressEmpty(p.row, p.col)}
        accessibilityRole="button"
        accessibilityLabel="Add button"
      >
        <Text style={styles.plus}>＋</Text>
      </Pressable>
    ) : (
      <View style={dims} />
    );
  }

  const label = buttonLabel(concept, p.lang, p.speakerGender, p.listenerGender);
  const missing = !concept.words[p.lang];
  const isFolder = !!cell.linksTo;

  return (
    <Pressable
      onPress={() => p.onPressButton(cell, concept)}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.cell,
        dims,
        { backgroundColor: WORD_COLORS[concept.type] },
        isFolder && styles.folder,
        pressed && styles.pressed,
        cell.hidden && styles.hidden,
      ]}
    >
      <SymbolView concept={concept} size={p.picture} />
      <Text
        style={[styles.label, { fontSize: p.labelSize }, missing && styles.missing]}
        numberOfLines={2}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
      >
        {missing ? '—' : label}
      </Text>
      {editMode && isFolder ? (
        <Pressable style={styles.openPill} onPress={() => p.onOpenFolder(cell)} hitSlop={8}>
          <Text style={styles.openText}>{p.openLabel}</Text>
        </Pressable>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grid: { flex: 1, paddingTop: GAP },
  row: { flex: 1, flexDirection: 'row', marginBottom: GAP },
  cell: {
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
  folder: { borderWidth: 3, borderColor: '#8A6FB8', borderTopRightRadius: 2 },
  pressed: { opacity: 0.6, transform: [{ scale: 0.97 }] },
  hidden: { opacity: 0.35, borderStyle: 'dashed' },
  empty: { borderStyle: 'dashed', backgroundColor: 'transparent' },
  plus: { fontSize: 28, color: COLORS.muted },
  label: {
    fontSize: FONT.button,
    fontWeight: '600',
    color: COLORS.ink,
    textAlign: 'center',
    marginTop: 2,
  },
  missing: { color: COLORS.muted },
  openPill: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  openText: { color: COLORS.primaryInk, fontSize: 11, fontWeight: '700' },
});

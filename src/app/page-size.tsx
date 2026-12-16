import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, FONT } from '../components/theme';
import { setBoardSize } from '../db/repo';
import { useApp } from '../state/AppContext';

/** Sizes on offer, as [rows, columns]. Taller than wide suits phones held upright. */
const PAGE_SIZES: [number, number][] = [
  [2, 2],
  [3, 2],
  [3, 3],
  [4, 3],
  [4, 4],
  [4, 5],
  [5, 5],
  [6, 5],
  [6, 6],
];

/** Choose how many buttons one page shows (and so how big they are). */
export default function PageSizeScreen() {
  const app = useApp();
  const db = useSQLiteContext();
  const { strings, data } = app;
  const { board: boardId } = useLocalSearchParams<{ board: string }>();
  const board = data?.boards.get(boardId);
  const [choice, setChoice] = useState<[number, number] | null>(board ? [board.rows, board.cols] : null);

  if (!app.unlocked || !app.editMode) return <Redirect href="/" />;
  if (!data || !board || !choice) return null;

  const [rows, cols] = choice;
  const hidden = data.buttons.filter((b) => b.boardId === boardId && (b.row >= rows || b.col >= cols)).length;
  const sizes = PAGE_SIZES.some(([r, c]) => r === board.rows && c === board.cols)
    ? PAGE_SIZES
    : [...PAGE_SIZES, [board.rows, board.cols] as [number, number]].sort((a, b) => a[0] * a[1] - b[0] * b[1]);

  const onSave = async () => {
    await setBoardSize(db, boardId, rows, cols);
    await app.reload();
    router.back();
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.link}>{strings.cancel}</Text>
        </Pressable>
        <Text style={styles.h1}>{strings.pageSize}</Text>
        <Pressable onPress={onSave} style={styles.primary}>
          <Text style={styles.primaryText}>{strings.save}</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.help}>{strings.pageSizeNote}</Text>
        <View style={styles.options}>
          {sizes.map(([r, c]) => {
            const active = r === rows && c === cols;
            return (
              <Pressable
                key={`${r}x${c}`}
                onPress={() => setChoice([r, c])}
                style={[styles.option, active && styles.optionActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={strings.buttonsCount.replace('{n}', String(r * c))}
              >
                <MiniGrid rows={r} cols={c} />
                <Text style={styles.optionText}>{strings.buttonsCount.replace('{n}', String(r * c))}</Text>
              </Pressable>
            );
          })}
        </View>
        {hidden > 0 ? (
          <Text style={styles.warning}>{strings.hiddenBySize.replace('{n}', String(hidden))}</Text>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function MiniGrid({ rows, cols }: { rows: number; cols: number }) {
  return (
    <View style={styles.mini}>
      {Array.from({ length: rows }, (_, r) => (
        <View key={r} style={styles.miniRow}>
          {Array.from({ length: cols }, (_, c) => (
            <View key={c} style={styles.miniCell} />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  h1: { fontSize: FONT.title, fontWeight: '700', color: COLORS.ink },
  link: { color: COLORS.primary, fontSize: FONT.body, fontWeight: '600' },
  primary: { backgroundColor: COLORS.primary, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10 },
  primaryText: { color: COLORS.primaryInk, fontWeight: '700' },
  body: { padding: 16, paddingTop: 0, gap: 14, width: '100%', maxWidth: 720, alignSelf: 'center' },
  help: { fontSize: 15, color: COLORS.muted },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  option: {
    width: 104,
    alignItems: 'center',
    gap: 6,
    padding: 10,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: '#FFFFFF',
  },
  optionActive: { borderColor: COLORS.primary, borderWidth: 3 },
  optionText: { fontSize: 14, fontWeight: '600', color: COLORS.ink },
  mini: { width: 60, height: 66, gap: 2 },
  miniRow: { flex: 1, flexDirection: 'row', gap: 2 },
  miniCell: { flex: 1, backgroundColor: '#DCE6F2', borderRadius: 2 },
  warning: { color: COLORS.danger, fontSize: 15 },
});

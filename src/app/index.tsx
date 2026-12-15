import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { aiConfigured, smoothSentence } from '../ai/client';
import { BoardGrid } from '../components/BoardGrid';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { MessageBar, type SuggestionState } from '../components/MessageBar';
import { COLORS, FONT } from '../components/theme';
import { buttonLabel } from '../grammar';
import { useApp } from '../state/AppContext';
import type { ButtonCell, Concept } from '../types';

export default function TalkScreen() {
  const app = useApp();
  const { data, settings, strings, rtl } = app;
  const [hint, setHint] = useState(false);
  // A suggestion belongs to the exact message it was made for; any change makes it stale.
  const [suggestionFor, setSuggestionFor] = useState<{ sig: string; state: SuggestionState }>({
    sig: '',
    state: { status: 'idle' },
  });
  const hintTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const messageSig = app.message.map((t) => t.key).join(',');
  const suggestion: SuggestionState =
    suggestionFor.sig === messageSig ? suggestionFor.state : { status: 'idle' };
  const setSuggestion = (state: SuggestionState) => setSuggestionFor({ sig: messageSig, state });
  useEffect(() => () => {
    if (hintTimer.current) clearTimeout(hintTimer.current);
  }, []);

  if (!data) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  const board = data.boards.get(app.boardId) ?? data.boards.get('home')!;
  const titleConcept = data.concepts.get(board.titleConceptId);
  const title = titleConcept
    ? buttonLabel(titleConcept, settings.language, settings.speakerGender, settings.listenerGender)
    : '';

  const onPressButton = (cell: ButtonCell, concept: Concept) => {
    if (app.editMode) {
      router.push({ pathname: '/edit-button', params: { board: board.id, row: cell.row, col: cell.col } });
      return;
    }
    if (cell.linksTo) {
      app.openBoard(cell.linksTo);
      return;
    }
    app.addToMessage(concept);
  };

  const singleLanguage =
    app.segments.length === 1 && app.message.every((t) => t.freeText === undefined);
  const canImprove =
    settings.aiEnabled && aiConfigured && app.message.length >= 2 && singleLanguage && suggestion.status === 'idle';

  const onImprove = async () => {
    const seg = app.segments[0];
    if (!seg) return;
    setSuggestion({ status: 'loading' });
    try {
      const res = await smoothSentence(seg.lang, seg.text, settings.speakerGender, settings.listenerGender);
      const text = res.sentence?.trim();
      setSuggestion(text && text !== seg.text ? { status: 'ready', text } : { status: 'failed' });
    } catch {
      setSuggestion({ status: 'failed' });
    }
  };

  const onAcceptSuggestion = () => {
    if (suggestion.status !== 'ready' || !app.segments[0]) return;
    // Accepting replaces the bar text; it is spoken only when the bar is tapped.
    app.replaceMessage([
      { key: `ai${Date.now()}`, conceptId: null, lang: app.segments[0].lang, freeText: suggestion.text },
    ]);
  };

  const showHint = () => {
    setHint(true);
    if (hintTimer.current) clearTimeout(hintTimer.current);
    hintTimer.current = setTimeout(() => setHint(false), 2500);
  };

  const atHome = app.boardTrail.length <= 1;

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom', 'left', 'right']}>
      {app.editMode ? (
        <View style={styles.editBanner}>
          <Text style={styles.editText}>{strings.editHint}</Text>
          <Pressable style={styles.doneButton} onPress={() => app.setEditMode(false)}>
            <Text style={styles.doneText}>{strings.doneEditing}</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={styles.topBar}>
        <View style={styles.navGroup}>
          {!atHome ? (
            <>
              <NavButton label={`‹ ${strings.back}`} onPress={app.goBack} />
              <NavButton label={`🏠`} onPress={app.goHome} a11y={strings.home} />
            </>
          ) : null}
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
        </View>
        <LanguageSwitch value={settings.language} onChange={(language) => app.updateSettings({ language })} />
        <Pressable
          onPress={showHint}
          onLongPress={() => router.push('/lock')}
          delayLongPress={2000}
          style={styles.lock}
          accessibilityRole="button"
          accessibilityLabel={strings.settings}
          accessibilityHint={strings.holdToOpen}
        >
          <Text style={styles.lockIcon}>🔒</Text>
        </Pressable>
      </View>
      {hint ? <Text style={styles.hint}>{strings.holdToOpen}</Text> : null}

      <MessageBar
        segments={app.segments}
        rtl={rtl}
        strings={strings}
        onSpeak={app.speakMessage}
        onDelete={app.deleteLast}
        onClear={app.clearMessage}
        canImprove={canImprove}
        onImprove={onImprove}
        suggestion={suggestion}
        onAcceptSuggestion={onAcceptSuggestion}
      />

      <BoardGrid
        board={board}
        buttons={data.buttons}
        concepts={data.concepts}
        lang={settings.language}
        speakerGender={settings.speakerGender}
        listenerGender={settings.listenerGender}
        editMode={app.editMode}
        openLabel={strings.open}
        onPressButton={onPressButton}
        onPressEmpty={(row, col) =>
          router.push({ pathname: '/edit-button', params: { board: board.id, row, col } })
        }
        onOpenFolder={(cell) => cell.linksTo && app.openBoard(cell.linksTo)}
      />
    </SafeAreaView>
  );
}

function NavButton({ label, onPress, a11y }: { label: string; onPress: () => void; a11y?: string }) {
  return (
    <Pressable style={styles.nav} onPress={onPress} accessibilityRole="button" accessibilityLabel={a11y ?? label}>
      <Text style={styles.navText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 8,
  },
  navGroup: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { fontSize: FONT.title, fontWeight: '700', color: COLORS.ink, flexShrink: 1 },
  nav: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  navText: { fontSize: FONT.body, fontWeight: '600', color: COLORS.ink },
  lock: { padding: 6 },
  lockIcon: { fontSize: 22, opacity: 0.6 },
  hint: { textAlign: 'center', color: COLORS.muted, marginBottom: 4 },
  editBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.editBanner,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  editText: { flex: 1, color: COLORS.ink },
  doneButton: { backgroundColor: COLORS.primary, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
  doneText: { color: COLORS.primaryInk, fontWeight: '700' },
});

import React, { useRef } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { LANGUAGES } from '../i18n/languages';
import type { MessageSegment } from '../grammar';
import type { Strings } from '../i18n/strings';
import { COLORS, FONT } from './theme';

export type SuggestionState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; text: string }
  | { status: 'failed' };

interface Props {
  segments: MessageSegment[];
  rtl: boolean;
  strings: Strings;
  onSpeak: () => void;
  onDelete: () => void;
  onClear: () => void;
  /** Shown only when the caregiver turned AI on and the message is worth smoothing. */
  canImprove: boolean;
  onImprove: () => void;
  suggestion: SuggestionState;
  onAcceptSuggestion: () => void;
}

/**
 * Tapped words build up here. Tapping the bar speaks the whole message.
 * An AI suggestion is only ever shown as a chip; it is used (and later
 * spoken) only if the person taps it.
 */
export function MessageBar(p: Props) {
  const empty = p.segments.length === 0;
  const scroller = useRef<ScrollViewInstance>(null);
  return (
    <View style={styles.wrap}>
      <View style={[styles.bar, p.rtl && styles.rowReverse]}>
        <Pressable
          style={styles.textArea}
          onPress={p.onSpeak}
          accessibilityRole="button"
          accessibilityLabel={p.strings.speak}
        >
          <ScrollView
            ref={scroller}
            horizontal
            // Keep the newest word in view as the message grows.
            onContentSizeChange={() => {
              if (!p.rtl) scroller.current?.scrollToEnd({ animated: true });
            }}
            contentContainerStyle={[styles.segments, p.rtl && styles.rowReverse]}
            showsHorizontalScrollIndicator={false}
          >
            {empty ? (
              <Text style={styles.placeholder}>{p.strings.emptyMessage}</Text>
            ) : (
              p.segments.map((s, i) => (
                <Text
                  key={i}
                  style={[
                    styles.segment,
                    { writingDirection: LANGUAGES[s.lang].rtl ? 'rtl' : 'ltr' },
                  ]}
                >
                  {s.text}
                </Text>
              ))
            )}
          </ScrollView>
          {!empty ? <Text style={styles.speakIcon}>🔊</Text> : null}
        </Pressable>
        <BarButton label="⌫" a11y={p.strings.deleteWord} onPress={p.onDelete} disabled={empty} />
        <BarButton label="✕" a11y={p.strings.clear} onPress={p.onClear} disabled={empty} />
      </View>

      {p.canImprove || p.suggestion.status !== 'idle' ? (
        <View style={[styles.aiRow, p.rtl && styles.rowReverse]}>
          {p.suggestion.status === 'ready' ? (
            <Pressable
              style={styles.chip}
              onPress={p.onAcceptSuggestion}
              accessibilityRole="button"
              accessibilityHint={p.strings.tapToUse}
            >
              <Text style={styles.chipLabel}>✨ {p.strings.suggestion}</Text>
              <Text style={styles.chipText}>{p.suggestion.text}</Text>
            </Pressable>
          ) : p.suggestion.status === 'loading' ? (
            <View style={styles.chipMuted}>
              <ActivityIndicator size="small" />
              <Text style={styles.chipMutedText}> {p.strings.aiWorking}</Text>
            </View>
          ) : p.suggestion.status === 'failed' ? (
            <View style={styles.chipMuted}>
              <Text style={styles.chipMutedText}>{p.strings.aiFailed}</Text>
            </View>
          ) : (
            <Pressable style={styles.improve} onPress={p.onImprove} accessibilityRole="button">
              <Text style={styles.improveText}>✨ {p.strings.improve}</Text>
            </Pressable>
          )}
        </View>
      ) : null}
    </View>
  );
}

function BarButton(p: { label: string; a11y: string; onPress: () => void; disabled: boolean }) {
  return (
    <Pressable
      style={[styles.barButton, p.disabled && { opacity: 0.35 }]}
      onPress={p.onPress}
      disabled={p.disabled}
      accessibilityRole="button"
      accessibilityLabel={p.a11y}
    >
      <Text style={styles.barButtonText}>{p.label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 6 },
  bar: {
    flexDirection: 'row',
    alignItems: 'stretch',
    backgroundColor: COLORS.bar,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    minHeight: 64,
  },
  rowReverse: { flexDirection: 'row-reverse' },
  textArea: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10 },
  segments: { alignItems: 'center', flexDirection: 'row' },
  segment: { fontSize: FONT.bar, color: COLORS.ink, marginHorizontal: 4, fontWeight: '600' },
  placeholder: { fontSize: FONT.body, color: COLORS.muted },
  speakIcon: { fontSize: 24, marginLeft: 6 },
  barButton: {
    width: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderLeftWidth: 1,
    borderColor: COLORS.border,
  },
  barButtonText: { fontSize: 24, color: COLORS.ink },
  aiRow: { flexDirection: 'row', marginTop: 6 },
  improve: {
    backgroundColor: '#EEF4FB',
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#B8CFEA',
  },
  improveText: { color: COLORS.primary, fontWeight: '600' },
  chip: {
    flex: 1,
    backgroundColor: '#FFF8E1',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E8C766',
    padding: 8,
  },
  chipLabel: { fontSize: 12, color: COLORS.muted },
  chipText: { fontSize: FONT.bar - 2, color: COLORS.ink, fontWeight: '600' },
  chipMuted: { flexDirection: 'row', alignItems: 'center', padding: 6 },
  chipMutedText: { color: COLORS.muted },
});

import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { randomUUID } from 'expo-crypto';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AIError, aiConfigured, fillTranslations, suggestFromPhoto } from '../ai/client';
import { SymbolView } from '../components/SymbolView';
import { COLORS, FONT, WORD_COLORS } from '../components/theme';
import { createBoard, placeButton, removeButton, saveConcept, setButtonHidden, setButtonLink } from '../db/repo';
import { buttonLabel } from '../grammar';
import { LANGUAGES, LANG_ORDER, type LangCode } from '../i18n/languages';
import { deletePhoto, photoForAI, pickPhoto, type PhotoSource } from '../media/photos';
import { useApp } from '../state/AppContext';
import type { Concept, WordEntry, WordSource, WordType } from '../types';

const NEW_PAGE = '__new_page__';
const NEW_PAGE_ROWS = 4;
const NEW_PAGE_COLS = 5;

const EDITABLE_TYPES: WordType[] = ['pronoun', 'verb', 'adjective', 'noun', 'social', 'misc'];

type Words = Record<LangCode, WordEntry>;

/**
 * Add or change one button. The adult types the word in any language; AI can
 * suggest the others (or words from a photo), but nothing is saved until
 * they press Save, and AI-filled fields are marked for checking.
 */
export default function EditButtonScreen() {
  const app = useApp();
  const db = useSQLiteContext();
  const { strings, data, settings } = app;
  const params = useLocalSearchParams<{ board: string; row: string; col: string }>();
  const row = Number(params.row);
  const col = Number(params.col);
  const boardId = params.board;

  const cell = data?.buttons.find((b) => b.boardId === boardId && b.row === row && b.col === col);
  const existing = cell ? data?.concepts.get(cell.conceptId) : undefined;

  const [type, setType] = useState<WordType>(existing?.type ?? 'noun');
  const [emoji, setEmoji] = useState(existing?.emoji ?? '');
  const [photo, setPhoto] = useState<string | null>(existing?.photo ?? null);
  const [words, setWords] = useState<Words>(() => ({
    en: { text: '', ...existing?.words.en },
    ar: { text: '', ...existing?.words.ar },
    hi: { text: '', ...existing?.words.hi },
  }));
  const [aiFilled, setAiFilled] = useState<Set<LangCode>>(new Set());
  const [busy, setBusy] = useState<null | 'photo' | 'translate' | 'save'>(null);
  const [message, setMessage] = useState<string | null>(null);
  /** Page this button opens: a board id, NEW_PAGE, or null to say the word. */
  const [linkTo, setLinkTo] = useState<string | null>(cell?.linksTo ?? null);

  const preview: Concept = useMemo(
    () => ({ id: existing?.id ?? 'new', type, emoji, symbol: photo ? null : existing?.symbol, photo, words }),
    [existing, type, emoji, photo, words],
  );

  if (!app.unlocked || !app.editMode) return <Redirect href="/" />;
  if (!data) return null;

  const aiReady = settings.aiEnabled && aiConfigured;

  // Every other page, by its title in the current language.
  const pages = [...data.boards.values()]
    .filter((b) => b.id !== boardId)
    .map((b) => {
      const t = data.concepts.get(b.titleConceptId);
      return {
        id: b.id,
        title: t ? buttonLabel(t, settings.language, settings.speakerGender, settings.listenerGender) || b.id : b.id,
      };
    });

  const setWord = (lang: LangCode, patch: Partial<WordEntry>) => {
    setWords((w) => ({ ...w, [lang]: { ...w[lang], ...patch } }));
    setAiFilled((s) => {
      const n = new Set(s);
      n.delete(lang);
      return n;
    });
  };

  const applySuggestions = (suggested: Partial<Record<LangCode, WordEntry>>, onlyEmpty: boolean) => {
    const filled = new Set(aiFilled);
    const next = { ...words };
    for (const lang of LANG_ORDER) {
      const s = suggested[lang];
      if (!s?.text) continue;
      if (onlyEmpty && words[lang].text.trim()) continue;
      next[lang] = { ...words[lang], ...s };
      filled.add(lang);
    }
    setWords(next);
    setAiFilled(filled);
    setMessage(strings.aiCheck);
  };

  const explain = (e: unknown) =>
    setMessage(e instanceof AIError && e.kind === 'offline' ? strings.offline : strings.aiFailed);

  const onPick = async (source: PhotoSource) => {
    const file = await pickPhoto(source);
    if (file) setPhoto(file);
  };

  const onSuggestFromPhoto = async () => {
    if (!photo) return;
    setBusy('photo');
    setMessage(null);
    try {
      const res = await suggestFromPhoto(await photoForAI(photo));
      applySuggestions(res.words, true);
      if (EDITABLE_TYPES.includes(res.wordType)) setType(res.wordType);
      if (!emoji && res.emoji) setEmoji(res.emoji);
    } catch (e) {
      explain(e);
    } finally {
      setBusy(null);
    }
  };

  const onFillLanguages = async () => {
    const source = LANG_ORDER.find((l) => l === settings.language && words[l].text.trim())
      ?? LANG_ORDER.find((l) => words[l].text.trim());
    if (!source) {
      setMessage(strings.needLabel);
      return;
    }
    setBusy('translate');
    setMessage(null);
    try {
      const res = await fillTranslations(source, words[source].text.trim(), type);
      const { [source]: _ignored, ...others } = res.words;
      applySuggestions(others, true);
    } catch (e) {
      explain(e);
    } finally {
      setBusy(null);
    }
  };

  const onSave = async () => {
    if (!LANG_ORDER.some((l) => words[l].text.trim())) {
      setMessage(strings.needLabel);
      return;
    }
    setBusy('save');
    const id = existing?.id ?? `custom_${randomUUID()}`;
    const sources: Partial<Record<LangCode, WordSource>> = {};
    const cleanWords: Partial<Record<LangCode, WordEntry>> = {};
    for (const lang of LANG_ORDER) {
      const w = words[lang];
      cleanWords[lang] = { ...w, text: w.text.trim() };
      const unchanged = existing?.words[lang]?.text === w.text.trim() && existing?.sources?.[lang];
      sources[lang] = unchanged ? existing!.sources![lang]! : aiFilled.has(lang) ? 'ai_confirmed' : 'person';
    }
    const concept: Concept = {
      id,
      type,
      emoji: emoji || '💬',
      symbol: photo ? null : (existing?.symbol ?? null),
      photo,
      tags: existing?.tags ?? [],
      words: cleanWords,
      sources,
    };
    await saveConcept(db, concept, !existing);
    let target = linkTo;
    if (target === NEW_PAGE) {
      // The new page takes this button's picture and words as its title.
      target = `page_${randomUUID()}`;
      await createBoard(db, target, id, NEW_PAGE_ROWS, NEW_PAGE_COLS);
    }
    if (!cell) await placeButton(db, boardId, row, col, id, target);
    else if (target !== cell.linksTo) await setButtonLink(db, cell.id, target);
    if (existing?.photo && existing.photo !== photo) deletePhoto(existing.photo);
    await app.reload();
    router.back();
    // Go straight into a page that was just made, so it can be filled in.
    if (linkTo === NEW_PAGE && target) app.openBoard(target);
  };

  const onToggleHidden = async () => {
    if (!cell) return;
    await setButtonHidden(db, cell.id, !cell.hidden);
    await app.reload();
    router.back();
  };

  const onRemove = async () => {
    if (!cell) return;
    await removeButton(db, cell.id);
    await app.reload();
    router.back();
  };

  const showFemale = type === 'adjective';

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.link}>{strings.cancel}</Text>
          </Pressable>
          <Text style={styles.h1}>{existing ? strings.editButton : strings.addButton}</Text>
          <Pressable onPress={onSave} disabled={busy !== null} style={styles.primary}>
            <Text style={styles.primaryText}>{strings.save}</Text>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <View style={[styles.preview, { backgroundColor: WORD_COLORS[type] }]}>
            <SymbolView concept={preview} size={96} />
            <Text style={styles.previewLabel}>{words[settings.language].text || '…'}</Text>
          </View>

          {message ? <Text style={styles.notice}>{message}</Text> : null}

          <Text style={styles.h2}>{strings.picture}</Text>
          <View style={styles.inline}>
            <Chip label={`📷 ${strings.takePhoto}`} onPress={() => onPick('camera')} />
            <Chip label={`🖼️ ${strings.choosePhoto}`} onPress={() => onPick('library')} />
            {photo ? <Chip label={strings.removePhoto} onPress={() => setPhoto(null)} /> : null}
          </View>
          {photo && aiReady ? (
            <AIButton label={strings.suggestFromPhoto} busy={busy === 'photo'} onPress={onSuggestFromPhoto} />
          ) : null}
          <Text style={styles.label}>{strings.emoji}</Text>
          <TextInput style={[styles.input, { width: 80 }]} value={emoji} onChangeText={setEmoji} maxLength={8} />

          <Text style={styles.h2}>{strings.label}</Text>
          {LANG_ORDER.map((lang) => (
            <View key={lang} style={styles.langBlock}>
              <Text style={styles.label}>
                {LANGUAGES[lang].nativeName}
                {aiFilled.has(lang) ? '  ✨' : ''}
              </Text>
              <TextInput
                style={[styles.input, aiFilled.has(lang) && styles.aiInput, LANGUAGES[lang].rtl && styles.rtlInput]}
                value={words[lang].text}
                onChangeText={(text) => setWord(lang, { text })}
                autoCapitalize="none"
              />
              {showFemale && lang !== 'en' ? (
                <TextInput
                  style={[styles.input, styles.small, LANGUAGES[lang].rtl && styles.rtlInput]}
                  value={words[lang].f ?? ''}
                  placeholder={`${strings.female}`}
                  onChangeText={(f) => setWord(lang, { f: f || undefined })}
                />
              ) : null}
            </View>
          ))}
          {aiReady ? (
            <AIButton label={strings.fillLanguages} busy={busy === 'translate'} onPress={onFillLanguages} />
          ) : null}

          {existing?.type !== 'folder' ? (
            <>
              <Text style={styles.h2}>{strings.wordType}</Text>
              <View style={styles.inline}>
                {EDITABLE_TYPES.map((t) => (
                  <Chip
                    key={t}
                    label={strings.types[t]}
                    active={type === t}
                    color={WORD_COLORS[t]}
                    onPress={() => setType(t)}
                  />
                ))}
              </View>
            </>
          ) : null}

          <Text style={styles.h2}>{strings.whenTapped}</Text>
          <View style={styles.inline}>
            <Chip label={`🔊 ${strings.sayWord}`} active={linkTo === null} onPress={() => setLinkTo(null)} />
            <Chip
              label={`📂 ${strings.openPage}`}
              active={linkTo !== null}
              onPress={() => setLinkTo(linkTo ?? pages[0]?.id ?? NEW_PAGE)}
            />
          </View>
          {linkTo !== null ? (
            <View style={styles.inline}>
              {pages.map((p) => (
                <Chip key={p.id} label={p.title} active={linkTo === p.id} onPress={() => setLinkTo(p.id)} />
              ))}
              <Chip label={`➕ ${strings.newPage}`} active={linkTo === NEW_PAGE} onPress={() => setLinkTo(NEW_PAGE)} />
            </View>
          ) : null}

          {cell ? (
            <View style={styles.dangerZone}>
              <Chip label={cell.hidden ? strings.show : strings.hide} onPress={onToggleHidden} />
              <Text style={styles.help}>{strings.hiddenNote}</Text>
              <Chip label={strings.remove} onPress={onRemove} danger />
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function AIButton({ label, busy, onPress }: { label: string; busy: boolean; onPress: () => void }) {
  return (
    <Pressable style={styles.ai} onPress={onPress} disabled={busy} accessibilityRole="button">
      {busy ? <ActivityIndicator size="small" /> : <Text style={styles.aiText}>✨ {label}</Text>}
    </Pressable>
  );
}

function Chip(p: { label: string; onPress: () => void; active?: boolean; color?: string; danger?: boolean }) {
  return (
    <Pressable
      onPress={p.onPress}
      style={[
        styles.chip,
        p.color ? { backgroundColor: p.color } : null,
        p.active && styles.chipActive,
        p.danger && { borderColor: COLORS.danger },
      ]}
      accessibilityRole="button"
    >
      <Text style={[styles.chipText, p.danger && { color: COLORS.danger }]}>{p.label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  h1: { fontSize: FONT.title, fontWeight: '700', color: COLORS.ink },
  h2: { fontSize: FONT.title - 2, fontWeight: '700', color: COLORS.ink, marginTop: 12 },
  body: { padding: 16, paddingTop: 0, gap: 8, width: '100%', maxWidth: 720, alignSelf: 'center' },
  link: { color: COLORS.primary, fontSize: FONT.body, fontWeight: '600' },
  primary: { backgroundColor: COLORS.primary, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10 },
  primaryText: { color: COLORS.primaryInk, fontWeight: '700' },
  preview: {
    alignSelf: 'center',
    width: 150,
    height: 150,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewLabel: { fontSize: FONT.body, fontWeight: '700', marginTop: 4 },
  notice: { backgroundColor: '#FFF8E1', borderRadius: 10, padding: 10, color: COLORS.ink },
  label: { fontSize: FONT.body, color: COLORS.ink },
  help: { fontSize: 14, color: COLORS.muted },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: FONT.body + 2,
  },
  small: { fontSize: FONT.body, marginTop: 4 },
  aiInput: { borderColor: '#E8C766', backgroundColor: '#FFFBEA' },
  rtlInput: { textAlign: 'right', writingDirection: 'rtl' },
  langBlock: { gap: 4 },
  inline: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
  },
  chipActive: { borderColor: COLORS.ink, borderWidth: 3 },
  chipText: { color: COLORS.ink, fontWeight: '600' },
  ai: {
    alignSelf: 'flex-start',
    backgroundColor: '#EEF4FB',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#B8CFEA',
    paddingHorizontal: 14,
    paddingVertical: 8,
    minWidth: 120,
    alignItems: 'center',
  },
  aiText: { color: COLORS.primary, fontWeight: '600' },
  dangerZone: { marginTop: 20, gap: 8 },
});

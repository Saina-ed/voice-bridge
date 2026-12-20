import { Redirect, router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { aiConfigured } from '../ai/client';
import { COLORS, FONT } from '../components/theme';
import { setAllBoardsMirrored } from '../db/repo';
import { LANGUAGES, LANG_ORDER, type LangCode } from '../i18n/languages';
import { STRINGS } from '../i18n/strings';
import { loadVoices, openVoiceSettings, speakText, voiceReport, type VoiceChoice } from '../speech/tts';
import { BUILD_LABEL } from '../version';
import { useApp } from '../state/AppContext';
import type { Gender } from '../types';

const SAMPLE: Record<LangCode, string> = {
  en: 'Hello, I want to play.',
  ar: 'مرحبًا، أريد أن ألعب.',
  hi: 'नमस्ते, मुझे खेलना है।',
};

export default function SettingsScreen() {
  const app = useApp();
  const db = useSQLiteContext();
  const { settings, strings, data } = app;
  const [voices, setVoices] = useState<Record<LangCode, VoiceChoice> | null>(null);

  const [report, setReport] = useState<Record<LangCode, string> | null>(null);
  useEffect(() => {
    loadVoices().then(setVoices);
    voiceReport().then(setReport);
  }, []);

  if (!app.unlocked) return <Redirect href="/lock" />;

  const mirrored = data ? [...data.boards.values()].some((b) => b.mirrored) : false;

  const close = () => {
    // Opened from edit mode: go back to editing. Otherwise lock again.
    if (!app.editMode) app.setUnlocked(false);
    router.back();
  };

  const toggleMirror = async (on: boolean) => {
    await setAllBoardsMirrored(db, on);
    await app.reload();
  };

  const toggleAI = (on: boolean) =>
    app.updateSettings({ aiEnabled: on, aiConsentAt: on ? new Date().toISOString() : settings.aiConsentAt });

  const rate = Math.round(settings.speechRate * 10) / 10;

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Text style={styles.h1}>{strings.settings}</Text>
        <Pressable onPress={close} style={styles.primary}>
          <Text style={styles.primaryText}>{strings.close}</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <Pressable
          style={[styles.primary, styles.big]}
          onPress={() => {
            app.setEditMode(true);
            router.back();
          }}
        >
          <Text style={styles.primaryText}>✏️ {strings.editBoard}</Text>
        </Pressable>

        <Section title={strings.communicator}>
          <Text style={styles.label}>{strings.speakerGender}</Text>
          <GenderPicker
            value={settings.speakerGender}
            onChange={(speakerGender) => app.updateSettings({ speakerGender })}
            male={strings.male}
            female={strings.female}
          />
          <Text style={styles.label}>{strings.listenerGender}</Text>
          <GenderPicker
            value={settings.listenerGender}
            onChange={(listenerGender) => app.updateSettings({ listenerGender })}
            male={strings.male}
            female={strings.female}
          />
        </Section>

        <Section title={strings.speech}>
          <Row label={strings.speakEachWord}>
            <Switch
              value={settings.speakEachWord}
              onValueChange={(speakEachWord) => app.updateSettings({ speakEachWord })}
            />
          </Row>
          <Row label={strings.grammarHelp}>
            <Switch
              value={settings.grammarHelp}
              onValueChange={(grammarHelp) => app.updateSettings({ grammarHelp })}
            />
          </Row>
          <Text style={styles.help}>{strings.grammarHelpNote}</Text>
          <Text style={styles.label}>
            {strings.speechRate}: {rate.toFixed(1)}
          </Text>
          <View style={styles.inline}>
            <Chip
              label={strings.slower}
              onPress={() => app.updateSettings({ speechRate: Math.max(0.4, rate - 0.1) })}
            />
            <Chip
              label={strings.faster}
              onPress={() => app.updateSettings({ speechRate: Math.min(1.6, rate + 0.1) })}
            />
          </View>
          {LANG_ORDER.map((code) => (
            <View key={code} style={styles.voiceRow}>
              <Chip
                label={`🔊 ${strings.testVoice}: ${LANGUAGES[code].nativeName}`}
                onPress={() => {
                  speakText(SAMPLE[code], code, settings.speechRate);
                  // Refresh the voice check once the attempt has had time to finish.
                  setTimeout(() => voiceReport().then(setReport), 4000);
                }}
              />
              {report ? <Text style={styles.help}>🔎 {report[code]}</Text> : null}
              {voices && !voices[code].available ? (
                <Text style={styles.warning}>{STRINGS[code].voiceMissing}</Text>
              ) : null}
            </View>
          ))}
          <Chip label={`⚙️ ${strings.fixVoice}`} onPress={openVoiceSettings} />
        </Section>

        <Section title={strings.layout}>
          <Row label={strings.mirrorLayout}>
            <Switch value={mirrored} onValueChange={toggleMirror} />
          </Row>
          <Text style={styles.help}>{strings.mirrorHelp}</Text>
        </Section>

        <Section title={strings.ai}>
          <Text style={styles.help}>{strings.aiConsent}</Text>
          <Row label={strings.aiEnable}>
            <Switch value={settings.aiEnabled} onValueChange={toggleAI} disabled={!aiConfigured} />
          </Row>
          {!aiConfigured ? <Text style={styles.warning}>{strings.aiNotConfigured}</Text> : null}
        </Section>

        <Section title="PIN">
          <Chip label={strings.changePin} onPress={() => router.push({ pathname: '/lock', params: { change: '1' } })} />
        </Section>

        <Section title={strings.credits}>
          <Text style={styles.help}>{strings.creditsText}</Text>
          <Text style={styles.help}>Mosaic Voice v1 · free and non-commercial</Text>
          <Text style={styles.help}>Build: {BUILD_LABEL}</Text>
        </Section>
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.h2}>{title}</Text>
      {children}
    </View>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.label, { flex: 1 }]}>{label}</Text>
      {children}
    </View>
  );
}

function Chip({ label, onPress, active }: { label: string; onPress: () => void; active?: boolean }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]} accessibilityRole="button">
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

function GenderPicker(p: { value: Gender; onChange: (g: Gender) => void; male: string; female: string }) {
  return (
    <View style={styles.inline}>
      <Chip label={p.male} active={p.value === 'm'} onPress={() => p.onChange('m')} />
      <Chip label={p.female} active={p.value === 'f'} onPress={() => p.onChange('f')} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  h1: { fontSize: 26, fontWeight: '700', color: COLORS.ink },
  h2: { fontSize: FONT.title, fontWeight: '700', color: COLORS.ink, marginBottom: 8 },
  body: { padding: 16, paddingTop: 0, gap: 16, width: '100%', maxWidth: 720, alignSelf: 'center' },
  section: { backgroundColor: '#FFFFFF', borderRadius: 14, padding: 14, gap: 8 },
  label: { fontSize: FONT.body, color: COLORS.ink },
  help: { fontSize: 14, color: COLORS.muted, lineHeight: 20 },
  warning: { fontSize: 14, color: COLORS.danger },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  inline: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  voiceRow: { gap: 4 },
  primary: { backgroundColor: COLORS.primary, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
  big: { alignItems: 'center', paddingVertical: 14 },
  primaryText: { color: COLORS.primaryInk, fontWeight: '700', fontSize: FONT.body },
  chip: {
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
    alignSelf: 'flex-start',
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { color: COLORS.ink, fontWeight: '600' },
  chipTextActive: { color: COLORS.primaryInk },
});

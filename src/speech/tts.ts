import * as Speech from 'expo-speech';
import { Linking, Platform } from 'react-native';
import { LANGUAGES, LANG_ORDER, type LangCode } from '../i18n/languages';
import type { MessageSegment } from '../grammar';

/**
 * Text-to-speech using the voices built into the phone, so speech works
 * offline. Each language uses its own voice; a mixed-language message is
 * spoken segment by segment.
 *
 * Android lists voices that are not downloaded yet, and speaking with one of
 * them fails without a sound. So each language keeps an ordered list of
 * candidate voices: if one fails, the next is tried, and finally the engine's
 * own default for the language. The first one that works is remembered. If
 * nothing works, the language is reported as missing so the app can tell the
 * adult how to install the voice.
 */

export interface VoiceChoice {
  /** Voice identifiers to try in order (best first). */
  candidates: string[];
  /** Language passed to the engine. Android only accepts a bare code like "ar". */
  language: string;
  /** False when the device reported no voice for this language at all. */
  available: boolean;
}

let voiceCache: Record<LangCode, VoiceChoice> | null = null;
/** How many voices the phone reported in total (-1 until asked, -2 if asking failed). */
let totalVoices = -1;
/** What happened the last time each language was spoken, for the voice check in Settings. */
const lastResult: Partial<Record<LangCode, string>> = {};
let speakGeneration = 0;
/** Index into candidates that last worked; candidates.length means "engine default". */
const working: Partial<Record<LangCode, number>> = {};
const failed = new Set<LangCode>();
const listeners = new Set<(failed: LangCode[]) => void>();

const norm = (tag: string) => tag.replace('_', '-').toLowerCase();

/** Prefer an offline voice: Android marks cloud voices with "network" in the name. */
function score(v: Speech.Voice): number {
  let s = 0;
  if (v.quality === Speech.VoiceQuality.Enhanced) s += 2;
  if (/network/i.test(v.identifier)) s -= 3;
  if (/local/i.test(v.identifier)) s += 1;
  return s;
}

/** Order every matching voice: by the language's preferred regions, then by quality. */
export function pickCandidates(voices: Speech.Voice[], tags: string[]): string[] {
  const out: string[] = [];
  for (const tag of tags) {
    const t = norm(tag);
    voices
      .filter((v) => norm(v.language) === t || norm(v.language).startsWith(`${t}-`))
      .sort((a, b) => score(b) - score(a))
      .forEach((v) => {
        if (!out.includes(v.identifier)) out.push(v.identifier);
      });
  }
  return out;
}

export async function loadVoices(): Promise<Record<LangCode, VoiceChoice>> {
  if (voiceCache) return voiceCache;
  let voices: Speech.Voice[] = [];
  try {
    voices = await Speech.getAvailableVoicesAsync();
    totalVoices = voices.length;
  } catch {
    voices = [];
    totalVoices = -2;
  }
  const result = {} as Record<LangCode, VoiceChoice>;
  for (const code of LANG_ORDER) {
    const tags = LANGUAGES[code].ttsLanguages;
    const candidates = pickCandidates(voices, tags);
    result[code] = {
      candidates,
      language: Platform.OS === 'android' ? code : tags[0],
      // Some Android engines report nothing until used; then let the engine try.
      available: candidates.length > 0 || voices.length === 0,
    };
  }
  voiceCache = result;
  return result;
}

export function resetVoiceCache() {
  voiceCache = null;
  for (const code of LANG_ORDER) delete working[code];
  failed.clear();
  notify();
}

/** One line per language describing what the phone offers and what last happened. */
export async function voiceReport(): Promise<Record<LangCode, string>> {
  const voices = await loadVoices();
  const out = {} as Record<LangCode, string>;
  for (const code of LANG_ORDER) {
    const found =
      totalVoices === -2 ? 'could not list voices' : `${voices[code].candidates.length} of ${totalVoices} voices match`;
    out[code] = `${found}; ${lastResult[code] ?? 'not tested yet'}`;
  }
  return out;
}

/** Languages whose voice could not be played on this phone. */
export function failedLanguages(): LangCode[] {
  return [...failed];
}

export function onVoiceProblem(fn: (failed: LangCode[]) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function notify() {
  const list = failedLanguages();
  listeners.forEach((fn) => fn(list));
}

/** Opens the phone's text-to-speech settings, where voices can be downloaded. */
export async function openVoiceSettings() {
  if (Platform.OS === 'android') {
    try {
      await Linking.sendIntent('com.android.settings.TTS_SETTINGS');
      return;
    } catch {
      // Fall through to the app's own settings page.
    }
  }
  await Linking.openSettings();
}

export async function stopSpeaking() {
  speakGeneration += 1;
  await Speech.stop();
}

/** Speak one piece of text, walking down the voice candidates until one works. */
function speakOne(
  text: string,
  lang: LangCode,
  v: VoiceChoice,
  rate: number,
  generation: number,
  done: () => void,
) {
  const start = working[lang] ?? 0;
  const attempt = (i: number) => {
    if (generation !== speakGeneration) return;
    if (i > v.candidates.length) {
      // Nothing worked, not even the engine default.
      lastResult[lang] = `failed after trying ${v.candidates.length + 1}`;
      if (!failed.has(lang)) {
        failed.add(lang);
        notify();
      }
      done();
      return;
    }
    const voice = i < v.candidates.length ? v.candidates[i] : undefined;
    Speech.speak(text, {
      language: v.language,
      voice,
      rate,
      onStart: () => {
        working[lang] = i;
        lastResult[lang] = `spoke with ${voice ?? 'phone default'}`;
        if (failed.delete(lang)) notify();
      },
      onDone: done,
      onStopped: () => undefined,
      onError: () => attempt(i + 1),
    });
  };
  attempt(start);
}

/** Speak segments one after another. A new call interrupts the previous one. */
export async function speakSegments(segments: MessageSegment[], rate: number): Promise<void> {
  const voices = await loadVoices();
  speakGeneration += 1;
  const generation = speakGeneration;
  await Speech.stop();

  const queue = segments.filter((s) => s.text.trim().length > 0);
  const next = (i: number) => {
    if (i >= queue.length || generation !== speakGeneration) return;
    const seg = queue[i];
    speakOne(seg.text, seg.lang, voices[seg.lang], rate, generation, () => next(i + 1));
  };
  next(0);
}

export function speakText(text: string, lang: LangCode, rate: number) {
  return speakSegments([{ lang, text }], rate);
}

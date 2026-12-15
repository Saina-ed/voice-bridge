import * as Speech from 'expo-speech';
import { LANGUAGES, LANG_ORDER, type LangCode } from '../i18n/languages';
import type { MessageSegment } from '../grammar';

/**
 * Text-to-speech using the voices built into the phone, so speech works
 * offline. Each language uses its own voice; a mixed-language message is
 * spoken segment by segment.
 */

export interface VoiceChoice {
  /** Voice identifier, or undefined to let the system pick by language tag. */
  voice?: string;
  /** BCP 47 tag passed to the engine. */
  language: string;
  /** False when the device reported no voice for this language at all. */
  available: boolean;
}

let voiceCache: Record<LangCode, VoiceChoice> | null = null;
let speakGeneration = 0;

const norm = (tag: string) => tag.replace('_', '-').toLowerCase();

/** Prefer an offline voice: Android marks cloud voices with "network" in the name. */
function score(v: Speech.Voice): number {
  let s = 0;
  if (v.quality === Speech.VoiceQuality.Enhanced) s += 2;
  if (/network/i.test(v.identifier)) s -= 3;
  if (/local/i.test(v.identifier)) s += 1;
  return s;
}

export async function loadVoices(): Promise<Record<LangCode, VoiceChoice>> {
  if (voiceCache) return voiceCache;
  let voices: Speech.Voice[] = [];
  try {
    voices = await Speech.getAvailableVoicesAsync();
  } catch {
    voices = [];
  }
  const result = {} as Record<LangCode, VoiceChoice>;
  for (const code of LANG_ORDER) {
    const tags = LANGUAGES[code].ttsLanguages;
    let choice: VoiceChoice | null = null;
    for (const tag of tags) {
      const matches = voices
        .filter((v) => norm(v.language) === norm(tag) || norm(v.language).startsWith(`${norm(tag)}-`))
        .sort((a, b) => score(b) - score(a));
      if (matches.length > 0) {
        choice = { voice: matches[0].identifier, language: matches[0].language, available: true };
        break;
      }
    }
    // If the list is empty (some Android engines report nothing until used),
    // still try the first tag and let the engine decide.
    result[code] = choice ?? { language: tags[0], available: voices.length === 0 };
  }
  voiceCache = result;
  return result;
}

export function resetVoiceCache() {
  voiceCache = null;
}

export async function stopSpeaking() {
  speakGeneration += 1;
  await Speech.stop();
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
    const v = voices[seg.lang];
    Speech.speak(seg.text, {
      language: v.language,
      voice: v.voice,
      rate,
      onDone: () => next(i + 1),
      onStopped: () => undefined,
      onError: () => next(i + 1),
    });
  };
  next(0);
}

export function speakText(text: string, lang: LangCode, rate: number) {
  return speakSegments([{ lang, text }], rate);
}

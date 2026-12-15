import type { LangCode } from '../i18n/languages';
import type { Gender, WordEntry, WordType } from '../types';

/**
 * Talks to the Mosaic Voice AI backend (backend/ in this repo). The app never
 * holds an AI API key: the backend does. Every call here is made only after a
 * person taps an AI button, and every result is a suggestion that a person
 * must accept.
 */

const AI_URL = process.env.EXPO_PUBLIC_AI_URL ?? '';
const APP_KEY = process.env.EXPO_PUBLIC_AI_APP_KEY ?? '';
const TIMEOUT_MS = 20000;

export const aiConfigured = AI_URL.length > 0;

export class AIError extends Error {
  constructor(
    message: string,
    public readonly kind: 'offline' | 'server' | 'not_configured',
  ) {
    super(message);
  }
}

async function post<T>(path: string, body: unknown): Promise<T> {
  if (!aiConfigured) throw new AIError('AI service not configured', 'not_configured');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(`${AI_URL.replace(/\/$/, '')}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-mosaicvoice-key': APP_KEY },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch {
    throw new AIError('Network error', 'offline');
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) throw new AIError(`AI service error ${res.status}`, 'server');
  return (await res.json()) as T;
}

export type WordSuggestions = Partial<Record<LangCode, WordEntry>>;

export interface PhotoLabelResult {
  words: WordSuggestions;
  wordType: WordType;
  emoji: string;
}

/** Photo -> suggested word in English, Arabic and Hindi. */
export function suggestFromPhoto(imageBase64: string): Promise<PhotoLabelResult> {
  return post<PhotoLabelResult>('/v1/label-photo', { imageBase64 });
}

/** A word in one language -> the same concept in the other languages, with grammar forms. */
export function fillTranslations(
  sourceLang: LangCode,
  text: string,
  wordType: WordType,
): Promise<{ words: WordSuggestions }> {
  return post('/v1/translate', { sourceLang, text, wordType });
}

/** The message bar sentence -> a smoother sentence in the same language (shown, never spoken, until tapped). */
export function smoothSentence(
  lang: LangCode,
  sentence: string,
  speakerGender: Gender,
  listenerGender: Gender,
): Promise<{ sentence: string }> {
  return post('/v1/smooth', { lang, sentence, speakerGender, listenerGender });
}

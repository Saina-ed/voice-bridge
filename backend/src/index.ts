/**
 * Mosaic Voice AI backend (Cloudflare Worker).
 *
 * The app never holds an AI key; it calls these three endpoints, which hold
 * the Anthropic key as a Worker secret. Requests are processed in memory and
 * nothing is stored or logged: no photo, word or message is kept here.
 *
 *   POST /v1/label-photo  { imageBase64 }                        -> { words, wordType, emoji }
 *   POST /v1/translate    { sourceLang, text, wordType }         -> { words }
 *   POST /v1/smooth       { lang, sentence, speakerGender, listenerGender } -> { sentence }
 */
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';
import { LABEL_PHOTO_SYSTEM, SMOOTH_SYSTEM, TRANSLATE_SYSTEM } from './prompts';

export interface Env {
  ANTHROPIC_API_KEY: string;
  /** Shared key the app sends in x-mosaicvoice-key. Not a real secret (it ships in the app), just a speed bump. */
  APP_KEY?: string;
  /** Defaults to claude-opus-5-5. */
  CLAUDE_MODEL?: string;
}

const DEFAULT_MODEL = 'claude-opus-5-5';
const MAX_BODY_BYTES = 1_500_000;

const Lang = z.enum(['en', 'ar', 'hi']);
const WordType = z.enum(['pronoun', 'verb', 'adjective', 'noun', 'social', 'negation', 'misc']);
const Gender = z.enum(['m', 'f']);

// Structured-output schema: nullable fields so every key is always present.
const ModelWord = z.object({
  text: z.string(),
  f: z.string().nullable(),
  you: z.string().nullable(),
  youF: z.string().nullable(),
  dative: z.boolean().nullable(),
  copula: z.boolean().nullable(),
});
const ModelWords = z.object({ en: ModelWord, ar: ModelWord, hi: ModelWord });

const LabelPhotoOutput = z.object({ words: ModelWords, word_type: WordType, emoji: z.string() });
const TranslateOutput = z.object({ words: ModelWords });
const SmoothOutput = z.object({ sentence: z.string() });

const LabelPhotoInput = z.object({ imageBase64: z.string().min(100).max(1_400_000) });
const TranslateInput = z.object({
  sourceLang: Lang,
  text: z.string().trim().min(1).max(80),
  wordType: WordType.or(z.literal('folder')),
});
const SmoothInput = z.object({
  lang: Lang,
  sentence: z.string().trim().min(1).max(300),
  speakerGender: Gender,
  listenerGender: Gender,
});

const LANG_NAMES = { en: 'English', ar: 'Arabic', hi: 'Hindi' } as const;

type ModelWordT = z.infer<typeof ModelWord>;

/** Drop nulls/false so the app gets the same compact shape it stores. */
function cleanWord(w: ModelWordT) {
  const out: Record<string, string | boolean> = { text: w.text.trim() };
  if (w.f) out.f = w.f.trim();
  if (w.you) out.you = w.you.trim();
  if (w.youF) out.youF = w.youF.trim();
  if (w.dative) out.dative = true;
  if (w.copula) out.copula = true;
  return out;
}
function cleanWords(words: z.infer<typeof ModelWords>) {
  return { en: cleanWord(words.en), ar: cleanWord(words.ar), hi: cleanWord(words.hi) };
}

class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function ask<T extends z.ZodType>(
  env: Env,
  system: string,
  content: Anthropic.Beta.Messages.BetaContentBlockParam[],
  schema: T,
): Promise<z.infer<T>> {
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 2, timeout: 25_000 });
  const response = await client.beta.messages.parse({
    model: env.CLAUDE_MODEL || DEFAULT_MODEL,
    max_tokens: 4096,
    // These are short, well-specified tasks: low effort keeps them fast and cheap.
    output_config: { effort: 'low', format: betaZodOutputFormat(schema) },
    // If a safety classifier declines, let the API retry on a fallback model.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system,
    messages: [{ role: 'user', content }],
  });
  if (response.stop_reason === 'refusal') throw new HttpError(422, 'No suggestion for this input');
  if (!response.parsed_output) throw new HttpError(502, 'Could not read the AI response');
  return response.parsed_output as z.infer<T>;
}

async function labelPhoto(env: Env, body: unknown) {
  const { imageBase64 } = LabelPhotoInput.parse(body);
  const out = await ask(
    env,
    LABEL_PHOTO_SYSTEM,
    [
      { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: imageBase64 } },
      { type: 'text', text: 'Suggest the button word for this photo.' },
    ],
    LabelPhotoOutput,
  );
  return { words: cleanWords(out.words), wordType: out.word_type, emoji: out.emoji };
}

async function translate(env: Env, body: unknown) {
  const input = TranslateInput.parse(body);
  const out = await ask(
    env,
    TRANSLATE_SYSTEM,
    [
      {
        type: 'text',
        text: `Language typed: ${LANG_NAMES[input.sourceLang]} (${input.sourceLang})\nKind of word: ${input.wordType}\nWord: ${input.text}`,
      },
    ],
    TranslateOutput,
  );
  return { words: cleanWords(out.words) };
}

async function smooth(env: Env, body: unknown) {
  const input = SmoothInput.parse(body);
  const g = (x: 'm' | 'f') => (x === 'f' ? 'female' : 'male');
  const out = await ask(
    env,
    SMOOTH_SYSTEM,
    [
      {
        type: 'text',
        text: `Language: ${LANG_NAMES[input.lang]}\nSpeaker: ${g(input.speakerGender)}\nListener: ${g(input.listenerGender)}\nMessage: ${input.sentence}`,
      },
    ],
    SmoothOutput,
  );
  return { sentence: out.sentence.trim() };
}

const ROUTES: Record<string, (env: Env, body: unknown) => Promise<unknown>> = {
  '/v1/label-photo': labelPhoto,
  '/v1/translate': translate,
  '/v1/smooth': smooth,
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

export async function handle(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (request.method === 'GET' && url.pathname === '/health') return json({ ok: true });

  const route = ROUTES[url.pathname];
  if (!route) return json({ error: 'not_found' }, 404);
  if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  if (env.APP_KEY && request.headers.get('x-mosaicvoice-key') !== env.APP_KEY) {
    return json({ error: 'unauthorized' }, 401);
  }
  const length = Number(request.headers.get('content-length') ?? '0');
  if (length > MAX_BODY_BYTES) return json({ error: 'too_large' }, 413);

  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) return json({ error: 'too_large' }, 413);
    body = JSON.parse(text);
  } catch {
    return json({ error: 'bad_json' }, 400);
  }

  try {
    return json(await route(env, body));
  } catch (e) {
    if (e instanceof z.ZodError) return json({ error: 'bad_request' }, 400);
    if (e instanceof HttpError) return json({ error: e.message }, e.status);
    if (e instanceof Anthropic.RateLimitError) return json({ error: 'busy' }, 429);
    if (e instanceof Anthropic.APIError) return json({ error: 'ai_unavailable' }, 502);
    // Log only the error type, never request content.
    console.error('unexpected error', e instanceof Error ? e.name : typeof e);
    return json({ error: 'server_error' }, 500);
  }
}

export default {
  fetch: (request: Request, env: Env) => handle(request, env),
} satisfies ExportedHandler<Env>;

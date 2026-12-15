import { afterEach, describe, expect, it, vi } from 'vitest';
import { handle, type Env } from './index';

const env: Env = { ANTHROPIC_API_KEY: 'test-key', APP_KEY: 'app-key' };

/** Fake the Anthropic API: return `payload` as the model's JSON answer and record the request. */
function mockClaude(payload: unknown) {
  const calls: { url: string; body: any; headers: Headers }[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      calls.push({
        url: String(url),
        body: JSON.parse(String(init?.body)),
        headers: new Headers(init?.headers),
      });
      return new Response(
        JSON.stringify({
          id: 'msg_1',
          type: 'message',
          role: 'assistant',
          model: 'claude-opus-5-5',
          content: [{ type: 'text', text: JSON.stringify(payload) }],
          stop_reason: 'end_turn',
          stop_sequence: null,
          usage: { input_tokens: 10, output_tokens: 10 },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }),
  );
  return calls;
}

const req = (path: string, body: unknown, key = 'app-key') =>
  new Request(`https://ai.example${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-mosaicvoice-key': key },
    body: JSON.stringify(body),
  });

const word = (text: string, extra: Record<string, unknown> = {}) => ({
  text,
  f: null,
  you: null,
  youF: null,
  dative: null,
  copula: null,
  ...extra,
});

afterEach(() => vi.unstubAllGlobals());

describe('Mosaic Voice AI backend', () => {
  it('rejects calls without the app key', async () => {
    const res = await handle(req('/v1/smooth', {}, 'wrong'), env);
    expect(res.status).toBe(401);
  });

  it('validates input', async () => {
    mockClaude({});
    const res = await handle(req('/v1/translate', { sourceLang: 'fr', text: 'x', wordType: 'noun' }), env);
    expect(res.status).toBe(400);
  });

  it('translates a word and returns compact word entries', async () => {
    const calls = mockClaude({
      words: {
        en: word('happy', { copula: true }),
        ar: word('سعيد', { f: 'سعيدة' }),
        hi: word('खुश', { copula: true }),
      },
    });
    const res = await handle(req('/v1/translate', { sourceLang: 'en', text: 'happy', wordType: 'adjective' }), env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      words: {
        en: { text: 'happy', copula: true },
        ar: { text: 'سعيد', f: 'سعيدة' },
        hi: { text: 'खुश', copula: true },
      },
    });
    const sent = calls[0];
    expect(sent.url).toContain('/v1/messages');
    expect(sent.body.model).toBe('claude-opus-5-5');
    expect(sent.body.fallbacks).toBe('default');
    expect(sent.body.output_config.effort).toBe('low');
    expect(sent.body.output_config.format.type).toBe('json_schema');
    expect(sent.headers.get('anthropic-beta')).toContain('server-side-fallback-2026-07-01');
  });

  it('labels a photo', async () => {
    const calls = mockClaude({
      words: { en: word('ball'), ar: word('كرة'), hi: word('गेंद') },
      word_type: 'noun',
      emoji: '⚽',
    });
    const res = await handle(req('/v1/label-photo', { imageBase64: 'A'.repeat(200) }), env);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ wordType: 'noun', emoji: '⚽', words: { hi: { text: 'गेंद' } } });
    expect(calls[0].body.messages[0].content[0].type).toBe('image');
  });

  it('smooths a sentence', async () => {
    mockClaude({ sentence: 'I want to go to the park.' });
    const res = await handle(
      req('/v1/smooth', { lang: 'en', sentence: 'I want to go to park', speakerGender: 'f', listenerGender: 'm' }),
      env,
    );
    expect(await res.json()).toEqual({ sentence: 'I want to go to the park.' });
  });
});

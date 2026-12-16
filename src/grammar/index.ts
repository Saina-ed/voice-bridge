import type { LangCode } from '../i18n/languages';
import type { Concept, Gender, MessageToken, WordEntry } from '../types';
import { arabic } from './ar';
import { english } from './en';
import { hindi } from './hi';
import { helpers, type GrammarContext, type GrammarModule, type GrammarToken } from './types';

export const GRAMMAR: Record<LangCode, GrammarModule> = { en: english, ar: arabic, hi: hindi };

export type { GrammarContext } from './types';

/** A rendered stretch of the message in one language, for display and speech. */
export interface MessageSegment {
  lang: LangCode;
  text: string;
}

/**
 * Render the message bar. Consecutive words tapped in the same language are
 * run through that language's grammar module together; a language switch
 * mid-sentence starts a new segment, spoken by that language's voice.
 */
export function renderMessage(
  tokens: MessageToken[],
  concepts: Map<string, Concept>,
  ctx: GrammarContext,
): MessageSegment[] {
  const segments: MessageSegment[] = [];
  let run: GrammarToken[] = [];
  let runLang: LangCode | null = null;

  const flush = () => {
    if (runLang && run.length > 0) {
      const lang: LangCode = runLang;
      const text = ctx.plain
        ? run.map((t) => plainLabel(t, lang, ctx)).join(' ')
        : GRAMMAR[lang].render(run, ctx);
      segments.push({ lang, text });
    }
    run = [];
    runLang = null;
  };

  for (const token of tokens) {
    if (token.freeText !== undefined) {
      flush();
      segments.push({ lang: token.lang, text: token.freeText });
      continue;
    }
    const concept = token.conceptId ? concepts.get(token.conceptId) : undefined;
    const word = concept?.words[token.lang];
    if (!concept || !word) continue;
    if (runLang !== token.lang) flush();
    runLang = token.lang;
    run.push({ conceptId: concept.id, type: concept.type, tags: concept.tags ?? [], word });
  }
  flush();

  // Merge neighbouring segments in the same language (e.g. after free text).
  return segments.reduce<MessageSegment[]>((acc, seg) => {
    const last = acc[acc.length - 1];
    if (last && last.lang === seg.lang) last.text = `${last.text} ${seg.text}`;
    else acc.push({ ...seg });
    return acc;
  }, []);
}

function plainLabel(t: GrammarToken, lang: LangCode, ctx: GrammarContext): string {
  const concept = { id: t.conceptId, type: t.type, tags: t.tags, emoji: '', words: { [lang]: t.word } } as Concept;
  return buttonLabel(concept, lang, ctx.speakerGender, ctx.listenerGender);
}

/** The label shown on a button, in the speaker's gender where the language marks it. */
export function buttonLabel(
  concept: Concept,
  lang: LangCode,
  speakerGender: Gender,
  listenerGender: Gender,
): string {
  const word: WordEntry | undefined = concept.words[lang];
  if (!word) return '';
  if (concept.id === 'you' || concept.tags?.includes('imperative')) {
    return helpers.gendered(word, listenerGender);
  }
  if (concept.type === 'adjective') return helpers.gendered(word, speakerGender);
  return word.text;
}

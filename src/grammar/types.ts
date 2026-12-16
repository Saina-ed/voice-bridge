import type { ConceptTag, Gender, WordEntry, WordType } from '../types';

export interface GrammarToken {
  conceptId: string | null;
  type: WordType;
  tags: ConceptTag[];
  word: WordEntry;
}

export interface GrammarContext {
  speakerGender: Gender;
  listenerGender: Gender;
  /** Grammar help off: show and speak the words exactly as tapped. */
  plain?: boolean;
}

export interface GrammarModule {
  /** Turn a run of tapped words (all in this language) into the sentence to show and speak. */
  render(tokens: GrammarToken[], ctx: GrammarContext): string;
}

export type Subject = 'i' | 'you' | null;

const isVerbLike = (t: GrammarToken) =>
  (t.type === 'verb' || t.type === 'negation') && !t.tags.includes('imperative');

export const helpers = {
  isVerbLike,
  /** A plain verb that can follow want/like (not want/like themselves). */
  isContentVerb: (t: GrammarToken) => isVerbLike(t) && !t.word.takesVerb,
  isPronounSubject: (t: GrammarToken): Subject =>
    t.conceptId === 'i' ? 'i' : t.conceptId === 'you' ? 'you' : null,
  /** The subject in force at position `index`: the nearest I/you before it. */
  subjectAt(tokens: GrammarToken[], index: number): Subject {
    for (let i = index - 1; i >= 0; i--) {
      const s = helpers.isPronounSubject(tokens[i]);
      if (s) return s;
    }
    return null;
  },
  /** Gender of whoever a word describes: the listener after "you", otherwise the speaker. */
  genderFor(subject: Subject, ctx: GrammarContext): Gender {
    return subject === 'you' ? ctx.listenerGender : ctx.speakerGender;
  },
  /** Pick the masculine/feminine written form. */
  gendered(word: WordEntry, gender: Gender): string {
    return gender === 'f' && word.f ? word.f : word.text;
  },
  /** Second-person form of a verb, when the language has one. */
  secondPerson(word: WordEntry, gender: Gender): string | undefined {
    return gender === 'f' ? (word.youF ?? word.you) : word.you;
  },
  joinWords(words: string[]): string {
    return words.filter((w) => w.length > 0).join(' ').replace(/\s+/g, ' ').trim();
  },
};

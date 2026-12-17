import type { LangCode } from './i18n/languages';

/** Fitzgerald-key style word classes. Drives button colour and grammar rules. */
export type WordType =
  | 'pronoun'
  | 'verb'
  | 'adjective'
  | 'noun'
  | 'social'
  | 'negation'
  | 'folder'
  | 'misc';

export type Gender = 'm' | 'f';

/**
 * One language's word for a concept, plus the grammar facts that language's
 * module needs. Unused fields are simply left out.
 */
export interface WordEntry {
  /** Written form shown on the button (masculine / default form). */
  text: string;
  /** Spoken form, when it should differ from the written one. */
  spoken?: string;
  /** Form used when the speaker (or, for adjectives after "you", the listener) is female. */
  f?: string;
  /** Second-person form (verb after "you"), masculine listener. */
  you?: string;
  /** Second-person form, female listener. */
  youF?: string;
  /** Hindi: the subject takes the dative case (मुझे / तुम्हें) with this word. */
  dative?: boolean;
  /** Needs a linking verb after a subject (English am/are, Hindi हूँ/हो). */
  copula?: boolean;
  /** Can be followed by another verb (want, like): English adds "to", Arabic "أن". */
  takesVerb?: boolean;
  /** Hindi: dative form of a pronoun (मुझे, तुम्हें). */
  dat?: string;
}

/**
 * Language-independent facts about a concept that grammar rules use.
 * - place: a location (English "go to", Arabic "إلى")
 * - bare: place used without "to" in English (home, outside)
 * - imperative: a request word (help, stop) that is not conjugated
 */
export type ConceptTag = 'place' | 'bare' | 'imperative';

export type WordSource = 'starter' | 'person' | 'ai_confirmed';

export interface Concept {
  id: string;
  type: WordType;
  /** Fallback picture when no symbol image or photo is available. */
  emoji: string;
  /** Key into the bundled ARASAAC symbol images (usually the concept id). */
  symbol?: string | null;
  tags?: ConceptTag[];
  /** File name of a family photo stored on the device, if any. */
  photo?: string | null;
  words: Partial<Record<LangCode, WordEntry>>;
  sources?: Partial<Record<LangCode, WordSource>>;
}

export interface Board {
  id: string;
  /** Concept whose word is used as the board's title. */
  titleConceptId: string;
  rows: number;
  cols: number;
  /** Mirror left/right. Chosen once by the therapist; never changes with language. */
  mirrored: boolean;
}

export interface ButtonCell {
  id: string;
  boardId: string;
  row: number;
  col: number;
  conceptId: string;
  /** Board opened when the button is a folder. */
  linksTo?: string | null;
  hidden: boolean;
}

/** One item in the message bar. Keeps the language it was tapped in (code-switching). */
export interface MessageToken {
  key: string;
  conceptId: string | null;
  lang: LangCode;
  /** Free text for tokens that came from an accepted AI suggestion. */
  freeText?: string;
}

export interface Settings {
  language: LangCode;
  speakerGender: Gender;
  listenerGender: Gender;
  speakEachWord: boolean;
  speechRate: number;
  /** Fix word order and add small words (am, to, أن, है). Off = say exactly what was tapped. */
  grammarHelp: boolean;
  aiEnabled: boolean;
  aiConsentAt: string | null;
  pinHash: string | null;
  pinSalt: string | null;
}

import type { WordType } from '../types';

/** Fitzgerald-key style colours: people yellow, actions green, describing blue... */
export const WORD_COLORS: Record<WordType, string> = {
  pronoun: '#FFE58A',
  verb: '#BDE5AE',
  adjective: '#AFD6F7',
  noun: '#FFD3A8',
  social: '#F8CCE0',
  negation: '#F6B1B1',
  folder: '#DCCDF2',
  misc: '#FFFFFF',
};

export const COLORS = {
  background: '#F4F1EA',
  ink: '#1F2933',
  muted: '#61707F',
  border: '#C9C2B4',
  primary: '#2B6CB0',
  primaryInk: '#FFFFFF',
  danger: '#C53030',
  bar: '#FFFFFF',
  editBanner: '#FFF4CC',
};

export const FONT = {
  button: 15,
  bar: 22,
  body: 16,
  title: 20,
};

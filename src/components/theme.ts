import type { WordType } from '../types';
import { Dimensions } from 'react-native';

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

/** Tablets (iPad and large Android) get larger text; it is read from further away. */
const { width, height } = Dimensions.get('window');
export const IS_TABLET = Math.min(width, height) >= 600;
const scale = IS_TABLET ? 1.3 : 1;

export const FONT = {
  button: Math.round(15 * scale),
  bar: Math.round(22 * scale),
  body: Math.round(16 * scale),
  title: Math.round(20 * scale),
};

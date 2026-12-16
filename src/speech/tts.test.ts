import { describe, expect, it, vi } from 'vitest';

vi.mock('expo-speech', () => ({ VoiceQuality: { Enhanced: 'Enhanced', Default: 'Default' } }));
vi.mock('react-native', () => ({ Platform: { OS: 'android' }, Linking: {} }));

const { pickCandidates } = await import('./tts');

const v = (identifier: string, language: string, quality = 'Default') =>
  ({ identifier, name: identifier, language, quality }) as never;

describe('pickCandidates', () => {
  it('keeps every matching voice, preferred region first, offline before network', () => {
    const voices = [
      v('en-us-x-sfg-network', 'en-US'),
      v('en-us-x-sfg-local', 'en-US'),
      v('en-gb-x-gba-local', 'en-GB'),
      v('ar-xa-x-arc-local', 'ar-XA'),
    ];
    expect(pickCandidates(voices, ['en-GB', 'en-US', 'en'])).toEqual([
      'en-gb-x-gba-local',
      'en-us-x-sfg-local',
      'en-us-x-sfg-network',
    ]);
    expect(pickCandidates(voices, ['ar-AE', 'ar-XA', 'ar'])).toEqual(['ar-xa-x-arc-local']);
    expect(pickCandidates(voices, ['hi-IN', 'hi'])).toEqual([]);
  });
});

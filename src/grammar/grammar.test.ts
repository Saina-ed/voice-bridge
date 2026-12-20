import { describe, expect, it } from 'vitest';
import { STARTER_CONCEPTS } from '../data/vocabulary';
import type { LangCode } from '../i18n/languages';
import type { Gender, MessageToken } from '../types';
import { buttonLabel, renderMessage } from './index';

const concepts = new Map(STARTER_CONCEPTS.map((c) => [c.id, c]));

function say(lang: LangCode, ids: string[], speaker: Gender = 'm', listener: Gender = 'm') {
  const tokens: MessageToken[] = ids.map((id, i) => ({ key: String(i), conceptId: id, lang }));
  return renderMessage(tokens, concepts, { speakerGender: speaker, listenerGender: listener })
    .map((s) => s.text)
    .join(' | ');
}

describe('English', () => {
  it('builds simple sentences', () => {
    expect(say('en', ['i', 'want', 'water'])).toBe('I want water');
    expect(say('en', ['i', 'want', 'go', 'park'])).toBe('I want to go to park');
    expect(say('en', ['i', 'go', 'home'])).toBe('I go home');
    expect(say('en', ['i', 'happy'])).toBe('I am happy');
    expect(say('en', ['you', 'tired'])).toBe('You are tired');
    expect(say('en', ['i', 'want', 'help'])).toBe('I want help');
    expect(say('en', ['i', 'dont_want', 'sleep'])).toBe("I don't want to sleep");
  });
});

describe('Arabic', () => {
  it('inserts أن and إلى', () => {
    expect(say('ar', ['i', 'want', 'play'])).toBe('أنا أريد أن ألعب');
    expect(say('ar', ['i', 'go', 'school'])).toBe('أنا أذهب إلى المدرسة');
  });
  it('agrees with the speaker and listener gender', () => {
    expect(say('ar', ['i', 'happy'], 'f')).toBe('أنا سعيدة');
    expect(say('ar', ['i', 'happy'], 'm')).toBe('أنا سعيد');
    expect(say('ar', ['you', 'want', 'water'], 'm', 'f')).toBe('أنتِ تريدين ماء');
    expect(say('ar', ['you', 'tired'], 'f', 'm')).toBe('أنت متعب');
    expect(say('ar', ['tired'], 'f')).toBe('متعبة');
  });
});

describe('Hindi', () => {
  it('puts verbs last and uses मुझे with want', () => {
    expect(say('hi', ['i', 'want', 'water'])).toBe('मुझे पानी चाहिए');
    expect(say('hi', ['i', 'go', 'school'])).toBe('मुझे स्कूल जाना है');
    expect(say('hi', ['i', 'want', 'play'])).toBe('मुझे खेलना है');
    expect(say('hi', ['i', 'dont_want', 'sleep'])).toBe('मुझे नहीं सोना');
    expect(say('hi', ['i', 'like', 'ball'])).toBe('मुझे गेंद पसंद है');
    expect(say('hi', ['i', 'like', 'play'])).toBe('मुझे खेलना पसंद है');
    expect(say('hi', ['i', 'want', 'help'])).toBe('मुझे मदद चाहिए');
  });
  it('handles feelings', () => {
    expect(say('hi', ['i', 'hungry'])).toBe('मुझे भूख लगी है');
    expect(say('hi', ['i', 'tired'], 'f')).toBe('मैं थकी हुई हूँ');
    expect(say('hi', ['i', 'tired'], 'm')).toBe('मैं थका हुआ हूँ');
    expect(say('hi', ['i', 'happy'])).toBe('मैं खुश हूँ');
    expect(say('hi', ['you', 'happy'])).toBe('तुम खुश हो');
  });
});

describe('code-switching', () => {
  it('keeps each word in the language it was tapped in', () => {
    const tokens: MessageToken[] = [
      { key: '1', conceptId: 'i', lang: 'en' },
      { key: '2', conceptId: 'want', lang: 'en' },
      { key: '3', conceptId: 'biryani', lang: 'hi' },
    ];
    const segs = renderMessage(tokens, concepts, { speakerGender: 'm', listenerGender: 'm' });
    expect(segs).toEqual([
      { lang: 'en', text: 'I want' },
      { lang: 'hi', text: 'बिरयानी' },
    ]);
  });
});

describe('button labels', () => {
  it('show the speaker gender form', () => {
    expect(buttonLabel(concepts.get('happy')!, 'ar', 'f', 'm')).toBe('سعيدة');
    expect(buttonLabel(concepts.get('you')!, 'ar', 'm', 'f')).toBe('أنتِ');
    expect(buttonLabel(concepts.get('water')!, 'hi', 'f', 'f')).toBe('पानी');
  });
});

describe('starter vocabulary', () => {
  it('has a word in every language for every concept', () => {
    for (const c of STARTER_CONCEPTS) {
      for (const lang of ['en', 'ar', 'hi'] as const) {
        expect(c.words[lang]?.text, `${c.id}/${lang}`).toBeTruthy();
      }
    }
  });
});

describe('Grammar help off', () => {
  const plain = (lang: LangCode, ids: string[]) =>
    renderMessage(
      ids.map((id, i) => ({ key: String(i), conceptId: id, lang })),
      concepts,
      { speakerGender: 'f', listenerGender: 'm', plain: true },
    )
      .map((s) => s.text)
      .join(' | ');

  it('keeps the words exactly as tapped, in tap order', () => {
    expect(plain('en', ['i', 'want', 'go', 'park'])).toBe('I want go park');
    expect(plain('hi', ['i', 'want', 'water'])).not.toBe('मुझे पानी चाहिए');
    expect(plain('ar', ['i', 'want', 'play'])).toBe('أنا أريد ألعب');
  });
});

describe('English object pronoun', () => {
  it('turns "I" after an action word into "me"', () => {
    expect(say('en', ['you', 'want', 'i'])).toBe('You want me');
    expect(say('en', ['you', 'help', 'i'])).toBe('You help me');
    expect(say('en', ['i', 'want', 'you'])).toBe('I want you');
  });
});

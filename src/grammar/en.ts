import { helpers, type GrammarModule } from './types';

/**
 * English rules:
 *  - "I"/"you" + describing word gets "am"/"are"   (I am happy)
 *  - want/like/don't want + verb gets "to"          (I want to go)
 *  - go + place gets "to", except home/outside      (go to school, go home)
 *  - "I" after an action word becomes "me"            (you help me)
 *  - first letter capitalised; "I" always capital
 */
export const english: GrammarModule = {
  render(tokens) {
    const out: string[] = [];
    tokens.forEach((t, i) => {
      const prev = tokens[i - 1];
      const subject = prev ? helpers.isPronounSubject(prev) : null;
      if (subject && t.word.copula) out.push(subject === 'i' ? 'am' : 'are');
      if (prev?.word.takesVerb && helpers.isContentVerb(t)) out.push('to');
      if (prev?.conceptId === 'go' && t.tags.includes('place') && !t.tags.includes('bare')) {
        out.push('to');
      }
      // "I" that comes after an action word is the object: "you want me".
      const afterVerb = tokens.slice(0, i).some((p) => p.type === 'verb' || p.type === 'negation');
      out.push(t.conceptId === 'i' && afterVerb ? 'me' : t.word.text);
    });
    const sentence = helpers.joinWords(out).replace(/\bi\b/g, 'I');
    return sentence.charAt(0).toUpperCase() + sentence.slice(1);
  },
};

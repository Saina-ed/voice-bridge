import { helpers, type GrammarModule, type GrammarToken } from './types';

/**
 * Hindi rules (Hindi is subject-object-verb):
 *  - verbs, wants and feelings move to the end; nouns keep their order
 *      I want water        -> मुझे पानी चाहिए
 *      I go school         -> मुझे स्कूल जाना है
 *  - words marked `dative` turn मैं/तुम into मुझे/तुम्हें
 *      I hungry            -> मुझे भूख लगी है
 *  - want + verb drops चाहिए (the verb + है already means "want to")
 *      I want play         -> मुझे खेलना है
 *  - don't want + verb becomes नहीं + verb
 *      I don't want sleep  -> मुझे नहीं सोना
 *  - a sentence ending in a plain verb gets है
 *  - describing words get हूँ/हो and agree in gender
 *      I tired (girl)      -> मैं थकी हुई हूँ
 */
export const hindi: GrammarModule = {
  render(tokens, ctx) {
    if (tokens.length === 0) return '';
    if (tokens.length === 1) return helpers.gendered(tokens[0].word, ctx.speakerGender);

    const isFinal = (t: GrammarToken) =>
      helpers.isVerbLike(t) || t.type === 'adjective' || !!t.word.dative || !!t.word.copula;

    const anyDative = tokens.some((t) => t.word.dative);
    const front: string[] = [];
    const verbs: string[] = [];
    const tail: string[] = [];
    let subject: 'i' | 'you' | null = null;
    let endsWithPlainVerb = false;
    let negateNext = false;

    tokens.forEach((t, i) => {
      const s = helpers.isPronounSubject(t);
      if (s) {
        subject = s;
        front.push(anyDative && t.word.dat ? t.word.dat : t.word.text);
        return;
      }
      if (!isFinal(t)) {
        front.push(t.word.text);
        return;
      }
      const next = tokens[i + 1];
      if (t.word.takesVerb && next && helpers.isContentVerb(next)) {
        // want + verb: drop चाहिए. don't want + verb: keep only नहीं.
        if (t.conceptId === 'dont_want') negateNext = true;
        else if (t.conceptId === 'like') tail.push(t.word.text);
        return;
      }
      if (helpers.isContentVerb(t)) {
        verbs.push(negateNext ? `नहीं ${t.word.text}` : t.word.text);
        endsWithPlainVerb = !negateNext;
        negateNext = false;
        return;
      }
      if (t.type === 'adjective' && t.word.copula) {
        const gender = helpers.genderFor(helpers.subjectAt(tokens, i), ctx);
        tail.push(helpers.gendered(t.word, gender));
        endsWithPlainVerb = false;
        return;
      }
      tail.push(t.word.text);
      endsWithPlainVerb = false;
    });

    const words = [...front, ...verbs, ...tail];
    const last = tokens[tokens.length - 1];
    const tailHasCopulaWord = tokens.some((t) => t.type === 'adjective' && t.word.copula);
    if (tail.length === 0 && endsWithPlainVerb) {
      words.push('है');
    } else if (subject && tailHasCopulaWord && last.word.copula) {
      words.push(subject === 'i' ? 'हूँ' : 'हो');
    }
    return helpers.joinWords(words);
  },
};

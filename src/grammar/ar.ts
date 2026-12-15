import { helpers, type GrammarModule } from './types';

/**
 * Arabic rules:
 *  - verbs are stored in the "I" form (أريد); after "you" they take the
 *    second-person form for the listener's gender (تريد / تريدين)
 *  - describing words agree with whoever they describe: the speaker by
 *    default, the listener after "you" (أنا سعيدة, أنتَ سعيد)
 *  - "أنت" itself and requests like توقف follow the listener's gender
 *  - want/like + verb gets "أن"                (أريد أن ألعب)
 *  - go + place gets "إلى"                     (أذهب إلى المدرسة)
 *  - Arabic has no "am/are", so nothing is added for that
 */
export const arabic: GrammarModule = {
  render(tokens, ctx) {
    const out: string[] = [];
    tokens.forEach((t, i) => {
      const prev = tokens[i - 1];
      const subject = helpers.subjectAt(tokens, i);
      if (prev?.word.takesVerb && helpers.isContentVerb(t)) out.push('أن');
      if (prev?.conceptId === 'go' && t.tags.includes('place')) out.push('إلى');

      let text = t.word.text;
      if (t.conceptId === 'you' || t.tags.includes('imperative')) {
        text = helpers.gendered(t.word, ctx.listenerGender);
      } else if (subject === 'you' && (t.word.you || t.word.youF)) {
        text = helpers.secondPerson(t.word, ctx.listenerGender) ?? text;
      } else if (t.type === 'adjective') {
        text = helpers.gendered(t.word, helpers.genderFor(subject, ctx));
      }
      out.push(text);
    });
    return helpers.joinWords(out);
  },
};

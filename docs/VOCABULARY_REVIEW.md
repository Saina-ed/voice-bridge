# Vocabulary and grammar review checklist

The starter vocabulary (`src/data/vocabulary.ts`) and grammar rules
(`src/grammar/`) were drafted by an engineer with AI assistance. **They need a
review by native-speaking speech therapists** before a public release. A pilot
with therapist supervision is fine.

To check a sentence, look at the expected outputs in
`src/grammar/grammar.test.ts`. Each one is a sentence the app will say.

## Arabic: questions for the reviewer

1. Register: the app uses simple MSA with a few Gulf words (خلاص). Should more
   buttons use Gulf words (e.g. أبغى instead of أريد, وايد, زين)? Or should we
   offer an MSA/Gulf choice?
2. "you" and requests: the forms depend on the listener's gender (أنتِ،
   توقفي، تريدين). Is a single "usually talking to" setting enough?
3. أريد + verb → أريد أن ألعب. Natural for children, or is أبي ألعب / أريد
   ألعب closer to how families talk?
4. Feelings use the speaker's gender (أنا سعيدة). Check تعبان vs متعب, بردان,
   حرّان and عطشان.
5. People: جدتي/جدي/أخي/أختي use "my". Is that better than the bare noun?
6. Places after "go" get إلى (أذهب إلى المدرسة). Is that OK for البيت?

## Hindi: questions for the reviewer

1. "want" is चाहिए with मुझे; "want + verb" becomes "मुझे खेलना है". Natural?
2. Verbs are infinitives (खाना, पीना). Note that खाना is also "food", which is
   why the food folder is labelled भोजन. Is that clear to children?
3. Feelings: some use मुझे ... (भूख लगी है, डर लग रहा है), others मैं ... हूँ
   (खुश, थका हुआ). Check each one and its gender forms.
4. "you" is तुम (informal). Do families want आप as an option?
5. Family words: दादी/दादा (father's side). Many families will want नानी/नाना
   too. Should these be separate buttons?
6. Loan words (टॉयलेट, चिकन, बीच, टैबलेट): keep them, or use Hindi words?

## English

- Only light rules (am/are, "to"). There are no articles yet: the app says "go
  to park", not "go to the park". AI smoothing can fix that on request. Should
  a rule add "the" for places?

## Symbols

- After the symbol workflow runs, check `assets/symbols/manifest.json`. Pin a
  better pictogram id in `SYMBOL_SEARCH` for any symbol that is wrong or
  culturally off (dress, food, places of worship).

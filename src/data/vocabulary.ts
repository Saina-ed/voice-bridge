/**
 * Starter vocabulary: about 90 concepts in English, Arabic and Hindi.
 *
 * Each concept is language-independent; each language supplies its own word
 * and the grammar facts its module needs (see WordEntry in src/types.ts).
 *
 * Arabic uses simple Modern Standard Arabic that Gulf families understand,
 * with a few very common spoken words (خلاص). Hindi uses everyday spoken
 * Hindi in Devanagari. BOTH NEED REVIEW BY A NATIVE-SPEAKING THERAPIST
 * before a public release (see docs/VOCABULARY_REVIEW.md).
 */
import type { Concept, ConceptTag, WordEntry, WordType } from '../types';

function c(
  id: string,
  type: WordType,
  emoji: string,
  en: WordEntry | string,
  ar: WordEntry | string,
  hi: WordEntry | string,
  tags?: ConceptTag[],
): Concept {
  const w = (x: WordEntry | string): WordEntry => (typeof x === 'string' ? { text: x } : x);
  return {
    id,
    type,
    emoji,
    symbol: id,
    tags,
    words: { en: w(en), ar: w(ar), hi: w(hi) },
    sources: { en: 'starter', ar: 'starter', hi: 'starter' },
  };
}

export const STARTER_CONCEPTS: Concept[] = [
  // ---- Core words (home board) ----
  c('i', 'pronoun', '🙋', 'I', 'أنا', { text: 'मैं', dat: 'मुझे' }),
  c('you', 'pronoun', '👉', 'you', { text: 'أنت', f: 'أنتِ' }, { text: 'तुम', dat: 'तुम्हें' }),
  c('want', 'verb', '🤲', { text: 'want', takesVerb: true },
    { text: 'أريد', you: 'تريد', youF: 'تريدين', takesVerb: true },
    { text: 'चाहिए', dative: true, takesVerb: true }),
  c('dont_want', 'negation', '🙅', { text: "don't want", takesVerb: true },
    { text: 'لا أريد', you: 'لا تريد', youF: 'لا تريدين', takesVerb: true },
    { text: 'नहीं चाहिए', dative: true, takesVerb: true }),
  c('help', 'verb', '🆘', 'help', 'مساعدة', 'मदद', ['imperative']),
  c('go', 'verb', '🚶', 'go', { text: 'أذهب', you: 'تذهب', youF: 'تذهبين' }, { text: 'जाना', dative: true }),
  c('eat', 'verb', '🍽️', 'eat', { text: 'آكل', you: 'تأكل', youF: 'تأكلين' }, { text: 'खाना', dative: true }),
  c('drink', 'verb', '🥤', 'drink', { text: 'أشرب', you: 'تشرب', youF: 'تشربين' }, { text: 'पीना', dative: true }),
  c('play', 'verb', '🧸', 'play', { text: 'ألعب', you: 'تلعب', youF: 'تلعبين' }, { text: 'खेलना', dative: true }),
  c('sleep', 'verb', '😴', 'sleep', { text: 'أنام', you: 'تنام', youF: 'تنامين' }, { text: 'सोना', dative: true }),
  c('more', 'misc', '➕', 'more', 'المزيد', 'और'),
  c('finished', 'misc', '✅', 'finished', 'خلاص', 'खत्म'),
  c('stop', 'verb', '✋', 'stop', { text: 'توقف', f: 'توقفي' }, 'रुको', ['imperative']),
  c('yes', 'social', '👍', 'yes', 'نعم', 'हाँ'),
  c('no', 'social', '👎', 'no', 'لا', 'नहीं'),
  c('like', 'verb', '❤️', { text: 'like', takesVerb: true },
    { text: 'أحب', you: 'تحب', youF: 'تحبين', takesVerb: true },
    { text: 'पसंद है', dative: true, takesVerb: true }),
  c('good', 'adjective', '😀', { text: 'good', copula: true }, { text: 'جيد', f: 'جيدة' }, { text: 'अच्छा', f: 'अच्छी', copula: true }),
  c('bad', 'adjective', '😖', { text: 'bad', copula: true }, { text: 'سيئ', f: 'سيئة' }, { text: 'बुरा', f: 'बुरी', copula: true }),
  c('big', 'adjective', '🐘', { text: 'big', copula: true }, { text: 'كبير', f: 'كبيرة' }, { text: 'बड़ा', f: 'बड़ी', copula: true }),
  c('hurt', 'adjective', '🤕', { text: 'hurt', copula: true },
    { text: 'أتألم', you: 'تتألم', youF: 'تتألمين' },
    { text: 'दर्द हो रहा है', dative: true }),
  c('please', 'social', '🙏', 'please', 'من فضلك', 'प्लीज़'),
  c('thank_you', 'social', '😊', 'thank you', 'شكرًا', 'धन्यवाद'),
  c('what', 'misc', '❓', 'what', 'ماذا', 'क्या'),
  c('where', 'misc', '🗺️', 'where', 'أين', 'कहाँ'),
  c('toilet', 'noun', '🚽', 'toilet', 'الحمّام', 'टॉयलेट', ['place']),

  // ---- Folder titles ----
  c('f_people', 'folder', '👨‍👩‍👧', 'people', 'الناس', 'लोग'),
  c('f_food', 'folder', '🍲', 'food', 'الطعام', 'भोजन'),
  c('f_feelings', 'folder', '🙂', 'feelings', 'المشاعر', 'भावनाएँ'),
  c('f_places', 'folder', '📍', 'places', 'الأماكن', 'जगहें'),
  c('f_play', 'folder', '🎲', 'toys', 'الألعاب', 'खिलौने'),
  c('home_board', 'folder', '🏠', 'home', 'الرئيسية', 'मुख्य'),
  c('f_clothes', 'folder', '👕', 'clothes', 'الملابس', 'कपड़े'),
  c('f_weather', 'folder', '🌦️', 'weather', 'الطقس', 'मौसम'),

  // ---- Food and drink ----
  c('water', 'noun', '💧', 'water', 'ماء', 'पानी'),
  c('juice', 'noun', '🧃', 'juice', 'عصير', 'जूस'),
  c('milk', 'noun', '🥛', 'milk', 'حليب', 'दूध'),
  c('bread', 'noun', '🍞', 'bread', 'خبز', 'रोटी'),
  c('rice', 'noun', '🍚', 'rice', 'أرز', 'चावल'),
  c('apple', 'noun', '🍎', 'apple', 'تفاحة', 'सेब'),
  c('banana', 'noun', '🍌', 'banana', 'موزة', 'केला'),
  c('chicken', 'noun', '🍗', 'chicken', 'دجاج', 'चिकन'),
  c('egg', 'noun', '🥚', 'egg', 'بيضة', 'अंडा'),
  c('dates', 'noun', '🌴', 'dates', 'تمر', 'खजूर'),
  c('biryani', 'noun', '🍛', 'biryani', 'برياني', 'बिरयानी'),
  c('biscuit', 'noun', '🍪', 'biscuit', 'بسكويت', 'बिस्कुट'),
  c('chocolate', 'noun', '🍫', 'chocolate', 'شوكولاتة', 'चॉकलेट'),
  c('ice_cream', 'noun', '🍦', 'ice cream', 'آيس كريم', 'आइसक्रीम'),
  c('snack', 'noun', '🥨', 'snack', 'وجبة خفيفة', 'नाश्ता'),

  // ---- People ----
  c('mum', 'pronoun', '👩', 'mum', 'ماما', 'मम्मी'),
  c('dad', 'pronoun', '👨', 'dad', 'بابا', 'पापा'),
  c('brother', 'pronoun', '👦', 'brother', 'أخي', 'भाई'),
  c('sister', 'pronoun', '👧', 'sister', 'أختي', 'बहन'),
  c('grandma', 'pronoun', '👵', 'grandma', 'جدتي', 'दादी'),
  c('grandpa', 'pronoun', '👴', 'grandpa', 'جدي', 'दादा'),
  c('teacher', 'pronoun', '🧑‍🏫', 'teacher', 'المعلمة', 'टीचर'),
  c('friend', 'pronoun', '🧒', 'friend', 'صديقي', 'दोस्त'),
  c('doctor', 'pronoun', '🧑‍⚕️', 'doctor', 'الطبيب', 'डॉक्टर'),
  c('baby', 'pronoun', '👶', 'baby', 'البيبي', 'बच्चा'),

  // ---- Feelings ----
  c('happy', 'adjective', '😄', { text: 'happy', copula: true }, { text: 'سعيد', f: 'سعيدة' }, { text: 'खुश', copula: true }),
  c('sad', 'adjective', '😢', { text: 'sad', copula: true }, { text: 'حزين', f: 'حزينة' }, { text: 'उदास', copula: true }),
  c('angry', 'adjective', '😠', { text: 'angry', copula: true }, { text: 'غاضب', f: 'غاضبة' }, { text: 'गुस्सा आ रहा है', dative: true }),
  c('scared', 'adjective', '😨', { text: 'scared', copula: true }, { text: 'خائف', f: 'خائفة' }, { text: 'डर लग रहा है', dative: true }),
  c('tired', 'adjective', '🥱', { text: 'tired', copula: true }, { text: 'متعب', f: 'متعبة' }, { text: 'थका हुआ', f: 'थकी हुई', copula: true }),
  c('sick', 'adjective', '🤒', { text: 'sick', copula: true }, { text: 'مريض', f: 'مريضة' }, { text: 'बीमार', copula: true }),
  c('hungry', 'adjective', '😋', { text: 'hungry', copula: true }, { text: 'جائع', f: 'جائعة' }, { text: 'भूख लगी है', dative: true }),
  c('thirsty', 'adjective', '🫗', { text: 'thirsty', copula: true }, { text: 'عطشان', f: 'عطشانة' }, { text: 'प्यास लगी है', dative: true }),
  c('cold', 'adjective', '🥶', { text: 'cold', copula: true }, { text: 'بردان', f: 'بردانة' }, { text: 'ठंड लग रही है', dative: true }),
  c('hot', 'adjective', '🥵', { text: 'hot', copula: true }, { text: 'حرّان', f: 'حرّانة' }, { text: 'गर्मी लग रही है', dative: true }),
  c('excited', 'adjective', '🤩', { text: 'excited', copula: true }, { text: 'متحمس', f: 'متحمسة' }, { text: 'उत्साहित', copula: true }),
  c('calm', 'adjective', '😌', { text: 'calm', copula: true }, { text: 'هادئ', f: 'هادئة' }, { text: 'शांत', copula: true }),

  // ---- Places ----
  c('home', 'noun', '🏠', 'home', 'البيت', 'घर', ['place', 'bare']),
  c('school', 'noun', '🏫', 'school', 'المدرسة', 'स्कूल', ['place']),
  c('park', 'noun', '🌳', 'park', 'الحديقة', 'पार्क', ['place']),
  c('mall', 'noun', '🛍️', 'mall', 'المول', 'मॉल', ['place']),
  c('car', 'noun', '🚗', 'car', 'السيارة', 'गाड़ी', ['place']),
  c('beach', 'noun', '🏖️', 'beach', 'الشاطئ', 'बीच', ['place']),
  c('outside', 'noun', '🌤️', 'outside', 'الخارج', 'बाहर', ['place', 'bare']),
  c('mosque', 'noun', '🕌', 'mosque', 'المسجد', 'मस्जिद', ['place']),
  c('temple', 'noun', '🛕', 'temple', 'المعبد', 'मंदिर', ['place']),
  c('church', 'noun', '⛪', 'church', 'الكنيسة', 'चर्च', ['place']),
  c('hospital', 'noun', '🏥', 'hospital', 'المستشفى', 'अस्पताल', ['place']),
  c('bedroom', 'noun', '🛏️', 'bedroom', 'غرفة النوم', 'कमरा', ['place']),

  // ---- Toys and activities ----
  c('ball', 'noun', '⚽', 'ball', 'الكرة', 'गेंद'),
  c('tablet', 'noun', '📱', 'tablet', 'الآيباد', 'टैबलेट'),
  c('tv', 'noun', '📺', 'TV', 'التلفاز', 'टीवी'),
  c('book', 'noun', '📖', 'book', 'كتاب', 'किताब'),
  c('music', 'noun', '🎵', 'music', 'موسيقى', 'गाना'),
  c('bubbles', 'noun', '🫧', 'bubbles', 'فقاعات', 'बुलबुले'),
  c('swing', 'noun', '🛝', 'swing', 'المرجيحة', 'झूला'),
  c('puzzle', 'noun', '🧩', 'puzzle', 'بازل', 'पज़ल'),
  c('blocks', 'noun', '🧱', 'blocks', 'المكعبات', 'ब्लॉक्स'),
  c('colours', 'noun', '🖍️', 'colours', 'الألوان', 'रंग'),

  // ---- Clothes ----
  c('wear', 'verb', '👚', 'wear', { text: 'ألبس', you: 'تلبس', youF: 'تلبسين' }, { text: 'पहनना', dative: true }),
  c('shirt', 'noun', '👕', 'T-shirt', 'تيشيرت', 'टी-शर्ट'),
  c('trousers', 'noun', '👖', 'trousers', 'بنطلون', 'पैंट'),
  c('dress', 'noun', '👗', 'dress', 'فستان', 'फ़्रॉक'),
  c('shorts', 'noun', '🩳', 'shorts', 'شورت', 'निक्कर'),
  c('shoes', 'noun', '👟', 'shoes', 'حذاء', 'जूते'),
  c('socks', 'noun', '🧦', 'socks', 'جوارب', 'मोज़े'),
  c('jacket', 'noun', '🧥', 'jacket', 'جاكيت', 'जैकेट'),
  c('hat', 'noun', '🧢', 'hat', 'قبعة', 'टोपी'),
  c('pyjamas', 'noun', '🛌', 'pyjamas', 'بيجامة', 'पजामा'),
  c('swimsuit', 'noun', '🩱', 'swimsuit', 'ملابس السباحة', 'स्विमसूट'),
  c('sunglasses', 'noun', '🕶️', 'sunglasses', 'نظارة شمسية', 'धूप का चश्मा'),
  c('umbrella', 'noun', '☂️', 'umbrella', 'مظلة', 'छाता'),

  // ---- Weather ----
  c('sunny', 'adjective', '☀️', 'sunny', 'مشمس', 'धूप'),
  c('rainy', 'adjective', '🌧️', 'rainy', 'ممطر', 'बारिश'),
  c('windy', 'adjective', '💨', 'windy', 'عاصف', 'तेज़ हवा'),
  c('cloudy', 'adjective', '☁️', 'cloudy', 'غائم', 'बादल'),
  c('dusty', 'adjective', '🌫️', 'dusty', 'غبار', 'धूल'),
];

export interface StarterBoard {
  id: string;
  titleConceptId: string;
  rows: number;
  cols: number;
  /** Row-major grid of concept ids; null is an empty cell. Folder cells use `folder:<boardId>`. */
  cells: (string | null)[][];
}

/** Concept ids that open another board. */
export const FOLDER_LINKS: Record<string, string> = {
  f_people: 'people',
  f_food: 'food',
  f_feelings: 'feelings',
  f_places: 'places',
  f_play: 'play',
  f_clothes: 'clothes',
  f_weather: 'weather',
};

export const STARTER_BOARDS: StarterBoard[] = [
  {
    id: 'home',
    titleConceptId: 'home_board',
    rows: 6,
    cols: 6,
    // The 6th column was added later; existing buttons never move.
    cells: [
      ['i', 'you', 'want', 'dont_want', 'help', null],
      ['go', 'eat', 'drink', 'play', 'sleep', 'wear'],
      ['more', 'finished', 'stop', 'yes', 'no', null],
      ['like', 'good', 'bad', 'big', 'hurt', null],
      ['f_people', 'f_food', 'f_feelings', 'f_places', 'f_play', 'f_clothes'],
      ['please', 'thank_you', 'what', 'where', 'toilet', 'f_weather'],
    ],
  },
  {
    // Clothes and weather link to each other, to help choose what to wear.
    id: 'clothes',
    titleConceptId: 'f_clothes',
    rows: 4,
    cols: 5,
    cells: [
      ['wear', 'shirt', 'trousers', 'dress', 'shorts'],
      ['shoes', 'socks', 'jacket', 'hat', 'pyjamas'],
      ['swimsuit', 'sunglasses', 'umbrella', null, null],
      ['f_weather', 'hot', 'cold', null, null],
    ],
  },
  {
    id: 'weather',
    titleConceptId: 'f_weather',
    rows: 4,
    cols: 5,
    cells: [
      ['sunny', 'rainy', 'windy', 'cloudy', 'dusty'],
      ['hot', 'cold', null, null, null],
      [null, null, null, null, null],
      ['f_clothes', 'wear', 'jacket', 'umbrella', 'sunglasses'],
    ],
  },
  {
    id: 'food',
    titleConceptId: 'f_food',
    rows: 4,
    cols: 5,
    cells: [
      ['water', 'juice', 'milk', 'bread', 'rice'],
      ['apple', 'banana', 'chicken', 'egg', 'dates'],
      ['biryani', 'biscuit', 'chocolate', 'ice_cream', 'snack'],
      ['hungry', 'thirsty', 'more', 'finished', null],
    ],
  },
  {
    id: 'people',
    titleConceptId: 'f_people',
    rows: 4,
    cols: 5,
    cells: [
      ['mum', 'dad', 'brother', 'sister', 'baby'],
      ['grandma', 'grandpa', 'teacher', 'friend', 'doctor'],
      [null, null, null, null, null],
      [null, null, null, null, null],
    ],
  },
  {
    id: 'feelings',
    titleConceptId: 'f_feelings',
    rows: 4,
    cols: 5,
    cells: [
      ['happy', 'sad', 'angry', 'scared', 'tired'],
      ['sick', 'hungry', 'thirsty', 'cold', 'hot'],
      ['excited', 'calm', 'hurt', null, null],
      [null, null, null, null, null],
    ],
  },
  {
    id: 'places',
    titleConceptId: 'f_places',
    rows: 4,
    cols: 5,
    cells: [
      ['home', 'school', 'park', 'mall', 'car'],
      ['beach', 'outside', 'bedroom', 'toilet', 'hospital'],
      ['mosque', 'temple', 'church', null, null],
      [null, null, null, null, null],
    ],
  },
  {
    id: 'play',
    titleConceptId: 'f_play',
    rows: 4,
    cols: 5,
    cells: [
      ['ball', 'tablet', 'tv', 'book', 'music'],
      ['bubbles', 'swing', 'puzzle', 'blocks', 'colours'],
      [null, null, null, null, null],
      [null, null, null, null, null],
    ],
  },
];

/**
 * English search words for ARASAAC symbols, used by scripts/fetch-symbols.mjs.
 * Only listed where the concept id is not already a good search word.
 * A number pins an exact ARASAAC pictogram id once someone has checked it
 * (look it up at https://arasaac.org/pictograms/search). null means "no
 * ARASAAC symbol": the button keeps its emoji until a better picture exists.
 */
export const SYMBOL_SEARCH: Record<string, string | number | null> = {
  i: 'I',
  thank_you: 'thank you',
  f_people: 'people',
  f_food: 'food',
  f_feelings: 'feelings',
  f_play: 'toys',
  home_board: 'home',
  f_clothes: 7233,
  f_weather: 'weather',
  shirt: 'T-shirt',
  shorts: 13638,
  dusty: 36681,
  ice_cream: 'ice cream',
  mum: 'mother',
  dad: 'father',
  grandma: 'grandmother',
  grandpa: 'grandfather',
  tv: 'television',
  colours: 'crayons',
  finished: 'finished',
  // Pinned after reviewing the first automatic pick (15 Dec 2026):
  dont_want: 6156, // "I don't want" (auto-pick was a New Year picture)
  stop: 7196, // stop, core vocabulary (auto-pick was a bus stop)
  park: 2859, // playground (auto-pick was "park the car")
  cold: 35583, // feel cold (auto-pick was a cold drink)
  bad: 5504, // bad, core vocabulary (auto-pick was a devil face)
  tablet: 28099, // tablet, core vocabulary (auto-pick was a laptop)
  f_places: 5963, // city (auto-pick was an abstract cross)
  temple: null, // ARASAAC has no Hindu temple; auto-pick was a church
  biryani: null, // no ARASAAC symbol
};

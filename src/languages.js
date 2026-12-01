// Languages available to the bot. Codes are compatible with Google Translate;
// they are normalized separately for DeepL (see src/translate/deepl.js).
// [code, native name, English name, display flag]
const RAW = [
  ['af', 'Afrikaans', 'Afrikaans', '🇿🇦'],
  ['am', 'አማርኛ', 'Amharic', '🇪🇹'],
  ['ar', 'العربية', 'Arabic', '🇸🇦'],
  ['az', 'Azərbaycan', 'Azerbaijani', '🇦🇿'],
  ['be', 'Беларуская', 'Belarusian', '🇧🇾'],
  ['bg', 'Български', 'Bulgarian', '🇧🇬'],
  ['bn', 'বাংলা', 'Bangla', '🇧🇩'],
  ['bs', 'Bosanski', 'Bosnian', '🇧🇦'],
  ['ca', 'Català', 'Catalan', '🇦🇩'],
  ['cs', 'Čeština', 'Czech', '🇨🇿'],
  ['cy', 'Cymraeg', 'Welsh', '🏴󠁧󠁢󠁷󠁬󠁳󠁿'],
  ['da', 'Dansk', 'Danish', '🇩🇰'],
  ['de', 'Deutsch', 'German', '🇩🇪'],
  ['dv', 'ދިވެހި', 'Dhivehi', '🇲🇻'],
  ['el', 'Ελληνικά', 'Greek', '🇬🇷'],
  ['en', 'English', 'English', '🇬🇧'],
  ['eo', 'Esperanto', 'Esperanto', '🌍'],
  ['es', 'Español', 'Spanish', '🇪🇸'],
  ['et', 'Eesti', 'Estonian', '🇪🇪'],
  ['eu', 'Euskara', 'Basque', '🇪🇸'],
  ['fa', 'فارسی', 'Persian', '🇮🇷'],
  ['fi', 'Suomi', 'Finnish', '🇫🇮'],
  ['fr', 'Français', 'French', '🇫🇷'],
  ['ga', 'Gaeilge', 'Irish', '🇮🇪'],
  ['gl', 'Galego', 'Galician', '🇪🇸'],
  ['gu', 'ગુજરાતી', 'Gujarati', '🇮🇳'],
  ['he', 'עברית', 'Hebrew', '🇮🇱'],
  ['hi', 'हिन्दी', 'Hindi', '🇮🇳'],
  ['hr', 'Hrvatski', 'Croatian', '🇭🇷'],
  ['ht', 'Kreyòl ayisyen', 'Haitian Creole', '🇭🇹'],
  ['hu', 'Magyar', 'Hungarian', '🇭🇺'],
  ['hy', 'Հայերեն', 'Armenian', '🇦🇲'],
  ['id', 'Bahasa Indonesia', 'Indonesian', '🇮🇩'],
  ['is', 'Íslenska', 'Icelandic', '🇮🇸'],
  ['it', 'Italiano', 'Italian', '🇮🇹'],
  ['ja', '日本語', 'Japanese', '🇯🇵'],
  ['ka', 'ქართული', 'Georgian', '🇬🇪'],
  ['kk', 'Қазақ тілі', 'Kazakh', '🇰🇿'],
  ['km', 'ខ្មែរ', 'Khmer', '🇰🇭'],
  ['kn', 'ಕನ್ನಡ', 'Kannada', '🇮🇳'],
  ['ko', '한국어', 'Korean', '🇰🇷'],
  ['ky', 'Кыргызча', 'Kyrgyz', '🇰🇬'],
  ['la', 'Latina', 'Latin', '🇻🇦'],
  ['lb', 'Lëtzebuergesch', 'Luxembourgish', '🇱🇺'],
  ['lo', 'ລາວ', 'Lao', '🇱🇦'],
  ['lt', 'Lietuvių', 'Lithuanian', '🇱🇹'],
  ['lv', 'Latviešu', 'Latvian', '🇱🇻'],
  ['mg', 'Malagasy', 'Malagasy', '🇲🇬'],
  ['mk', 'Македонски', 'Macedonian', '🇲🇰'],
  ['ml', 'മലയാളം', 'Malayalam', '🇮🇳'],
  ['mn', 'Монгол', 'Mongolian', '🇲🇳'],
  ['mr', 'मराठी', 'Marathi', '🇮🇳'],
  ['ms', 'Bahasa Melayu', 'Malay', '🇲🇾'],
  ['mt', 'Malti', 'Maltese', '🇲🇹'],
  ['my', 'မြန်မာ', 'Burmese', '🇲🇲'],
  ['ne', 'नेपाली', 'Nepali', '🇳🇵'],
  ['nl', 'Nederlands', 'Dutch', '🇳🇱'],
  ['no', 'Norsk', 'Norwegian', '🇳🇴'],
  ['ny', 'Chichewa', 'Chichewa', '🇲🇼'],
  ['pa', 'ਪੰਜਾਬੀ', 'Punjabi', '🇮🇳'],
  ['pl', 'Polski', 'Polish', '🇵🇱'],
  ['ps', 'پښتو', 'Pashto', '🇦🇫'],
  ['pt', 'Português', 'Portuguese', '🇵🇹'],
  ['ro', 'Română', 'Romanian', '🇷🇴'],
  ['ru', 'Русский', 'Russian', '🇷🇺'],
  ['rw', 'Kinyarwanda', 'Kinyarwanda', '🇷🇼'],
  ['si', 'සිංහල', 'Sinhala', '🇱🇰'],
  ['sk', 'Slovenčina', 'Slovak', '🇸🇰'],
  ['sl', 'Slovenščina', 'Slovenian', '🇸🇮'],
  ['sm', 'Gagana Samoa', 'Samoan', '🇼🇸'],
  ['so', 'Soomaali', 'Somali', '🇸🇴'],
  ['sq', 'Shqip', 'Albanian', '🇦🇱'],
  ['sr', 'Српски', 'Serbian', '🇷🇸'],
  ['st', 'Sesotho', 'Sesotho', '🇱🇸'],
  ['sv', 'Svenska', 'Swedish', '🇸🇪'],
  ['sw', 'Kiswahili', 'Swahili', '🇹🇿'],
  ['ta', 'தமிழ்', 'Tamil', '🇮🇳'],
  ['te', 'తెలుగు', 'Telugu', '🇮🇳'],
  ['tg', 'Тоҷикӣ', 'Tajik', '🇹🇯'],
  ['th', 'ไทย', 'Thai', '🇹🇭'],
  ['ti', 'ትግርኛ', 'Tigrinya', '🇪🇷'],
  ['tk', 'Türkmen', 'Turkmen', '🇹🇲'],
  ['tl', 'Filipino', 'Filipino', '🇵🇭'],
  ['tr', 'Türkçe', 'Turkish', '🇹🇷'],
  ['uk', 'Українська', 'Ukrainian', '🇺🇦'],
  ['ur', 'اردو', 'Urdu', '🇵🇰'],
  ['uz', 'Oʻzbek', 'Uzbek', '🇺🇿'],
  ['vi', 'Tiếng Việt', 'Vietnamese', '🇻🇳'],
  ['xh', 'isiXhosa', 'Xhosa', '🇿🇦'],
  ['yi', 'ייִדיש', 'Yiddish', '🇮🇱'],
  ['zh-CN', '中文（简体）', 'Chinese (Simplified)', '🇨🇳'],
  ['zh-TW', '中文（繁體）', 'Chinese (Traditional)', '🇹🇼'],
  ['zu', 'isiZulu', 'Zulu', '🇿🇦'],
];

export const LANGUAGES = RAW.map(([code, name, english, flag]) => ({ code, name, english, flag }));

const byCode = new Map(LANGUAGES.map((l) => [l.code.toLowerCase(), l]));

// Code aliases returned by providers or typed by users.
const ALIASES = {
  zh: 'zh-CN',
  'zh-hans': 'zh-CN',
  'zh-hant': 'zh-TW',
  iw: 'he',
  nb: 'no',
  nn: 'no',
  fil: 'tl',
  jw: 'jv',
  'en-us': 'en',
  'en-gb': 'en',
  'pt-br': 'pt',
  'pt-pt': 'pt',
};

/** Converts a language code to the form used in LANGUAGES (otherwise lowercase). */
export function normalizeLangCode(code) {
  if (!code) return null;
  const lower = String(code).trim().toLowerCase();
  if (byCode.has(lower)) return byCode.get(lower).code;
  if (ALIASES[lower]) return ALIASES[lower];
  const base = lower.split('-')[0];
  if (byCode.has(base)) return byCode.get(base).code;
  return lower;
}

export function getLanguage(code) {
  const norm = normalizeLangCode(code);
  return norm ? byCode.get(norm.toLowerCase()) ?? null : null;
}

/** Base part of a code for comparing languages: 'zh-CN' -> 'zh', 'en-US' -> 'en'. */
export function baseLang(code) {
  return (normalizeLangCode(code) ?? '').split('-')[0];
}

export function isSameLanguage(a, b) {
  return Boolean(a && b) && baseLang(a) === baseLang(b);
}

/** Human-readable name, e.g. "🇷🇺 Русский". */
export function describeLanguage(code) {
  const lang = getLanguage(code);
  if (lang) return `${lang.flag} ${lang.name}`;
  return code ? String(code).toUpperCase() : 'unknown language';
}

export function formatChoice(lang) {
  return `${lang.name} (${lang.code})`;
}

/** Finds a language by code, native name, English name or "Deutsch (de)". */
export function resolveLanguage(input) {
  if (!input) return null;
  const q = String(input).trim().toLowerCase();
  const direct = getLanguage(q);
  if (direct && (byCode.has(q) || ALIASES[q])) return direct;
  const inParens = q.match(/\(([a-z-]+)\)\s*$/i);
  if (inParens && getLanguage(inParens[1])) return getLanguage(inParens[1]);
  return LANGUAGES.find((l) => l.name.toLowerCase() === q || l.english.toLowerCase() === q) ?? null;
}

// Popular languages come first for an empty query and for equal relevance.
const POPULAR = ['en', 'ru', 'es', 'de', 'fr', 'zh-CN', 'ja', 'pt', 'it', 'uk', 'hy', 'tr', 'ar', 'ko', 'pl'];
const popularity = (l) => {
  const i = POPULAR.indexOf(l.code);
  return i === -1 ? POPULAR.length : i;
};

function matchScore(l, q) {
  const code = l.code.toLowerCase();
  const names = [l.name.toLowerCase(), l.english.toLowerCase()];
  if (code === q || names.includes(q)) return 0;
  if (code.startsWith(q)) return 1;
  if (names.some((n) => n.startsWith(q))) return 2;
  if (names.some((n) => n.includes(q))) return 3;
  return -1;
}

/** Autocomplete search: exact match, code, name prefix, substring. */
export function searchLanguages(query, limit = 25) {
  const q = String(query ?? '').trim().toLowerCase();
  return LANGUAGES.map((l) => ({ l, score: q ? matchScore(l, q) : 0 }))
    .filter((x) => x.score >= 0)
    .sort((a, b) => a.score - b.score || popularity(a.l) - popularity(b.l))
    .slice(0, limit)
    .map((x) => x.l);
}

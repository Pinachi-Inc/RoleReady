// In-browser fallback for the posting's keywords, used when the server call is refused or fails.
import { makeTextMatcher, normalizeTerm } from '../../server/skillMatch.js';
import { BASIC_TERMS } from './basicTerms.js';

const STOP = new Set([
  'january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december',
  'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
  'i', 'us', 'usa', 'eeo', 'eoe', 'llc', 'inc', 'ltd', 'pto', '401k', 'asap', 'faq', 'fte', 'ok', 'tbd', 'etc', 'usd', 'ceo', 'cfo', 'vp',
  'al', 'ak', 'az', 'ar', 'ca', 'co', 'ct', 'de', 'fl', 'ga', 'hi', 'id', 'il', 'in', 'ia', 'ks', 'ky', 'la', 'me', 'md', 'ma', 'mi', 'mn', 'ms', 'mo',
  'mt', 'ne', 'nv', 'nh', 'nj', 'nm', 'ny', 'nc', 'nd', 'oh', 'ok', 'or', 'pa', 'ri', 'sc', 'sd', 'tn', 'tx', 'ut', 'vt', 'va', 'wa', 'wv', 'wi', 'wy', 'dc',
]);

const clean = (tok) => tok.replace(/^[^A-Za-z0-9+#]+/, '').replace(/[^A-Za-z0-9+#]+$/, '');

function candidateTokens(jd) {
  const out = [];
  const raw = jd.split(/\s+/);
  for (let i = 0; i < raw.length; i += 1) {
    const prev = raw[i - 1];
    const startsSentence = i === 0 || /[.!?:]$/.test(prev) || /\n/.test(jd.slice(Math.max(0, jd.indexOf(raw[i]) - 2), jd.indexOf(raw[i])));
    const tok = clean(raw[i]);
    if (tok.length < 2 || tok.length > 20) continue;
    if (STOP.has(tok.toLowerCase())) continue;
    const shaped = /[A-Z]/.test(tok.slice(1)) || /\d/.test(tok) || /[+#]/.test(tok) || /[A-Za-z]\.[A-Za-z]/.test(tok);
    if (!shaped) continue;
    if (startsSentence && !/[A-Z]/.test(tok.slice(1))) continue;
    out.push(tok);
  }
  return out;
}

const countIn = (hayNorm, term) => {
  const n = normalizeTerm(term);
  if (!n) return 0;
  return hayNorm.split(` ${n} `).length - 1;
};

export function basicKeywords(jd) {
  const text = String(jd || '');
  const inJd = makeTextMatcher(text);
  const hay = ` ${normalizeTerm(text)} `;
  const found = new Map();
  const add = (term) => {
    const key = normalizeTerm(term);
    if (key && !found.has(key)) found.set(key, term);
  };
  BASIC_TERMS.filter(inJd).forEach(add);
  candidateTokens(text).forEach(add);
  return [...found.values()]
    .map((term, order) => ({ term, order, count: countIn(hay, term) }))
    .filter((t) => t.count > 0)
    .sort((a, b) => b.count - a.count || a.order - b.order)
    .slice(0, 20)
    .map(({ term }) => ({ term, required: false }));
}

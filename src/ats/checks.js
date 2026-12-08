// The ATS checklist: pure functions, no browser APIs. runChecks() turns resume text (and optionally
// a posting's keywords) into a score and a list of checks.
import { makeTextMatcher, normalizeTerm } from '../../server/skillMatch.js';
import { CHECK_COPY } from './copy.js';

export const CATEGORIES = ['parse', 'sections', 'content', 'match'];

export const WEIGHTS = {
  without: { parse: 40, sections: 25, content: 35 },
  with: { match: 40, parse: 25, sections: 15, content: 20 },
};

// id, category, points, in table order (section 5.3).
export const CHECK_DEFS = [
  { id: 'text-layer', category: 'parse', pts: 4 },
  { id: 'columns', category: 'parse', pts: 2 },
  { id: 'tables-textboxes', category: 'parse', pts: 2 },
  { id: 'header-footer-contact', category: 'parse', pts: 2 },
  { id: 'special-chars', category: 'parse', pts: 1 },
  { id: 'dates', category: 'parse', pts: 2 },
  { id: 'email', category: 'sections', pts: 3 },
  { id: 'phone', category: 'sections', pts: 2 },
  { id: 'location', category: 'sections', pts: 1 },
  { id: 'linkedin', category: 'sections', pts: 0 },
  { id: 'heading-experience', category: 'sections', pts: 3 },
  { id: 'heading-education', category: 'sections', pts: 2 },
  { id: 'heading-skills', category: 'sections', pts: 2 },
  { id: 'summary', category: 'sections', pts: 0 },
  { id: 'length', category: 'content', pts: 2 },
  { id: 'numbers', category: 'content', pts: 3 },
  { id: 'weak-openers', category: 'content', pts: 2 },
  { id: 'pronouns', category: 'content', pts: 1 },
  { id: 'cliches', category: 'content', pts: 1 },
  { id: 'repetition', category: 'content', pts: 1 },
  { id: 'keywords', category: 'match', pts: 6 },
  { id: 'job-title', category: 'match', pts: 2 },
  { id: 'years', category: 'match', pts: 0 },
];
const DEF = Object.fromEntries(CHECK_DEFS.map((d) => [d.id, d]));

// Symbol and Wingdings bullets that Word writes as private-use characters.
const PUA_BULLETS = ['', '', '', '', ''];
const BULLET_GLYPHS = new Set(['•', '▪', '●', '◦', '‣', '∙', '·', '○', '■', '□', '➢', '►', '✓', '✔', '-', '–', '*', ...PUA_BULLETS]);

const HEADINGS = {
  experience: [/^(professional |work |relevant |employment |career )?(experience|history)$/, /^employment( history)?$/, /^work history$/, /^career history$/],
  education: [/^education( (and|&) (training|certifications?))?$/, /^academic background$/, /^qualifications$/],
  skills: [/^(technical |core |key |relevant )?(skills|competencies|expertise)( (and|&) (tools|technologies|certifications))?$/, /^technical proficiencies$/, /^tools( (and|&) technologies)?$/],
  summary: [/^(professional )?(summary|profile)$/, /^(career )?objective$/, /^about( me)?$/],
};

const MON = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?';
const D = `(?:${MON}\\s+\\d{4}|\\d{1,2}/\\d{4}|(?:19|20)\\d{2})`;
const RANGE = new RegExp(`${D}\\s*(?:-|–|—|to)\\s*(?:${D}|present|current|now|today)`, 'gi');

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE = /\+?\d[\d\s().-]{7,}\d/g;
const LINKEDIN = /linkedin\.com\/in\//i;
const LOCATION = /\b[A-Z][a-zA-Z.'-]+(?: [A-Z][a-zA-Z.'-]+)*,\s*(?:[A-Z]{2}|[A-Z][a-z]+)\b/;
const REMOTE = /\bremote\b/i;

const CLICHES = ['hard-working', 'hardworking', 'team player', 'results-driven', 'results-oriented', 'detail-oriented', 'go-getter', 'self-starter', 'synergy', 'think outside the box', 'dynamic', 'passionate', 'motivated', 'proven track record', 'fast learner', 'works well under pressure'];
const WEAK = ['responsible for', 'duties included', 'duties:', 'worked on', 'helped', 'assisted with', 'tasked with', 'in charge of', 'involved in'];
const PRONOUN_I = /\bI\b/;
const PRONOUN_OTHERS = /\b(?:me|my|we|our)\b/i;

const hasPronoun = (s) => PRONOUN_I.test(s) || PRONOUN_OTHERS.test(s);

const words = (s) => (s.match(/\S+/g) || []).length;
const nonSpace = (s) => (s.match(/\S/g) || []).length;

// Splits text into trimmed lines, repairs spaced-out headings and marks bullet lines.
function parseLines(text) {
  return String(text || '').split(/\r?\n/).map((raw) => {
    let line = raw.replace(/[ \t ]+/g, ' ').trim();
    if (/^([A-Za-z] ){3,}[A-Za-z]$/.test(line)) line = line.replace(/ /g, '');
    const first = line[0];
    const bullet = Boolean(first) && BULLET_GLYPHS.has(first);
    const body = bullet ? line.slice(1).trim() : line;
    return { line, body, bullet };
  });
}

function headingKind(line) {
  const t = line.replace(/:$/, '').trim().toLowerCase();
  if (!t || words(t) > 5) return null;
  for (const [kind, res] of Object.entries(HEADINGS)) if (res.some((re) => re.test(t))) return kind;
  return null;
}

function phoneIn(text) {
  for (const m of text.match(PHONE) || []) {
    const digits = m.replace(/\D/g, '').length;
    if (digits < 9 || digits > 15) continue;
    if (/^\s*(?:(?:19|20)\d{2}[\s–-]+)+(?:19|20)\d{2}\s*$/.test(m)) continue;
    return true;
  }
  return false;
}

const isSpecial = (ch) => {
  if (ch === '�') return true;
  const code = ch.codePointAt(0);
  if (code >= 0xe000 && code <= 0xf8ff) return !PUA_BULLETS.includes(ch);
  return /\p{Extended_Pictographic}/u.test(ch);
};

const clip = (s, n = 90) => (s.length > n ? `${s.slice(0, n)}...` : s);

export const bandOf = (score) => (score >= 80 ? 'Strong' : score >= 60 ? 'Needs work' : 'At risk');

export function runChecks({ text, kind, pages = null, meta = {}, jd = '', jdResult = null }) {
  const body = String(text || '');
  const chars = nonSpace(body);
  const wordCount = words(body);
  const out = [];
  const push = (id, status, data = {}, examples = []) => out.push({ id, category: DEF[id].category, status, data, examples });

  // 5.1 readability gate
  if (chars < 100) {
    push('text-layer', 'fail', { chars, words: wordCount });
    return { readable: false, score: null, band: null, categories: [], checks: out.map(finish), keywords: null };
  }
  push('text-layer', chars >= 400 ? 'pass' : 'warn', { chars, words: wordCount });

  const lines = parseLines(body);
  const headings = new Set();
  lines.forEach((l) => { const k = headingKind(l.line); if (k) headings.add(k); });

  // bullets
  let bullets = lines.filter((l) => l.bullet && l.body).map((l) => l.body);
  if (bullets.length < 3) {
    const alt = [];
    let inExp = false;
    for (const l of lines) {
      const k = headingKind(l.line);
      if (k) { inExp = k === 'experience'; continue; }
      if (inExp && words(l.body) >= 6 && words(l.body) <= 45) alt.push(l.body);
    }
    if (alt.length > bullets.length) bullets = alt;
  }

  // parse
  const docx = kind === 'docx' ? meta : null;
  if (kind === 'pdf') {
    const share = meta?.columns?.splitShare ?? 0;
    const split = meta?.columns?.splitLines ?? 0;
    push('columns', share >= 0.3 && split >= 8 ? 'warn' : 'pass', { pct: Math.round(share * 100) });
  } else push('columns', 'skip');

  if (docx) {
    const heavy = docx.textBoxes > 0 || docx.tableChars > 0.15 * Math.max(chars, 1);
    push('tables-textboxes', heavy ? 'warn' : 'pass', { tables: docx.tables, boxes: docx.textBoxes });
    const hf = String(docx.headerFooterText || '');
    const contactOnlyThere = (EMAIL.test(hf) || phoneIn(hf)) && !EMAIL.test(body) && !phoneIn(body);
    push('header-footer-contact', contactOnlyThere ? 'fail' : 'pass');
  } else {
    push('tables-textboxes', 'skip');
    push('header-footer-contact', 'skip');
  }

  const specials = [...body].filter(isSpecial);
  const distinct = [...new Set(specials)].slice(0, 5).map((c) => `U+${c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`);
  push('special-chars', specials.length <= 2 ? 'pass' : specials.length <= 9 ? 'warn' : 'fail', { n: specials.length }, specials.length > 2 ? distinct : []);

  const ranges = (body.match(RANGE) || []).length;
  push('dates', ranges >= 2 ? 'pass' : ranges === 1 ? 'warn' : 'fail', { n: ranges });

  // sections and contact
  push('email', EMAIL.test(body) ? 'pass' : 'fail');
  push('phone', phoneIn(body) ? 'pass' : 'warn');
  const top = body.slice(0, 600);
  push('location', LOCATION.test(top) || REMOTE.test(top) ? 'pass' : 'warn');
  push('linkedin', LINKEDIN.test(body) ? 'pass' : 'tip');
  push('heading-experience', headings.has('experience') ? 'pass' : 'fail');
  push('heading-education', headings.has('education') ? 'pass' : 'warn');
  push('heading-skills', headings.has('skills') ? 'pass' : 'warn');
  push('summary', headings.has('summary') ? 'pass' : 'tip');

  // content
  let lenStatus = wordCount >= 350 && wordCount <= 900 ? 'pass' : (wordCount >= 200 && wordCount < 350) || (wordCount > 900 && wordCount <= 1300) ? 'warn' : 'fail';
  if (lenStatus === 'pass' && pages && pages > 2) lenStatus = 'warn';
  push('length', lenStatus, { words: wordCount, pages });

  const withNum = bullets.filter((b) => /\d/.test(b)).length;
  if (bullets.length < 3) push('numbers', 'warn', { q: withNum, total: bullets.length });
  else {
    const share = withNum / bullets.length;
    push('numbers', share >= 0.4 ? 'pass' : share >= 0.2 ? 'warn' : 'fail', { q: withNum, total: bullets.length });
  }

  const weak = bullets.filter((b) => WEAK.some((w) => b.toLowerCase().startsWith(w)));
  push('weak-openers', weak.length === 0 ? 'pass' : weak.length <= 2 ? 'warn' : 'fail', { n: weak.length }, weak.slice(0, 3).map((b) => clip(b)));

  const pron = bullets.filter(hasPronoun);
  push('pronouns', pron.length === 0 ? 'pass' : pron.length <= 2 ? 'warn' : 'fail', { n: pron.length }, pron.slice(0, 3).map((b) => clip(b)));

  const lower = body.toLowerCase();
  const found = CLICHES.filter((c) => new RegExp(`\\b${c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(lower));
  push('cliches', found.length <= 1 ? 'pass' : found.length <= 3 ? 'warn' : 'fail', { list: found }, found.length > 1 ? found : []);

  const firstWords = new Map();
  for (const b of bullets) {
    const w = (b.match(/[A-Za-z']+/) || [''])[0].toLowerCase();
    if (w) firstWords.set(w, (firstWords.get(w) || 0) + 1);
  }
  const [topWord, topCount] = [...firstWords.entries()].sort((a, b) => b[1] - a[1])[0] || ['', 0];
  push('repetition', topCount >= 4 ? 'warn' : 'pass', { n: topCount, word: topWord }, topCount >= 4 ? [`${topWord} (${topCount})`] : []);

  // match
  let keywords = null;
  let keywordCredit = null;
  if (jdResult) {
    const inResume = makeTextMatcher(body);
    const seen = new Set();
    const list = (jdResult.keywords || []).filter((k) => {
      const n = normalizeTerm(k.term);
      if (!n || seen.has(n)) return false;
      seen.add(n);
      return true;
    });
    const matched = list.filter((k) => inResume(k.term));
    const missing = list.filter((k) => !inResume(k.term));
    keywords = { matched, missing, total: list.length, source: jdResult.source || 'model' };
    const wt = (k) => (k.required ? 2 : 1);
    const totalW = list.reduce((n, k) => n + wt(k), 0);
    if (!list.length) push('keywords', 'skip');
    else {
      const cov = matched.reduce((n, k) => n + wt(k), 0) / totalW;
      keywordCredit = cov;
      push('keywords', cov >= 0.75 ? 'pass' : cov >= 0.5 ? 'warn' : 'fail', {
        matched: matched.length, total: list.length,
        reqMatched: matched.filter((k) => k.required).length, req: list.filter((k) => k.required).length,
      });
    }
    const title = String(jdResult.jobTitle || '').trim();
    if (!title) push('job-title', 'skip');
    else push('job-title', inResume(title) ? 'pass' : 'warn', { title });

    let maxYears = 0;
    for (const m of String(jd || '').matchAll(/(\d{1,2})\+?\s*(?:-\s*\d{1,2}\s*)?(?:years|yrs)/gi)) maxYears = Math.max(maxYears, Number(m[1]));
    if (maxYears >= 1 && maxYears <= 20) push('years', 'tip', { n: maxYears });
    else push('years', 'skip');
  }

  const checks = out.map(finish);

  // score
  const credit = (c) => {
    if (c.id === 'keywords' && keywordCredit !== null) return keywordCredit;
    return c.status === 'pass' ? 1 : c.status === 'warn' ? 0.5 : 0;
  };
  const tally = (id) => {
    const counted = checks.filter((c) => c.category === id && c.status !== 'skip' && c.status !== 'tip' && DEF[c.id].pts > 0);
    const total = counted.reduce((n, c) => n + DEF[c.id].pts, 0);
    const got = counted.reduce((n, c) => n + credit(c) * DEF[c.id].pts, 0);
    return { total, ratio: total ? got / total : 0 };
  };
  // A category with nothing to count is dropped, not given free points. If the posting yielded
  // no keywords, the score falls back to the weights used without a posting.
  const matchCounted = jdResult ? tally('match').total > 0 : false;
  const weights = matchCounted ? WEIGHTS.with : WEIGHTS.without;
  const kept = Object.keys(weights).filter((id) => tally(id).total > 0);
  const keptWeight = kept.reduce((n, id) => n + weights[id], 0);
  const categories = kept.map((id) => ({
    id, weight: weights[id], score: Math.round(tally(id).ratio * weights[id] * 10) / 10,
  }));
  const score = keptWeight ? Math.round((100 * kept.reduce((n, id) => n + tally(id).ratio * weights[id], 0)) / keptWeight) : 0;
  return { readable: true, score, band: bandOf(score), categories, checks, keywords };
}

function finish(c) {
  const data = c.data || {};
  const detail = c.status === 'skip' ? '' : CHECK_COPY[c.id].detail(c.status, data);
  return { id: c.id, category: c.category, status: c.status, detail, data, examples: c.examples || [] };
}

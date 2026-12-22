// Content checks for the SEO guide pages. Fails (exit 1) on thin, duplicate or ungrounded pages.
import { fileURLToPath } from 'node:url';
import {
  loadData, contentText, wordCount, stripMarks, shingles, jaccard, roleTitle, orderedRoles, HUB_TITLE,
} from './lib.mjs';

const BANNED = [
  "in today's competitive job market", 'stand out from the crowd', 'game-changer', 'game changer', 'unlock',
  'dive into', 'delve', 'look no further', 'in the ever-evolving', "it's important to note", 'elevate your',
  'tailored to perfection', 'a testament to', 'navigate the', 'landscape',
];

const BLOCKLIST = [
  'google', 'alphabet', 'amazon', 'apple', 'microsoft', 'meta', 'facebook', 'netflix', 'stripe', 'airbnb', 'uber',
  'tesla', 'walmart', 'target', 'costco', 'kroger', 'home depot', "lowe's", 'starbucks', 'mcdonald', 'kaiser',
  'mayo clinic', 'cleveland clinic', 'hca', 'cvs', 'walgreens', 'unitedhealth', 'jpmorgan', 'chase',
  'bank of america', 'wells fargo', 'citi', 'goldman', 'morgan stanley', 'deloitte', 'pwc', 'ernst', 'kpmg',
  'accenture', 'ibm', 'oracle', 'salesforce', 'adobe', 'intel', 'nvidia', 'fedex', 'ups', 'dhl', 'marriott',
  'hilton', 'hyatt', 'disney', 'comcast', 'verizon', 'at&t', 't-mobile',
];

const isStr = (v) => typeof v === 'string' && v.trim().length > 0;
const isArr = (v, min, max) => Array.isArray(v) && v.length >= min && v.length <= max;
const allStr = (a) => Array.isArray(a) && a.every(isStr);
const validDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !Number.isNaN(Date.parse(s));
export const bannedHits = (text) => {
  const t = text.toLowerCase();
  const hits = BANNED.filter((b) => t.includes(b));
  if (text.includes('—')) hits.push('em dash');
  return hits;
};

// Returns an array of problem strings for one role object. ctx = { families }.
export const validateRole = (r, ctx = { families: [] }) => {
  const e = [];
  const w = (m) => e.push(`${r.slug || r.file || '?'}: ${m}`);
  for (const k of ['slug', 'role', 'roleLower', 'article', 'family', 'updated', 'metaDescription']) {
    if (!isStr(r[k])) w(`missing ${k}`);
  }
  if (isStr(r.slug) && !/^[a-z0-9-]+$/.test(r.slug)) w('bad slug');
  if (r.file && r.slug && r.file !== `${r.slug}.json`) w(`slug does not match filename ${r.file}`);
  if (!ctx.families.some((f) => f.key === r.family)) w(`unknown family ${r.family}`);
  if (!['a', 'an'].includes(r.article)) w('article must be a or an');
  if (!validDate(r.updated)) w('updated is not a valid date');
  if (isStr(r.metaDescription) && (r.metaDescription.length < 120 || r.metaDescription.length > 160)) {
    w(`metaDescription length ${r.metaDescription.length} not in 120-160`);
  }
  if (!isArr(r.intro, 2, 2) || !allStr(r.intro)) w('intro must be 2 paragraphs');
  const p = r.posting || {};
  for (const k of ['title', 'company', 'location', 'summary']) if (!isStr(p[k])) w(`posting.${k} missing`);
  if (!isArr(p.responsibilities, 4, 6) || !allStr(p.responsibilities)) w('posting.responsibilities needs 4-6');
  if (!isArr(p.requirements, 4, 6) || !allStr(p.requirements)) w('posting.requirements needs 4-6');
  if (!isArr(r.signals, 5, 7) || !r.signals.every((s) => isStr(s.phrase) && isStr(s.means) && isStr(s.prove))) {
    w('signals needs 5-7 items with phrase/means/prove');
  }
  const c = r.candidate || {};
  if (!isStr(c.name) || !isStr(c.background)) w('candidate name/background missing');
  if (!isArr(c.facts, 5, 7) || !allStr(c.facts)) w('candidate.facts needs 5-7');
  const b = r.before || {};
  if (!isStr(b.summary)) w('before.summary missing');
  if (!isArr(b.bullets, 4, 4) || !allStr(b.bullets)) w('before.bullets needs exactly 4');
  if (!isArr(b.skills, 8, 12) || !allStr(b.skills)) w('before.skills needs 8-12');
  const a = r.after || {};
  if (!isStr(a.summary)) w('after.summary missing');
  if (!isArr(a.bullets, 4, 4) || !a.bullets.every((x) => isStr(x.text) && isStr(x.why))) w('after.bullets needs exactly 4 with text/why');
  if (!Array.isArray(a.skills) || !allStr(a.skills) || a.skills.length < 8 || a.skills.length > 15) w('after.skills needs 8-15');
  if (!isArr(r.tips, 5, 5) || !r.tips.every((x) => isStr(x.title) && isStr(x.body))) w('tips needs exactly 5');
  if (!isArr(r.mistakes, 3, 3) || !r.mistakes.every((x) => isStr(x.title) && isStr(x.body))) w('mistakes needs exactly 3');
  const kw = r.keywords && typeof r.keywords === 'object' && !Array.isArray(r.keywords) ? Object.values(r.keywords) : [];
  const kwTotal = kw.reduce((n, g) => n + (Array.isArray(g) ? g.length : 0), 0);
  if (kw.length < 2 || kw.length > 4 || !kw.every(allStr) || kwTotal < 12 || kwTotal > 24) w('keywords needs 2-4 groups, 12-24 terms');
  if (!isArr(r.faq, 3, 3) || !r.faq.every((x) => isStr(x.q) && isStr(x.a))) w('faq needs exactly 3');
  if (e.length) return e; // structure is broken: later checks would just throw

  const words = wordCount(contentText(r));
  if (words < 1100) w(`only ${words} words (min 1100)`);

  const posting = [p.title, p.summary, ...p.responsibilities, ...p.requirements].join(' ').toLowerCase();
  const terms = (s) => [...s.matchAll(/\[\[(.+?)\]\]/g)].map((m) => m[1]);
  if (terms(a.summary).length < 2) w('after.summary needs at least 2 [[keywords]]');
  a.bullets.forEach((x, i) => {
    if (terms(x.text).length < 1) w(`after.bullets[${i}] has no [[keyword]]`);
  });
  for (const t of [...terms(a.summary), ...a.bullets.flatMap((x) => terms(x.text))]) {
    if (!posting.includes(t.toLowerCase())) w(`marked term "${t}" is not in the posting`);
  }
  // Padding that exists only to get a posting term marked (e.g. "a tool similar to [[WebPT]]").
  const PADDING = /(similar to|comparable to|equivalent to|range of|as a way to)\s+\[\[/i;
  [['after.summary', a.summary], ...a.bullets.map((x, i) => [`after.bullets[${i}]`, x.text])].forEach(([where, t]) => {
    if (PADDING.test(t)) w(`${where} pads a clause just to mark a posting term; put tool comparisons in "why" instead`);
  });
  const text = contentText(r);
  const hits = bannedHits(text);
  if (hits.length) w(`banned phrase(s): ${hits.join(', ')}`);
  if (BLOCKLIST.some((x) => p.company.toLowerCase().includes(x))) w(`company "${p.company}" looks like a real employer`);
  return e;
};

const BLOCK_KEYS = new Set(['p', 'ul', 'ol', 'table', 'prompt']);
const APP_PATHS = new Set(['/privacy', '/signup']);

// The standalone tool and guide pages in seo/pages.json.
export const validatePages = ({ pages = [], roles = [] }) => {
  const e = [];
  const built = new Set([
    'ats-resume-checker', 'tailor-resume', ...pages.map((p) => p.slug), ...roles.map((r) => `tailor-resume/${r.slug}`),
  ]);
  const sets = [];
  for (const p of pages) {
    const w = (m) => e.push(`${p.slug}: ${m}`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug || '')) w('bad slug');
    if (!isStr(p.title) || p.title.length > 65) w('title must be 1-65 chars');
    if (!isStr(p.metaDescription) || p.metaDescription.length < 120 || p.metaDescription.length > 160) w('metaDescription must be 120-160 chars');
    if (!validDate(p.updated)) w('bad updated');
    if (!Array.isArray(p.sections) || !Array.isArray(p.faq) || !Array.isArray(p.related) || !Array.isArray(p.sources)) {
      w('needs sections[], faq[], related[], sources[]');
      continue;
    }
    if (p.faq.length < 4) w('needs at least 4 FAQ items');
    for (const s of p.sections) {
      for (const b of s.blocks || []) {
        const keys = Object.keys(b);
        if (keys.length !== 1 || !BLOCK_KEYS.has(keys[0])) w(`bad block in "${s.h2}": ${keys.join(', ')}`);
      }
    }
    const words = wordCount(contentText({ lead: p.lead, sections: p.sections, faq: p.faq }));
    if (words < 650) w(`only ${words} words (min 650)`);
    const text = contentText(p);
    const hits = bannedHits(text);
    if (hits.length) w(`banned phrase(s): ${hits.join(', ')}`);
    for (const [, href] of text.matchAll(/\]\((\/[^)\s]*)\)/g)) {
      const path = href.split(/[?#]/)[0];
      if (!APP_PATHS.has(path) && !built.has(path.slice(1))) w(`link to unknown page ${href}`);
    }
    for (const slug of p.related) if (!built.has(slug)) w(`unknown related page ${slug}`);
    sets.push({ slug: p.slug, set: shingles(text) });
  }
  for (let i = 0; i < sets.length; i++) for (let j = i + 1; j < sets.length; j++) {
    const s = jaccard(sets[i].set, sets[j].set);
    if (s > 0.12) e.push(`${sets[i].slug} and ${sets[j].slug} are too similar (Jaccard ${s.toFixed(3)} > 0.12)`);
  }
  return e;
};

export const validateAll = (data) => {
  const { families, hub, roles } = data;
  const e = [];
  const ctx = { families };
  if (!Array.isArray(families) || families.length !== 10) e.push('families.json needs 10 families');
  for (const f of families) {
    if (!isStr(f.key) || !isStr(f.name) || !isStr(f.blurb) || !Array.isArray(f.roles)) e.push(`family ${f.key}: needs key, name, blurb, roles[]`);
    else {
      const n = wordCount(f.blurb);
      if (n < 15 || n > 30) e.push(`family ${f.key}: blurb has ${n} words (15-30)`);
    }
  }
  const slugs = new Set();
  for (const r of roles) {
    if (slugs.has(r.slug)) e.push(`duplicate slug ${r.slug}`);
    slugs.add(r.slug);
    e.push(...validateRole(r, ctx));
    if (!families.some((f) => (f.roles || []).includes(r.slug))) e.push(`${r.slug}: not listed in any family's roles`);
  }
  // hub
  if (!isStr(hub.metaDescription) || hub.metaDescription.length < 120 || hub.metaDescription.length > 160) e.push('hub: metaDescription must be 120-160 chars');
  if (!validDate(hub.updated)) e.push('hub: bad updated');
  if (!Array.isArray(hub.intro) || hub.intro.length !== 2 || !allStr(hub.intro)) e.push('hub: intro must be 2 paragraphs');
  if (!Array.isArray(hub.steps) || hub.steps.length !== 5 || !hub.steps.every((s) => isStr(s.title) && isStr(s.body))) e.push('hub: needs exactly 5 steps');
  if (!isStr(hub.about)) e.push('hub: about missing');
  if (!e.some((m) => m.startsWith('hub:'))) {
    const hw = wordCount(contentText(hub));
    if (hw < 500) e.push(`hub: only ${hw} words (min 500)`);
    const hh = bannedHits(contentText(hub));
    if (hh.length) e.push(`hub: banned phrase(s): ${hh.join(', ')}`);
  }
  // uniqueness
  const dup = (label, vals) => {
    const seen = new Map();
    for (const [slug, v] of vals) {
      const k = String(v).toLowerCase();
      if (seen.has(k)) e.push(`duplicate ${label} "${v}" in ${seen.get(k)} and ${slug}`);
      else seen.set(k, slug);
    }
  };
  const ok = roles.filter((r) => isStr(r.slug));
  dup('company', ok.map((r) => [r.slug, r.posting?.company]));
  dup('candidate name', ok.map((r) => [r.slug, r.candidate?.name]));
  dup('title', [...ok.map((r) => [r.slug, roleTitle(r)]), ['hub', HUB_TITLE], ...(data.pages || []).map((p) => [p.slug, p.title])]);
  e.push(...validatePages(data));
  // similarity
  const sh = ok.filter((r) => !validateRole(r, ctx).length).map((r) => ({
    slug: r.slug, set: shingles(contentText(r), [r.role, r.roleLower]),
  }));
  const pairs = [];
  for (let i = 0; i < sh.length; i++) for (let j = i + 1; j < sh.length; j++) {
    pairs.push([jaccard(sh[i].set, sh[j].set), sh[i].slug, sh[j].slug]);
  }
  pairs.sort((x, y) => y[0] - x[0]);
  const top = pairs.slice(0, 3).map(([s, a, b]) => `${a} / ${b}: ${s.toFixed(3)}`);
  for (const [s, a, b] of pairs) if (s > 0.12) e.push(`${a} and ${b} are too similar (Jaccard ${s.toFixed(3)} > 0.12)`);
  return { errors: e, top };
};

export const runValidate = (data = loadData()) => {
  const { errors, top } = validateAll(data);
  if (top.length) console.log(`SEO similarity, top pairs: ${top.join(' | ')}`);
  return errors;
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const errors = runValidate();
  if (errors.length) {
    console.error(`SEO validation failed (${errors.length}):\n- ${errors.join('\n- ')}`);
    process.exit(1);
  }
  console.log('SEO validation passed');
}

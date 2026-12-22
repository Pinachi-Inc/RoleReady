// Shared helpers for the SEO guide pages (build, validate, tests).
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const SITE = 'https://roleberry.app';

export const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// Escapes, then allows [label](/path) and [label](https://...) links.
export const inline = (s) =>
  esc(s).replace(
    /\[([^\]]+)\]\((\/[^)\s]*|https:\/\/[^)\s]+)\)/g,
    '<a href="$2" class="font-semibold text-berry underline">$1</a>',
  );

// Escapes, then turns [[x]] into the highlighted keyword mark used on the landing page.
export const mark = (s) =>
  esc(s).replace(
    /\[\[(.+?)\]\]/g,
    '<mark class="rounded bg-leaf-soft px-0.5 font-semibold text-leaf-text">$1</mark>',
  );

export const stripMarks = (s) => String(s).replace(/\[\[|\]\]/g, '');

export const wordCount = (s) => (stripMarks(s).match(/\S+/g) || []).length;

const SKIP_KEYS = new Set(['slug', 'family', 'article', 'updated']);

// Every visible string in a role/hub object, joined by newlines.
export const collectText = (obj, out = []) => {
  if (typeof obj === 'string') out.push(obj);
  else if (Array.isArray(obj)) obj.forEach((x) => collectText(x, out));
  else if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) if (!SKIP_KEYS.has(k)) collectText(v, out);
  }
  return out;
};

export const contentText = (obj) => collectText(obj).join('\n');

const norm = (s) =>
  stripMarks(s)
    .toLowerCase()
    .replace(/[^a-z0-9\s']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const shingles = (text, roleWords = [], n = 5) => {
  let t = norm(text);
  for (const rw of roleWords.filter(Boolean).sort((a, b) => b.length - a.length)) {
    t = t.split(norm(rw)).join('ROLE');
  }
  const w = t.split(' ');
  const set = new Set();
  for (let i = 0; i + n <= w.length; i++) set.add(w.slice(i, i + n).join(' '));
  return set;
};

export const jaccard = (a, b) => {
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  const union = a.size + b.size - inter;
  return union ? inter / union : 0;
};

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));

export const loadData = (root = ROOT) => {
  const families = readJson(join(root, 'seo', 'families.json'));
  const hub = readJson(join(root, 'seo', 'hub.json'));
  const dir = join(root, 'seo', 'roles');
  const files = readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
  const roles = files.map((f) => ({ file: f, ...readJson(join(dir, f)) }));
  const pages = readJson(join(root, 'seo', 'pages.json'));
  return { families, hub, roles, files, pages };
};

// Role order inside a family follows the plan's list; the file's `order` is its index in the
// family's `roles` array (families.json), so display order is stable.
export const orderedRoles = ({ families, roles }) => {
  const out = [];
  for (const fam of families) {
    for (const slug of fam.roles) {
      const r = roles.find((x) => x.slug === slug);
      if (r) out.push(r);
    }
  }
  return out;
};

export const titleCase = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export const roleTitle = (r) => {
  let t = `${r.role} Resume Example Tailored to a Job Description`;
  if (t.length > 65) t = `${r.role} Resume Example, Before and After`;
  if (t.length + 12 <= 70) t += ' | Roleberry';
  return t;
};
export const roleH1 = (r) => `${titleCase(r.roleLower)} resume example, tailored to a job description`;
// Last time the role page template itself changed. Sitemap lastmod is the later of this and the role's own date.
export const TEMPLATE_UPDATED = '2026-12-22';
export const laterDate = (a, b) => (a > b ? a : b);

export const HUB_TITLE = 'How to Tailor Your Resume to a Job Description | Roleberry';

export const ctaUrl = (content) =>
  `/signup?utm_source=seo&utm_medium=organic&utm_campaign=tailor-resume&utm_content=${content}`;

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
export const prettyDate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
};

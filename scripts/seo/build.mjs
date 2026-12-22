// Writes the static SEO pages and the sitemap into the Vite output folder (after `vite build`).
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, SITE, loadData, orderedRoles, contentText, TEMPLATE_UPDATED, laterDate } from './lib.mjs';
import { validateAll, bannedHits } from './validate.mjs';
import { rolePage, hubPage, atsPage, toolPage } from './templates.mjs';
import { allCopyText, PAGE_COPY } from '../../src/ats/copy.js';

export const build = ({ out = join(ROOT, 'dist'), root = ROOT } = {}) => {
  const data = loadData(root);
  const { errors } = validateAll(data);
  if (errors.length) throw new Error(`SEO validation failed:\n- ${errors.join('\n- ')}`);

  const indexHtml = readFileSync(join(out, 'index.html'), 'utf8');
  const m = indexHtml.match(/<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/);
  if (!m) throw new Error(`SEO build: no stylesheet link found in ${join(out, 'index.html')}`);
  const stylesheet = m[0];

  const roles = orderedRoles(data);
  const ctx = { families: data.families, roles, stylesheet, pages: data.pages };

  const write = (rel, html) => {
    const dir = join(out, rel);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), html);
  };
  write('tailor-resume', hubPage(data.hub, ctx));
  for (const r of roles) write(join('tailor-resume', r.slug), rolePage(r, ctx));

  // The ATS checker page: static HTML plus the React island built by Vite (found via its manifest).
  const manifestPath = join(out, '.vite', 'manifest.json');
  const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {};
  const entry = manifest['src/ats/main.jsx'];
  if (!entry) throw new Error('SEO build: ATS entry missing from Vite manifest');
  const preload = [];
  const walk = (keys) => {
    for (const key of keys || []) {
      const chunk = manifest[key];
      if (!chunk || preload.includes(chunk.file)) continue;
      preload.push(chunk.file);
      walk(chunk.imports);
    }
  };
  walk(entry.imports);
  const copyHits = bannedHits(allCopyText());
  if (copyHits.length) throw new Error(`SEO build: ATS copy has banned phrases: ${copyHits.join(', ')}`);
  const ats = { file: entry.file, css: entry.css || [], preload };
  write('ats-resume-checker', atsPage({ ...ctx, ats }));
  for (const page of data.pages) {
    const hits = bannedHits(contentText(page));
    if (hits.length) throw new Error(`SEO build: ${page.slug} has banned phrases: ${hits.join(', ')}`);
    write(page.slug, toolPage(page, { ...ctx, ats }));
  }
  rmSync(join(out, '.vite'), { recursive: true, force: true });

  const urls = ['/', '/signup', '/privacy', '/terms', '/refunds'].map((p) => `  <url><loc>${SITE}${p}</loc></url>`);
  urls.splice(1, 0, `  <url><loc>${SITE}/ats-resume-checker</loc><lastmod>${PAGE_COPY.updated}</lastmod></url>`);
  urls.splice(2, 0, ...data.pages.map((p) => `  <url><loc>${SITE}/${p.slug}</loc><lastmod>${p.updated}</lastmod></url>`));
  urls.push(`  <url><loc>${SITE}/tailor-resume</loc><lastmod>${laterDate(data.hub.updated, TEMPLATE_UPDATED)}</lastmod></url>`);
  for (const r of roles) urls.push(`  <url><loc>${SITE}/tailor-resume/${r.slug}</loc><lastmod>${laterDate(r.updated, TEMPLATE_UPDATED)}</lastmod></url>`);
  writeFileSync(
    join(out, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
  );
  console.log(`SEO: wrote ${roles.length} role pages + hub + ATS checker + ${data.pages.length} tool pages, sitemap with ${urls.length} URLs`);
  return { roles, urls };
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf('--out');
  build(i > -1 ? { out: process.argv[i + 1] } : {});
}

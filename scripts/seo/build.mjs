// Writes the static SEO pages and the sitemap into the Vite output folder (after `vite build`).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, SITE, loadData, orderedRoles } from './lib.mjs';
import { validateAll } from './validate.mjs';
import { rolePage, hubPage } from './templates.mjs';

export const build = ({ out = join(ROOT, 'dist'), root = ROOT } = {}) => {
  const data = loadData(root);
  const { errors } = validateAll(data);
  if (errors.length) throw new Error(`SEO validation failed:\n- ${errors.join('\n- ')}`);

  const indexHtml = readFileSync(join(out, 'index.html'), 'utf8');
  const m = indexHtml.match(/<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/);
  if (!m) throw new Error(`SEO build: no stylesheet link found in ${join(out, 'index.html')}`);
  const stylesheet = m[0];

  const roles = orderedRoles(data);
  const ctx = { families: data.families, roles, stylesheet };

  const write = (rel, html) => {
    const dir = join(out, rel);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), html);
  };
  write('tailor-resume', hubPage(data.hub, ctx));
  for (const r of roles) write(join('tailor-resume', r.slug), rolePage(r, ctx));

  const urls = ['/', '/signup', '/privacy', '/terms', '/refunds'].map((p) => `  <url><loc>${SITE}${p}</loc></url>`);
  urls.push(`  <url><loc>${SITE}/tailor-resume</loc><lastmod>${data.hub.updated}</lastmod></url>`);
  for (const r of roles) urls.push(`  <url><loc>${SITE}/tailor-resume/${r.slug}</loc><lastmod>${r.updated}</lastmod></url>`);
  writeFileSync(
    join(out, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
  );
  console.log(`SEO: wrote ${roles.length} role pages + hub, sitemap with ${urls.length} URLs`);
  return { roles, urls };
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf('--out');
  build(i > -1 ? { out: process.argv[i + 1] } : {});
}

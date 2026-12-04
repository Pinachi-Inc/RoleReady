// SEO guide pages: validator + static build, no network.
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from '../seo/build.mjs';
import { loadData } from '../seo/lib.mjs';
import { validateAll, validateRole } from '../seo/validate.mjs';

const data = loadData();
const { errors } = validateAll(data);
assert.deepEqual(errors, [], `validator reports problems:\n${errors.join('\n')}`);

const out = mkdtempSync(join(tmpdir(), 'seo-'));
writeFileSync(join(out, 'index.html'), '<html><head><link rel="stylesheet" crossorigin href="/assets/index-test.css"></head><body><div id="root"></div></body></html>');
build({ out });

const hub = readFileSync(join(out, 'tailor-resume', 'index.html'), 'utf8');
for (const r of data.roles) {
  const f = join(out, 'tailor-resume', r.slug, 'index.html');
  assert.ok(existsSync(f), `${r.slug}: page missing`);
  const html = readFileSync(f, 'utf8');
  assert.equal((html.match(/<h1[ >]/g) || []).length, 1, `${r.slug}: needs exactly one h1`);
  assert.ok(html.includes(`How to tailor ${r.article} ${r.roleLower} resume to a job description`), `${r.slug}: h1 text`);
  assert.ok(html.includes(`rel="canonical" href="https://roleberry.app/tailor-resume/${r.slug}"`), `${r.slug}: canonical`);
  assert.ok(html.includes('href="/assets/index-test.css"'), `${r.slug}: stylesheet`);
  assert.ok(html.includes(`utm_content=${r.slug}`), `${r.slug}: CTA utm`);
  assert.ok(html.includes('application/ld+json'), `${r.slug}: JSON-LD`);
  assert.ok(!html.includes('id="root"'), `${r.slug}: must not be the SPA shell`);
  assert.ok(!html.includes('[['), `${r.slug}: unrendered [[ markup`);
  assert.ok(hub.includes(`href="/tailor-resume/${r.slug}"`), `hub links ${r.slug}`);
}
const map = readFileSync(join(out, 'sitemap.xml'), 'utf8');
for (const r of data.roles) assert.ok(map.includes(`https://roleberry.app/tailor-resume/${r.slug}</loc>`), `sitemap has ${r.slug}`);
assert.ok(map.includes('https://roleberry.app/privacy</loc>'));
assert.ok(hub.includes('utm_content=hub'));

// The validator must catch a bad page: one banned phrase and only 3 bullets.
const bad = structuredClone(data.roles[0]);
bad.intro[0] += ' Look no further than this guide.';
bad.after.bullets = bad.after.bullets.slice(0, 3);
const errs = validateRole(bad, { families: data.families });
assert.ok(errs.length > 0, 'bad fixture should fail validation');
console.log('seo.test.mjs ok');

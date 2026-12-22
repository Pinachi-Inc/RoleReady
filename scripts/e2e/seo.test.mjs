// SEO guide pages: validator + static build, no network.
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from '../seo/build.mjs';
import { loadData, roleH1, esc } from '../seo/lib.mjs';
import { validateAll, validateRole } from '../seo/validate.mjs';

const data = loadData();
const { errors } = validateAll(data);
assert.deepEqual(errors, [], `validator reports problems:\n${errors.join('\n')}`);

const out = mkdtempSync(join(tmpdir(), 'seo-'));
writeFileSync(join(out, 'index.html'), '<html><head><link rel="stylesheet" crossorigin href="/assets/index-test.css"></head><body><div id="root"></div></body></html>');
const MANIFEST = {
  'src/ats/main.jsx': { file: 'assets/ats-test.js', css: ['assets/ats-test.css'], imports: ['_shared.js'], isEntry: true },
  '_shared.js': { file: 'assets/shared-test.js' },
};
mkdirSync(join(out, '.vite'));
writeFileSync(join(out, '.vite', 'manifest.json'), JSON.stringify(MANIFEST));
build({ out });

const hub = readFileSync(join(out, 'tailor-resume', 'index.html'), 'utf8');
for (const r of data.roles) {
  const f = join(out, 'tailor-resume', r.slug, 'index.html');
  assert.ok(existsSync(f), `${r.slug}: page missing`);
  const html = readFileSync(f, 'utf8');
  assert.equal((html.match(/<h1[ >]/g) || []).length, 1, `${r.slug}: needs exactly one h1`);
  assert.ok(html.includes(esc(roleH1(r))), `${r.slug}: h1 text`);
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

// The ATS checker page.
{
  const ats = readFileSync(join(out, 'ats-resume-checker', 'index.html'), 'utf8');
  assert.equal((ats.match(/<h1[ >]/g) || []).length, 1, 'ats: exactly one h1');
  assert.ok(ats.includes('rel="canonical" href="https://roleberry.app/ats-resume-checker"'));
  assert.ok(ats.includes('id="ats-tool"'));
  assert.ok(ats.includes('src="/assets/ats-test.js"'));
  assert.ok(ats.includes('rel="modulepreload" href="/assets/shared-test.js"'));
  assert.ok(ats.includes('href="/assets/ats-test.css"'));
  assert.ok(ats.includes('"WebApplication"'));
  assert.ok(ats.includes('utm_campaign=ats-checker'));
  assert.ok(!ats.includes('id="root"'));
  const visible = ats.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ');
  const words = (visible.match(/\S+/g) || []).length;
  assert.ok(words >= 1000, `ats page has ${words} visible words, needs 1,000`);
  assert.ok(ats.includes('How to match your resume to a job description'));
  const teller = readFileSync(join(out, 'tailor-resume', 'bank-teller', 'index.html'), 'utf8');
  assert.ok(teller.includes('<title>Bank Teller Resume Example'), 'role title');
  assert.ok(teller.includes('Sample bank teller job description'));
  assert.ok(teller.includes('Bank Teller resume skills, before and after'));
  assert.ok(!existsSync(join(out, '.vite')), '.vite manifest folder must be removed');
  assert.equal((map.match(/<loc>/g) || []).length, 57, 'sitemap has 57 URLs');
  assert.ok(map.includes('https://roleberry.app/ats-resume-checker</loc>'));
  const role = readFileSync(join(out, 'tailor-resume', data.roles[0].slug, 'index.html'), 'utf8');
  assert.ok(role.includes('href="/ats-resume-checker"'), 'role page links to the checker');

  const bare = mkdtempSync(join(tmpdir(), 'seo-nomanifest-'));
  writeFileSync(join(bare, 'index.html'), '<html><head><link rel="stylesheet" crossorigin href="/assets/index-test.css"></head><body></body></html>');
  mkdirSync(join(bare, '.vite'));
  writeFileSync(join(bare, '.vite', 'manifest.json'), '{}');
  assert.throws(() => build({ out: bare }), /ATS entry missing/);
}

// The validator must catch a bad page: one banned phrase and only 3 bullets.
const bad = structuredClone(data.roles[0]);
bad.intro[0] += ' Look no further than this guide.';
bad.after.bullets = bad.after.bullets.slice(0, 3);
const errs = validateRole(bad, { families: data.families });
assert.ok(errs.length > 0, 'bad fixture should fail validation');
console.log('seo.test.mjs ok');

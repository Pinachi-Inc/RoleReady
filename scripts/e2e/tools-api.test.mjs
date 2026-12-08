// End-to-end checks for /api/tools (ATS checker keywords and counts), against the real handler with
// the in-memory Firestore and stubbed model (see loader.mjs and fake-axios.mjs).
//
//   node --import ./scripts/e2e/register.mjs scripts/e2e/tools-api.test.mjs

import assert from 'node:assert/strict';

process.env.FIREBASE_PROJECT_ID = 'roleberry-e2e';
process.env.FIREBASE_SERVICE_ACCOUNT = JSON.stringify({ project_id: 'roleberry-e2e' });
process.env.OPENAI_API_KEY = 'test';
delete process.env.ATS_DAILY_MODEL_CAP;

const { handleTools } = await import('../../server/core/toolsHandler.js');
const fs = globalThis.__E2E_FS;

let ipCounter = 0;
const freshIp = () => `198.51.100.${(ipCounter += 1)}`;
const ORIGIN = 'https://roleberry.app';

async function call({ method = 'POST', action = 'keywords', body = {}, origin = ORIGIN, ip = freshIp() } = {}) {
  const req = { method, query: { action }, headers: { 'x-forwarded-for': ip, ...(origin ? { origin } : {}) }, body, socket: {} };
  const res = {
    statusCode: 200, body: undefined, ended: false,
    status(c) { this.statusCode = c; return this; },
    json(p) { this.body = p; return this; },
    end() { this.ended = true; return this; },
    setHeader() {},
  };
  await handleTools(req, res);
  return res;
}

const posting = (extra = '') => `Registered Nurse, Telemetry Unit. Riverside Medical Center is hiring a Registered Nurse for our telemetry unit. Current BLS certification is required. Experience with Epic charting is preferred. You will care for patients, document care and teach families. ${extra}`.trim();
const kw = (jd, o = {}) => call({ body: { jobDescription: jd }, ...o });
const today = () => new Date().toISOString().slice(0, 10);

const out = console.log.bind(console);
console.log = console.warn = console.error = () => {};
let passed = 0;
const failures = [];
async function check(name, fn) {
  try { await fn(); passed += 1; out(`  ok   ${name}`); } catch (err) {
    failures.push(name);
    out(`  FAIL ${name}\n       ${String(err.message).split('\n').join('\n       ')}`);
  }
}

out('/api/tools');

await check('method and action are validated', async () => {
  assert.equal((await call({ method: 'GET' })).statusCode, 405);
  const r = await call({ action: 'nope' });
  assert.equal(r.statusCode, 400);
  assert.equal(r.body.code, 'action');
});

await check('origin check', async () => {
  assert.equal((await kw(posting(), { origin: null })).statusCode, 403);
  assert.equal((await kw(posting(), { origin: 'https://evil.example' })).statusCode, 403);
  assert.equal((await kw(posting(), { origin: 'https://roleberry.app.evil.example' })).statusCode, 403);
  assert.equal((await kw(posting('origin ok 1'), { origin: 'http://localhost:5173' })).statusCode, 200);
  assert.equal((await kw(posting('origin ok 2'), { origin: 'https://roleready-git-x.vercel.app' })).statusCode, 200);
});

await check('posting length limits', async () => {
  const short = await kw('x'.repeat(150));
  assert.equal(short.statusCode, 400);
  assert.equal(short.body.code, 'too_short');
  const long = await kw('x'.repeat(12001));
  assert.equal(long.statusCode, 413);
  assert.equal(long.body.code, 'too_long');
});

await check('model output is filtered to terms in the posting, then cached', async () => {
  const before = globalThis.__E2E_ATS_CALLS || 0;
  const jd = posting('first success');
  const r = await kw(jd);
  assert.equal(r.statusCode, 200, JSON.stringify(r.body));
  assert.equal(r.body.source, 'model');
  assert.deepEqual(r.body.keywords.map((k) => k.term), ['BLS', 'Epic']);
  assert.equal(r.body.keywords[0].required, true);
  assert.equal(r.body.keywords[1].required, false);
  assert.equal(r.body.jobTitle, 'Registered Nurse');
  assert.equal(globalThis.__E2E_ATS_CALLS, before + 1);

  const again = await kw(`  ${jd.toUpperCase().replace(/ /g, '\n ')}  `);
  assert.equal(again.statusCode, 200);
  assert.equal(again.body.source, 'cache');
  assert.equal(globalThis.__E2E_ATS_CALLS, before + 1, 'cache hit makes no model call');
  assert.deepEqual(again.body.keywords.map((k) => k.term), ['BLS', 'Epic']);
});

await check('job title not in the posting is dropped', async () => {
  globalThis.__E2E_ATS_REPLY = '{"jobTitle":"Chief Wizard","keywords":[{"term":"BLS","required":true}]}';
  const r = await kw(posting('title drop'));
  delete globalThis.__E2E_ATS_REPLY;
  assert.equal(r.statusCode, 200);
  assert.equal(r.body.jobTitle, '');
});

await check('model failure and garbage reply give 502 and cache nothing', async () => {
  const jdA = posting('fail a');
  globalThis.__E2E_MODEL_FAIL = { code: 'ECONNABORTED' };
  let r = await kw(jdA);
  delete globalThis.__E2E_MODEL_FAIL;
  assert.equal(r.statusCode, 502);
  assert.equal(r.body.code, 'model_error');

  const jdB = posting('fail b');
  globalThis.__E2E_ATS_REPLY = 'not json';
  r = await kw(jdB);
  assert.equal(r.statusCode, 502);
  delete globalThis.__E2E_ATS_REPLY;

  const retry = await kw(jdA);
  assert.equal(retry.statusCode, 200);
  assert.equal(retry.body.source, 'model', 'failed call was not cached');
});

await check('11th request from one IP in 10 minutes is rate limited', async () => {
  const ip = '203.0.113.9';
  const jd = posting('rate limit');
  for (let i = 0; i < 10; i += 1) assert.equal((await kw(jd, { ip })).statusCode, 200, `request ${i + 1}`);
  const r = await kw(jd, { ip });
  assert.equal(r.statusCode, 429);
  assert.equal(r.body.code, 'rate_limited');
});

await check('global daily model cap gives busy', async () => {
  fs.delete(`toolLimits/kw_global_model`);
  process.env.ATS_DAILY_MODEL_CAP = '2';
  assert.equal((await kw(posting('cap 1'))).statusCode, 200);
  assert.equal((await kw(posting('cap 2'))).statusCode, 200);
  const r = await kw(posting('cap 3'));
  delete process.env.ATS_DAILY_MODEL_CAP;
  assert.equal(r.statusCode, 429);
  assert.equal(r.body.code, 'busy');
});

await check('count increments toolStats, accepts a string body, ignores bad JSON', async () => {
  const path = `toolStats/${today()}`;
  const before = Number(fs.get(path)?.atsChecks || 0);
  let r = await call({ action: 'count', body: { withJd: true, basic: false, band: 'Strong' } });
  assert.equal(r.statusCode, 204);
  r = await call({ action: 'count', body: JSON.stringify({ withJd: false, basic: true, band: 'At risk' }) });
  assert.equal(r.statusCode, 204);
  r = await call({ action: 'count', body: '{not json' });
  assert.equal(r.statusCode, 204);
  const doc = fs.get(path);
  assert.equal(doc.atsChecks, before + 2);
  assert.equal(doc.atsStrong, 1);
  assert.equal(doc.atsAtRisk, 1);
  assert.equal(doc.atsBasic, 1);
  assert.equal(doc.atsWithJd, 1);
});

await check('the posting text is in no stored document', async () => {
  const needle = 'Riverside Medical Center';
  for (const [path, value] of fs) assert.ok(!JSON.stringify(value).includes(needle), `${path} holds posting text`);
});

out(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) process.exit(1);

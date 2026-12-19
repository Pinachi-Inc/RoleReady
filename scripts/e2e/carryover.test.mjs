// The ATS checker's hand-off to the app (src/carryover.js): what is kept in localStorage, for how
// long, and that reading it deletes it. A fake localStorage stands in for the browser.
import assert from 'node:assert/strict';
import {
  CARRYOVER_KEY, CARRYOVER_TTL_MS, saveCarryover, takeCarryover, purgeExpiredCarryover,
} from '../../src/carryover.js';

const fakeStorage = () => {
  const map = new Map();
  return {
    map,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
  };
};
let store;
const fresh = () => {
  store = fakeStorage();
  globalThis.window = { localStorage: store };
};

const now = Date.parse('2026-12-19T12:00:00Z');
const HOUR = 60 * 60 * 1000;
const RESUME = 'Jane Doe\nSenior Data Analyst\nSQL, Python, Tableau\nAcme Corp, 2020 to Present: built the weekly revenue dashboard.';
const POSTING = 'We are hiring a Data Analyst. Requirements: SQL, Python, Looker.';

let passed = 0;
const test = (name, fn) => {
  fresh();
  fn();
  passed += 1;
  console.log(`  ok  ${name}`);
};

test('a check keeps the posting and resume, and the app reads them once', () => {
  const kept = saveCarryover({ posting: `  ${POSTING}  `, resume: { text: RESUME, name: 'jane.pdf' } }, now);
  assert.deepEqual(kept, { posting: POSTING, resume: { text: RESUME, name: 'jane.pdf' } });
  const stored = JSON.parse(store.getItem(CARRYOVER_KEY));
  assert.equal(stored.v, 1);
  assert.equal(stored.savedAt, now);
  const data = takeCarryover(now + HOUR);
  assert.deepEqual(data, { posting: POSTING, resume: { text: RESUME, name: 'jane.pdf' } });
  assert.equal(store.getItem(CARRYOVER_KEY), null, 'reading deletes it');
  assert.equal(takeCarryover(now + HOUR), null, 'a second read finds nothing');
});

test('nothing stored reads as null', () => {
  assert.equal(takeCarryover(now), null);
});

test('posting only, or resume only', () => {
  assert.deepEqual(saveCarryover({ posting: POSTING, resume: null }, now), { posting: POSTING, resume: null });
  assert.deepEqual(takeCarryover(now), { posting: POSTING, resume: null });
  assert.deepEqual(saveCarryover({ posting: '', resume: { text: RESUME, name: 'Pasted text' } }, now), { posting: '', resume: { text: RESUME, name: 'Pasted text' } });
  assert.deepEqual(takeCarryover(now), { posting: '', resume: { text: RESUME, name: 'Pasted text' } });
});

test('a resume under 50 characters is not carried', () => {
  assert.deepEqual(saveCarryover({ posting: POSTING, resume: { text: 'too short', name: 'a.pdf' } }, now), { posting: POSTING, resume: null });
});

test('a check with nothing to carry clears the last one', () => {
  saveCarryover({ posting: POSTING, resume: null }, now);
  assert.equal(saveCarryover({ posting: '   ', resume: null }, now + 1000), null);
  assert.equal(store.getItem(CARRYOVER_KEY), null);
});

test('the newest check replaces the last one', () => {
  saveCarryover({ posting: 'First posting about accounting roles.', resume: null }, now);
  saveCarryover({ posting: POSTING, resume: null }, now + 1000);
  assert.equal(takeCarryover(now + 2000).posting, POSTING);
});

test('long text is capped', () => {
  const kept = saveCarryover({ posting: 'p'.repeat(13000), resume: { text: 'r'.repeat(70000), name: 'n'.repeat(300) } }, now);
  assert.equal(kept.posting.length, 12000);
  assert.equal(kept.resume.text.length, 60000);
  assert.equal(kept.resume.name.length, 200);
});

test('older than 24 hours is ignored on read and deleted', () => {
  saveCarryover({ posting: POSTING, resume: null }, now);
  assert.equal(takeCarryover(now + CARRYOVER_TTL_MS + 1), null);
  assert.equal(store.getItem(CARRYOVER_KEY), null);
});

test('exactly 24 hours old still reads', () => {
  saveCarryover({ posting: POSTING, resume: null }, now);
  assert.equal(takeCarryover(now + CARRYOVER_TTL_MS).posting, POSTING);
});

test('purge removes an expired hand-off and keeps a fresh one', () => {
  saveCarryover({ posting: POSTING, resume: null }, now);
  purgeExpiredCarryover(now + HOUR);
  assert.notEqual(store.getItem(CARRYOVER_KEY), null, 'fresh one kept');
  purgeExpiredCarryover(now + 25 * HOUR);
  assert.equal(store.getItem(CARRYOVER_KEY), null, 'expired one removed');
});

test('a savedAt far in the future is treated as invalid', () => {
  saveCarryover({ posting: POSTING, resume: null }, now + 10 * 60 * 1000);
  assert.equal(takeCarryover(now), null);
});

test('malformed or other-version data is dropped', () => {
  store.setItem(CARRYOVER_KEY, '{not json');
  assert.equal(takeCarryover(now), null);
  assert.equal(store.getItem(CARRYOVER_KEY), null);
  store.setItem(CARRYOVER_KEY, JSON.stringify({ v: 2, savedAt: now, posting: POSTING }));
  purgeExpiredCarryover(now);
  assert.equal(store.getItem(CARRYOVER_KEY), null);
  store.setItem(CARRYOVER_KEY, JSON.stringify({ v: 1, savedAt: now, posting: 42, resume: { text: 7 } }));
  assert.equal(takeCarryover(now), null);
});

test('blocked or full storage never throws', () => {
  globalThis.window = { get localStorage() { throw new Error('SecurityError'); } };
  assert.equal(saveCarryover({ posting: POSTING, resume: null }, now), null);
  assert.equal(takeCarryover(now), null);
  purgeExpiredCarryover(now);
  const full = fakeStorage();
  full.setItem(CARRYOVER_KEY, JSON.stringify({ v: 1, savedAt: now, posting: 'older check posting', resume: null }));
  full.setItem = () => { throw new Error('QuotaExceededError'); };
  globalThis.window = { localStorage: full };
  assert.equal(saveCarryover({ posting: POSTING, resume: null }, now), null);
  assert.equal(full.getItem(CARRYOVER_KEY), null, 'the older check is not left behind');
});

test('no window at all (server side) is a no-op', () => {
  delete globalThis.window;
  assert.equal(saveCarryover({ posting: POSTING }, now), null);
  assert.equal(takeCarryover(now), null);
  purgeExpiredCarryover(now);
});

console.log(`carryover: ${passed} passed`);

// The free ATS checker's hand-off to the app. After each check, /ats-resume-checker keeps the
// job posting and the resume text in this browser's localStorage, never on our servers. Once the
// person is signed in and verified, the app reads it once, which deletes it, fills in the posting
// and offers the resume as their profile. Anything older than 24 hours is ignored, and removed on
// the next visit to either page. A different device simply has nothing to read.

export const CARRYOVER_KEY = 'rb_checker_carryover';
export const CARRYOVER_TTL_MS = 24 * 60 * 60 * 1000;
const VERSION = 1;
const MAX_POSTING = 12000; // the checker's own limit (MAX_JD in src/ats/AtsChecker.jsx)
const MAX_RESUME = 60000; // the checker's extraction limit (MAX_CHARS in src/ats/extract.js)
const MIN_RESUME = 50; // the profile import refuses less (server/core/pdfHandler.js)
const MAX_NAME = 200;
const CLOCK_SKEW_MS = 5 * 60 * 1000;

const storage = () => {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
};

const str = (value) => (typeof value === 'string' ? value.trim() : '');

const cleanResume = (resume) => {
  const text = str(resume?.text).slice(0, MAX_RESUME);
  if (text.length < MIN_RESUME) return null;
  return { text, name: str(resume?.name).slice(0, MAX_NAME) };
};

// { posting, resume } from a stored string, or null when it is missing, malformed, from another
// version, or outside its 24 hours.
const parse = (raw, now) => {
  if (!raw) return null;
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!data || data.v !== VERSION || typeof data.savedAt !== 'number') return null;
  const age = now - data.savedAt;
  if (age > CARRYOVER_TTL_MS || age < -CLOCK_SKEW_MS) return null;
  const posting = str(data.posting).slice(0, MAX_POSTING);
  const resume = cleanResume(data.resume);
  if (!posting && !resume) return null;
  return { posting, resume };
};

// The checker calls this after every check. The newest check replaces the last one, and a check
// with nothing worth carrying clears it. Returns what was kept ({ posting, resume }), or null.
export const saveCarryover = ({ posting, resume } = {}, now = Date.now()) => {
  const store = storage();
  if (!store) return null;
  const kept = { posting: str(posting).slice(0, MAX_POSTING), resume: cleanResume(resume) };
  try {
    if (!kept.posting && !kept.resume) {
      store.removeItem(CARRYOVER_KEY);
      return null;
    }
    store.setItem(CARRYOVER_KEY, JSON.stringify({ v: VERSION, savedAt: now, ...kept }));
    return kept;
  } catch {
    // Full or blocked storage. The hand-off is a convenience, so go on without it, and make sure
    // an older check is not carried in place of this one.
    try {
      store.removeItem(CARRYOVER_KEY);
    } catch {
      /* ignore */
    }
    return null;
  }
};

// The app calls this once it may use the data. It always deletes what was stored, valid or not,
// and returns { posting, resume } or null. posting is '' when there was none; resume is null or
// { text, name }.
export const takeCarryover = (now = Date.now()) => {
  const store = storage();
  if (!store) return null;
  try {
    const raw = store.getItem(CARRYOVER_KEY);
    if (raw == null) return null;
    store.removeItem(CARRYOVER_KEY);
    return parse(raw, now);
  } catch {
    return null;
  }
};

// Runs on every load of the app and of the checker, so an unused hand-off is gone on the first
// visit after its 24 hours.
export const purgeExpiredCarryover = (now = Date.now()) => {
  const store = storage();
  if (!store) return;
  try {
    const raw = store.getItem(CARRYOVER_KEY);
    if (raw != null && !parse(raw, now)) store.removeItem(CARRYOVER_KEY);
  } catch {
    /* ignore */
  }
};

import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Lightbulb, Lock, Upload, FileText, Loader2 } from 'lucide-react';
import { runChecks } from './checks.js';
import { readResumeFile, textResume } from './extract.js';
import { basicKeywords } from './basicKeywords.js';
import { CHECK_COPY, CATEGORY_COPY } from './copy.js';
import { saveCarryover } from '../carryover.js';

const MAX_JD = 12000;
const MIN_JD_FOR_SERVER = 200;

const ctaUrl = (content) =>
  `/signup?utm_source=seo&utm_medium=organic&utm_campaign=ats-checker&utm_content=${content}`;

const BAND_COLOR = { Strong: 'text-leaf-text', 'Needs work': 'text-warn-text', 'At risk': 'text-danger-text' };
const BAR_COLOR = { Strong: 'bg-leaf', 'Needs work': 'bg-warn-line', 'At risk': 'bg-danger-text' };

const wordsIn = (s) => (String(s).match(/\S+/g) || []).length;

// Says what src/carryover.js kept in this browser for the app.
const carriedLine = ({ posting, resume }) => {
  if (posting && resume) return 'This browser keeps your resume and this posting for 24 hours, so they\'re ready when you sign up.';
  if (resume) return 'This browser keeps your resume for 24 hours, so it\'s ready when you sign up.';
  return 'This browser keeps this posting for 24 hours, so it\'s ready when you sign up.';
};

// Asks the server for the posting's keywords; falls back to the in-browser extractor.
async function getKeywords(jd) {
  const basic = (reason) => ({ jdResult: { jobTitle: '', keywords: basicKeywords(jd), source: 'basic' }, reason });
  if (jd.length < MIN_JD_FOR_SERVER) return basic('short');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    const res = await fetch('/api/tools?action=keywords', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobDescription: jd }),
      signal: controller.signal,
    });
    if (!res.ok) {
      let code = '';
      try { code = (await res.json()).code || ''; } catch { /* ignore */ }
      return basic(code || `http_${res.status}`);
    }
    const data = await res.json();
    return { jdResult: { jobTitle: data.jobTitle || '', keywords: data.keywords || [], source: data.source || 'model' }, reason: '' };
  } catch {
    return basic('network');
  } finally {
    clearTimeout(timer);
  }
}

const StatusIcon = ({ status }) => {
  if (status === 'fail') return <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger-text" aria-label="Problem" />;
  if (status === 'warn') return <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warn-text" aria-label="Warning" />;
  if (status === 'tip') return <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-ink-muted" aria-label="Tip" />;
  return <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-leaf" aria-label="Passed" />;
};

function Issue({ check }) {
  const copy = CHECK_COPY[check.id];
  const showFix = check.status === 'fail' || check.status === 'warn';
  return (
    <li className="flex gap-3 rounded-xl border border-line bg-white p-4">
      <StatusIcon status={check.status} />
      <div className="min-w-0">
        <p className="font-semibold">{copy.title}</p>
        <p className="mt-0.5 text-sm text-ink-muted">{check.detail}</p>
        {check.examples.slice(0, 3).map((ex) => (
          <p key={ex} className="mt-1 break-words text-sm italic text-ink-faint">&ldquo;{ex}&rdquo;</p>
        ))}
        {showFix && (
          <p className="mt-2 text-sm"><span className="font-semibold">How to fix:</span> {copy.fix}</p>
        )}
      </div>
    </li>
  );
}

export default function AtsChecker() {
  const [step, setStep] = useState('input'); // input | checking | result
  const [resume, setResume] = useState(null); // { text, kind, pages, meta, name }
  const [pasteMode, setPasteMode] = useState(false);
  const [pasted, setPasted] = useState('');
  const [jd, setJd] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [phase, setPhase] = useState('');
  const [result, setResult] = useState(null);
  const [notes, setNotes] = useState({ truncated: false, reason: '', withJd: false, carried: null });
  const fileRef = useRef(null);
  const jdRef = useRef(null);
  const [focusJd, setFocusJd] = useState(false);

  useEffect(() => {
    if (focusJd && step === 'input' && jdRef.current) {
      jdRef.current.focus();
      setFocusJd(false);
    }
  }, [focusJd, step]);

  const activeResume = pasteMode ? (pasted.trim() ? { ...textResume(pasted), name: 'Pasted text' } : null) : resume;

  async function onFile(file) {
    if (!file) return;
    setError('');
    setBusy(true);
    try {
      const r = await readResumeFile(file);
      setResume({ ...r, name: file.name });
    } catch (err) {
      setResume(null);
      setError(err?.message || 'We couldn\'t read that file.');
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function check() {
    if (!activeResume) return;
    const posting = jd.trim();
    const truncated = posting.length > MAX_JD;
    const jdText = truncated ? posting.slice(0, MAX_JD) : posting;
    setStep('checking');
    setPhase('Reading your resume...');
    setError('');
    let jdResult = null;
    let reason = '';
    if (jdText) {
      setPhase('Finding the posting\'s keywords...');
      ({ jdResult, reason } = await getKeywords(jdText));
    }
    const r = runChecks({
      text: activeResume.text, kind: activeResume.kind, pages: activeResume.pages, meta: activeResume.meta, jd: jdText, jdResult,
    });
    // Kept in this browser only, so the app can fill it in after sign-up (src/carryover.js).
    const kept = saveCarryover({
      posting: jdText,
      resume: r.readable ? { text: activeResume.text, name: activeResume.name } : null,
    });
    setResult(r);
    setNotes({
      truncated, reason, withJd: Boolean(jdResult),
      carried: kept ? { posting: Boolean(kept.posting), resume: Boolean(kept.resume) } : null,
    });
    setStep('result');
    if (r.readable) {
      try {
        navigator.sendBeacon?.('/api/tools?action=count', JSON.stringify({ withJd: Boolean(jdResult), basic: jdResult?.source === 'basic', band: r.band }));
      } catch { /* ignore */ }
    }
  }

  const reset = ({ focus = false } = {}) => {
    setResume(null);
    setPasted('');
    setPasteMode(false);
    setResult(null);
    setError('');
    setStep('input');
    if (focus) setFocusJd(true);
  };

  const card = 'rounded-2xl border border-line bg-white p-5 sm:p-6';

  if (step === 'checking') {
    return (
      <div className={`${card} flex min-h-[420px] flex-col items-center justify-center gap-3 text-center`} role="status">
        <Loader2 className="h-8 w-8 animate-spin text-berry" />
        <p className="font-semibold">{phase}</p>
      </div>
    );
  }

  if (step === 'result' && result) {
    return <Result result={result} notes={notes} onAnother={() => reset()} onAddJd={() => reset({ focus: true })} onPaste={() => { reset(); setPasteMode(true); }} />;
  }

  return (
    <div className={card}>
      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-semibold" htmlFor="ats-resume">Your resume</label>
          {pasteMode ? (
            <>
              <textarea
                id="ats-resume" rows={9} value={pasted} onChange={(e) => setPasted(e.target.value)}
                placeholder="Paste the text of your resume here."
                className="w-full rounded-xl border border-line bg-white p-3 text-sm outline-none focus:border-berry"
              />
              <button type="button" className="mt-2 text-sm font-semibold text-berry underline" onClick={() => { setPasteMode(false); setPasted(''); }}>
                Upload a file instead
              </button>
            </>
          ) : resume ? (
            <div className="rounded-xl border border-line bg-paper p-4">
              <p className="flex items-center gap-2 font-semibold"><FileText className="h-5 w-5 text-berry" /><span className="min-w-0 break-all">{resume.name}</span></p>
              <p className="mt-1 text-sm text-ink-muted">{wordsIn(resume.text).toLocaleString('en-US')} words read</p>
              <button type="button" className="mt-2 text-sm font-semibold text-berry underline" onClick={() => { setResume(null); setError(''); }}>Remove</button>
            </div>
          ) : (
            <>
              <div
                role="button" tabIndex={0}
                onClick={() => fileRef.current?.click()}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileRef.current?.click(); } }}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => { e.preventDefault(); setDragging(false); onFile(e.dataTransfer.files?.[0]); }}
                className={`flex min-h-[190px] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-4 text-center ${dragging ? 'border-berry bg-berry-soft' : 'border-line bg-blush hover:border-berry'}`}
              >
                {busy ? <Loader2 className="h-7 w-7 animate-spin text-berry" /> : <Upload className="h-7 w-7 text-berry" />}
                <p className="font-semibold">{busy ? 'Reading file...' : 'Upload PDF or DOCX'}</p>
                <p className="text-sm text-ink-muted">or plain text, up to 10 MB</p>
              </div>
              <input id="ats-resume" ref={fileRef} type="file" accept=".pdf,.docx,.txt" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
              <button type="button" className="mt-2 text-sm font-semibold text-berry underline" onClick={() => { setPasteMode(true); setError(''); }}>
                Paste text instead
              </button>
            </>
          )}
          {error && <p className="mt-2 rounded-lg bg-danger-bg p-3 text-sm text-danger-text" role="alert">{error}</p>}
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold" htmlFor="ats-jd">Job description (optional, recommended)</label>
          <textarea
            id="ats-jd" ref={jdRef} rows={8} value={jd} onChange={(e) => setJd(e.target.value)}
            placeholder="Paste the full job posting to see which of its keywords your resume is missing."
            className="w-full rounded-xl border border-line bg-white p-3 text-sm outline-none focus:border-berry"
          />
          <p className="mt-1 text-xs text-ink-faint">{jd.length.toLocaleString('en-US')} / 12,000 characters</p>
          {jd.length > MAX_JD && <p className="text-xs text-warn-text">We'll use the first 12,000 characters.</p>}
        </div>
      </div>

      <button
        type="button" onClick={check} disabled={!activeResume || busy}
        className="mt-5 w-full rounded-lg bg-berry px-5 py-3 font-semibold text-white hover:bg-berry-dark disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
      >
        Check my resume
      </button>
      <p className="mt-3 flex items-start gap-2 text-sm text-ink-muted">
        <Lock className="mt-0.5 h-4 w-4 shrink-0" />
        <span>Your resume is checked in your browser and never uploaded. Only the job description is sent to our server, to pick out its keywords.</span>
      </p>
    </div>
  );
}

function Result({ result, notes, onAnother, onAddJd, onPaste }) {
  const card = 'rounded-2xl border border-line bg-white p-5 sm:p-6';

  if (!result.readable) {
    const c = CHECK_COPY['text-layer'];
    const check = result.checks[0];
    return (
      <div aria-live="polite" className="space-y-4">
        <div className="rounded-2xl border border-danger-line bg-danger-bg p-5 sm:p-6">
          <p className="flex items-center gap-2 text-lg font-bold text-danger-text"><XCircle className="h-5 w-5" />{c.title}</p>
          <p className="mt-2 text-sm">{check.detail}</p>
          <p className="mt-2 text-sm text-ink-muted">{c.why}</p>
          <p className="mt-2 text-sm"><span className="font-semibold">How to fix:</span> {c.fix}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" onClick={onPaste} className="rounded-lg bg-berry px-4 py-2.5 font-semibold text-white hover:bg-berry-dark">Paste text instead</button>
            <button type="button" onClick={onAnother} className="rounded-lg border border-line bg-white px-4 py-2.5 font-semibold hover:border-berry">Try another file</button>
          </div>
        </div>
      </div>
    );
  }

  const shown = result.checks.filter((c) => c.status !== 'skip');
  const fails = shown.filter((c) => c.status === 'fail');
  const warns = shown.filter((c) => c.status === 'warn');
  const tips = shown.filter((c) => c.status === 'tip');
  const passed = shown.filter((c) => c.status === 'pass');
  const kw = result.keywords;
  const withJd = notes.withJd;

  return (
    <div aria-live="polite" className="space-y-5">
      <section className={card}>
        <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
          <p className="text-5xl font-extrabold leading-none" aria-label={`Score ${result.score} out of 100`}>{result.score}</p>
          <p className="pb-1 text-lg text-ink-muted">/ 100</p>
          <p className={`pb-1 text-lg font-bold ${BAND_COLOR[result.band]}`}>{result.band}</p>
        </div>
        <p className="mt-2 text-sm text-ink-muted">
          {fails.length} {fails.length === 1 ? 'problem' : 'problems'} and {warns.length} {warns.length === 1 ? 'warning' : 'warnings'} found.
        </p>
        <div className="mt-4 space-y-3">
          {result.categories.map((c) => (
            <div key={c.id}>
              <div className="flex justify-between text-sm"><span className="font-semibold">{CATEGORY_COPY[c.id].label}</span><span>{Math.round(c.score)} / {c.weight}</span></div>
              <div className="mt-1 h-2 rounded-full bg-paper"><div className={`h-2 rounded-full ${BAR_COLOR[result.band]}`} style={{ width: `${Math.min(100, (c.score / c.weight) * 100)}%` }} /></div>
            </div>
          ))}
        </div>
      </section>

      {kw && (
        <section className={card}>
          <h3 className="text-lg font-bold">Keywords from the posting</h3>
          <p className="mt-1 text-sm text-ink-muted">
            {kw.total === 0
              ? 'We couldn\'t find hard-skill keywords in this posting, so the score covers format and content only.'
              : `Your resume has ${kw.matched.length} of ${kw.total}.`}
          </p>
          {kw.matched.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {kw.matched.map((k) => (
                <li key={`m-${k.term}`} className="rounded-full bg-leaf-soft px-3 py-1 text-sm text-leaf-text">{k.term}{k.required && <span className="ml-1.5 text-xs font-semibold uppercase">required</span>}</li>
              ))}
            </ul>
          )}
          {kw.missing.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {kw.missing.map((k) => (
                <li key={`x-${k.term}`} className="rounded-full bg-danger-bg px-3 py-1 text-sm text-danger-text">{k.term}{k.required && <span className="ml-1.5 text-xs font-semibold uppercase">required</span>}</li>
              ))}
            </ul>
          )}
          {kw.total > 0 && <p className="mt-3 text-sm text-ink-muted">Add a missing keyword only where it's true for you, ideally in a bullet that shows you using it.</p>}
          {kw.source === 'basic' && (
            <p className="mt-2 text-xs text-ink-faint">
              {notes.reason === 'rate_limited'
                ? 'You\'ve run a lot of checks in a short time, so keyword detection is in basic mode for a few minutes.'
                : 'Keyword detection ran in basic mode, so it may miss some terms.'}
            </p>
          )}
          {notes.truncated && <p className="mt-2 text-xs text-ink-faint">We used the first 12,000 characters.</p>}
        </section>
      )}

      <section className="rounded-2xl bg-ink p-5 text-white sm:p-6">
        <h3 className="text-xl font-bold">{withJd ? 'Fix this for this job in about a minute' : 'Have a job in mind?'}</h3>
        <p className="mt-2 text-night-muted">
          {withJd
            ? 'Roleberry rewrites your resume and cover letter around this posting, using only your real experience, and shows which keywords it could honestly add. First 5 runs free, no card needed.'
            : 'Paste the posting into Roleberry and it rewrites your resume and cover letter around it, using only your real experience. First 5 runs free, no card needed.'}
        </p>
        <a href={ctaUrl(withJd ? 'result-jd' : 'result')} className="mt-4 inline-block rounded-lg bg-berry px-5 py-3 font-semibold text-white hover:bg-berry-light">
          {withJd ? 'Tailor my resume to this job' : 'Tailor my resume free'}
        </a>
        {notes.carried && <p className="mt-3 text-sm text-night-muted">{carriedLine(notes.carried)}</p>}
      </section>

      {(fails.length + warns.length + tips.length) > 0 && (
        <section>
          <h3 className="text-lg font-bold">What to fix</h3>
          <ul className="mt-3 space-y-3">
            {[...fails, ...warns, ...tips].map((c) => <Issue key={c.id} check={c} />)}
          </ul>
        </section>
      )}

      {passed.length > 0 && (
        <details className={card}>
          <summary className="cursor-pointer font-semibold">Passed checks ({passed.length})</summary>
          <ul className="mt-3 space-y-2">
            {passed.map((c) => (
              <li key={c.id} className="flex items-center gap-2 text-sm"><CheckCircle2 className="h-4 w-4 shrink-0 text-leaf" />{CHECK_COPY[c.id].title}</li>
            ))}
          </ul>
        </details>
      )}

      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={onAnother} className="rounded-lg border border-line bg-white px-4 py-2.5 font-semibold hover:border-berry">Check another version</button>
        {!withJd && (
          <button type="button" onClick={onAddJd} className="rounded-lg border border-line bg-white px-4 py-2.5 font-semibold hover:border-berry">Add a job description</button>
        )}
      </div>
    </div>
  );
}

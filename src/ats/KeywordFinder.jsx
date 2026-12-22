import React, { useState } from 'react';
import { Lock, Loader2 } from 'lucide-react';
import { getKeywords, MAX_JD } from './keywords.js';

// Nothing is kept in this browser here: the Privacy Policy only describes the checker's hand-off.
const CTA = '/signup?utm_source=seo&utm_medium=organic&utm_campaign=keyword-finder&utm_content=result';

export default function KeywordFinder() {
  const [jd, setJd] = useState('');
  const [busy, setBusy] = useState(false);
  const [found, setFound] = useState(null); // { jdResult, reason, truncated }
  const [copied, setCopied] = useState(false);

  async function find() {
    const posting = jd.trim();
    if (!posting) return;
    const truncated = posting.length > MAX_JD;
    setBusy(true);
    const res = await getKeywords(truncated ? posting.slice(0, MAX_JD) : posting);
    setFound({ ...res, truncated });
    setBusy(false);
  }

  async function copyAll(terms) {
    try {
      await navigator.clipboard.writeText(terms.join(', '));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard blocked: the chips stay selectable */ }
  }

  const card = 'rounded-2xl border border-line bg-white p-5 sm:p-6';
  const secondary = 'rounded-lg border border-line bg-white px-4 py-2.5 font-semibold hover:border-berry';

  if (busy) {
    return (
      <div className={`${card} flex min-h-[420px] flex-col items-center justify-center gap-3 text-center`} role="status">
        <Loader2 className="h-8 w-8 animate-spin text-berry" />
        <p className="font-semibold">Finding the posting's keywords...</p>
      </div>
    );
  }

  if (found) {
    const { jdResult, reason, truncated } = found;
    const all = jdResult.keywords;
    const basic = jdResult.source === 'basic';
    // Basic mode can't reliably tell required from preferred.
    const groups = basic && !all.some((k) => k.required)
      ? [['Keywords', all, 'bg-berry-soft']]
      : [['Required', all.filter((k) => k.required), 'bg-berry-soft'], ['Also mentioned', all.filter((k) => !k.required), 'bg-paper']];
    return (
      <div aria-live="polite" className="space-y-5">
        <section className={card}>
          {jdResult.jobTitle && <h3 className="text-lg font-bold">Keywords for: {jdResult.jobTitle}</h3>}
          {all.length === 0 && (
            <p className="text-sm text-ink-muted">We couldn't find hard-skill keywords in this posting. Try pasting the full text, including the requirements.</p>
          )}
          {all.length > 0 && groups.filter(([, list]) => list.length > 0).map(([label, list, chip]) => (
            <div key={label} className="mt-3">
              <p className="font-semibold">{label}</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {list.map((k) => <li key={k.term} className={`rounded-full px-3 py-1 text-sm ${chip}`}>{k.term}</li>)}
              </ul>
            </div>
          ))}
          {basic && (
            <p className="mt-3 text-xs text-ink-faint">
              {reason === 'rate_limited'
                ? 'You\'ve run a lot of checks in a short time, so keyword detection is in basic mode for a few minutes.'
                : 'Keyword detection ran in basic mode, so it may miss some terms.'}
            </p>
          )}
          {truncated && <p className="mt-2 text-xs text-ink-faint">We used the first 12,000 characters.</p>}
          <div className="mt-4 flex flex-wrap gap-3">
            {all.length > 0 && (
              <button type="button" onClick={() => copyAll(all.map((k) => k.term))} className={secondary}>{copied ? 'Copied' : 'Copy all'}</button>
            )}
            <button type="button" onClick={() => { setFound(null); setJd(''); setCopied(false); }} className={secondary}>Try another posting</button>
          </div>
        </section>

        <section className="rounded-2xl bg-ink p-5 text-white sm:p-6">
          <h3 className="text-xl font-bold">Put these keywords to work</h3>
          <p className="mt-2 text-night-muted">Paste the posting into Roleberry and it rewrites your resume and cover letter around it, using only your real experience. First 5 runs free, no card needed.</p>
          <a href={CTA} className="mt-4 inline-block rounded-lg bg-berry px-5 py-3 font-semibold text-white hover:bg-berry-light">Tailor my resume to this job</a>
          <p className="mt-3 text-sm"><a href="/ats-resume-checker" className="text-night-text underline">Check which ones your resume already has</a></p>
        </section>
      </div>
    );
  }

  return (
    <div className={card}>
      <label className="mb-2 block text-sm font-semibold" htmlFor="kw-jd">Job description</label>
      <textarea
        id="kw-jd" rows={10} value={jd} onChange={(e) => setJd(e.target.value)}
        placeholder="Paste the full job posting here."
        className="w-full rounded-xl border border-line bg-white p-3 text-sm outline-none focus:border-berry"
      />
      <p className="mt-1 text-xs text-ink-faint">{jd.length.toLocaleString('en-US')} / 12,000 characters</p>
      {jd.length > MAX_JD && <p className="text-xs text-warn-text">We'll use the first 12,000 characters.</p>}
      <button
        type="button" onClick={find} disabled={!jd.trim()}
        className="mt-5 w-full rounded-lg bg-berry px-5 py-3 font-semibold text-white hover:bg-berry-dark disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
      >
        Find keywords
      </button>
      <p className="mt-3 flex items-start gap-2 text-sm text-ink-muted">
        <Lock className="mt-0.5 h-4 w-4 shrink-0" />
        <span>The posting is sent to our server to pick out its keywords. We don't keep the posting text.</span>
      </p>
    </div>
  );
}

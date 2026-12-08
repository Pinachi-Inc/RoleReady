// Pure-module tests for the ATS checker (src/ats/*): layout, docx, checks, keywords, copy.
import assert from 'node:assert/strict';
import { zipSync, strToU8 } from 'fflate';
import { runChecks, CHECK_DEFS } from '../../src/ats/checks.js';
import { toLines, detectColumns, lineText } from '../../src/ats/layout.js';
import { parseDocx } from '../../src/ats/docx.js';
import { basicKeywords } from '../../src/ats/basicKeywords.js';
import { BASIC_TERMS, BASIC_TERM_GROUPS } from '../../src/ats/basicTerms.js';
import { CHECK_COPY, allCopyText } from '../../src/ats/copy.js';
import { bannedHits } from '../seo/validate.mjs';
import { makeTextMatcher } from '../../server/skillMatch.js';

const status = (r, id) => r.checks.find((c) => c.id === id)?.status;

const filler = 'Coordinated schedules, trained new hires, tracked supplies and kept the unit running smoothly for every shift across the building.';
const goodResume = `Jordan Rivera
Columbus, OH | (614) 555-0142 | jordan.rivera@example.com | linkedin.com/in/jordanrivera

SUMMARY
Registered nurse with eight years in acute care, focused on telemetry and patient education. ${filler}

EXPERIENCE
Registered Nurse, Riverside Medical Center, Mar 2019 to Present
• Cared for 6 telemetry patients per shift and charted in Epic with a 99 percent on-time rate.
• Trained 14 new graduate nurses on medication administration and unit workflow.
• Led a falls-prevention project that cut incidents by 22 percent across 3 units.
• Coordinated discharge teaching for 40 patients each month with case management.
• Reviewed orders with physicians and flagged 12 interaction risks before administration.
• Mentored float staff during busy weeks and kept handoff notes clear and complete.
• Documented wound care plans and shared updates with families at the bedside.
• Supported rapid response calls and recorded timelines for the quality team.
${filler}

Staff Nurse, Lakeview Hospital, Jun 2015 to Feb 2019
• Managed 5 medical-surgical patients per shift with accurate medication records.
• Ran daily huddles for a team of 20 and tracked 8 safety measures each week.
• Introduced a bedside checklist that shortened admissions by 15 minutes.
• Taught diabetic care classes to 30 patients and caregivers every quarter.
${filler}

EDUCATION
Bachelor of Science in Nursing, Ohio State University, 2015

SKILLS
BLS, ACLS, Epic, telemetry, IV therapy, medication administration, wound care, patient education, charting, HIPAA, triage, infection control, discharge planning, case management, team leadership
${filler} ${filler} ${filler} ${filler}
`;

// 1. good resume
{
  const r = runChecks({ text: goodResume, kind: 'text', pages: null, meta: {} });
  assert.equal(r.readable, true);
  for (const c of r.checks) {
    if (['linkedin', 'summary'].includes(c.id)) continue;
    assert.ok(['pass', 'skip'].includes(c.status), `good resume: ${c.id} was ${c.status} (${c.detail})`);
  }
  assert.ok(r.score >= 90, `good score ${r.score}`);
  assert.equal(r.band, 'Strong');
  assert.deepEqual(r.categories.map((c) => c.id).sort(), ['content', 'parse', 'sections']);
  assert.equal(r.categories.reduce((n, c) => n + c.weight, 0), 100);
}

// 2. weak resume
{
  const weakResume = `Sam Doe
Where I've Been
- Responsible for answering the phone and greeting visitors at the front desk every single day.
- Responsible for filing papers and ordering supplies for the whole office on a regular basis.
- Responsible for helping the manager with many different tasks as they came up each week.
- I handled the mail and I kept the room tidy for everyone who came in during the day.
- My team and I welcomed guests and made sure that our space felt friendly to visitors.
- I answered questions and I solved problems whenever someone needed help from the office.
I am a team player, hard-working, results-driven and a self-starter who works hard each day and wants to learn.
Skills: phone, filing
Lorem ipsum filler text so the file has enough characters to be read as text by the checker without trouble at all.
`;
  const r = runChecks({ text: weakResume, kind: 'text', pages: null, meta: {} });
  assert.equal(r.readable, true);
  for (const id of ['email', 'heading-experience', 'dates', 'weak-openers', 'pronouns', 'cliches', 'numbers']) {
    assert.notEqual(status(r, id), 'pass', `weak resume should not pass ${id}`);
  }
  assert.equal(status(r, 'email'), 'fail');
  assert.equal(status(r, 'heading-experience'), 'fail');
  assert.equal(status(r, 'dates'), 'fail');
  assert.equal(status(r, 'weak-openers'), 'fail');
  assert.equal(status(r, 'pronouns'), 'fail');
  assert.equal(status(r, 'cliches'), 'fail');
  assert.ok(r.score < 60, `weak score ${r.score}`);
  assert.equal(r.band, 'At risk');
}

// 3. image-only
{
  const r = runChecks({ text: 'Jordan Rivera resume scanned as an image', kind: 'pdf', pages: 1, meta: {} });
  assert.equal(r.readable, false);
  assert.equal(r.score, null);
  assert.equal(r.checks.length, 1);
  assert.equal(r.checks[0].id, 'text-layer');
  assert.equal(r.checks[0].status, 'fail');
}

// 4. spaced heading, PUA bullets and special characters
{
  const spaced = goodResume.replace('EXPERIENCE', 'E X P E R I E N C E');
  assert.equal(status(runChecks({ text: spaced, kind: 'text' }), 'heading-experience'), 'pass');

  const puaBullets = goodResume.replace(/•/g, '');
  const r1 = runChecks({ text: puaBullets, kind: 'text' });
  assert.equal(status(r1, 'special-chars'), 'pass');
  assert.equal(status(r1, 'numbers'), 'pass', 'PUA bullets count as bullets');

  const junk = `${goodResume}\n${''}`;
  const r2 = runChecks({ text: junk, kind: 'text' });
  assert.equal(status(r2, 'special-chars'), 'fail');
  assert.ok(r2.checks.find((c) => c.id === 'special-chars').examples.length > 0);
}

// 5. a year range is not a phone number
{
  const noPhone = goodResume.replace('(614) 555-0142', '2019 - 2023');
  assert.equal(status(runChecks({ text: noPhone, kind: 'text' }), 'phone'), 'warn');
}

// 6. column detection
{
  const twoCol = { width: 600, lines: Array.from({ length: 20 }, () => [{ str: 'left', x: 40, width: 100 }, { str: 'right', x: 360, width: 100 }]) };
  const oneCol = { width: 600, lines: Array.from({ length: 20 }, () => [{ str: 'a long single column line', x: 40, width: 400 }]) };
  assert.ok(detectColumns([twoCol]).splitShare >= 0.3);
  assert.equal(detectColumns([oneCol]).splitShare, 0);
  const lines = toLines([
    { str: 'World', x: 80, y: 700, width: 40 }, { str: 'Hello', x: 40, y: 701, width: 38 }, { str: 'Next', x: 40, y: 680, width: 30 },
  ]);
  assert.deepEqual(lines.map(lineText), ['Hello World', 'Next']);
  const pdfRes = runChecks({ text: goodResume, kind: 'pdf', pages: 1, meta: { columns: { splitLines: 12, splitShare: 0.5 } } });
  assert.equal(status(pdfRes, 'columns'), 'warn');
}

// 7. docx
{
  const W = 'xmlns:w="w" xmlns:mc="mc"';
  const p = (t) => `<w:p><w:r><w:t>${t}</w:t></w:r></w:p>`;
  const docXml = `<w:document ${W}><w:body>
${p('Jordan Rivera &amp; Co')}
<w:tbl><w:tr><w:tc>${p('Table cell text here')}</w:tc></w:tr></w:tbl>
<mc:AlternateContent><mc:Choice><w:txbxContent>${p('Boxed text once')}</w:txbxContent></mc:Choice><mc:Fallback><w:txbxContent>${p('Boxed text once')}</w:txbxContent></mc:Fallback></mc:AlternateContent>
<w:p><w:r><w:t>A</w:t><w:tab/><w:t>B</w:t></w:r></w:p>
<w:p/>
</w:body></w:document>`;
  const bytes = zipSync({
    'word/document.xml': strToU8(docXml),
    'word/header1.xml': strToU8(`<w:hdr ${W}>${p('jordan@example.com')}</w:hdr>`),
  });
  const d = parseDocx(bytes);
  assert.equal((d.text.match(/Boxed text once/g) || []).length, 1, 'text box not duplicated');
  assert.ok(d.text.includes('Jordan Rivera & Co'));
  assert.ok(d.text.includes('A B'));
  assert.equal(d.tables, 1);
  assert.equal(d.textBoxes, 1);
  assert.ok(d.tableChars > 0 && d.boxChars > 0);
  assert.ok(d.headerFooterText.includes('jordan@example.com'));
  assert.ok(!d.text.includes('jordan@example.com'));
  assert.throws(() => parseDocx(new Uint8Array([1, 2, 3])), /Word \.docx/);

  const body = goodResume.replace('jordan.rivera@example.com', 'contact below').replace('(614) 555-0142', 'call below');
  const r = runChecks({ text: body, kind: 'docx', pages: 1, meta: { ...d, headerFooterText: 'jordan.rivera@example.com' } });
  assert.equal(status(r, 'header-footer-contact'), 'fail');
  assert.equal(status(r, 'tables-textboxes'), 'warn');
}

// 8. keywords and category weights
{
  const jdResult = {
    jobTitle: 'Registered Nurse',
    keywords: [
      { term: 'BLS', required: true }, { term: 'Kubernetes', required: true },
      { term: 'Epic', required: false }, { term: 'Cerner', required: false },
    ],
    source: 'model',
  };
  const resume = goodResume.replace(/ACLS, /, '').replace(/telemetry/g, 'monitoring');
  const text = resume.replace(/Epic/g, 'EHR').replace(/\bBLS\b/, 'BLS');
  const r = runChecks({ text, kind: 'text', jd: 'We need 5+ years of experience.', jdResult });
  const kw = r.checks.find((c) => c.id === 'keywords');
  // BLS (req, 2) matched; Kubernetes (req, 2) missing; Epic and Cerner (1 each) missing => 2/6
  assert.equal(kw.status, 'fail');
  const text2 = text.replace('EHR', 'Epic');
  const r2 = runChecks({ text: text2, kind: 'text', jd: '', jdResult });
  const kw2 = r2.checks.find((c) => c.id === 'keywords');
  // BLS (2) + Epic (1) of 6 => 0.5
  assert.equal(kw2.status, 'warn');
  assert.equal(r2.keywords.matched.length, 2);
  assert.equal(r2.keywords.missing.length, 2);
  assert.deepEqual(r2.categories.map((c) => [c.id, c.weight]), [['match', 40], ['parse', 25], ['sections', 15], ['content', 20]]);
  assert.equal(status(r2, 'job-title'), 'pass');
  assert.equal(r.checks.find((c) => c.id === 'years').status, 'tip');
}

// 8b. empty posting result drops the match category; clichés are whole words
{
  const none = runChecks({ text: goodResume, kind: 'text', jd: '', jdResult: { jobTitle: '', keywords: [], source: 'model' } });
  const plain = runChecks({ text: goodResume, kind: 'text' });
  assert.equal(none.score, plain.score);
  assert.ok(!none.categories.some((c) => c.id === 'match'));
  assert.deepEqual(none.categories.map((c) => c.weight), plain.categories.map((c) => c.weight));
  assert.equal(none.keywords.total, 0);

  const dyn = goodResume.replace('Registered nurse with eight', 'Registered nurse using Microsoft Dynamics 365, dynamically, with eight');
  assert.equal(status(runChecks({ text: dyn, kind: 'text' }), 'cliches'), 'pass');
  const real = goodResume.replace('Registered nurse with eight', 'A dynamic and passionate nurse with eight');
  assert.equal(status(runChecks({ text: real, kind: 'text' }), 'cliches'), 'warn');
}

// 9. basic keywords
{
  const jd = `Registered Nurse - Telemetry Unit
We are hiring a Registered Nurse. Current BLS and ACLS required. Experience with Epic charting preferred.
Monday through Friday in Columbus, OH. Equal opportunity employer (EEO). Knowledge of ICD-10 and HIPAA a plus.`;
  const terms = basicKeywords(jd).map((k) => k.term);
  assert.ok(terms.includes('BLS'), terms.join());
  assert.ok(terms.includes('Epic'));
  assert.ok(terms.includes('HIPAA'));
  for (const bad of ['OH', 'EEO', 'Monday']) assert.ok(!terms.includes(bad), `stopword ${bad}`);
  const inJd = makeTextMatcher(jd);
  for (const t of terms) assert.ok(inJd(t), `${t} should be in the posting`);
  assert.ok(basicKeywords(jd).every((k) => k.required === false));
  assert.ok(BASIC_TERMS.length >= 150);
  for (const [fam, list] of Object.entries(BASIC_TERM_GROUPS)) assert.ok(list.length >= 12, `${fam} has ${list.length}`);
}

// 10. copy
{
  for (const d of CHECK_DEFS) assert.ok(CHECK_COPY[d.id], `copy for ${d.id}`);
  const text = allCopyText();
  assert.deepEqual(bannedHits(text), []);
  assert.ok(!text.includes('—'));
}

console.log('ats-checks.test.mjs ok');

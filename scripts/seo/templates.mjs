// HTML templates for the SEO guide pages. Plain template strings, no dependencies.
import { SITE, esc, mark, inline, ctaUrl, roleTitle, roleH1, TEMPLATE_UPDATED, laterDate, HUB_TITLE, prettyDate, titleCase } from './lib.mjs';
import { CHECK_DEFS, WEIGHTS } from '../../src/ats/checks.js';
import { CHECK_COPY, CATEGORY_COPY, PAGE_COPY } from '../../src/ats/copy.js';

const ANALYTICS =
  '<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};</script><script defer src="/_vercel/insights/script.js"></script>';

const head = ({ title, description, canonical, stylesheet, jsonld, type = 'article', headExtra = '' }) => `<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<link rel="canonical" href="${esc(canonical)}" />
<link rel="icon" href="/favicon.ico" sizes="48x48" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<link rel="manifest" href="/manifest.webmanifest" />
<meta name="theme-color" content="#24131C" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:url" content="${esc(canonical)}" />
<meta property="og:type" content="${type}" />
<meta property="og:image" content="${SITE}/og-image.png" />
<meta name="twitter:card" content="summary_large_image" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap" />
${stylesheet}
${headExtra}
<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>
</head>`;

const header = (cta) => `<header class="bg-ink">
<div class="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
<a href="/"><img src="/roleberry-logo-dark.svg" alt="Roleberry" class="h-7 w-auto" /></a>
<nav class="flex items-center gap-3 text-sm sm:gap-5">
<a href="/ats-resume-checker" class="hidden text-night-text hover:underline sm:inline">ATS checker</a>
<a href="/tailor-resume" class="hidden text-night-text hover:underline sm:inline">Resume guides</a>
<a href="/login" class="text-night-text hover:underline">Sign in</a>
<a href="${esc(cta)}" class="rounded-lg bg-berry px-3.5 py-2 font-semibold text-white hover:bg-berry-dark">Start free</a>
</nav>
</div>
</header>`;

const footer = (badges = '') => `<footer class="border-t border-line px-4 py-6 text-center text-sm text-ink-muted">
<a href="/ats-resume-checker" class="underline hover:text-ink">Free ATS checker</a>
<span class="mx-2">·</span>
<a href="/workday-resume-checker" class="underline hover:text-ink">Workday checker</a>
<span class="mx-2">·</span>
<a href="/job-description-keyword-finder" class="underline hover:text-ink">Keyword finder</a>
<span class="mx-2">·</span>
<a href="/ai-resume-tailor" class="underline hover:text-ink">AI resume tailor</a>
<span class="mx-2">·</span>
<a href="/resume-tailoring-prompts" class="underline hover:text-ink">Resume prompts</a>
<span class="mx-2">·</span>
<a href="/tailor-resume" class="underline hover:text-ink">Resume guides</a>
<span class="mx-2">·</span>
<a href="/privacy" class="underline hover:text-ink">Privacy Policy</a>
<span class="mx-2">·</span>
<a href="/terms" class="underline hover:text-ink">Terms of Service</a>
<span class="mx-2">·</span>
<a href="/refunds" class="underline hover:text-ink">Refund Policy</a>
<span class="mx-2">·</span>
<a href="mailto:support@roleberry.app" class="underline hover:text-ink">Contact: support@roleberry.app</a>
${badges}
</footer>`;

// ScrollLaunch, Brick Launch, Twelve Tools and What's New Today list the ATS checker for free in exchange for their badge on this page:
// both fetch the listed URL (roleberry.app/ats-resume-checker) and look for it in the raw HTML.
// Their snippets, kept unchanged so their checks find them. The landing page footer carries the
// Findly, ToolPilot and Launchdog badges, which must stay on the home page.
const ATS_BADGES = `<div class="mt-4 flex flex-wrap items-center justify-center gap-3">
<a href="https://www.scrolllaunch.com/products/roleberry?ref=badge" target="_blank" rel="noopener">
  <img src="https://www.scrolllaunch.com/api/badge/roleberry?variant=launched&theme=light"
       alt="Roleberry - Featured on ScrollLaunch"
       width="188" height="48" />
</a>
<a href="https://bricklaun.ch/ai/roleberry" target="_blank" rel="noopener">
<img src="https://bricklaun.ch/badge/brick-launch-badge-a-light.svg"
alt="Featured on Brick Launch" width="140" height="54" />
</a>
<a href="https://twelve.tools" target="_blank"><img src="https://twelve.tools/badge1-light.svg" alt="Featured on Twelve Tools" width="148" height="40"></a>
<a href="https://whatisnew.today/p/roleberry?ref=badge"><img src="https://whatisnew.today/badge/roleberry.svg?theme=light" alt="Roleberry on What’s New Today" width="172" height="40"></a>
</div>`;

export const layout = ({ title, description, canonical, stylesheet, jsonld, cta, body, type, headExtra, scripts = '', badges = '' }) => `<!doctype html>
<html lang="en">
${head({ title, description, canonical, stylesheet, jsonld, type, headExtra })}
<body class="font-brand bg-blush text-ink">
${header(cta)}
${body}
${footer(badges)}
${scripts}
${ANALYTICS}
</body>
</html>
`;

const CTA_TEXT =
  'Paste any job posting and Roleberry rewrites your resume and cover letter around it, using only your real experience. First 5 runs free, no card needed.';

const midCta = (cta, { heading = 'Do this for your own resume in about a minute', text = CTA_TEXT, button = 'Tailor my resume' } = {}) => `<section class="my-10 rounded-2xl bg-berry-soft p-6 sm:p-8">
<h2 class="text-xl font-bold">${esc(heading)}</h2>
<p class="mt-2 text-ink-muted">${esc(text)}</p>
<a href="${esc(cta)}" class="mt-4 inline-block rounded-lg bg-berry px-5 py-3 font-semibold text-white hover:bg-berry-dark">${esc(button)}</a>
</section>`;

const endCta = (cta, heading, button) => `<section class="my-10 rounded-2xl bg-ink p-6 text-white sm:p-8">
<h2 class="text-xl font-bold">${esc(heading)}</h2>
<p class="mt-2 text-night-muted">${esc(CTA_TEXT)}</p>
<a href="${esc(cta)}" class="mt-4 inline-block rounded-lg bg-berry px-5 py-3 font-semibold text-white hover:bg-berry-light">${esc(button)}</a>
</section>`;

const ul = (items, cls = 'list-disc') => `<ul class="${cls} space-y-1.5 pl-5">${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;

const breadcrumb = (parts) => `<nav class="mb-4 text-sm text-ink-muted" aria-label="Breadcrumb">${parts
  .map(([label, href]) => (href ? `<a href="${href}" class="underline hover:text-ink">${esc(label)}</a>` : `<span>${esc(label)}</span>`))
  .join(' <span class="mx-1">/</span> ')}</nav>`;

const crumbsLd = (items) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: url })),
});

const org = { '@type': 'Organization', name: 'Roleberry', url: SITE, logo: `${SITE}/icon-512.png` };

const PAGE_LABELS = {
  'ats-resume-checker': 'Free ATS resume checker',
  'workday-resume-checker': 'Workday resume checker',
  'job-description-keyword-finder': 'Job description keyword finder',
  'ai-resume-tailor': 'AI resume tailor',
  'resume-tailoring-prompts': 'ChatGPT and Claude resume prompts',
  'tailor-resume': 'Resume examples for 50 jobs',
};

const pageCards = (slugs) => `<div class="mt-4 grid gap-3 sm:grid-cols-2">${slugs.map((s) => `<a href="/${s}" class="rounded-xl border border-line bg-white p-4 font-semibold hover:border-berry">${esc(PAGE_LABELS[s])}</a>`).join('')}</div>`;

const moreTools = (pages) => `<h2 class="mt-12 text-2xl font-bold">More free tools</h2>
${pageCards(pages.map((p) => p.slug))}`;

// The keyword finder and checker are one Vite entry (src/ats/main.jsx).
const toolAssets = (ats) => ({
  headExtra: [
    ...(ats.css || []).map((f) => `<link rel="stylesheet" href="/${f}" />`),
    ...(ats.preload || []).map((f) => `<link rel="modulepreload" href="/${f}" />`),
  ].join('\n'),
  scripts: `<script type="module" src="/${ats.file}"></script>`,
});

const toolMount = (id, loading, noscript, attrs = '') => `<div id="${id}"${attrs} class="mt-8"><div class="flex min-h-[420px] items-center justify-center rounded-2xl border border-line bg-white p-6 text-ink-muted">${loading}<noscript> ${noscript}</noscript></div></div>`;

// ctx: { families, roles (ordered, as built), stylesheet }
export const rolePage = (r, ctx) => {
  const url = `${SITE}/tailor-resume/${r.slug}`;
  const cta = ctaUrl(r.slug);
  const h1 = roleH1(r);
  const title = roleTitle(r);
  const p = r.posting;
  const fam = ctx.families.find((f) => f.key === r.family);
  const pos = ctx.roles.findIndex((x) => x.slug === r.slug);
  const sameFam = ctx.roles.filter((x) => x.family === r.family && x.slug !== r.slug);
  const after = [];
  for (let i = 1; i < ctx.roles.length; i++) {
    const x = ctx.roles[(pos + i) % ctx.roles.length];
    if (x.family !== r.family) after.push(x);
  }
  const related = [...sameFam, ...after].slice(0, 5);

  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article', headline: h1, description: r.metaDescription,
        datePublished: r.updated, dateModified: laterDate(r.updated, TEMPLATE_UPDATED), url,
        author: org, publisher: org, mainEntityOfPage: url,
      },
      crumbsLd([['Home', `${SITE}/`], ['Resume guides', `${SITE}/tailor-resume`], [r.role, url]]),
    ],
  };

  const body = `<main class="mx-auto max-w-5xl px-4 py-8 sm:py-12">
<div class="mx-auto max-w-3xl">
${breadcrumb([['Home', '/'], ['Resume guides', '/tailor-resume'], [r.role]])}
<h1 class="text-3xl font-extrabold leading-tight sm:text-4xl">${esc(h1)}</h1>
<p class="mt-2 text-sm text-ink-muted">Updated ${esc(prettyDate(r.updated))} · By the Roleberry team</p>
<div class="mt-6 space-y-4 text-lg leading-relaxed">${r.intro.map((t) => `<p>${esc(t)}</p>`).join('')}</div>

<h2 class="mt-12 text-2xl font-bold">Sample ${esc(r.roleLower)} job description</h2>
<p class="mt-1 text-sm text-ink-faint">Illustrative example: a fictional employer and posting.</p>
<article class="mt-4 rounded-2xl border border-line bg-white p-5 sm:p-6">
<h3 class="text-xl font-bold">${esc(p.title)}</h3>
<p class="text-sm text-ink-muted">${esc(p.company)} · ${esc(p.location)}</p>
<p class="mt-3">${esc(p.summary)}</p>
<h4 class="mt-4 font-semibold">What you'll do</h4>
<div class="mt-1">${ul(p.responsibilities)}</div>
<h4 class="mt-4 font-semibold">What we're looking for</h4>
<div class="mt-1">${ul(p.requirements)}</div>
</article>

<h2 class="mt-12 text-2xl font-bold">What this posting is really asking for</h2>
</div>
<div class="mx-auto mt-4 max-w-5xl overflow-x-auto rounded-2xl border border-line bg-white">
<table class="w-full min-w-[34rem] text-left text-sm">
<thead class="bg-paper"><tr><th class="p-3 font-semibold">The posting says</th><th class="p-3 font-semibold">What it means</th><th class="p-3 font-semibold">Where to prove it</th></tr></thead>
<tbody>${r.signals.map((s) => `<tr class="border-t border-line align-top"><td class="p-3 font-semibold">${esc(s.phrase)}</td><td class="p-3">${esc(s.means)}</td><td class="p-3">${esc(s.prove)}</td></tr>`).join('')}</tbody>
</table>
</div>

<div class="mx-auto mt-12 max-w-3xl">
<h2 class="text-2xl font-bold">Before and after: ${esc(r.candidate.name)}'s resume</h2>
<p class="mt-2">${esc(r.candidate.background)}</p>
<h3 class="mt-4 font-semibold">What ${esc(r.candidate.name)} actually did</h3>
<div class="mt-1">${ul(r.candidate.facts)}</div>
</div>
<div class="mt-6 grid gap-4 md:grid-cols-2">
<section class="rounded-2xl border border-line bg-white p-5">
<h3 class="text-sm font-bold uppercase tracking-wide text-ink-muted">Before (generic)</h3>
<p class="mt-3">${esc(r.before.summary)}</p>
<ul class="mt-3 list-disc space-y-2 pl-5">${r.before.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>
</section>
<section class="rounded-2xl border border-leaf bg-white p-5">
<h3 class="text-sm font-bold uppercase tracking-wide text-leaf-text">After (tailored to this posting)</h3>
<p class="mt-3">${mark(r.after.summary)}</p>
<ul class="mt-3 list-disc space-y-3 pl-5">${r.after.bullets.map((b) => `<li>${mark(b.text)}<p class="mt-1 text-xs text-ink-muted">Why: ${esc(b.why)}</p></li>`).join('')}</ul>
</section>
</div>

<div class="mx-auto max-w-3xl">
${midCta(cta)}

<h2 class="text-2xl font-bold">${esc(r.role)} resume skills, before and after</h2>
<div class="mt-4 grid gap-4 sm:grid-cols-2">
<div class="rounded-2xl border border-line bg-white p-5"><h3 class="font-semibold">Before</h3><p class="mt-2 text-sm">${r.before.skills.map(esc).join(' · ')}</p></div>
<div class="rounded-2xl border border-leaf bg-white p-5"><h3 class="font-semibold">After</h3><p class="mt-2 text-sm">${r.after.skills.map(esc).join(' · ')}</p></div>
</div>

<h2 class="mt-12 text-2xl font-bold">${esc(r.role)} tailoring tips</h2>
<ol class="mt-4 list-decimal space-y-4 pl-5">${r.tips.map((t) => `<li><strong>${esc(t.title)}.</strong> ${esc(t.body)}</li>`).join('')}</ol>

<h2 class="mt-12 text-2xl font-bold">Mistakes to avoid</h2>
<ul class="mt-4 list-disc space-y-4 pl-5">${r.mistakes.map((t) => `<li><strong>${esc(t.title)}.</strong> ${esc(t.body)}</li>`).join('')}</ul>

<h2 class="mt-12 text-2xl font-bold">Keywords that often appear in ${esc(r.roleLower)} job postings</h2>
<p class="mt-1 text-sm text-ink-muted">Use only the ones you can back up with real experience.</p>
${Object.entries(r.keywords).map(([g, terms]) => `<h3 class="mt-4 font-semibold">${esc(g)}</h3><ul class="mt-2 flex flex-wrap gap-2">${terms.map((t) => `<li class="rounded-full border border-line bg-white px-3 py-1 text-sm">${esc(t)}</li>`).join('')}</ul>`).join('')}

<p class="mt-3 text-sm">Want to know which of these your resume already has? <a href="/ats-resume-checker" class="font-semibold text-berry underline">Check it free against a posting</a>.</p>

<h2 class="mt-12 text-2xl font-bold">FAQ</h2>
${r.faq.map((f) => `<h3 class="mt-5 font-semibold">${esc(f.q)}</h3><p class="mt-1">${esc(f.a)}</p>`).join('')}

${endCta(cta, `Got ${r.article} ${r.roleLower} posting open in another tab?`, 'Tailor my resume to it')}

<h2 class="text-2xl font-bold">Related guides</h2>
<div class="mt-4 grid gap-3 sm:grid-cols-2">${related.map((x) => `<a href="/tailor-resume/${x.slug}" class="rounded-xl border border-line bg-white p-4 font-semibold hover:border-berry">${esc(x.role)} resume example</a>`).join('')}</div>
<p class="mt-4"><a href="/tailor-resume" class="font-semibold text-berry underline">All resume guides</a></p>
</div>
</main>`;

  return layout({ title, description: r.metaDescription, canonical: url, stylesheet: ctx.stylesheet, jsonld, cta, body });
};

export const hubPage = (hub, ctx) => {
  const url = `${SITE}/tailor-resume`;
  const cta = ctaUrl('hub');
  const h1 = 'How to tailor your resume to a job description';
  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'CollectionPage', name: h1, description: hub.metaDescription, url, dateModified: hub.updated, publisher: org },
      crumbsLd([['Home', `${SITE}/`], ['Resume guides', url]]),
    ],
  };
  const fams = ctx.families
    .map((f) => ({ f, rs: f.roles.map((s) => ctx.roles.find((x) => x.slug === s)).filter(Boolean) }))
    .filter((x) => x.rs.length);
  const body = `<main class="mx-auto max-w-5xl px-4 py-8 sm:py-12">
<div class="mx-auto max-w-3xl">
${breadcrumb([['Home', '/'], ['Resume guides']])}
<h1 class="text-3xl font-extrabold leading-tight sm:text-4xl">${esc(h1)}</h1>
<p class="mt-2 text-sm text-ink-muted">Updated ${esc(prettyDate(hub.updated))} · By the Roleberry team</p>
<div class="mt-6 space-y-4 text-lg leading-relaxed">${hub.intro.map((t) => `<p>${esc(t)}</p>`).join('')}</div>
<h2 class="mt-12 text-2xl font-bold">Five steps that work for any job</h2>
<ol class="mt-4 list-decimal space-y-4 pl-5">${hub.steps.map((s) => `<li><strong>${esc(s.title)}.</strong> ${esc(s.body)}</li>`).join('')}</ol>
${midCta(cta)}
<h2 class="mt-12 text-2xl font-bold">Guides by job</h2>
</div>
${fams.map(({ f, rs }) => `<section class="mt-8"><h3 class="text-xl font-bold">${esc(f.name)}</h3><p class="mt-1 text-ink-muted">${esc(f.blurb)}</p><div class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">${rs.map((x) => `<a href="/tailor-resume/${x.slug}" class="rounded-xl border border-line bg-white p-4 hover:border-berry"><span class="block font-semibold">${esc(x.role)} resume example</span><span class="mt-0.5 block text-sm text-ink-muted">${esc(x.posting.title)}</span></a>`).join('')}</div></section>`).join('')}
<div class="mx-auto max-w-3xl">
${moreTools(ctx.pages)}
<h2 class="mt-12 text-2xl font-bold">About these guides</h2>
<p class="mt-2">${esc(hub.about)}</p>
${endCta(cta, 'Got a job posting open in another tab?', 'Tailor my resume to it')}
</div>
</main>`;
  return layout({ title: HUB_TITLE, description: hub.metaDescription, canonical: url, stylesheet: ctx.stylesheet, jsonld, cta, body });
};

const atsCtaUrl = (content) =>
  `/signup?utm_source=seo&utm_medium=organic&utm_campaign=ats-checker&utm_content=${content}`;

const ATS_GUIDE_SLUGS = ['software-engineer', 'registered-nurse', 'product-manager', 'accountant', 'customer-service-representative', 'marketing-manager'];

const ATS_NICE = new Set(['linkedin', 'summary']);

// ctx: { families, roles, stylesheet, ats: { file, css: [files], preload: [files] } }
export const atsPage = (ctx) => {
  const url = `${SITE}/ats-resume-checker`;
  const cta = atsCtaUrl('header');
  const title = 'Free ATS Resume Checker With Job Description Match';
  const description = 'Free ATS resume checker, no sign-up. Match your resume to a job description, see missing keywords and parsing problems. It stays in your browser.';
  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication', name: 'Roleberry ATS Resume Checker', url,
        applicationCategory: 'BusinessApplication', operatingSystem: 'Any', isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: org,
      },
      crumbsLd([['Home', `${SITE}/`], ['ATS resume checker', url]]),
    ],
  };
  const assets = toolAssets(ctx.ats);
  // What's New Today checks this page for its tag to confirm we control roleberry.app. Keep it.
  const headExtra = `${assets.headExtra}
<meta name="whatisnew-verify" content="535a8dee9cdb0a2bfd6af19d45d55b41">`;

  const catHtml = ['parse', 'sections', 'content', 'match'].map((cat) => {
    const defs = CHECK_DEFS.filter((d) => d.category === cat && (d.pts > 0 || ATS_NICE.has(d.id)));
    const items = defs.map((d) => {
      const c = CHECK_COPY[d.id];
      return `<li class="mt-3"><strong>${esc(c.title)}${d.pts === 0 ? ' (nice to have)' : ''}.</strong> ${esc(c.why)}</li>`;
    }).join('');
    return `<h3 class="mt-6 text-xl font-bold">${esc(CATEGORY_COPY[cat].label)}</h3><p class="mt-1 text-ink-muted">${esc(CATEGORY_COPY[cat].intro)}</p><ul class="list-none">${items}</ul>`;
  }).join('');

  const rows = ['parse', 'sections', 'content', 'match'].map((cat) => `<tr class="border-t border-line"><td class="p-3 font-semibold">${esc(CATEGORY_COPY[cat].label)}</td><td class="p-3">${WEIGHTS.without[cat] ?? '-'}</td><td class="p-3">${WEIGHTS.with[cat]}</td></tr>`).join('');

  const guides = ATS_GUIDE_SLUGS.map((slug) => ctx.roles.find((r) => r.slug === slug)).filter(Boolean)
    .map((r) => `<a href="/tailor-resume/${r.slug}" class="rounded-xl border border-line bg-white p-4 font-semibold hover:border-berry">${esc(r.role)}</a>`).join('');

  const body = `<main class="mx-auto max-w-5xl px-4 py-8 sm:py-12">
<div class="mx-auto max-w-3xl">
${breadcrumb([['Home', '/'], ['ATS resume checker']])}
<h1 class="text-3xl font-extrabold leading-tight sm:text-4xl">Free ATS resume checker with job description match</h1>
<p class="mt-4 text-lg leading-relaxed">See how an applicant tracking system reads your resume and which keywords from the job posting you're missing. No sign-up, and your resume never leaves your browser.</p>
</div>
${toolMount('ats-tool', 'Loading the checker...', 'The checker needs JavaScript. Our guides below work without it.')}
<div class="mx-auto max-w-3xl">
<h2 class="mt-12 text-2xl font-bold">What this checker looks at</h2>
${catHtml}

<h2 class="mt-12 text-2xl font-bold">How the score works</h2>
<p class="mt-2">${esc(PAGE_COPY.scoreIntro)}</p>
<div class="mt-4 overflow-x-auto rounded-2xl border border-line bg-white"><table class="w-full text-left text-sm"><thead class="bg-paper"><tr><th class="p-3 font-semibold">Category</th><th class="p-3 font-semibold">Without a posting</th><th class="p-3 font-semibold">With a posting</th></tr></thead><tbody>${rows}</tbody></table></div>
<p class="mt-4">${esc(PAGE_COPY.scoreHonest)}</p>

<h2 class="mt-12 text-2xl font-bold">How to match your resume to a job description</h2>
<ol class="mt-4 list-decimal space-y-4 pl-5">${PAGE_COPY.matchSteps.map((s) => `<li><strong>${esc(s.title)}.</strong> ${esc(s.body)}</li>`).join('')}</ol>

<section class="my-10 rounded-2xl bg-berry-soft p-6 sm:p-8">
<h2 class="text-xl font-bold">A checker finds the gaps. Tailoring closes them.</h2>
<p class="mt-2 text-ink-muted">${esc(PAGE_COPY.tailorPitch)}</p>
<a href="${esc(atsCtaUrl('mid'))}" class="mt-4 inline-block rounded-lg bg-berry px-5 py-3 font-semibold text-white hover:bg-berry-dark">Tailor my resume</a>
</section>

<h2 class="text-2xl font-bold">FAQ</h2>
${PAGE_COPY.faq.map((f) => `<h3 class="mt-5 font-semibold">${esc(f.q)}</h3><p class="mt-1">${esc(f.a)}</p>`).join('')}

${moreTools(ctx.pages)}

<h2 class="mt-12 text-2xl font-bold">Resume guides by job</h2>
<div class="mt-4 grid gap-3 sm:grid-cols-2">${guides}</div>
<p class="mt-4"><a href="/tailor-resume" class="font-semibold text-berry underline">All resume guides</a></p>

${endCta(atsCtaUrl('end'), 'Ready to send a resume that fits the job?', 'Tailor my resume free')}
</div>
</main>`;

  return layout({
    title, description, canonical: url, stylesheet: ctx.stylesheet, jsonld, cta, body, type: 'website', headExtra,
    scripts: assets.scripts,
    badges: ATS_BADGES,
  });
};

const COPY_SCRIPT = `<script>document.querySelectorAll('[data-copy]').forEach(function(b){var t;b.addEventListener('click',function(){var pre=b.parentNode.querySelector('pre');function select(){var r=document.createRange();r.selectNodeContents(pre);var s=getSelection();s.removeAllRanges();s.addRange(r);}if(!navigator.clipboard){select();return;}navigator.clipboard.writeText(pre.textContent).then(function(){b.textContent='Copied';clearTimeout(t);t=setTimeout(function(){b.textContent='Copy';},2000);},select);});});</script>`;

const toolBlock = (block) => {
  if (block.p) return `<p class="mt-4">${inline(block.p)}</p>`;
  if (block.ul) return `<ul class="mt-4 list-disc space-y-1.5 pl-5">${block.ul.map((i) => `<li>${inline(i)}</li>`).join('')}</ul>`;
  if (block.ol) return `<ol class="mt-4 list-decimal space-y-4 pl-5">${block.ol.map((s) => `<li><strong>${esc(s.title)}.</strong> ${inline(s.body)}</li>`).join('')}</ol>`;
  if (block.table) {
    return `<div class="mt-4 overflow-x-auto rounded-2xl border border-line bg-white">
<table class="w-full min-w-[34rem] text-left text-sm">
<thead class="bg-paper"><tr>${block.table.head.map((h) => `<th class="p-3 font-semibold">${esc(h)}</th>`).join('')}</tr></thead>
<tbody>${block.table.rows.map((row) => `<tr class="border-t border-line align-top">${row.map((c, i) => `<td class="p-3${i === 0 ? ' font-semibold' : ''}">${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody>
</table>
</div>`;
  }
  return `<div class="relative mt-4 rounded-2xl border border-line bg-white p-5"><button type="button" data-copy class="absolute right-3 top-3 rounded-lg border border-line bg-white px-3 py-1 text-sm font-semibold hover:border-berry">Copy</button><pre class="whitespace-pre-wrap break-words pt-8 font-brand text-sm">${esc(block.prompt)}</pre></div>`;
};

// ctx: { families, roles, stylesheet, pages, ats }
export const toolPage = (page, ctx) => {
  const url = `${SITE}/${page.slug}`;
  const ctaFor = (content) =>
    `/signup?utm_source=seo&utm_medium=organic&utm_campaign=${page.campaign}&utm_content=${content}`;
  const cta = ctaFor('header');
  const main = page.app
    ? {
        '@type': 'WebApplication', name: `Roleberry ${page.crumb}`, url,
        applicationCategory: 'BusinessApplication', operatingSystem: 'Any', isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: org,
      }
    : {
        '@type': 'Article', headline: page.h1, description: page.metaDescription,
        datePublished: page.updated, dateModified: page.updated, url,
        author: org, publisher: org, mainEntityOfPage: url,
      };
  const jsonld = { '@context': 'https://schema.org', '@graph': [main, crumbsLd([['Home', `${SITE}/`], [page.crumb, url]])] };

  let mount = '';
  if (page.tool === 'checker') {
    mount = toolMount('ats-tool', 'Loading the checker...', 'The checker needs JavaScript. The guide below works without it.', ` data-campaign="${esc(page.campaign)}"`);
  } else if (page.tool === 'keywords') {
    mount = toolMount('keyword-tool', 'Loading the keyword finder...', 'The keyword finder needs JavaScript. The guide below works without it.');
  }
  const assets = mount ? toolAssets(ctx.ats) : {};

  const midAfter = Math.ceil(page.sections.length / 2) - 1;
  const sections = page.sections.map((s, i) =>
    `<h2 class="mt-12 text-2xl font-bold">${esc(s.h2)}</h2>
${s.blocks.map(toolBlock).join('\n')}${page.midCta && i === midAfter ? `\n${midCta(ctaFor('mid'), page.midCta)}` : ''}`).join('\n');

  const body = `<main class="mx-auto max-w-5xl px-4 py-8 sm:py-12">
<div class="mx-auto max-w-3xl">
${breadcrumb([['Home', '/'], [page.crumb]])}
<h1 class="text-3xl font-extrabold leading-tight sm:text-4xl">${esc(page.h1)}</h1>
<p class="mt-4 text-lg leading-relaxed">${esc(page.lead)}</p>
${page.heroCta ? `<a href="${esc(ctaFor('hero'))}" class="mt-6 inline-block rounded-lg bg-berry px-5 py-3 font-semibold text-white hover:bg-berry-dark">${esc(page.heroCta)}</a>` : ''}
</div>
${mount}${page.note ? `\n<p class="mx-auto mt-3 max-w-3xl text-sm text-ink-muted">${esc(page.note)}</p>` : ''}
<div class="mx-auto max-w-3xl">
${sections}

<h2 class="mt-12 text-2xl font-bold">FAQ</h2>
${page.faq.map((f) => `<h3 class="mt-5 font-semibold">${esc(f.q)}</h3><p class="mt-1">${inline(f.a)}</p>`).join('')}
${page.sources.length ? `
<h2 class="mt-12 text-2xl font-bold">Sources</h2>
<ul class="mt-4 list-disc space-y-1.5 pl-5">${page.sources.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener" class="break-words underline hover:text-berry">${esc(s.label)}</a></li>`).join('')}</ul>` : ''}

${endCta(ctaFor('end'), page.endCta.heading, page.endCta.button)}

<h2 class="text-2xl font-bold">More free tools and guides</h2>
${pageCards(page.related)}
</div>
</main>`;

  const scripts = [assets.scripts, page.sections.some((s) => s.blocks.some((b) => b.prompt)) ? COPY_SCRIPT : ''].filter(Boolean).join('\n');
  return layout({
    title: page.title, description: page.metaDescription, canonical: url, stylesheet: ctx.stylesheet, jsonld, cta, body,
    type: page.app ? 'website' : 'article', headExtra: assets.headExtra, scripts,
  });
};

export { titleCase };

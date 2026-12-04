// HTML templates for the SEO guide pages. Plain template strings, no dependencies.
import { SITE, esc, mark, ctaUrl, roleTitle, HUB_TITLE, prettyDate, titleCase } from './lib.mjs';

const ANALYTICS =
  '<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};</script><script defer src="/_vercel/insights/script.js"></script>';

const head = ({ title, description, canonical, stylesheet, jsonld }) => `<head>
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
<meta property="og:type" content="article" />
<meta property="og:image" content="${SITE}/og-image.png" />
<meta name="twitter:card" content="summary_large_image" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap" />
${stylesheet}
<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>
</head>`;

const header = (cta) => `<header class="bg-ink">
<div class="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
<a href="/"><img src="/roleberry-logo-dark.svg" alt="Roleberry" class="h-7 w-auto" /></a>
<nav class="flex items-center gap-3 text-sm sm:gap-5">
<a href="/tailor-resume" class="hidden text-night-text hover:underline sm:inline">Resume guides</a>
<a href="/login" class="text-night-text hover:underline">Sign in</a>
<a href="${esc(cta)}" class="rounded-lg bg-berry px-3.5 py-2 font-semibold text-white hover:bg-berry-dark">Start free</a>
</nav>
</div>
</header>`;

const footer = () => `<footer class="border-t border-line px-4 py-6 text-center text-sm text-ink-muted">
<a href="/tailor-resume" class="underline hover:text-ink">Resume guides</a>
<span class="mx-2">·</span>
<a href="/privacy" class="underline hover:text-ink">Privacy Policy</a>
<span class="mx-2">·</span>
<a href="/terms" class="underline hover:text-ink">Terms of Service</a>
<span class="mx-2">·</span>
<a href="/refunds" class="underline hover:text-ink">Refund Policy</a>
<span class="mx-2">·</span>
<a href="mailto:support@roleberry.app" class="underline hover:text-ink">Contact: support@roleberry.app</a>
</footer>`;

const layout = ({ title, description, canonical, stylesheet, jsonld, cta, body }) => `<!doctype html>
<html lang="en">
${head({ title, description, canonical, stylesheet, jsonld })}
<body class="font-brand bg-blush text-ink">
${header(cta)}
${body}
${footer()}
${ANALYTICS}
</body>
</html>
`;

const CTA_TEXT =
  'Paste any job posting and Roleberry rewrites your resume and cover letter around it, using only your real experience. First 5 runs free, no card needed.';

const midCta = (cta) => `<section class="my-10 rounded-2xl bg-berry-soft p-6 sm:p-8">
<h2 class="text-xl font-bold">Do this for your own resume in about a minute</h2>
<p class="mt-2 text-ink-muted">${esc(CTA_TEXT)}</p>
<a href="${esc(cta)}" class="mt-4 inline-block rounded-lg bg-berry px-5 py-3 font-semibold text-white hover:bg-berry-dark">Tailor my resume</a>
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

// ctx: { families, roles (ordered, as built), stylesheet }
export const rolePage = (r, ctx) => {
  const url = `${SITE}/tailor-resume/${r.slug}`;
  const cta = ctaUrl(r.slug);
  const h1 = `How to tailor ${r.article} ${r.roleLower} resume to a job description`;
  const title = roleTitle(r);
  const p = r.posting;
  const fam = ctx.families.find((f) => f.key === r.family);
  const famRoles = fam.roles.filter((s) => s !== r.slug).map((s) => ctx.roles.find((x) => x.slug === s)).filter(Boolean).slice(0, 4);
  const present = ctx.families.filter((f) => f.roles.some((s) => ctx.roles.some((x) => x.slug === s)));
  const idx = present.findIndex((f) => f.key === r.family);
  const nextFam = present.length > 1 ? present[(idx + 1) % present.length] : null;
  const nextRole = nextFam ? ctx.roles.find((x) => x.slug === nextFam.roles.find((s) => ctx.roles.some((y) => y.slug === s))) : null;
  const related = [...famRoles, ...(nextRole ? [nextRole] : [])];

  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article', headline: h1, description: r.metaDescription,
        datePublished: r.updated, dateModified: r.updated, url,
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

<h2 class="mt-12 text-2xl font-bold">The sample job posting</h2>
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

<h2 class="text-2xl font-bold">Skills section, reordered</h2>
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

<h2 class="mt-12 text-2xl font-bold">FAQ</h2>
${r.faq.map((f) => `<h3 class="mt-5 font-semibold">${esc(f.q)}</h3><p class="mt-1">${esc(f.a)}</p>`).join('')}

${endCta(cta, `Got ${r.article} ${r.roleLower} posting open in another tab?`, 'Tailor my resume to it')}

<h2 class="text-2xl font-bold">Related guides</h2>
<div class="mt-4 grid gap-3 sm:grid-cols-2">${related.map((x) => `<a href="/tailor-resume/${x.slug}" class="rounded-xl border border-line bg-white p-4 font-semibold hover:border-berry">${esc(x.role)}</a>`).join('')}</div>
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
${fams.map(({ f, rs }) => `<section class="mt-8"><h3 class="text-xl font-bold">${esc(f.name)}</h3><p class="mt-1 text-ink-muted">${esc(f.blurb)}</p><div class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">${rs.map((x) => `<a href="/tailor-resume/${x.slug}" class="rounded-xl border border-line bg-white p-4 hover:border-berry"><span class="block font-semibold">${esc(x.role)}</span><span class="mt-0.5 block text-sm text-ink-muted">${esc(x.posting.title)}</span></a>`).join('')}</div></section>`).join('')}
<div class="mx-auto max-w-3xl">
<h2 class="mt-12 text-2xl font-bold">About these guides</h2>
<p class="mt-2">${esc(hub.about)}</p>
${endCta(cta, 'Got a job posting open in another tab?', 'Tailor my resume to it')}
</div>
</main>`;
  return layout({ title: HUB_TITLE, description: hub.metaDescription, canonical: url, stylesheet: ctx.stylesheet, jsonld, cta, body });
};

export { titleCase };

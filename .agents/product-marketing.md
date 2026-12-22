# Roleberry: product marketing context

Shared context for the marketing and SEO skills in `.claude/skills/`. Read this before
asking questions. Facts here come from the product and from decisions Vahe made. Anything
marked TBD has not been decided: ask, don't guess.

Document version: 1.0 (2026-12-17)

## Product Overview

- **Name:** Roleberry (repo and internal name: RoleReady). Live at https://roleberry.app since 2026-10-17.
- **What it does:** tailors a person's resume (CV) and cover letter to one specific job posting.
  The user keeps a profile of their real experience, pastes a posting, and gets a CV that puts
  the most relevant real experience first, in the posting's own words. It never invents
  experience.
- **Landing lines in use:** "20 jobs. 20 CVs. Same you." and "Same experience, said the way the job asks".
- **Pricing (subscription only):** Free $0 (5 runs, last 5 history runs visible);
  Pro $12/mo ("Most popular": 1,000 runs, 3 profiles, full history);
  Max $49/mo (unlimited runs within fair use, unlimited profiles, extra CV templates, job folders).
  Same AI model on every tier. Refund: full within 7 days of the first payment, none on renewals.
- **Sign-in:** Google, GitHub, or email and password (verified emails only).
- **Free, no-login tool:** ATS resume checker at /ats-resume-checker. The resume is read in the
  browser and never uploaded; only a pasted posting goes to the server.
- **SEO pages:** 50 role guides titled "{Role} resume example" (retitled 2026-12-22 from "how to
  tailor a {role} resume", because 12 of 13 Search Console queries wanted a role's resume) plus a
  hub at /tailor-resume (live 2026-12-04). Built as static HTML from `seo/roles/*.json` by `scripts/seo/build.mjs`.
  A CI validator (`scripts/seo/validate.mjs`) blocks thin, duplicate or ungrounded pages.
- **Tool and guide pages** (`seo/pages.json`): /workday-resume-checker, /ai-resume-tailor,
  /job-description-keyword-finder (free, no login) and /resume-tailoring-prompts.

## Target Audience

- Individual job seekers applying to many postings, who want each application to match the posting.
- Paid ad tests so far targeted the US. Role pages cover 10 job families (software and IT,
  product and projects, healthcare, finance, and others in `seo/families.json`).
- Detailed ICP and segments: TBD.

## Problems & Pain Points

- Rewriting a resume for every posting takes too long, so people send one generic resume.
- Generic resumes make the reviewer do the matching, and get passed over.
- Worry about applicant tracking systems (ATS) filtering them out.

## Competitive Landscape

Not researched in depth yet. Sites seen ranking for role resume searches (web search,
2026-12-17): Monster, Zety, Resume Genius, Novoresume, Enhancv, Jobscan, Teal,
ResumeBuilder, MyPerfectResume. Broad "{role} resume" searches are crowded with these large
sites; "tailor resume for {role}" searches are where Roleberry has started to appear.

## Differentiation

- Per-posting tailoring from a saved profile of the user's real experience, not a template filler.
- Honest by design: no invented experience, honest ATS checker copy.
- Privacy: the free ATS checker reads resumes in the browser only.

## Brand Voice

- Plain, calm, concrete. Short sentences. No hype, no fake urgency, no invented numbers or testimonials.
- Palette: ink #24131C, berry #B8174F, leaf #2F8F5B, light pink background #FBEFF3. Font: Manrope.
- Logo files: `public/roleberry-logo.svg`, `public/roleberry-logo-dark.svg`, `public/og-image.png`.

## Proof Points

- None yet. The product launched 2026-10-17 with very few users. Do not invent user counts,
  ratings, results or testimonials.

## Goals

- Grow Google impressions and clicks, then sign-ups (attribution: `utm_source=seo`).
- Search Console baseline, 2026-12-17: 34 pages indexed, 25 "Discovered, currently not
  indexed", 52 impressions and 2 clicks since 2026-10-26, average position 20.4. Top queries:
  "bank teller resume", "resume tailoring for project manager".
- Rule agreed for role pages: add more only if at least 35 of the 51 tailor-resume pages are
  indexed about four weeks after launch (check around 2027-01-01).

## Constraints for any marketing or SEO change

- Never change what the product outputs (CV content, prompts, skill filtering) without Vahe's
  explicit OK.
- No role x company pages (scaled-content risk, trademarks).
- Vercel Hobby allows 12 functions and `api/tools.js` is the 11th: new free tools add an
  action there instead of a new function file.
- Ad budget is capped; paid ads are a separate decision.

## Learnings

- 2026-12-17: the SEO bottleneck is domain trust and links, not on-page markup. Role pages
  already have canonicals, Article JSON-LD, breadcrumbs and related-guide links.

## Changelog

- 1.0 (2026-12-17): first version, drafted by Claude from the repo and project decisions.

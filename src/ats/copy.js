// All visible wording for the ATS checker. Used by the React tool AND the static page, so the two
// never disagree. Plain strings, no dependencies. Writing rules match the guide pages: no em dashes,
// no invented statistics, no claims about how a specific real ATS works, US spelling.

export const PAGE_COPY = {
  updated: '2026-12-22',
  scoreIntro:
    'Each check passes, warns or fails. A pass earns its full points, a warning earns half, and a fail earns none. Tips are suggestions and don\'t change the score. The points add up within four categories, weighted like this:',
  scoreHonest:
    'This is Roleberry\'s checklist, not a number any applicant tracking system gives your resume. Most ATS don\'t reject a resume on a score; recruiters search, filter and read. A high score means your resume is easy to parse and uses the posting\'s language, which makes it easier to find in those searches.',
  tailorPitch:
    'Fixing format takes ten minutes. Rewriting every bullet around each new posting takes much longer. Roleberry does that part: paste a job posting and it rewrites your resume and cover letter around it, using only your real experience. First 5 runs free, no card needed.',
  matchSteps: [
    { title: 'Check it with the whole posting', body: 'Upload your resume and paste the full job description, including the requirements. The checker lists which of the posting\'s keywords your resume has and which are missing.' },
    { title: 'Sort the missing words', body: 'Some you have under another name, some you forgot to mention, and some you don\'t have. Only the first two belong on your resume.' },
    { title: 'Show them in your bullets', body: 'Put each true keyword in a bullet about work where you used it, then in your skills section. A keyword with an example behind it is more convincing than one in a list.' },
    { title: 'Check again', body: 'Upload the new version with the same posting. Stop when the required terms that are true for you are covered. You don\'t need every keyword.' },
  ],
  faq: [
    {
      q: 'Is this ATS checker really free?',
      a: 'Yes. There is no sign-up, no email gate and no paywall on the results. Roleberry\'s paid product rewrites your resume for a specific posting; this checker is free so you can see where your resume stands first.',
    },
    {
      q: 'Do you store or see my resume?',
      a: 'No. Your resume is read and checked inside your browser, and the file is never uploaded. If you paste a job description, only the posting\'s text is sent to our server so a language model can pick out its keywords. We keep that keyword list for 30 days so the same posting loads faster next time. We don\'t keep the posting text, and we never receive your resume. Your browser also keeps the resume text and posting from your last check for 24 hours, so Roleberry can fill them in if you sign up. They\'re deleted once the app reads them, or on your next visit after the 24 hours are up.',
    },
    {
      q: 'What is an ATS?',
      a: 'An applicant tracking system is the software employers use to collect applications, parse resumes into fields such as contact details, jobs, dates, education and skills, and let recruiters search and filter candidates. Workday, Greenhouse, Lever, iCIMS and Taleo are common ones.',
    },
    {
      q: 'Will a high score get me past the ATS?',
      a: 'No checker can promise that. A high score means your resume is easy for software to read and uses the posting\'s language, so it\'s easier to find in a recruiter\'s search. A person still decides, so the resume has to convince them too.',
    },
    {
      q: 'Why does my PDF show no readable text?',
      a: 'It\'s probably an image: a scan, a photo, or a design exported as flattened artwork. Open it and try to select a sentence. If you can\'t, the ATS can\'t either. Export it again as a text PDF from Word, Google Docs or your design tool.',
    },
    {
      q: 'Should I add every missing keyword?',
      a: 'Only the ones that are true for you. A skill you don\'t have can win you an interview you can\'t pass, and recruiters notice keyword lists that the experience above them doesn\'t back up. For the terms you do have, show them in a bullet, not only in the skills list.',
    },
    {
      q: 'Is PDF or Word better for an ATS?',
      a: 'Both work with current systems when the file has real text and a simple layout. If the posting asks for one, use that. Otherwise a text-based PDF keeps your layout exactly as you made it.',
    },
    {
      q: 'Can I check against more than one job?',
      a: 'Yes. Keep your resume loaded, choose \'Check another version\' or edit the job description, and run it again. Each posting gets its own keyword list.',
    },
  ],
};

export const CATEGORY_COPY = {
  parse: { label: 'ATS can read it', intro: 'Whether the software can pull clean text out of your file at all.' },
  sections: { label: 'Sections and contact', intro: 'Whether it can find who you are and split your resume into the usual sections.' },
  content: { label: 'Content', intro: 'Whether your bullets give a recruiter\'s search and a recruiter\'s eyes something to work with.' },
  match: { label: 'Match to the posting', intro: 'Whether your resume uses the language of the job you\'re applying for.' },
};

const plural = (n, one, many) => (n === 1 ? one : many);

export const CHECK_COPY = {
  'text-layer': {
    title: 'Readable text',
    why: 'An ATS reads the text inside your file, not the picture of it. A scanned or image-only PDF looks fine to you and blank to the software.',
    fix: 'Export the resume again from Word or Google Docs (File, Download, PDF) instead of scanning it or saving it as an image. Then check that you can select a sentence in the PDF.',
    detail: (status, d) =>
      status === 'pass' ? `We read ${d.words} words.`
        : status === 'warn' ? `We could only read ${d.chars} characters. Part of your resume may be an image.`
          : 'We couldn\'t find selectable text in this file.',
  },
  columns: {
    title: 'Single-column layout',
    why: 'Many parsers read a page left to right, one line at a time. In a two-column design, a sidebar line can get glued to the line beside it, so titles, dates and skills come out jumbled.',
    fix: 'Move sidebar content (skills, contact details, languages) into the main column as its own section with a plain heading.',
    detail: (status, d) => (status === 'pass' ? 'We found a single-column reading order.' : `About ${d.pct}% of lines have text in two separate columns.`),
  },
  'tables-textboxes': {
    title: 'No tables or text boxes',
    why: 'Text inside Word tables and text boxes is often skipped or read out of order by resume parsers.',
    fix: 'Replace tables with plain lines, for example \'Project Manager, Copperfield Logistics, 2021 to 2024\', and move text out of text boxes into normal paragraphs.',
    detail: (status, d) => (status === 'pass' ? 'No tables or text boxes hold your main text.' : `Found ${d.tables} ${plural(d.tables, 'table', 'tables')} and ${d.boxes} ${plural(d.boxes, 'text box', 'text boxes')}.`),
  },
  'header-footer-contact': {
    title: 'Contact details in the page body',
    why: 'Some parsers ignore a Word document\'s header and footer. If your email and phone live only there, your application can arrive without a way to reach you.',
    fix: 'Put your name, email and phone as the first lines of the page itself, not in Word\'s header area.',
    detail: (status) => (status === 'pass' ? 'Your contact details are not hidden in the header or footer.' : 'Your email or phone appears only in the header or footer.'),
  },
  'special-chars': {
    title: 'Plain characters',
    why: 'Icon fonts and decorative symbols often turn into empty boxes or question marks when parsed, and they can split words and numbers apart.',
    fix: 'Replace icons next to your phone, email and location with plain words or nothing, and use standard round bullets.',
    detail: (status, d) => (status === 'pass' ? 'We found no unusual characters.' : `${d.n} characters that may not survive parsing.`),
  },
  dates: {
    title: 'Dates for each role',
    why: 'An ATS builds your work history from date ranges. Without them, a recruiter filtering by experience may not see how long you did each job.',
    fix: 'Give each job a start and end date in one consistent format, like \'Mar 2021 to Present\' or \'03/2021 to 06/2024\'.',
    detail: (status, d) => `Found ${d.n} date ${plural(d.n, 'range', 'ranges')}.`,
  },
  email: {
    title: 'Email address',
    why: 'Recruiters contact you using the details the ATS pulls from your resume.',
    fix: 'Add a professional email address at the top of your resume.',
    detail: (status) => (status === 'pass' ? 'Email address found.' : 'We couldn\'t find an email address.'),
  },
  phone: {
    title: 'Phone number',
    why: 'Many recruiters call or text first, especially for hourly and healthcare roles.',
    fix: 'Add one phone number near your name, written as digits.',
    detail: (status) => (status === 'pass' ? 'Phone number found.' : 'We couldn\'t find a phone number.'),
  },
  location: {
    title: 'Location',
    why: 'Recruiters often filter candidates by location. City and state, or \'Remote\', is enough; a street address isn\'t needed.',
    fix: 'Add your city and state (or country) near your name.',
    detail: (status) => (status === 'pass' ? 'Location found.' : 'We couldn\'t find a city and state near the top.'),
  },
  linkedin: {
    title: 'LinkedIn profile',
    why: 'Optional, but many recruiters look you up.',
    fix: 'Add your LinkedIn URL next to your email.',
    detail: (status) => (status === 'pass' ? 'LinkedIn link found.' : 'Optional, but many recruiters look you up. Add your LinkedIn URL next to your email.'),
  },
  'heading-experience': {
    title: 'Experience section heading',
    why: 'Parsers split a resume into sections by recognizing standard headings. A creative heading like \'Where I\'ve been\' can leave your whole work history unrecognized.',
    fix: 'Use a standard heading: \'Experience\', \'Work Experience\' or \'Professional Experience\'.',
    detail: (status) => (status === 'pass' ? 'Experience heading found.' : 'We couldn\'t find a standard experience heading.'),
  },
  'heading-education': {
    title: 'Education section heading',
    why: 'Education is one of the fields an ATS fills in, and many postings filter on it.',
    fix: 'Add an \'Education\' section, even if it\'s one line. Put certifications there or in their own \'Certifications\' section.',
    detail: (status) => (status === 'pass' ? 'Education heading found.' : 'We couldn\'t find an education heading.'),
  },
  'heading-skills': {
    title: 'Skills section',
    why: 'A clear skills section gives keyword searches an easy place to find the tools and methods you use.',
    fix: 'Add a \'Skills\' section listing the tools, systems and methods you actually use, separated by commas.',
    detail: (status) => (status === 'pass' ? 'Skills heading found.' : 'We couldn\'t find a skills heading.'),
  },
  summary: {
    title: 'Summary',
    why: 'Two or three sentences at the top are a good place for the job title you\'re aiming for and your strongest matching skills.',
    fix: 'Add a short summary under your name with the job title you want and your strongest matching skills.',
    detail: (status) => (status === 'pass' ? 'Summary heading found.' : 'Two or three sentences at the top are a good place for the job title you\'re aiming for and your strongest matching skills.'),
  },
  length: {
    title: 'Length',
    why: 'Too short and there\'s little for a search to find. Too long and your most relevant work gets buried.',
    fix: 'Aim for one page with under 10 years of experience and two pages at most otherwise. Cut older or unrelated roles to a line each.',
    detail: (status, d) => `${d.words} words${d.pages ? `, ${d.pages} ${plural(d.pages, 'page', 'pages')}` : ''}.`,
  },
  numbers: {
    title: 'Results with numbers',
    why: 'Numbers (volumes, money, time, error rates) make an achievement concrete and give a recruiter something to compare.',
    fix: 'Add a real figure where you have one: how many, how much, how often, how fast. Never invent one; a clear scope, like \'for 3 hospital units\', counts too.',
    detail: (status, d) => (d.total < 3 ? 'We found fewer than 3 bullet points.' : `${d.q} of ${d.total} bullets include a number.`),
  },
  'weak-openers': {
    title: 'Strong bullet openers',
    why: 'Phrases like \'Responsible for\' describe a duty, not what you did, and push the important words to the end of the line.',
    fix: 'Start each bullet with what you did, such as \'Ran\', \'Built\', \'Cut\' or \'Trained\', then the result.',
    detail: (status, d) => (status === 'pass' ? 'No bullets start with a weak phrase.' : `${d.n} ${plural(d.n, 'bullet starts', 'bullets start')} with a weak phrase.`),
  },
  pronouns: {
    title: 'No first-person pronouns',
    why: 'Resume convention drops \'I\', \'me\' and \'my\'. They take space and read as informal.',
    fix: 'Start the bullet with the verb: \'I managed the schedule\' becomes \'Managed the schedule\'.',
    detail: (status, d) => (status === 'pass' ? 'No bullets use first-person pronouns.' : `${d.n} ${plural(d.n, 'bullet uses', 'bullets use')} I, me, my, we or our.`),
  },
  cliches: {
    title: 'Specific wording',
    why: 'Words like \'hard-working\' and \'results-driven\' appear on so many resumes that they don\'t match a search or convince a reader.',
    fix: 'Swap each one for a fact that shows it. Instead of \'detail-oriented\', name the audit you passed or the error rate you kept low.',
    detail: (status, d) => (d.list && d.list.length ? `Found: ${d.list.join(', ')}.` : 'No overused phrases found.'),
  },
  repetition: {
    title: 'Varied verbs',
    why: 'Starting many bullets with the same word makes different achievements look alike.',
    fix: 'Vary the opening verb so each bullet shows a different kind of work.',
    detail: (status, d) => (status === 'pass' ? 'Your bullets start with different words.' : `${d.n} bullets start with '${d.word}'.`),
  },
  keywords: {
    title: 'Keywords from the posting',
    why: 'Recruiters search an ATS for the skills, tools and qualifications in the posting. If a term isn\'t on your resume, that search won\'t find you, even when you have the experience.',
    fix: 'For each missing term you genuinely have, add it where it\'s true: in a bullet that shows you using it, and in your skills section. Leave out the ones you don\'t have.',
    detail: (status, d) => `${d.matched} of ${d.total} keywords found (${d.reqMatched} of ${d.req} required).`,
  },
  'job-title': {
    title: 'Job title',
    why: 'Many recruiters search by job title first.',
    fix: 'If the posting\'s title honestly describes your work, use it in your summary or headline. Don\'t rename past jobs to something they weren\'t.',
    detail: (status, d) => (status === 'pass' ? 'The posting\'s job title appears on your resume.' : `The posting's title, '${d.title}', isn't on your resume.`),
  },
  years: {
    title: 'Years of experience',
    why: 'Postings often state a minimum number of years.',
    fix: 'Make sure your dates make your years of experience easy to see.',
    detail: (status, d) => `The posting asks for ${d.n}+ years. Make sure your dates make that easy to see.`,
  },
};

export const allCopyText = () => {
  const out = [];
  const add = (v) => {
    if (typeof v === 'string') out.push(v);
    else if (Array.isArray(v)) v.forEach(add);
    else if (v && typeof v === 'object') Object.values(v).forEach(add);
  };
  add(PAGE_COPY);
  add(CATEGORY_COPY);
  for (const c of Object.values(CHECK_COPY)) {
    add(c.title); add(c.why); add(c.fix);
  }
  return out.join('\n');
};

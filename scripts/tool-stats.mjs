// Free tool usage per day (ATS checker), from toolStats/{day}.
//
//   npm run tool-stats
//
// Needs FIREBASE_SERVICE_ACCOUNT (read from .env), like `npm run signups`.

import 'dotenv/config';
import { listToolStats } from '../server/core/firestore.js';

const COLS = [
  ['checks', 'atsChecks'], ['with posting', 'atsWithJd'], ['model calls', 'atsKeywordModel'], ['cache hits', 'atsKeywordCache'],
  ['basic', 'atsBasic'], ['strong', 'atsStrong'], ['needs work', 'atsNeedsWork'], ['at risk', 'atsAtRisk'],
];

try {
  const rows = await listToolStats(30);
  const totals = Object.fromEntries(COLS.map(([, k]) => [k, 0]));
  console.log(['day       ', ...COLS.map(([label]) => label.padStart(12))].join(' '));
  for (const r of rows) {
    for (const [, k] of COLS) totals[k] += Number(r[k] || 0);
    console.log([r.day, ...COLS.map(([, k]) => String(Number(r[k] || 0)).padStart(12))].join(' '));
  }
  console.log(['total     ', ...COLS.map(([, k]) => String(totals[k]).padStart(12))].join(' '));
} catch (err) {
  console.error(err?.message || err);
  process.exitCode = 1;
}

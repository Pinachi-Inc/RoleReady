// Keyword lookup for a job posting, shared by the ATS checker and the keyword finder.
import { basicKeywords } from './basicKeywords.js';

export const MAX_JD = 12000;
export const MIN_JD_FOR_SERVER = 200;

// Asks the server for the posting's keywords; falls back to the in-browser extractor.
export async function getKeywords(jd) {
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

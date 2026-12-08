// Pure helpers for turning pdf.js text items into reading-order lines and spotting a two-column
// layout. Kept free of browser APIs so Node tests can run it.

// items: [{ str, x, y, width }] for one page. Returns lines, each an array of items sorted by x,
// top of the page first.
export function toLines(items) {
  const usable = items.filter((it) => it && typeof it.str === 'string' && it.str.trim() !== '');
  const sorted = [...usable].sort((a, b) => b.y - a.y || a.x - b.x);
  const lines = [];
  let current = null;
  let lineY = 0;
  for (const it of sorted) {
    if (current && Math.abs(it.y - lineY) <= 3) {
      current.push(it);
    } else {
      current = [it];
      lineY = it.y;
      lines.push(current);
    }
  }
  return lines.map((line) => [...line].sort((a, b) => a.x - b.x));
}

// One line of items -> a string. A single space joins two items unless they touch.
export function lineText(line) {
  let out = '';
  let prevEnd = null;
  for (const it of line) {
    if (prevEnd !== null) {
      const gap = it.x - prevEnd;
      out += gap > 1 && !out.endsWith(' ') && !it.str.startsWith(' ') ? ` ${it.str}` : it.str;
    } else {
      out += it.str;
    }
    prevEnd = it.x + (it.width || 0);
  }
  return out.replace(/[ \t]+/g, ' ').trim();
}

export const pageText = (lines) => lines.map(lineText).filter(Boolean).join('\n');

// pages: [{ width, lines: [[item...]] }]. A line is "split" when two neighbouring items have a
// gap wider than a quarter of the page and the second one starts past 40% of the page width.
export function detectColumns(pages) {
  let splitLines = 0;
  let withText = 0;
  for (const page of pages) {
    const w = page.width || 612;
    for (const line of page.lines) {
      if (!line.length) continue;
      withText += 1;
      const sorted = [...line].sort((a, b) => a.x - b.x);
      let split = false;
      for (let i = 1; i < sorted.length; i += 1) {
        const prevEnd = sorted[i - 1].x + (sorted[i - 1].width || 0);
        const gap = sorted[i].x - prevEnd;
        if (gap > 0.25 * w && sorted[i].x > 0.4 * w) { split = true; break; }
      }
      if (split) splitLines += 1;
    }
  }
  return { splitLines, splitShare: withText ? splitLines / withText : 0 };
}

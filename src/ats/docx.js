// Reads the text of a .docx (a zip of XML) the way a simple resume parser would. Pure: takes bytes,
// uses fflate, runs in the browser and in Node.
import { unzipSync, strFromU8 } from 'fflate';

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const decode = (s) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (m, e) => {
    if (e[0] === '#') {
      const code = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });

const PARA = /<w:p(?:\s[^>]*?)?(?<!\/)>[\s\S]*?<\/w:p>/g;
const TOKEN = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab(?:\s[^>]*)?\/>|<w:br(?:\s[^>]*)?\/?>/g;

function paragraphs(xml) {
  const out = [];
  for (const para of xml.match(PARA) || []) {
    let text = '';
    for (const m of para.matchAll(TOKEN)) {
      if (m[1] !== undefined) text += decode(m[1]);
      else if (m[0].startsWith('<w:tab')) text += ' ';
      else text += '\n';
    }
    out.push(text);
  }
  return out;
}

const joinText = (xml) => paragraphs(xml).join('\n');
const chars = (s) => (s.match(/\S/g) || []).length;
const segments = (xml, tag) => xml.match(new RegExp(`<${tag}(?:\\s[^>]*)?>[\\s\\S]*?</${tag}>`, 'g')) || [];

export function parseDocx(bytes) {
  let files;
  try {
    files = unzipSync(bytes);
  } catch {
    throw new Error('This doesn\'t look like a Word .docx file.');
  }
  if (!files['word/document.xml']) throw new Error('This doesn\'t look like a Word .docx file.');

  // Word stores each text box twice (mc:Choice and mc:Fallback); keep one copy.
  const xml = strFromU8(files['word/document.xml']).replace(/<mc:Fallback[\s\S]*?<\/mc:Fallback>/g, '');

  const text = joinText(xml).split('\n').map((l) => l.replace(/[ \t]+/g, ' ').trim()).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  const tableSegs = segments(xml, 'w:tbl');
  const boxSegs = segments(xml, 'w:txbxContent');
  const tableChars = tableSegs.reduce((n, s) => n + chars(joinText(s)), 0);
  const boxChars = boxSegs.reduce((n, s) => n + chars(joinText(s)), 0);

  const headerFooterText = Object.keys(files)
    .filter((name) => /^word\/(header|footer)\d*\.xml$/.test(name))
    .map((name) => joinText(strFromU8(files[name])))
    .join('\n');

  return { text, tables: tableSegs.length, textBoxes: boxSegs.length, tableChars, boxChars, headerFooterText };
}

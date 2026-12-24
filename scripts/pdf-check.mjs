// Reads a printed PDF back and checks where its text really landed on the paper.
// Text position is checked, not looks, and it is not proof of what a printer does.
import assert from 'node:assert/strict';

// pdf.js warns that drawing is unavailable without a canvas package. Only text is read here.
const { warn } = console; console.warn = () => {};
const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
console.warn = warn;

const POINTS_PER_MM = 72 / 25.4;
export const PAPER = { A4: [210, 297], Letter: [215.9, 279.4] };
// Letters and digits only: some fonts leave punctuation out of the text a PDF can give back.
const squash = text => text.normalize('NFKC').replace(/[^\p{L}\p{N}]/gu, '');

// rows: the text of every table cell, row by row, as shown on the page.
export async function checkPrintedWorksheet(bytes, { paper, landscape, rows, marginMm = 12, writingColumn = 'Seen in Target', writingPoints = 70 }) {
  const document = await getDocument({ data: new Uint8Array(bytes), verbosity: 0 }).promise;
  const [short, long] = PAPER[paper].map(mm => mm * POINTS_PER_MM), size = landscape ? [long, short] : [short, long];
  const margin = marginMm * POINTS_PER_MM, where = `${paper} ${landscape ? 'landscape' : 'portrait'}`;
  const pages = []; let columns = 0;
  for (let number = 1; number <= document.numPages; number++) {
    const page = await document.getPage(number), [, , width, height] = page.view;
    assert.ok(Math.abs(width - size[0]) < 2 && Math.abs(height - size[1]) < 2, `${where}: page is ${width} by ${height} points`);
    const items = (await page.getTextContent()).items.filter(item => item.str?.trim());
    for (const { str, transform, width: length } of items) {
      const x = transform[4], y = transform[5];
      assert.ok(x >= margin - 1 && x + length <= width - margin + 1 && y >= margin - 1 && y <= height - margin + 1, `${where}, page ${number}: "${str}" runs into the margin or off the paper`);
      if (str.trim() === writingColumn) { columns++; assert.ok(width - margin - x >= writingPoints, `${where}: no room to write in "${writingColumn}"`); }
    }
    pages.push(squash(items.map(item => item.str).join('')));
  }
  assert.ok(columns > 0, `${where}: "${writingColumn}" is missing, or too narrow for one line`);
  for (const row of rows) assert.ok(pages.some(text => text.includes(squash(row.join('')))), `${where}: row is missing or split across pages: ${row.join(' | ')}`);
  return document.numPages;
}

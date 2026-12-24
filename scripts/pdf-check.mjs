// Reads a printed PDF back and rebuilds its tables from the drawn borders and the text.
// This checks geometry, not looks, and it is not proof of what a printer does.
import assert from 'node:assert/strict';

// pdf.js warns that drawing is unavailable without a canvas package. Nothing is drawn here.
const { warn } = console; console.warn = () => {};
const { getDocument, OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
console.warn = warn;

const POINTS_PER_MM = 72 / 25.4, FILLS = new Set([OPS.fill, OPS.eoFill, OPS.stroke, OPS.closeStroke, OPS.fillStroke, OPS.eoFillStroke]);
export const PAPER = { A4: [210, 297], Letter: [215.9, 279.4] };
// Letters and digits only: some fonts leave punctuation out of the text a PDF can give back.
const squash = text => text.normalize('NFKC').replace(/[^\p{L}\p{N}]/gu, '');
const multiply = ([a, b, c, d, e, f], [g, h, i, j, k, l]) => [a * g + c * h, b * g + d * h, a * i + c * j, b * i + d * j, a * k + c * l + e, b * k + d * l + f];

// Every painted shape as a box in page points.
async function shapes(page) {
  const { fnArray, argsArray } = await page.getOperatorList(), found = [], saved = [];
  let matrix = [1, 0, 0, 1, 0, 0];
  fnArray.forEach((name, index) => {
    const args = argsArray[index];
    if (name === OPS.save) saved.push(matrix);
    else if (name === OPS.restore) matrix = saved.pop() ?? matrix;
    else if (name === OPS.transform) matrix = multiply(matrix, args);
    else if (name === OPS.constructPath && FILLS.has(args[0]) && args[2]) {
      const [x1, y1, x2, y2] = args[2], [a, b, c, d, e, f] = matrix;
      const xs = [a * x1 + c * y1 + e, a * x2 + c * y2 + e], ys = [b * x1 + d * y1 + f, b * x2 + d * y2 + f];
      found.push({ left: Math.min(...xs), right: Math.max(...xs), bottom: Math.min(...ys), top: Math.max(...ys) });
    }
  });
  return found;
}
const merge = values => values.sort((a, b) => a - b).filter((v, i, all) => i === 0 || v - all[i - 1] > 1.5);
// Rows between neighbouring horizontal borders, split into cells by the vertical borders.
function readRows(boxes, texts) {
  const flat = boxes.filter(b => b.top - b.bottom <= 1.5 && b.right - b.left > 5), upright = boxes.filter(b => b.right - b.left <= 1.5 && b.top - b.bottom > 5);
  const levels = merge(flat.map(b => (b.top + b.bottom) / 2)).reverse(), rows = [];
  for (let i = 1; i < levels.length; i++) {
    const top = levels[i - 1], bottom = levels[i];
    const edges = merge(upright.filter(b => b.top >= top - 2 && b.bottom <= bottom + 2).map(b => (b.left + b.right) / 2));
    if (edges.length < 2) continue;
    const inside = texts.filter(t => t.y < top && t.y > bottom && t.x > edges[0]);
    rows.push({ edges, cells: edges.slice(1).map((right, c) => {
      const cell = inside.filter(t => t.x >= edges[c] - 1 && t.x < right);
      for (const t of cell) assert.ok(t.x + t.width <= right + 1 && t.top <= top + 1 && t.bottom >= bottom - 1, `"${t.text}" crosses the border of its cell`);
      return squash(cell.map(t => t.text).join(''));
    }) });
  }
  return rows;
}

// tables: for each table, the text of every cell, row by row, as shown on the page.
export async function checkPrintedWorksheet(bytes, { paper, landscape, tables, marginMm = 12, writingColumn = 'Seen in Target', writingPoints = 75 }) {
  const document = await getDocument({ data: new Uint8Array(bytes), verbosity: 0 }).promise;
  const [short, long] = PAPER[paper].map(mm => mm * POINTS_PER_MM), size = landscape ? [long, short] : [short, long];
  const margin = marginMm * POINTS_PER_MM, where = `${paper} ${landscape ? 'landscape' : 'portrait'}`;
  const pages = [];
  for (let number = 1; number <= document.numPages; number++) {
    const page = await document.getPage(number), [, , width, height] = page.view, at = `${where}, page ${number}`;
    assert.ok(Math.abs(width - size[0]) < 2 && Math.abs(height - size[1]) < 2, `${at}: the paper is ${width} by ${height} points`);
    const within = b => b.left >= margin - 1 && b.right <= width - margin + 1 && b.bottom >= margin - 1 && b.top <= height - margin + 1;
    // Letters reach above and below the line they sit on, by at most about these shares.
    const texts = (await page.getTextContent()).items.filter(item => item.str?.trim()).map(({ str, transform: [, , , scale, x, y], width: length }) => ({ text: str, x, y, width: length, left: x, right: x + length, top: y + scale * 0.75, bottom: y - scale * 0.25 }));
    for (const t of texts) assert.ok(within(t), `${at}: "${t.text}" runs into the margin or off the paper`);
    const boxes = await shapes(page);
    for (const b of boxes) assert.ok(within(b), `${at}: a border or background runs into the margin or off the paper`);
    pages.push(readRows(boxes, texts));
  }
  // Every expected row once, in order, with each text in its own cell. A table that
  // continues on a new page may repeat its header there, and nothing else.
  const expected = tables.flatMap(rows => rows.map((row, i) => ({ row, cells: row.map(squash), header: rows[0].map(squash), first: i === 0 })));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  let next = 0;
  pages.forEach((rows, p) => rows.forEach(({ cells, edges }, r) => {
    const want = expected[next];
    if (r === 0 && want && !want.first && same(cells, want.header)) return;
    assert.ok(want && same(cells, want.cells), `${where}, page ${p + 1}: expected row "${want?.row.join(' | ') ?? 'none'}" but found "${cells.join(' | ')}"`);
    if (want.header.at(-1) === squash(writingColumn)) assert.ok(edges.at(-1) - edges.at(-2) >= writingPoints, `${where}: no room to write in "${writingColumn}"`);
    next++;
  }));
  assert.equal(next, expected.length, `${where}: missing row "${expected[next]?.row.join(' | ')}"`);
  return document.numPages;
}

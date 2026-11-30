// FC-00102: every Excel the tool writes gets light lines between columns and columns wide enough
// for their headings. Uses a small ExcelJS-shaped sheet. Invented values only.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadApp } = require('./load-app');

function sheet(rows, merged) {
  const cells = rows.map((r, ri) => r.map((v, ci) => ({ value: v, border: {}, fill: undefined, numFmt: '', isMerged: !!(merged && merged(ri + 1, ci + 1)) })));
  const cols = {};
  const ws = {
    rowCount: rows.length, columnCount: Math.max(...rows.map(r => r.length)), actualColumnCount: Math.max(...rows.map(r => r.length)),
    getRow: (r) => ({ getCell: (c) => { const row = cells[r - 1]; if (!row[c - 1]) row[c - 1] = { value: null, border: {}, isMerged: false }; return row[c - 1]; } }),
    getColumn: (c) => (cols[c] = cols[c] || { width: 6, hidden: false }),
  };
  return { ws, cells, cols };
}

test('test_headings_fit_and_every_column_has_side_lines', () => {
  const api = loadApp();
  const { ws, cells, cols } = sheet([
    ['ACCOUNTANT PAYROLL — PERIOD', null, null, null],
    ['Employee', 'Employment Type', 'Regular Hours', 'Notes'],
    ['Avery Atest', 'W2', 38.5, 'A note'],
    [null, null, null, null],
    ['Employees subtotal', null, 38.5, null],
  ], (r, c) => r === 1 && c > 1);
  cells[2][0].border = { left: { style: 'medium' } };
  api._xlTidySheet(ws);
  assert.ok(cols[2].width >= Math.ceil('Employment Type'.length * 1.25) + 3, 'Employment Type fits');
  assert.ok(cols[3].width >= Math.ceil('Regular Hours'.length * 1.25) + 3);
  assert.equal(cells[2][1].border.left.style, 'thin');
  assert.equal(cells[2][1].border.right.style, 'thin');
  assert.equal(cells[2][0].border.left.style, 'medium', 'a heavier line already drawn is kept');
  assert.deepEqual(cells[3][1].border, {}, 'an empty spacer row gets no lines');
  assert.deepEqual(cells[0][0].border, {}, 'nothing above the headings');
});

test('test_long_contents_widen_up_to_fifty_and_never_narrow', () => {
  const api = loadApp();
  const { ws, cols } = sheet([
    ['Employee', 'Type', 'Notes'],
    ['A', 'W2', 'x'.repeat(120)],
  ]);
  ws.getColumn(1).width = 30;
  api._xlTidySheet(ws);
  assert.equal(cols[3].width, 50, 'capped at 50');
  assert.equal(cols[1].width, 30, 'never made narrower');
});

test('test_every_excel_download_goes_through_the_tidy_step', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const raw = html.match(/\.xlsx\.writeBuffer\(\)/g) || [];
  assert.equal(raw.length, 1, 'only _xlBuffer calls writeBuffer');
  assert.match(html, /async function _xlBuffer\(wb\)\{_xlTidyWorkbook\(wb\);return wb\.xlsx\.writeBuffer\(\);\}/);
  assert.ok((html.match(/await _xlBuffer\(/g) || []).length >= 8);
});

test('test_cell_text_reads_formula_results_and_money', () => {
  const api = loadApp();
  assert.equal(api._xlCellText({ value: { formula: 'SUM(A1:A2)', result: 1234.5 }, numFmt: '$#,##0.00' }), '$1,235.00');
  assert.equal(api._xlCellText({ value: 12.5, numFmt: '0.00' }), '12.50');
  assert.equal(api._xlCellText({ value: null }), '');
});

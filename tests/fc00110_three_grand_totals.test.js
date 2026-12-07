// FC-00110: three grand totals (Employees, Employees + Management, All) close every entity's page
// of the combined payroll report. Invented names and figures only.
const test = require('node:test');
const assert = require('node:assert/strict');
const { setup } = require('./fc70-helpers');
const { xlNum, xlFormulaMismatches, pdfBody } = require('./xl-helpers');

const TOT = (api) => api.COMBINED_COLS.total;
function roles(api) { api.setRole(0, 'Eden Etest', 'Management', 'register'); api.setRole(0, 'Dane Dtest', 'Executive', 'register'); }

test('test_model_puts_three_grand_totals_on_every_page', () => {
  const api = setup(); roles(api);
  const m = api._fc13PreviewModel();
  const seq = m.rows.filter(x => x.kind !== 'data' && x.kind !== 'blank').map(x => x.kind === 'grandx' || x.kind === 'grand' ? x.cells[m.labelCol] : x.kind);
  const firstEnt = seq.indexOf('enttotal');
  assert.deepEqual(seq.slice(firstEnt + 1, firstEnt + 5), ['GRAND TOTAL — EMPLOYEES', 'GRAND TOTAL — EMPLOYEES + MANAGEMENT', 'GRAND TOTAL — ALL ENTITIES', 'band']);
  assert.deepEqual(seq.slice(-3), ['GRAND TOTAL — EMPLOYEES', 'GRAND TOTAL — EMPLOYEES + MANAGEMENT', 'GRAND TOTAL — ALL ENTITIES']);
  assert.equal(m.rows[m.rows.length - 1].kind, 'grand', 'the report still ends with the grand total');
});

test('test_values_employees_then_management_then_everyone', () => {
  const api = setup(); roles(api);
  const raw = (() => { const spec = api._columnsFor('combined'); return api._reportModel(spec, api._collectReportData()); })();
  const t = TOT(api);
  const sub = (g) => raw.rows.filter(x => x.kind === 'subtotal' && x.grp === g).reduce((s, x) => s + (x.vals[t] || 0), 0);
  const gx = (gk) => raw.rows.filter(x => x.kind === 'grandx' && x.gk === gk).map(x => x.vals[t]);
  const grand = raw.rows.find(x => x.kind === 'grand').vals[t];
  gx('emp').forEach(v => assert.equal(Math.round(v * 100), Math.round(sub('EMPLOYEES') * 100)));
  gx('mgmt').forEach(v => assert.equal(Math.round(v * 100), Math.round((sub('EMPLOYEES') + sub('MANAGEMENT')) * 100)));
  gx('all').forEach(v => assert.equal(v, grand));
  assert.ok(sub('EXECUTIVE') > 0 && gx('mgmt')[0] < grand, 'the executive is only in the last one');
  assert.equal(gx('emp').length, 2, 'once per page (2 entities)');
});

test('test_excel_grand_totals_are_live_sums', async () => {
  const api = setup(); roles(api);
  await api._exportExcel('combined');
  const wb = api.__lastExcelWorkbook, ws = wb.worksheets.find(w => w.name === 'Report');
  const label = (r) => r && r[1] && String(r[1].value);
  const at = (txt) => ws.rows.map((r, i) => label(r) === txt ? i : 0).filter(Boolean);
  assert.equal(at('GRAND TOTAL — EMPLOYEES').length, 2);
  assert.equal(at('GRAND TOTAL — EMPLOYEES + MANAGEMENT').length, 2);
  assert.equal(at('GRAND TOTAL — ALL ENTITIES').length, 2);
  const c = TOT(api) + 1;
  const [e1, e2] = at('GRAND TOTAL — EMPLOYEES');
  assert.match(ws.rows[e1][c].value.formula, /^SUM\(/);
  assert.equal(xlNum(ws.rows[e1][c]), xlNum(ws.rows[e2][c]));
  assert.ok(ws.pageBreaks[0] > e1, 'the first page holds its grand totals');
  assert.deepEqual(xlFormulaMismatches(wb, ws).bad, [], 'every formula gives the cached value');
});

test('test_pdf_shows_them_on_each_page', async () => {
  const api = setup(); roles(api);
  await api.exportCombinedPdf();
  const calls = api.__lastAutoTableCalls.filter(c => c.doc === api.__lastAutoTableCalls[api.__lastAutoTableCalls.length - 1].doc);
  assert.equal(calls.length, 2, 'one table per entity page');
  calls.forEach((c, i) => {
    const labels = c.options.body.map(r => r[0] && r[0].content).filter(Boolean);
    assert.ok(labels.includes('GRAND TOTAL — EMPLOYEES'), 'page ' + (i + 1));
    assert.ok(labels.includes('GRAND TOTAL — EMPLOYEES + MANAGEMENT'), 'page ' + (i + 1));
    assert.ok(labels.includes('GRAND TOTAL — ALL ENTITIES'), 'page ' + (i + 1));
  });
  void pdfBody;
});

test('test_accountant_file_and_one_entity_reports_unchanged', () => {
  const api = setup(); roles(api);
  const am = api._reportModel(api._acctSpec(), api._acctData(), { noNotes: true });
  assert.equal(am.rows.some(x => x.kind === 'grandx'), false);
  const one = api._reportModel(api._columnsFor('combined'), api._collectReportData().slice(0, 1));
  assert.equal(one.rows.some(x => x.kind === 'grandx' || x.kind === 'grand'), false);
});

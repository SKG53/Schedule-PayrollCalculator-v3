// FC-00104: Executive is its own block on the payroll reports, after an "Employees + Management
// total", so a screenshot of employees and managers never needs executive pay in it. The
// accountant file keeps Executives under Management. Invented names and figures only.
const test = require('node:test');
const assert = require('node:assert/strict');
const { setup } = require('./fc70-helpers');

const kinds = (m, ent) => m.rows.filter(x => x.entityId === ent).map(x => x.kind + (x.kind === 'group' ? ':' + x.cells[0] : ''));
const grandText = (m) => JSON.stringify(m.rows.find(x => x.kind === 'grand').cells);

test('test_executive_block_after_employees_and_management_total', () => {
  const api = setup();
  const g0 = grandText(api._fc13PreviewModel());
  api.setManagement(0, 'Eden Etest', true, 'register');
  assert.equal(api.setRole(0, 'Dane Dtest', 'Executive', 'register'), true);
  assert.equal(api.isExecutive(0, 'Dane Dtest'), true);
  assert.equal(api.isManagement(0, 'Dane Dtest'), false);
  const m = api._fc13PreviewModel();
  assert.deepEqual(kinds(m, 0).filter(k => k !== 'data'), ['band', 'group:EMPLOYEES', 'subtotal', 'group:MANAGEMENT', 'subtotal', 'mgmttotal', 'group:EXECUTIVE', 'subtotal', 'enttotal']);
  const ix = m.rows.findIndex(x => x.kind === 'mgmttotal');
  assert.match(m.rows[ix].cells.join(' '), /Employees \+ Management total/);
  assert.ok(m.rows.slice(0, ix).every(x => x.kind !== 'data' || !/DANE/i.test(x.cells.join(' '))), 'no executive above the line');
  assert.equal(grandText(m), g0, 'grand total unchanged');
});

test('test_no_executives_means_no_extra_rows', () => {
  const api = setup();
  const m = api._fc13PreviewModel();
  assert.equal(m.rows.some(x => x.kind === 'mgmttotal' || (x.kind === 'group' && x.cells[0] === 'EXECUTIVE')), false);
});

test('test_excel_totals_are_live_sums', async () => {
  const api = setup();
  api.setManagement(0, 'Eden Etest', true, 'register');
  api.setRole(0, 'Dane Dtest', 'Executive', 'register');
  await api._exportExcel('combined');
  const ws = api.__lastExcelWorkbook.worksheets.find(w => w.name === 'Report');
  const label = (r) => r && r[1] && String(r[1].value);
  const num = ws.rows.findIndex(r => label(r) === 'Employees + Management total');
  assert.ok(num > 0);
  const subs = ws.rows.map((r, i) => /subtotal$/.test(label(r)) ? i : 0).filter(Boolean);
  const f = ws.rows[num].map(c => c && c.value && c.value.formula).filter(Boolean);
  assert.ok(f.length > 0);
  f.filter(x => /^SUM\(/.test(x)).forEach(x => { const refs = x.slice(4, -1).split(','); assert.equal(refs.length, 2); assert.ok(refs.every(r => subs.includes(+r.replace(/^[A-Z]+/, '')))); });
  const ent = ws.rows.findIndex(r => /ALPHA TEST TOTAL/.test(label(r)));
  const ef = ws.rows[ent].map(c => c && c.value && c.value.formula).filter(x => x && /^SUM\(/.test(x));
  assert.ok(ef.every(x => x.split(',').length === 3), 'the entity total sums all three subtotals');
});

test('test_accountant_file_keeps_executives_under_management', () => {
  const api = setup();
  api.setRole(1, 'Fern Ftest', 'Executive', 'register');
  const m = api.acctFileModel();
  const fern = m.entities.flatMap(e => e.rows).find(r => r.empName === 'Fern Ftest');
  assert.equal(fern.mgmt, true);
  const am = api._reportModel(api._acctSpec(), api.acctFileModel().entities.map(e => ({ entityName: e.entityName, entityId: e.entityId, rows: [] })), {});
  assert.equal(am.rows.some(x => x.kind === 'mgmttotal'), false);
});

test('test_role_round_trips_and_reads_older_files', async () => {
  const api = setup();
  api.setRole(0, 'Dane Dtest', 'Executive', 'register');
  await api.exportPayrollSettingsExcel(false);
  const ps = api.__lastExcelWorkbook.worksheets.find(w => w.name === 'Payroll Settings');
  const hi = ps.rows.findIndex(r => r && r[1] && r[1].value === 'Entity');
  const head = ps.rows[hi].slice(1).map(c => c.value);
  const row = ps.rows.find(r => r && r[2] && r[2].value === 'Dane Dtest').slice(1).map(c => c.value);
  assert.equal(row[head.indexOf('Management')], 'Executive');
  assert.equal(api._normMgmt('Yes'), 'Yes'); assert.equal(api._normMgmt('x'), 'Yes'); assert.equal(api._normMgmt('EXECUTIVE'), 'Executive'); assert.equal(api._normMgmt('No'), '');
  assert.equal(api._roleLabel(''), 'Employee');
});

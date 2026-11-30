// FC-00100: "On payroll report" (Auto / Always). Someone set to Always who is not paid this week
// is on the internal payroll report at $0.00, "Not paid this week"; totals and the accountant file
// do not change. Invented names and figures only.
const test = require('node:test');
const assert = require('node:assert/strict');
const { setup } = require('./fc70-helpers');

function withIris(api) {
  api.addNoSchedPerson(1, 'Iris', 'Itest', { amount: 500, method: 'deposit', mgmt: true });
  const rec = api.noSchedRecords().find(r => r.canonical_name === 'Iris Itest');
  api.setNoSchedSkip(rec.id, true);
  return rec;
}
const rows = (data) => data.flatMap(d => d.rows);
const total = (data) => Math.round(rows(data).reduce((a, r) => a + (r._breakdown.actualFinal || 0), 0) * 100) / 100;

test('test_always_puts_an_unpaid_person_on_the_payroll_report_at_zero', () => {
  const api = setup();
  const rec = withIris(api);
  const before = api._collectReportData();
  assert.equal(rows(before).some(r => r._empName === 'Iris Itest'), false, 'Auto: not paid, not on the report');
  assert.equal(api.payrollRptChoice(rec), '');
  api.setPayrollRptChoice(rec, 'Always', 'register');
  assert.equal(api.payrollRptChoice(rec), 'Always');
  const after = api._collectReportData();
  const iris = rows(after).find(r => r._empName === 'Iris Itest');
  assert.ok(iris, 'on the report');
  assert.equal(iris._notPaid, true);
  assert.equal(iris._breakdown.actualFinal, 0);
  assert.equal(total(after), total(before), 'totals unchanged');
  // The model's line says why.
  const m = api._fc13PreviewModel();
  const line = m.rows.find(x => x.kind === 'data' && x.cells.some(c => /IRIS/i.test(String(c))));
  assert.ok(line && line.cells.includes('Not paid this week'), 'Method reads Not paid this week');
});

test('test_always_does_not_change_the_accountant_file_or_other_exports', () => {
  const api = setup();
  const rec = withIris(api);
  const acct0 = JSON.stringify(api.acctFileModel());
  const exp0 = rows(api._collectExportData()).length;
  api.setPayrollRptChoice(rec, 'Always', 'register');
  assert.equal(JSON.stringify(api.acctFileModel()), acct0);
  assert.equal(rows(api._collectExportData()).length, exp0, 'only the payroll report adds the line');
});

test('test_on_payroll_report_round_trips_through_the_register_file', async () => {
  const api = setup();
  const rec = withIris(api);
  api.setPayrollRptChoice(rec, 'always', 'register');
  await api.exportPayrollSettingsExcel(false);
  const ps = api.__lastExcelWorkbook.worksheets.find(w => w.name === 'Payroll Settings');
  const hi = ps.rows.findIndex(r => r && r[1] && r[1].value === 'Entity');
  const head = ps.rows[hi].slice(1).map(c => c.value);
  const ci = head.indexOf('On Payroll Report');
  assert.ok(ci >= 0);
  const row = ps.rows.find(r => r && r[2] && r[2].value === 'Iris Itest').slice(1).map(c => c.value);
  assert.equal(row[ci], 'Always');
  assert.equal(api._normPayrollRpt('auto'), '');
  assert.equal(api._normPayrollRpt(' ALWAYS '), 'Always');
});

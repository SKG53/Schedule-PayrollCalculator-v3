// FC-00111: Accountant override. A person can have an Accountant amount: a fixed weekly deposit the
// accountant pays whatever the hours come to, from a start week on. The payroll reports keep the
// actual pay as Total and add Accountant and Difference columns. Invented names and figures only.
const test = require('node:test');
const assert = require('node:assert/strict');
const { xlNum, xlFormulaMismatches } = require('./xl-helpers');
const { setup, rowOf, completeAccountant } = require('./fc70-helpers');

// The fixture's run week starts Sun 2026-08-09. Cora: Deposit + Cash, 42.5 h × $12 = $510, $300 typed.
const bd = (api, n) => rowOf(api, n)._breakdown;

function loadBack(api, wb, name) {
  const val = (c) => { const v = c && c.value; if (v == null) return ''; if (typeof v === 'object' && 'result' in v) return String(v.result); return String(v); };
  const sheets = {}; wb.worksheets.forEach(w => { sheets[w.name] = w; });
  api.__sandbox.FileReader = class { readAsArrayBuffer() { this.onload({ target: { result: new ArrayBuffer(0) } }); } };
  api.__sandbox.XLSX = {
    read: () => ({ SheetNames: wb.worksheets.map(w => w.name), Sheets: sheets }),
    utils: { sheet_to_json: (ws) => ws.rows.slice(1).map(r => (r || []).slice(1).map(val)) },
  };
  return { name: name || 'file.xlsx' };
}

test('test_the_amount_is_the_whole_deposit_and_total_stays_actual', () => {
  const api = setup();
  assert.equal(api.setAcctOverride(0, 'Cora Ctest', '700', '2026-08-09', 'register'), true);
  const b = bd(api, 'Cora Ctest');
  assert.equal(b.total, 510, 'Total = 42.5 h × $12, the actual pay');
  assert.equal(b.acctOverride, 700);
  assert.equal(b.deposit, 700); assert.equal(b.cash, 0); assert.equal(b.check, 0);
  assert.equal(b.acctDiff, 190, '700 paid − 510 actual');
  assert.deepEqual(api.payParts(b), { deposit: 700, contract: 0, cash: 0 });
});

test('test_below_the_hours_pay_the_difference_is_negative_and_no_cash_is_added', () => {
  const api = setup();
  api.setAcctOverride(0, 'Eden Etest', 450, '2026-08-09', 'register'); // Deposit, 38 h × $14 = $532
  const b = bd(api, 'Eden Etest');
  assert.equal(b.total, 532); assert.equal(b.deposit, 450); assert.equal(b.cash, 0);
  assert.equal(b.acctDiff, -82);
});

test('test_start_week_earlier_weeks_pay_as_before', () => {
  const api = setup();
  api.setAcctOverride(0, 'Cora Ctest', 700, '2026-08-16', 'register'); // starts the week after the run
  const b = bd(api, 'Cora Ctest');
  assert.equal(b.acctOverride, undefined);
  assert.equal(b.deposit, 300, 'the typed $300 deposit, as before'); assert.equal(b.cash, 210);
  // A date inside a week means that week: Wed Aug 12 → Sun Aug 9.
  api.setAcctOverride(0, 'Cora Ctest', 700, '2026-08-12', 'register');
  assert.equal(api.acctOverrideSetting(0, 'Cora Ctest').from, '2026-08-09');
  assert.equal(bd(api, 'Cora Ctest').deposit, 700);
});

test('test_a_new_amount_starts_with_this_run_and_blank_turns_it_off', () => {
  const api = setup();
  api.setAcctOverride(0, 'Cora Ctest', 700, undefined, 'register');
  assert.deepEqual(JSON.parse(JSON.stringify(api.acctOverrideSetting(0, 'Cora Ctest'))), { amount: 700, from: '2026-08-09' });
  api.setAcctOverride(0, 'Cora Ctest', '', undefined, 'register');
  assert.equal(api.acctOverrideSetting(0, 'Cora Ctest'), null);
  assert.equal(bd(api, 'Cora Ctest').deposit, 300);
  assert.equal(api._normAcctAmt('0'), null); assert.equal(api._normAcctAmt('1,234'), 1234);
});

test('test_bonuses_are_paid_on_top_the_way_they_are_set', () => {
  const api = setup();
  api.setAcctOverride(0, 'Cora Ctest', 700, '2026-08-09', 'register');
  api.addBonus(0, 'Cora Ctest', { type: 'specialty', amount: 50, pay: 'deposit' });
  api.addBonus(0, 'Cora Ctest', { type: 'specialty', amount: 20, pay: 'cash' });
  const b = bd(api, 'Cora Ctest');
  assert.equal(b.total, 580, '510 + 70 of bonuses');
  assert.equal(b.deposit, 750); assert.equal(b.cash, 20);
  assert.equal(b.acctDiff, 190, '770 paid − 580');
});

test('test_no_short_week_question_for_an_override_person', () => {
  const api = setup();
  api.splitAmounts[api.wKey(0, 'Cora Ctest')] = { deposit: 600, typed: true, isWhole: true }; // $510 of hours < $600 set
  assert.ok(bd(api, 'Cora Ctest').shortWeek, 'a short week without the override');
  api.setAcctOverride(0, 'Cora Ctest', 700, '2026-08-09', 'register');
  assert.equal(bd(api, 'Cora Ctest').shortWeek, undefined);
  assert.equal(api.shortWeekList().length, 0);
});

test('test_accountant_file_line_is_the_amount_as_salary', () => {
  const api = setup();
  api.setAcctOverride(0, 'Cora Ctest', 700, '2026-08-09', 'register');
  const line = api._acctLine(rowOf(api, 'Cora Ctest'));
  assert.equal(line.kind, 'salary');
  assert.equal(line.reg, 0); assert.equal(line.rate, 0);
  assert.equal(line.salary, 700); assert.equal(line.gross, 700); assert.equal(line.deposit, 700);
  // The file's total still equals the report's deposits.
  const acct = Math.round(api._acctData().reduce((a, d) => a + d.rows.reduce((b, r) => b + r._acct.deposit, 0), 0) * 100) / 100;
  const dep = Math.round(api._collectExportData().flatMap(d => d.rows).reduce((a, r) => a + api.payParts(r._breakdown).deposit, 0) * 100) / 100;
  assert.equal(acct, dep);
});

test('test_report_columns_appear_only_when_someone_has_an_amount', () => {
  const api = setup();
  const keys = () => api._reportLayoutKeys(false).keys;
  assert.ok(!keys().includes('acctAmt') && !keys().includes('acctDiff'), 'nobody has one: the layout is as before');
  api.setAcctOverride(0, 'Cora Ctest', 700, '2026-08-09', 'register');
  assert.ok(keys().includes('acctAmt') && keys().includes('acctDiff'));
  const spec = api._columnsFor('combined');
  const r = rowOf(api, 'Cora Ctest');
  const cells = spec.rowFn(r);
  assert.equal(cells[spec.cols.method], 'Deposit');
  assert.equal(cells[spec.cols.acctAmt].v, 700);
  assert.equal(cells[spec.cols.acctDiff].v, 190);
  assert.equal(cells[spec.cols.cash], '', 'no cash');
  const other = spec.rowFn(rowOf(api, 'Avery Atest'));
  assert.equal(other[spec.cols.acctAmt], ''); assert.equal(other[spec.cols.acctDiff], '');
});

test('test_excel_row_is_live_and_ties', async () => {
  const api = setup();
  api.setAcctOverride(0, 'Cora Ctest', 700, '2026-08-09', 'register');
  await api._exportExcel('combined');
  const wb = api.__lastExcelWorkbook, ws = wb.worksheets.find(w => w.name === 'Report');
  const C = api.COMBINED_COLS;
  const row = ws.rows.find(r => r && r[C.employee + 1] && /Cora/.test(String(r[C.employee + 1].value)));
  assert.ok(row, 'Cora is on the report');
  assert.ok(row[C.total + 1].value.formula, 'Total is still the pay formula');
  assert.equal(xlNum(row[C.total + 1]), 510);
  assert.equal(xlNum(row[C.deposit + 1]), 700);
  assert.equal(xlNum(row[C.acctAmt + 1]), 700);
  assert.match(row[C.acctDiff + 1].value.formula, /^ROUND\(/);
  assert.equal(xlNum(row[C.acctDiff + 1]), 190);
  assert.deepEqual(xlFormulaMismatches(wb, ws).bad, [], 'every formula gives the cached value');
});

test('test_register_file_round_trips_the_amount_and_week', async () => {
  const api = setup();
  api.setAcctOverride(0, 'Cora Ctest', 1234.5, '2026-08-09', 'register');
  assert.deepEqual(api.PAYROLL_SETTINGS_HEADERS.slice(-3), ['Deposit Hours', 'Accountant Amount', 'Accountant From']);
  await api.exportPayrollSettingsExcel(false);
  const wb = api.__lastExcelWorkbook;
  const b = setup();
  b.importPayrollSettingsFile(loadBack(b, wb, 'Employee_Register.xlsx'), false);
  const diffs = b.getStaged().preview.changes.flatMap(c => c.diffs.map(d => [c.name, d.label, d.to]));
  assert.ok(diffs.some(d => d[0] === 'Cora Ctest' && d[1] === 'Accountant amount'), JSON.stringify(diffs));
  b.applyStagedSettings();
  assert.deepEqual(JSON.parse(JSON.stringify(b.acctOverrideSetting(0, 'Cora Ctest'))), { amount: 1234.5, from: '2026-08-09' });
  assert.equal(b.acctOverrideSetting(0, 'Avery Atest'), null, 'nobody else gets one');
});

test('test_accountant_file_exports_with_the_amount', async () => {
  const api = setup();
  api.setAcctOverride(0, 'Cora Ctest', 700, '2026-08-09', 'register');
  completeAccountant(api);
  await api.exportAccountantFile();
  const wb = api.__lastExcelWorkbook, ws = wb.worksheets[0];
  assert.deepEqual(xlFormulaMismatches(wb, ws).bad, []);
  const hit = ws.rows.some(r => r && r.some(c => c && xlNum(c) === 700));
  assert.ok(hit, 'the $700 salary is on the file');
});

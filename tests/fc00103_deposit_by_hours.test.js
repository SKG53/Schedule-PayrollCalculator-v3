// FC-00103: Deposit + Cash by hours. The first N hours (e.g. 40) are paid by deposit to the cent,
// the rest in cash at straight time, rounded to the dollar. Invented names and figures only.
const test = require('node:test');
const assert = require('node:assert/strict');
const { setup, rowOf } = require('./fc70-helpers');

test('test_over_the_hours_deposit_is_hours_times_rate_and_cash_is_the_rest', () => {
  const api = setup(); // Cora: Deposit + Cash, 42.5 h at $12, $300 deposit typed
  assert.equal(api.setDepositHours(0, 'Cora Ctest', '40', 'register'), true);
  assert.equal(api.depositHoursOf(0, 'Cora Ctest'), 40);
  const b = rowOf(api, 'Cora Ctest')._breakdown;
  assert.equal(b.total, 510);
  assert.equal(b.deposit, 480, '40 × $12, not the typed $300');
  assert.equal(b.cash, 30);
  assert.equal(b.byHours, 40);
});

test('test_cents_stay_on_the_deposit_and_cash_rounds_to_the_dollar', () => {
  const api = setup();
  api.wageRates[api.wKey(0, 'Cora Ctest')] = 13.33;
  api.setDepositHours(0, 'Cora Ctest', 40, 'register');
  const b = rowOf(api, 'Cora Ctest')._breakdown;
  assert.equal(b.total, 566.53); // 42.5 × 13.33 = 566.525
  assert.equal(b.deposit, 533.2); // 40 × 13.33
  assert.equal(b.cash, 33); // 33.33 → 33
  assert.equal(b.roundingDiff, -0.33);
});

test('test_under_the_hours_everything_is_deposit', () => {
  const api = setup();
  api.payMethod[api.wKey(1, 'Fern Ftest')] = 'both'; // 20 h at $16
  api.setDepositHours(1, 'Fern Ftest', 40, 'register');
  const b = rowOf(api, 'Fern Ftest')._breakdown;
  assert.equal(b.deposit, 320); assert.equal(b.cash, 0);
  assert.equal(b.shortWeek, undefined, 'no short-week question');
});

test('test_excel_formulas_match_the_tool', () => {
  const api = setup();
  api.wageRates[api.wKey(0, 'Cora Ctest')] = 13.33;
  api.setDepositHours(0, 'Cora Ctest', 40, 'register');
  const meta = api.getSplitMeta(0, 'Cora Ctest');
  assert.equal(meta.cap, 533.2);
  assert.equal(api._fxDeposit('H5', 'both', meta), 'ROUND(MIN(H5,533.2),2)');
  assert.equal(api._fxCash('H5', 'both', meta), 'MAX(0,ROUND(H5-MIN(H5,533.2),0))');
});

test('test_accountant_file_shows_the_deposit_hours_times_rate', () => {
  const api = setup();
  api.wageRates[api.wKey(0, 'Cora Ctest')] = 13.33;
  api.setDepositHours(0, 'Cora Ctest', 40, 'register');
  const line = api._acctLine(rowOf(api, 'Cora Ctest'));
  assert.equal(line.kind, 'hourly');
  assert.equal(line.reg, 40); assert.equal(line.rate, 13.33); assert.equal(line.salary, 0);
  assert.equal(line.gross, 533.2);
  assert.equal(line.deposit, 533.2);
});

test('test_blank_turns_it_off_and_flat_people_are_not_affected', () => {
  const api = setup();
  api.setDepositHours(0, 'Cora Ctest', 40, 'register');
  api.setDepositHours(0, 'Cora Ctest', '', 'register');
  assert.equal(api.depositHoursOf(0, 'Cora Ctest'), null);
  assert.equal(rowOf(api, 'Cora Ctest')._breakdown.deposit, 300, 'back to the typed $300');
  assert.equal(api._normDepHours('0'), null); assert.equal(api._normDepHours('200'), null); assert.equal(api._normDepHours('37.5'), 37.5);
});

test('test_deposit_hours_round_trips_through_the_register_file', async () => {
  const api = setup();
  api.setDepositHours(0, 'Cora Ctest', 40, 'register');
  assert.equal(api.PAYROLL_SETTINGS_HEADERS[api.PAYROLL_SETTINGS_HEADERS.length - 3], 'Deposit Hours'); // FC-00111 adds two after it
  await api.exportPayrollSettingsExcel(false);
  const ps = api.__lastExcelWorkbook.worksheets.find(w => w.name === 'Payroll Settings');
  const hi = ps.rows.findIndex(r => r && r[1] && r[1].value === 'Entity');
  const head = ps.rows[hi].slice(1).map(c => c.value);
  const row = ps.rows.find(r => r && r[2] && r[2].value === 'Cora Ctest').slice(1).map(c => c.value);
  assert.equal(row[head.indexOf('Deposit Hours')], 40);
});

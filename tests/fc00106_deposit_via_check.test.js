// FC-00106: a bonus can be paid "Deposit via Check": a deposit the accountant pays as a check.
// Every figure is as for a Deposit bonus; the accountant file notes "paid by check". Invented
// names and figures only.
const test = require('node:test');
const assert = require('node:assert/strict');
const { setup, rowOf, completeAccountant } = require('./fc70-helpers');

const PEOPLE = ['Avery Atest', 'Bram Btest', 'Cora Ctest', 'Dane Dtest']; // Deposit, Cash, Deposit + Cash, Contract Check

test('test_paid_by_offers_deposit_via_check', () => {
  const api = setup();
  assert.deepEqual(Object.keys(api.BONUS_PAY_LABEL), ['deposit', 'depcheck', 'cash', 'contract']);
  assert.equal(api.BONUS_PAY_LABEL.depcheck, 'Deposit via Check');
  api.addBonus(0, 'Avery Atest', { type: 'specialty', amount: 40, pay: 'depcheck' });
  api.openBonusEditor(0, 'Avery Atest');
  const h = api.__sandbox.document.getElementById('bonusPanel').innerHTML;
  assert.match(h, /<option value="depcheck" selected>Deposit via Check<\/option>/);
});

test('test_same_pay_as_a_deposit_bonus_for_every_method', () => {
  for (const name of PEOPLE) {
    const a = setup(); a.addBonus(0, name, { type: 'monthly', amount: 40, pay: 'deposit' });
    const b = setup(); b.addBonus(0, name, { type: 'monthly', amount: 40, pay: 'depcheck' });
    const ra = rowOf(a, name)._breakdown, rb = rowOf(b, name)._breakdown;
    assert.deepEqual(b.payParts(rb), a.payParts(ra), name);
    assert.equal(rb.total, ra.total, name);
    assert.equal(rb.bonusDeposit, 40, name);
    assert.equal(b.bonusTotals(0, name).depcheck, 40, name);
  }
});

test('test_accountant_file_bonus_and_note', () => {
  const api = setup();
  api.addBonus(0, 'Avery Atest', { type: 'monthly', amount: 40, pay: 'depcheck', note: 'Year end' });
  api.addBonus(0, 'Eden Etest', { type: 'specialty', amount: 15, pay: 'depcheck' });
  completeAccountant(api);
  const line = (n) => api._acctLine(rowOf(api, n));
  assert.equal(line('Avery Atest').bonus, 40);
  // FC-00112: a bonus's note is on its line in the bonus table below the accountant's table.
  assert.equal(line('Avery Atest').note, '');
  const bm = api._bonusModel(api._acctData(), { acct: true });
  const notes = bm.ents[0].groups.flatMap(g => g.people.flatMap(p => p.lines.map(l => p.name + ': ' + l.note)));
  assert.deepEqual(notes, ['Avery Atest: Year end (paid by check)', 'Eden Etest: Bonus paid by check']);
  assert.equal(line('Avery Atest').gross, line('Avery Atest').deposit, 'gross (pay + bonus) ties to the deposit');
  assert.equal(line('Avery Atest').payGross, 525, 'Gross Total on the file is the pay');
});

test('test_register_file_round_trips_it', () => {
  const api = setup();
  const n = api._ingestBonusRows([
    ['TNG ID', 'Entity', 'Employee', 'Employee ID', 'Bonus Type', 'Amount', 'Paid By', 'Recurring', 'Week', 'End Week', 'Note'],
    ['', 'Alpha Test', 'Avery Atest', '', 'Monthly', 40, 'Deposit via Check', '', '2026-08-09', '', ''],
    ['', 'Alpha Test', 'Eden Etest', '', 'Monthly', 10, 'Deposit', '', '2026-08-09', '', ''],
  ]);
  assert.equal(n, 2);
  assert.equal(api.getBonuses(0, 'Avery Atest')[0].pay, 'depcheck');
  assert.equal(api.getBonuses(0, 'Eden Etest')[0].pay, 'deposit');
});

// FC-00096: "Add bonus" adds a $0 bonus row that stays on screen to be filled in; a $0 bonus pays
// nothing and is not written to the register. Invented names and figures only.
const test = require('node:test');
const assert = require('node:assert/strict');
const { setup, rowOf } = require('./fc70-helpers');

const panel = api => api.__sandbox.document.getElementById('bonusPanel').innerHTML;
const rows = html => (html.match(/<tr><td><select/g) || []).length;

test('test_add_bonus_row_stays_listed_at_zero', () => {
  const api = setup();
  api.openBonusEditor(0, 'Avery Atest');
  assert.equal(rows(panel(api)), 0, 'no bonus yet');
  api.addBonus(0, 'Avery Atest', { type: 'specialty', amount: 0 }); api.renderBonusPanel();
  assert.equal(rows(panel(api)), 1, 'the new $0 row is shown');
  assert.match(panel(api), /value="0\.00"/);
});

test('test_zero_row_survives_closing_the_editor_and_a_redraw', () => {
  const api = setup();
  api.openBonusEditor(0, 'Avery Atest');
  api.addBonus(0, 'Avery Atest', { type: 'specialty', amount: 0 });
  api.closeBonusEditor(); api.renderPayroll(); api.renderBonusPanel();
  assert.equal(rows(panel(api)), 1, 'still listed: the person has a bonus in this week');
  assert.match(panel(api), /Avery/);
});

test('test_zero_bonus_pays_nothing_typed_amount_pays', () => {
  const api = setup();
  const before = rowOf(api, 'Avery Atest')._breakdown.actualFinal;
  api.addBonus(0, 'Avery Atest', { type: 'specialty', amount: 0 });
  assert.equal(api.bonusesThisRun(0, 'Avery Atest').length, 0, '$0 is not a bonus this run');
  assert.equal(rowOf(api, 'Avery Atest')._breakdown.actualFinal, before, 'pay unchanged');
  const id = api.getBonuses(0, 'Avery Atest')[0].id;
  api.updateBonus(0, 'Avery Atest', id, { amount: '40' });
  assert.equal(rowOf(api, 'Avery Atest')._breakdown.actualFinal, before + 40);
  api.renderBonusPanel();
  assert.equal(rows(panel(api)), 1, 'one row, now $40');
  assert.match(panel(api), /value="40\.00"/);
});

test('test_two_adds_give_two_rows', () => {
  const api = setup();
  api.openBonusEditor(0, 'Avery Atest');
  api.addBonus(0, 'Avery Atest', { type: 'specialty', amount: 0 });
  api.addBonus(0, 'Avery Atest', { type: 'specialty', amount: 0 });
  api.renderBonusPanel();
  assert.equal(rows(panel(api)), 2);
});

test('test_zero_row_from_another_week_not_listed', () => {
  const api = setup();
  api.addBonus(0, 'Avery Atest', { type: 'specialty', amount: 0, week: '2026-08-02' });
  api.closeBonusEditor(); api.renderBonusPanel();
  assert.equal(panel(api), '', 'a $0 bonus of another week shows nobody');
});

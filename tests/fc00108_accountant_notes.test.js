// FC-00108: accountant notes: a permanent note (every week), this week's note (this run only) and
// the notes of this run's deposit bonuses, joined in that order. Invented names and figures only.
const test = require('node:test');
const assert = require('node:assert/strict');
const { setup, rowOf, completeAccountant } = require('./fc70-helpers');

const note = (api, n) => api._acctLine(rowOf(api, n)).note;

test('test_permanent_this_week_and_bonus_notes_in_order', () => {
  const api = setup();
  const id = api._resolveRecordNoMint(0, 'Avery Atest').id;
  api.setPersonField(id, 'acct_note', 'Rate set in spring');
  assert.equal(api.setPersonWeekNote(id, 'Left early Friday'), true);
  api.addBonus(0, 'Avery Atest', { type: 'monthly', amount: 20, pay: 'deposit', note: 'Monthly bonus' });
  api.addBonus(0, 'Avery Atest', { type: 'specialty', amount: 5, pay: 'cash', note: 'Cash thanks' });
  completeAccountant(api);
  assert.equal(note(api, 'Avery Atest'), 'Rate set in spring · Left early Friday'); // FC-00112: the bonus's note is on its bonus-table line
  const bm = api._bonusModel(api._acctData(), { acct: true });
  assert.equal(bm.ents[0].groups[0].people[0].lines[0].note, 'Monthly bonus');
  assert.equal(api.personWeekNote(id), 'Left early Friday');
});

test('test_cash_and_contract_bonus_notes_stay_off', () => {
  const api = setup();
  api.addBonus(0, 'Eden Etest', { type: 'specialty', amount: 5, pay: 'cash', note: 'Cash thanks' });
  api.addBonus(0, 'Eden Etest', { type: 'specialty', amount: 6, pay: 'contract', note: 'Check thanks' });
  assert.deepEqual(api._acctBonusNotes(0, 'Eden Etest'), []);
  assert.equal(note(api, 'Eden Etest'), '');
});

test('test_week_note_belongs_to_its_week_only', () => {
  const api = setup();
  const id = api._resolveRecordNoMint(0, 'Avery Atest').id;
  api.setPersonWeekNote(id, 'Only this week');
  const keys = Object.keys(api.session.toolSettings).filter(k => /^acctNote:/.test(k));
  assert.deepEqual(keys, ['acctNote:' + id + '|2026-08-09']);
  // Another week: the note does not print.
  api.entities.forEach(e => { e.dateLabels = ['Aug 16 2026', 'Aug 17 2026', 'Aug 18 2026', 'Aug 19 2026', 'Aug 20 2026', 'Aug 21 2026', 'Aug 22 2026']; });
  assert.equal(api.personWeekNote(id), '');
});

test('test_week_note_not_in_the_register_file', async () => {
  const api = setup();
  const id = api._resolveRecordNoMint(0, 'Avery Atest').id;
  api.setPersonWeekNote(id, 'Only this week');
  await api.exportPayrollSettingsExcel(false);
  const all = JSON.stringify(api.__lastExcelWorkbook.worksheets.map(ws => ws.rows.map(r => (r || []).map(c => c && c.value))));
  assert.doesNotMatch(all, /Only this week/);
});

test('test_register_shows_both_note_boxes', () => {
  const api = setup();
  api.setTab('register');
  const h = api.__sandbox.document.getElementById('registerHost').innerHTML;
  assert.match(h, /<span class="rp-fl">Permanent note<\/span>[\s\S]*<span class="rp-fl">This week's note<\/span>/); // FC-00138
  assert.match(h, /onchange="setPersonWeekNote\('[^']+',this\.value\)"/);
  assert.match(h, /title="Permanent note: prints on the accountant file every week"/);
});

test('test_totals_unchanged', () => {
  const a = setup(), b = setup();
  const idb = b._resolveRecordNoMint(0, 'Avery Atest').id;
  b.setPersonWeekNote(idb, 'A note');
  [a, b].forEach(x => x.addBonus(0, 'Avery Atest', { type: 'monthly', amount: 20, pay: 'deposit', note: 'B' }));
  assert.deepEqual(a._acctLine(rowOf(a, 'Avery Atest')).gross, b._acctLine(rowOf(b, 'Avery Atest')).gross);
});

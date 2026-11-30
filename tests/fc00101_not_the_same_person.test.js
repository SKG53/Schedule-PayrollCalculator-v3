// FC-00101: "Not the same person" dismisses a same-person suggestion for good; Undo brings it back.
// Invented names and figures only.
const test = require('node:test');
const assert = require('node:assert/strict');
const { setup } = require('./fc70-helpers');

function twoFerns(api) {
  api.addNoSchedPerson(0, 'Fern', 'Ftest', { amount: 100, method: 'cash' });
  return api.samePersonCandidates().find(p => /Fern/.test(p.a.canonical_name) && /Fern/.test(p.b.canonical_name));
}

test('test_not_the_same_person_removes_the_suggestion_and_keeps_both', () => {
  const api = setup();
  const pair = twoFerns(api);
  assert.ok(pair, 'suggested at first');
  assert.equal(api.markNotSamePerson(pair.a.id, pair.b.id), true);
  assert.equal(api.samePersonCandidates().some(p => p.a.id === pair.a.id && p.b.id === pair.b.id), false);
  assert.ok(api._notSamePair(pair.a, pair.b));
  assert.notEqual(pair.a.tng && pair.a.tng === pair.b.tng, true, 'not linked');
  assert.equal(api.markNotSamePerson(pair.a.id, pair.b.id), false, 'a second click does nothing');
});

test('test_undo_brings_the_suggestion_back_and_redraws_the_register', () => {
  const api = setup();
  const pair = twoFerns(api);
  api.markNotSamePerson(pair.a.id, pair.b.id);
  api.undoCheckpoint();
  assert.ok(api.samePersonCandidates().some(p => p.a.id === pair.a.id && p.b.id === pair.b.id));
  const host = api.__sandbox.document.getElementById('registerHost');
  if (host && host.innerHTML) assert.match(host.innerHTML, /Not the same person/, 'the box is back after Undo');
});

test('test_not_same_round_trips_through_the_register_file', async () => {
  const api = setup();
  const pair = twoFerns(api);
  api.markNotSamePerson(pair.a.id, pair.b.id);
  await api.exportPayrollSettingsExcel(false);
  const ps = api.__lastExcelWorkbook.worksheets.find(w => w.name === 'Payroll Settings');
  const hi = ps.rows.findIndex(r => r && r[1] && r[1].value === 'Entity');
  const head = ps.rows[hi].slice(1).map(c => c.value);
  const ci = head.indexOf('Not Same Person');
  assert.ok(ci >= 0);
  const vals = ps.rows.slice(hi + 1).filter(Boolean).map(r => r.slice(1).map(c => c && c.value)[ci]).filter(Boolean);
  assert.ok(vals.some(v => JSON.parse(v).includes(pair.b.id) || JSON.parse(v).includes(pair.a.id)));
});

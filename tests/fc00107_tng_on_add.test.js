// FC-00107: a new person gets their TNG ID when they are added (the dialog shows it first), and
// anyone still pending can be numbered with Give TNG ID. Invented names only.
const test = require('node:test');
const assert = require('node:assert/strict');
const { setup } = require('./fc70-helpers');

const rec = (api, ent, name) => api._resolveRecordNoMint(ent, name);

test('test_register_add_numbers_at_once', () => {
  const api = setup();
  assert.equal(api.previewNextTngId(), 'TNG00001');
  const r = api.regAddEmployee(0, 'Hale', 'Htest', { method: 'deposit', pay: 'hourly', amount: '14' });
  assert.ok(r);
  assert.equal(r.tng, 'TNG00001');
  assert.equal(api.previewNextTngId(), 'TNG00002');
  const f = api.regAddEmployee(1, 'Iris', 'Itest', { method: 'deposit', pay: 'flat', amount: '500' });
  assert.ok(f);
  assert.equal(f.tng, 'TNG00002', 'paid without a schedule: numbered too');
});

test('test_dialog_shows_the_tng_id_then_hands_it_out', () => {
  const api = setup();
  api.ensureIntakeState(api.entities[0]);
  api.openNewEmployeeDialog(0, { spelling: 'Jory Jtest' });
  assert.match(api._newEmpPreviewHtml(), /TNG ID <b class="mono">TNG00001<\/b>/);
  const r = api.createNewEmployeeFromDialog();
  assert.ok(r);
  assert.equal(r.tng, 'TNG00001');
});

test('test_give_tng_id_numbers_a_pending_person_after_a_yes', () => {
  const api = setup();
  assert.match(api._idsCellHtml(0, 'Avery Atest', 'EMP_X'), /Give TNG ID/);
  api.__sandbox.confirm = () => false;
  assert.equal(api.giveTngIdNow(0, 'Avery Atest'), '');
  assert.ok(!rec(api, 0, 'Avery Atest').tng, 'Cancel numbers nobody');
  api.__sandbox.confirm = () => true;
  assert.equal(api.giveTngIdNow(0, 'Avery Atest'), 'TNG00001');
  assert.doesNotMatch(api._idsCellHtml(0, 'Avery Atest', 'EMP_X'), /Give TNG ID/);
  assert.ok(!rec(api, 0, 'Bram Btest').tng, 'only that person');
  assert.equal(api.giveTngIdNow(0, 'Avery Atest'), 'TNG00001', 'already numbered: unchanged');
});

test('test_a_removed_person_keeps_their_number_used', () => {
  const api = setup();
  const r = api.regAddEmployee(0, 'Kit', 'Ktest', { method: 'deposit', pay: 'hourly', amount: '14' });
  assert.equal(r.tng, 'TNG00001');
  delete api.session.roster.byId[r.id];
  assert.equal(api.previewNextTngId(), 'TNG00002', 'never handed out again');
});

test('test_fresh_file_guard_still_asks_first', () => {
  const api = setup();
  api.giveTngIdNow(0, 'Avery Atest'); // this browser has now numbered someone
  Object.values(api.session.roster.byId).forEach(r => { if (r) delete r.tng; }); // a file with no TNG IDs
  delete api.session._tngFreshAnswer;
  let asked = '';
  api.__sandbox.confirm = (m) => { asked = m; return false; };
  const r = api.regAddEmployee(0, 'Lane', 'Ltest', { method: 'deposit', pay: 'hourly', amount: '14' });
  assert.ok(r);
  assert.match(asked, /Nobody in this file has a TNG ID/);
  assert.ok(!r.tng, 'declined: not numbered');
});

test('test_pay_unchanged_by_numbering', () => {
  const api = setup();
  const total = () => api._collectExportData().flatMap(d => d.rows).reduce((s, r) => s + (r._breakdown.total || 0), 0);
  const t0 = total();
  ['Avery Atest', 'Bram Btest', 'Cora Ctest'].forEach(n => api.giveTngIdNow(0, n));
  assert.equal(total(), t0);
});

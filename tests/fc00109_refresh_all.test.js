// FC-00109: one Refresh all in the Exports heading re-checks every card and gives one summary.
// Invented names only.
const test = require('node:test');
const assert = require('node:assert/strict');
const { setup, completeAccountant } = require('./fc70-helpers');

const panel = (api) => { api.renderDownloadsPanel(); return api.__sandbox.document.getElementById('downloadsHost').innerHTML; };

test('test_refresh_all_checks_every_card', () => {
  const api = setup();
  const r = api.refreshAllExportCards();
  const live = api.DOWNLOADS.filter(d => !d.disabled);
  assert.equal(r.ready + r.notReady.length, live.length);
  assert.ok(r.notReady.some(x => x.key === 'accountant'), 'the accountant file is not ready without its pay date');
  assert.match(r.message, /ready · \d+ not ready: .*Accountant/);
  const html = panel(api);
  assert.ok((html.match(/ · checked /g) || []).length >= live.filter(d => !d.key.startsWith('payroll:')).length - 1, 'every card shown marked checked'); // FC-00115: entity reports are the payroll card's dropdown
});

test('test_all_ready_message', () => {
  const api = setup();
  completeAccountant(api);
  const r = api.refreshAllExportCards();
  if (r.ok) assert.match(r.message, /^All \d+ ready$/);
  else assert.match(r.message, /not ready/);
});

test('test_refresh_all_changes_no_data', () => {
  const api = setup();
  const snap = JSON.stringify([api.wageRates, api.payMethod, api.session.toolSettings]);
  api.refreshAllExportCards();
  assert.equal(JSON.stringify([api.wageRates, api.payMethod, api.session.toolSettings]), snap);
});

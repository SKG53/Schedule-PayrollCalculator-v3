// FC-00137: the Export preview's figures as tiles. FC-00138: the Employee Register as one line per
// person that opens into grouped sections. Invented names and figures only.
const test = require('node:test');
const assert = require('node:assert/strict');
const { setup } = require('./fc70-helpers');

const host = (api, id) => api.__sandbox.document.getElementById(id).innerHTML;

test('fc137_tiles_show_each_figure', () => {
  const api = setup();
  api.renderFc00013PreviewPanel();
  const h = host(api, 'fc13PreviewHost');
  const t = api.previewTotals();
  const val = l => { const m = h.match(new RegExp('<div class="pv-t-l">' + l + '</div><div class="pv-t-v">([^<]+)</div>')); return m && m[1]; };
  assert.equal(val('Total pay'), api._fmtUsd(t.total));
  assert.equal(val('Deposit'), api._fmtUsd(t.deposit));
  assert.equal(val('Check'), api._fmtUsd(t.check));
  assert.equal(val('Cash'), api._fmtUsd(t.cash));
  assert.equal(val('People'), String(t.people));
  assert.equal(Math.round((t.deposit + t.check + t.cash) * 100), Math.round(t.total * 100), 'the three tiles add up to the total');
});

test('fc137_tiles_with_bonuses_show_paid_and_the_split', () => {
  const api = setup();
  api.addBonus(0, 'Avery Atest', { type: 'specialty', amount: 50, pay: 'deposit' });
  api.renderFc00013PreviewPanel();
  const h = host(api, 'fc13PreviewHost'), t = api.previewTotals();
  assert.match(h, new RegExp('<div class="pv-t-l">Total paid</div><div class="pv-t-v">' + api._fmtUsd(t.total + 50).replace(/[$.]/g, '\\$&') + '</div>'));
  assert.match(h, /<div class="pv-t-l">Deposit<\/div><div class="pv-t-v">[^<]+<\/div><div class="pv-t-s">pay \$[\d,.]+ \+ bonuses \$50\.00<\/div>/);
});

test('fc138_register_one_line_per_person_grouped_sections', () => {
  const api = setup();
  api.setTab('register');
  const h = host(api, 'registerHost');
  const people = api.registerPeople();
  assert.equal((h.match(/<details class="rp[ "]/g) || []).length, people.filter(p => p.active).length);
  assert.match(h, /<summary class="rp-sum">/);
  assert.match(h, /class="rp-chip"[^>]*><b>[A-Z0-9]+<\/b> (Cash|Deposit|Deposit \+ Cash|Contract Check)/, 'a chip per entity with its pay method');
  ['Name', 'Pay', 'Accountant file'].forEach(g => assert.ok(h.includes('<h5>' + g + '</h5>'), g));
  assert.match(h, /onclick="regOpenAll\(true\)">Open all/);
  assert.doesNotMatch(h, / open ontoggle/, 'closed by default');
});

test('fc138_open_state_kept_and_search_opens_a_few', () => {
  const api = setup();
  api.setTab('register');
  const p = api.registerPeople()[0];
  api.regToggleOpen(p.key, true);
  api.renderRegister();
  assert.equal((host(api, 'registerHost').match(/ open ontoggle/g) || []).length, 1, 'stays open after a redraw');
  api.regOpenAll(false);
  assert.equal((host(api, 'registerHost').match(/ open ontoggle/g) || []).length, 0);
  api.setRegisterFilter('q', 'Avery');
  assert.ok((host(api, 'registerHost').match(/ open ontoggle/g) || []).length >= 1, 'a search down to a few people opens them');
});

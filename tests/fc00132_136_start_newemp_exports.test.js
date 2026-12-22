// FC-00132 to FC-00136: a plainer Start tab (register load on the Employee Register tab), New employee
// with a display name and where it goes, Group by Pay Type by default, the preview's options and its
// totals in separate boxes, and a centered pay-date line. Invented names and figures only.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { setup } = require('./fc70-helpers');
const PAGE = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('fc132_start_tab_two_choices_explained', () => {
  const st = PAGE.indexOf('<div id="startTab">'), it = PAGE.indexOf('<!-- ===== INTAKE TAB ===== -->');
  const start = PAGE.slice(st, it);
  assert.match(start, /Which week are you working on\?/);
  assert.match(start, /id="startNewWeekCard"[\s\S]*A new week[\s\S]*Comes in from last week's snapshot[\s\S]*Left behind/);
  assert.match(start, /id="continueWeekCard"[\s\S]*A week already in progress[\s\S]*Everything exactly as it was saved/);
  assert.doesNotMatch(start, /id="payrollToolbar"/, 'the register load is no longer on Start');
  assert.doesNotMatch(start, /class="start-or"/);
});

test('fc132_register_load_moved_to_register_tab', () => {
  const rt = PAGE.indexOf('<div id="registerTab"'), rh = PAGE.indexOf('<div id="registerHost">');
  const reg = PAGE.slice(rt, rh);
  assert.match(reg, /<details class="intake-fold reg-load" id="regLoadFold">/);
  assert.match(reg, /id="payrollToolbar"[\s\S]*id="payrollSettingsImportInput"[\s\S]*id="settingsImportBreaksToggle"/, 'the same controls, unchanged');
  assert.equal((PAGE.match(/id="payrollSettingsImportInput"/g) || []).length, 1);
});

test('fc133_new_employee_display_name_follows_first_name_until_typed', () => {
  const api = setup();
  assert.equal(api.newEmpDefaultDisplay('rowan pell'), 'ROWAN');
  api.openNewEmployeeDialog(0);
  api.setNewEmpField('first', 'Quinn');
  api.setNewEmpField('last', 'Testcase');
  assert.equal(api.newEmpDisplayName(), 'QUINN');
  let h = api._newEmpPreviewHtml();
  assert.match(h, /Where this goes/);
  assert.match(h, /Full name <b>Quinn Testcase<\/b> · shown as <b>QUINN<\/b>/);
  assert.match(h, /Employee Register/);
  assert.match(h, /Still to set: wage, pay method, employment type \(W2 or 1099\), accountant name/);
  api.setNewEmpField('display', 'Q-BALL');
  assert.equal(api.newEmpDisplayName(), 'Q-BALL');
  api.setNewEmpField('display', '');
  assert.equal(api.newEmpDisplayName(), 'QUINN', 'cleared: back to the first name');
});

test('fc133_create_saves_display_name_type_and_accountant_name', () => {
  const api = setup();
  api.openNewEmployeeDialog(0);
  api.setNewEmpField('first', 'Quinn');
  api.setNewEmpField('last', 'Testcase');
  api.setNewEmpField('display', 'QUINN T');
  api.setNewEmpField('rate', '14');
  api.setNewEmpField('method', 'deposit');
  api.setNewEmpField('acctType', '1099');
  api.setNewEmpField('acctName', 'Quinn R Testcase');
  assert.match(api._newEmpPreviewHtml(), /Everything set/);
  const rec = api.createNewEmployeeFromDialog();
  assert.ok(rec && rec.id);
  assert.equal(rec.canonical_name, 'Quinn Testcase');
  assert.equal(api.getPersonField(rec.id, 'display_name'), 'QUINN T');
  assert.equal(api.getPersonField(rec.id, 'acct_type'), '1099');
  assert.equal(api.getPersonField(rec.id, 'acct_name'), 'Quinn R Testcase');
});

test('fc134_group_by_pay_type_is_the_default', () => {
  const api = setup();
  const id = api.entities[0].id;
  assert.equal(api.payrollSortModeOf(id), 'paytype');
  api.setPayrollSortMode(0, 'name');
  assert.equal(api.payrollSortModeOf(id), 'name');
  api.setPayrollSortMode(0, 'paytype');
  assert.equal(api.payrollSortModeOf(id), 'paytype');
});

test('fc135_options_and_totals_in_separate_boxes', () => {
  const api = setup();
  api.renderFc00013PreviewPanel();
  const h = api.__sandbox.document.getElementById('fc13PreviewHost').innerHTML;
  const o = h.indexOf('class="pv-controls pv-opts"'), sm = h.indexOf('class="pv-controls pv-sum"');
  assert.ok(o > 0 && sm > o);
  const opts = h.slice(o, sm), sum = h.slice(sm);
  assert.match(opts, /Report options/);
  assert.match(opts, />Show</);
  assert.match(opts, />On the report</);
  assert.doesNotMatch(opts, /pv-tile/, 'no totals among the options');
  assert.match(sum, /On this report · ALL/);
  assert.match(sum, /class="pv-tiles"/);
});

test('fc136_pay_date_line_centered_in_preview', () => {
  const api = setup();
  api.renderFc00013PreviewPanel();
  const h = api.__sandbox.document.getElementById('fc13PreviewHost').innerHTML;
  const m = h.match(/<tr class="fc13-note-row fc13-dates-row"><td colspan="\d+" style="([^"]*)">([^<]*)</);
  assert.ok(m, 'the pay-date row is drawn');
  assert.match(m[1], /text-align:center/);
  assert.match(m[2], /Deposit paid/);
});

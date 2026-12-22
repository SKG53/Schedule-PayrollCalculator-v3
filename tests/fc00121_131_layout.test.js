// FC-00121 to FC-00131: ALL and a totals grid on the preview, an Exports tab, the packet first,
// starting a week from the Weekly Snapshot, the open file in the header, Settings → Advanced,
// Guide-Mode directions per tab, one break value for all entities, day tiles, entity progress and a
// shorter Actuals Intake tab. Invented names and figures only.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { setup, completeAccountant } = require('./fc70-helpers');
const PAGE = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('fc121_all_label_and_totals_grid', () => {
  const api = setup();
  assert.equal(api._pvViewLabel('payroll'), 'ALL');
  api.renderFc00013PreviewPanel();
  let h = api.__sandbox.document.getElementById('fc13PreviewHost').innerHTML;
  assert.match(h, /onclick="setPreviewKey\('payroll'\)">ALL<\/button>/);
  assert.match(h, /<div class="pv-tiles">/); // FC-00137: tiles replace the grid
  assert.ok(h.indexOf('pv-opts') < h.indexOf('pv-sum'), 'FC-00135: options first, totals in their own box');
  assert.match(h, /<div class="pv-t-l">Total pay<\/div>/, 'no bonuses: Total pay'); assert.doesNotMatch(h, /class="pv-t-s"/);
  api.addBonus(0, 'Avery Atest', { type: 'specialty', amount: 50, pay: 'deposit' });
  api.renderFc00013PreviewPanel();
  h = api.__sandbox.document.getElementById('fc13PreviewHost').innerHTML;
  assert.match(h, /<div class="pv-t-l">Total paid<\/div>/);
  assert.match(h, /<div class="pv-t-s">pay \$[\d,.]+ \+ bonuses \$50\.00<\/div>/);
});

test('fc122_exports_tab_holds_preview_and_files', () => {
  const a = PAGE.indexOf('<div id="exportsTab"'), p = PAGE.indexOf('<div id="fc13PreviewHost">'), d = PAGE.indexOf('<div id="downloadsHost">');
  assert.ok(a > 0 && p > a && d > p, 'preview, then the files, on the Exports tab');
  assert.ok(PAGE.indexOf('<div id="payrollTab"') < a && !PAGE.slice(PAGE.indexOf('<div id="payrollTab"'), a).includes('downloadsHost'), 'not on the Payroll tab');
  assert.match(PAGE, /id="tab-exports" onclick="setTab\('exports'\)">5\. Exports</);
  const api = setup();
  api.setTab('exports');
  assert.equal(api.getCurrentTabName(), 'exports');
});

test('fc123_packet_first_then_or_and_numbered_badges', () => {
  const api = setup();
  api.renderDownloadsPanel();
  const h = api.__sandbox.document.getElementById('downloadsHost').innerHTML;
  assert.ok(h.indexOf('exp-packet') < h.indexOf('exp-or') && h.indexOf('exp-or') < h.indexOf('exp-cards'), 'packet, OR, then the files');
  assert.deepEqual([...h.matchAll(/class="pk-num">(\d)<\/span><b>([^<]+)</g)].map(m => m[1] + ' ' + m[2]),
    ['1 Payroll Report Combined', '2 Reviewed Timecards', '3 Accountant File', '4 Employee Register', '5 Weekly Snapshot']);
  assert.deepEqual([...h.matchAll(/class="exp-num">(\d)<\/span>([^<]+)</g)].map(m => m[1] + ' ' + m[2]),
    ['1 Payroll report', '2 Reviewed timecards', '3 Accountant file', '4 Employee Register', '5 Weekly Snapshot']);
});

test('fc124_tool_settings_ride_in_the_snapshot', () => {
  const api = setup();
  assert.equal(api.EXP_ORDER.includes('toolsettings'), false);
  assert.equal(api.packetPlan().some(p => p.key === 'toolsettings'), false);
  assert.equal(api.PACKET_FOLDERS.snapshot, '5 Weekly Snapshot');
});

test('fc124_start_new_week_keeps_people_and_settings_clears_the_week', async () => {
  const api = setup();
  api.setToolSetting('wowHours', 12);
  api.setPayDatesShown('report', false);
  const snap = JSON.parse(JSON.stringify(await api.buildSnapshot()));
  const carry = await api._carryFromSnapshot(snap);
  assert.ok(carry.registerBuf, 'the register, written as its file would be');
  assert.deepEqual(carry.shells.map(e => e.name), ['Alpha Test', 'Beta Test']);
  assert.ok(carry.toolRows.some(r => r[0] === 'Week-over-week hours swing' && r[1] === 12));
  assert.equal(api.entities[0].actualDays.length > 0, true, 'reading the snapshot changed nothing in the tool');
  const r = await api.startNewWeekFromSnapshot(snap, 'last_WeeklySnapshot.json');
  assert.equal(r.ok, true);
  assert.deepEqual(api.entities.map(e => e.name), ['Alpha Test', 'Beta Test'], 'entities named as last week');
  assert.ok(api.entities.every(e => !e.actualDays.length && !e.employees.length && !e.breakMinutesSet), 'nothing of last week: no hours, no schedule, break to confirm');
  assert.equal(api.getToolSetting('wowHours'), 12, 'settings carried');
  assert.equal(api.payDatesShown('report'), false);
  assert.equal(api.fileLabelState().state, 'unsaved');
  assert.match(api.fileLabelState().text, /from last_WeeklySnapshot\.json/);
  assert.equal(api.undoCheckpoint(), true, 'Undo takes it back');
  assert.equal(api.entities[0].actualDays.length > 0, true);
});

test('fc125_file_label_saved_and_unsaved', async () => {
  const api = setup();
  assert.equal(api.fileLabelState().state, 'unsaved', 'data, never saved');
  const snap = JSON.parse(JSON.stringify(await api.buildSnapshot()));
  api.openSnapshotData(snap, 'Week_WeeklySnapshot.json');
  assert.deepEqual(JSON.parse(JSON.stringify(api.fileLabelState())), { text: 'Week_WeeklySnapshot.json', state: 'saved' });
  api.setToolSetting('wowHours', 9);
  assert.equal(api.fileLabelState().state, 'unsaved', 'any change marks it');
  assert.match(PAGE, /id="moreMenu"[\s\S]*?openHistory\(\)[\s\S]*?openSettings\(\)[\s\S]*?toggleTheme\(\)/, 'History, Settings and Dark mode in More');
});

test('fc126_settings_advanced', () => {
  const api = setup();
  const h = api._settingsAdvancedHtml();
  assert.match(h, /Payroll report columns/); assert.match(h, /class="rc-chip /);
  assert.match(h, /Names on exports/); assert.match(h, /File labels/); assert.match(h, /setEntityFileLabel\(0,/);
  assert.match(h, /_fc24MakeCopy\(\)/);
  api.renderFc00013PreviewPanel();
  const pv = api.__sandbox.document.getElementById('fc13PreviewHost').innerHTML;
  assert.doesNotMatch(pv, /Make editable copy/); assert.doesNotMatch(pv, /class="rc-chip /);
  assert.match(pv, /Settings → Advanced/);
});

test('fc127_tab_directions_only_in_guide_mode', () => {
  const api = setup();
  assert.match(PAGE, /\.instructions\{display:none\}/);
  const g = api._tabGuideHtml('intake');
  ['Screenshot EasyClocking', 'Upload the week', 'Check the sort', 'Let OCR finish', 'Check every card', 'Approve the clock-ins'].forEach(t => assert.ok(g.includes(t), t));
  assert.match(g, /Next: Payroll →/);
  assert.match(api._tabGuideHtml('exports'), /Review the export tables/);
  assert.match(api._tabGuideHtml('start'), /Start from last week/);
});

test('fc128_break_for_all_entities', () => {
  const api = setup();
  api.entities.forEach(e => { e.breakMinutes = 0; e.breakMinutesSet = false; });
  assert.match(api._breakAllHtml(), /Break minutes per shift, all entities/);
  assert.equal(api.applyBreakAll(''), false, 'a value first');
  assert.equal(api.applyBreakAll(30), true);
  assert.ok(api.entities.every(e => e.breakMinutes === 30 && e.breakMinutesSet));
  api.undoCheckpoint();
  assert.ok(api.entities.every(e => e.breakMinutes === 0), 'one Undo for all');
});

test('fc130_131_progress_entity_tabs_and_folds', () => {
  const api = setup();
  const e = api.entities[0];
  api.ensureIntakeState(e);
  const r1 = api.processReviewRow({ empName: 'Avery Atest', date: '2026-08-10', clockIn1: '08:00', clockOut1: '17:00', clockIn2: '', clockOut2: '', confidence: 0.95, source: 'TC', originalName: 'a.jpg' }, e);
  const r2 = api.processReviewRow({ empName: 'Avery Atest', date: '2026-08-11', clockIn1: '08:00', clockOut1: '17:00', clockIn2: '', clockOut2: '', confidence: 0.95, source: 'TC', originalName: 'a.jpg' }, e);
  e.intake.reviewRows.push(r1, r2); api.approveReviewRow(r1.id);
  assert.deepEqual(JSON.parse(JSON.stringify(api.intakeProgress(e))), { total: 2, approved: 1, need: api.intakeProgress(e).need, left: 1, pct: 50, done: false });
  assert.match(api.renderReviewSummary(e), /1 of 2 rows approved/);
  assert.match(api._intakeTabsHtml(), /Alpha Test <span class="ip-badge ip-open">1\/2<\/span>/);
  api.approveReviewRow(r2.id);
  assert.match(api.renderReviewSummary(e), /✓ All 2 rows approved/);
  assert.match(api._intakeTabsHtml(), /Alpha Test <span class="ip-badge ip-done">✓ Done<\/span>/);
  api.setTab('intake');
  const h = api.__sandbox.document.getElementById('intakeContent').innerHTML;
  assert.match(h, /<details class="intake-fold" id="weekDropFold" ontoggle/, 'the week folder box folded once rows are in');
  assert.match(h, /<details class="intake-fold intake-upload" id="intakeUpload_0" ontoggle/, 'the upload area folded after OCR');
  assert.match(h, /id="intakeBlock_1" style="display:none"/, 'one entity at a time');
  api.setIntakeEntity(1);
  assert.equal(api.getActiveIntakeIdx(), 1);
});

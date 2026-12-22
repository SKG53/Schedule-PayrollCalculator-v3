// FC-00113 to FC-00120: the pay-date line toggles, the reorganized export preview, numbered export
// cards, the Weekly Payroll Packet, the Weekly Snapshot name, Guide Mode, dark mode and the Read me.
// Invented names and figures only.
const test = require('node:test');
const assert = require('node:assert/strict');
const { setup, completeAccountant } = require('./fc70-helpers');

const html = (api, id) => { api.renderDownloadsPanel(); return api.__sandbox.document.getElementById(id || 'downloadsHost').innerHTML; };

// ---------- FC-00113 ----------
test('fc113_pay_date_line_toggles_for_report_and_accountant', async () => {
  const api = setup();
  completeAccountant(api, '2026-08-20');
  api.setPayDateByHand && api.setPayDateByHand('cash', '2026-08-21');
  assert.equal(api.payDatesShown('report'), true);
  assert.ok(api._reportDatesLine().startsWith('Deposit paid'));
  assert.equal(api.setPayDatesShown('report', false), true);
  assert.equal(api.getToolSetting('reportPayDates'), 'Hide');
  assert.equal(api._reportDatesLine(), '');
  const m = api._fc13PreviewModel();
  assert.equal(m.rows.some(r => r.kind === 'note' && /Deposit paid/.test(r.cells[0])), false, 'no line on the preview');
  await api.exportCombinedPdf();
  const doc = api.__sandbox.__lastAutoTableCalls.slice(-1)[0].doc;
  assert.equal(doc.__texts.some(t => /Deposit paid/.test(t.text)), false, 'no line on the PDF');
  // The accountant file keeps its own line until it is turned off too.
  assert.ok(api._acctSpec().datesLine.startsWith('Deposit paid'));
  api.setPayDatesShown('acct', false);
  assert.equal(api._acctSpec().datesLine, '');
  assert.equal(api.acctSelfCheck().ok, true);
  // Both ride in the Tool Settings file, as Show / Hide, and read back.
  const rows = api._toolSettingsRows();
  assert.ok(rows.some(r => r[0] === 'Payroll report · Pay-date line' && r[1] === 'Hide'));
  assert.ok(rows.some(r => r[0] === 'Accountant file · Pay-date line' && r[1] === 'Hide'));
  api._ingestToolSettings([['Payroll report · Pay-date line', 'show'], ['Accountant file · Pay-date line', 'Yes']]);
  assert.equal(api.payDatesShown('report'), true);
  assert.equal(api.payDatesShown('acct'), true);
});

// ---------- FC-00114 ----------
test('fc114_preview_controls_and_totals', () => {
  const api = setup();
  api.addBonus(0, 'Avery Atest', { type: 'specialty', amount: 50, pay: 'deposit' });
  api.renderFc00013PreviewPanel();
  const h = api.__sandbox.document.getElementById('fc13PreviewHost').innerHTML;
  assert.match(h, /class="pv-controls pv-opts"/); // FC-00135
  assert.match(h, />Show</); assert.match(h, />On the report</); assert.match(h, /class="pv-lbl">Columns/);
  assert.match(h, />ALL</); assert.match(h, /Accountant file/); // FC-00121
  assert.match(h, /Pay-date line/); assert.match(h, /Entities in combined:/); assert.match(h, /Bonus table:/);
  const t = api.previewTotals();
  assert.equal(t.people, 6);
  assert.equal(t.total, 525 + 510 + 510 + 150 + 532 + 320);
  assert.equal(t.bonuses.amount, 50);
  assert.equal(t.paid.deposit, Math.round((t.deposit + 50) * 100) / 100);
  assert.match(h, /class="pv-tiles"/); // FC-00137: the totals as tiles
  // One entity: its own totals.
  api.setPreviewKey('payroll:1');
  assert.equal(api.previewTotals().people, 1);
  assert.equal(api.previewTotals().total, 320);
  // The accountant file: pay, bonuses by deposit, total deposits.
  completeAccountant(api);
  api.setPreviewKey('accountant');
  const a = api.previewTotals();
  assert.equal(a.acct, true);
  assert.equal(a.bonuses, 50);
  assert.equal(a.deposits, Math.round((a.pay + 50) * 100) / 100);
});

// ---------- FC-00115 ----------
test('fc115_numbered_cards_one_payroll_card_no_batch_red_pdf', () => {
  const api = setup();
  const h = html(api);
  const nums = [...h.matchAll(/class="exp-num">(\d)<\/span>([^<]+)</g)].map(m => m[1] + ' ' + m[2]);
  assert.deepEqual(nums, ['1 Payroll report', '2 Reviewed timecards', '3 Accountant file', '4 Employee Register', '5 Weekly Snapshot']);
  assert.doesNotMatch(h, /In batch/);
  assert.match(h, /class="btn btn-pdf"/);
  assert.equal((h.match(/data-key="payroll:/g) || []).length, 0, 'per-entity cards are the dropdown');
  assert.match(h, /onchange="setPayCardKey\(this.value\)"/);
  // The dropdown and the preview follow each other.
  api.setPayCardKey('payroll:1');
  assert.equal(api.payCardKey(), 'payroll:1');
  assert.match(html(api), /data-key="payroll:1"/);
  api.setPreviewKey('payroll');
  assert.equal(api.payCardKey(), 'payroll');
  api.setPreviewKey('accountant');
  assert.equal(api.payCardKey(), 'payroll', 'the accountant view leaves the card as it was');
  // Every file can still be downloaded alone.
  assert.equal(typeof api.exportCardNow, 'function');
});

// ---------- FC-00116 ----------
test('fc116_weekly_payroll_packet_folders_and_name', async () => {
  const api = setup();
  completeAccountant(api);
  assert.equal(api.defaultPacketName(), 'TNG Weekly PR 08.09.26-08.15.26');
  const plan = api.packetPlan().map(p => p.folder + ' ' + p.fmt);
  assert.deepEqual(plan, [
    '1 Payroll Report Combined xlsx', '1 Payroll Report Combined pdf',
    '1 Payroll Report Combined/Entity Reports/Alpha Test xlsx', '1 Payroll Report Combined/Entity Reports/Alpha Test pdf',
    '1 Payroll Report Combined/Entity Reports/Beta Test xlsx', '1 Payroll Report Combined/Entity Reports/Beta Test pdf',
    '2 Reviewed Timecards xlsx', '3 Accountant File xlsx', '3 Accountant File pdf', '4 Employee Register xlsx', '5 Weekly Snapshot json']); // FC-00124: no Tool Settings file
  const zips = [], saved = [];
  api.__sandbox.JSZip = class { constructor() { this.files = {}; zips.push(this); } file(n, d) { this.files[n] = d; } async generateAsync() { return new api.__sandbox.Blob(); } };
  api.__sandbox.URL = { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} };
  const doc = api.__sandbox.document, ce = doc.createElement;
  doc.createElement = (t) => { const el = ce.call(doc, t); if (t === 'a') el.click = () => saved.push(el.download); return el; };
  const pk = await api.downloadPacket();
  assert.deepEqual(pk.missing, ['Reviewed timecards (Excel)'], 'the fixture has hours but no timecard rows to list');
  assert.deepEqual(saved, ['TNG Weekly PR 08.09.26-08.15.26.zip']);
  const paths = Object.keys(zips[0].files);
  assert.equal(paths.length, 10);
  assert.ok(paths.every(p => p.startsWith('TNG Weekly PR 08.09.26-08.15.26/')), 'one folder inside');
  assert.ok(paths.some(p => /\/1 Payroll Report Combined\/Entity Reports\/Beta Test\/.+\.pdf$/.test(p)));
  assert.ok(paths.some(p => /\/5 Weekly Snapshot\/.+_WeeklySnapshot\.json$/.test(p)));
  // The name is editable for the week; Reset goes back.
  assert.equal(api.setPacketName('Week 33 packet.zip'), true);
  assert.equal(api.packetName(), 'Week 33 packet');
  api.setPacketName('');
  assert.equal(api.packetName(), 'TNG Weekly PR 08.09.26-08.15.26');
  assert.match(html(api), /Download Weekly Payroll Packet/);
});

test('fc116_a_file_that_cannot_be_written_is_named', async () => {
  const api = setup(); // no deposit pay date: the accountant file is not complete
  const pk = await api.buildPacketFiles(() => {});
  assert.deepEqual(pk.missing, ['Reviewed timecards (Excel)', 'Accountant file (Excel)', 'Accountant file (PDF)']);
  assert.ok(pk.files.length > 0);
});

// ---------- FC-00117 ----------
test('fc117_weekly_snapshot_name_and_old_files_open', async () => {
  const api = setup();
  const d = api._syncDownloads().find(x => x.key === 'snapshot');
  assert.equal(d.label, 'Weekly Snapshot');
  assert.ok(api.defaultFileBase('snapshot').endsWith('_WeeklySnapshot'));
  const snap = await api.buildSnapshot();
  const r = await api.openSnapshotData(JSON.parse(JSON.stringify(snap)), 'Alpha_0809to0815_Snapshot.json');
  assert.equal(r.ok, true, 'an older "Snapshot" file still opens');
});

// ---------- FC-00118 ----------
test('fc118_guide_mode_steps_ticks_and_toggle', () => {
  const api = setup();
  const st = api.guideStatus();
  assert.equal(st.length, 14);
  assert.deepEqual(st.map(s => s.n), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
  const by = Object.fromEntries(st.map(s => [s.id, s]));
  assert.equal(by.open.done, true);
  assert.equal(by.schedules.done, true, 'the fixture has schedules');
  assert.equal(by.breaks.done, true, 'every entity has its break set');
  assert.equal(by.easyclock.done, false); assert.equal(by.easyclock.auto, false, 'ticked by hand');
  api.guideTick('easyclock', true);
  assert.equal(api.guideStatus().find(s => s.id === 'easyclock').done, true);
  assert.equal(api.guideOn(), false);
  api.setGuideMode(true);
  assert.equal(api.guideOn(), true);
  assert.equal(api.__sandbox.localStorage.getItem('tng_guide'), '1', 'a browser preference');
  const g = api._guideHtml();
  assert.match(g, /When something is off/);
  assert.match(g, /Gemini/);
  assert.match(g, /guideGo\('register'\)/);
  api.setGuideMode(false);
  assert.equal(api.guideOn(), false);
  // Ticks are never in a file.
  return api.buildSnapshot().then(s => assert.equal(JSON.stringify(s).includes('easyclock'), false));
});

// ---------- FC-00119 ----------
test('fc119_dark_mode_is_a_browser_preference', async () => {
  const api = setup();
  assert.equal(api.currentTheme(), 'light');
  assert.equal(api.toggleTheme(), 'dark');
  assert.equal(api.__sandbox.localStorage.getItem('tng_theme'), 'dark');
  assert.equal(api.toggleTheme(), 'light');
  const snap = await api.buildSnapshot();
  assert.equal(JSON.stringify(snap).includes('tng_theme'), false, 'not in the snapshot');
});

// ---------- FC-00120 ----------
test('fc120_readme_in_settings', () => {
  const fs = require('node:fs');
  const page = fs.readFileSync(require('node:path').join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(page, /id="readmeOverlay"/);
  assert.match(page, /onclick="openReadme\(\)"/);
  ['The weekly run', 'Settings and OCR models', 'How the code is written', 'Where the code is stored', 'Timecard model', 'GitHub'].forEach(t => assert.ok(page.includes(t), t));
  const api = setup();
  assert.equal(typeof api.openReadme, 'function');
  assert.equal(typeof api.closeReadme, 'function');
});

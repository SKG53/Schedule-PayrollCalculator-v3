// FC-00059: one Exports panel. Every report is a card with its own Excel / PDF buttons; the
// combined payroll report covers the entities ticked on its card; every entity has its own
// payroll report with the same columns and formatting; a batch of ticked files downloads as
// files or one zip. One export preview (the old all-entity preview merged into it) shows the
// report exactly as written, every number column totalled.
const test = require('node:test');
const assert = require('node:assert/strict');
const { webcrypto } = require('node:crypto');
const { loadApp, resetToSingleEntity } = require('./load-app');
const { xlNum } = require('./xl-helpers');

const WEEK = ['Aug 9 2026', 'Aug 10 2026', 'Aug 11 2026', 'Aug 12 2026', 'Aug 13 2026', 'Aug 14 2026', 'Aug 15 2026'];
const SCHED_HDR = ['Name', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const shift = ['OFF', '9:00-17:00', 'OFF', 'OFF', 'OFF', 'OFF', 'OFF'];
function setup() {
  const api = loadApp();
  api.__sandbox.alert = () => {};
  api.__sandbox.confirm = () => true;
  api.__sandbox.crypto = webcrypto;
  const a = resetToSingleEntity(api, { id: 0, name: 'NIRVANA 11TH', employees: [], dateLabels: WEEK, breakMinutes: 0, breakMinutesSet: true });
  api._syncEntityCode(a);
  api.entities.push({ id: 1, name: 'HEFNER', code: '', employees: [], dateLabels: WEEK.slice(), newDateLabels: ['', '', '', '', '', '', ''], newWeekStartVal: '', breakMinutes: 0, breakMinutesSet: true, actualDays: [], intake: null });
  api._syncEntityCode(api.entities[1]);
  api.parseSchedule([SCHED_HDR, ['Ann Able', ...shift]], 0);
  api.parseSchedule([SCHED_HDR, ['Bo Best', ...shift], ['Cy Cole', ...shift]], 1);
  api.entities.forEach(e => { e.dateLabels = WEEK.slice(); api.ensureIntakeState(e); });
  const rows = [];
  [[0, 'Ann Able', '17:00'], [1, 'Bo Best', '17:00'], [1, 'Cy Cole', '13:15']].forEach(([i, n, out]) => {
    const e = api.entities[i];
    const r = api.processReviewRow({ empName: n, date: '2026-08-10', clockIn1: '09:00', clockOut1: out, confidence: 0.95, source: 'TC', originalName: 'x.jpg' }, e);
    e.intake.reviewRows.push(r); rows.push(r);
    api.dispatch({ type: 'wage', screen: 'payroll', target: { kind: 'employee', entity: e.id, id: api.wKey(e.id, n), field: 'wage' }, from: null, to: 15, meta: { empName: n } });
    api.approveReviewRow(r.id);
  });
  api.syncActualsFromReview();
  api._rerenderAll();
  const saved = [];
  api.__sandbox.document.createElement = () => { const el = { style: {}, click() { saved.push(el.download); } }; return el; };
  require('./fc70-helpers').completeAccountant(api); // FC-00085: the accountant file is written only when complete
  return { api, rows, saved };
}
const report = (api) => api.__lastExcelWorkbook.worksheets.find(w => w.name === 'Report');
// FC-00080: the people are the rows with a Method (Employee is the first column, Method the third).
const names = (ws) => ws.rows.filter(r => r && r[1] && typeof r[1].value === 'string' && r[3] && r[3].value && r[3].value !== 'Method').map(r => r[1].value);

test('test_cards_with_excel_and_pdf_buttons_one_place', () => {
  const { api } = setup();
  api.renderDownloadsPanel();
  const html = api.__sandbox.document.getElementById('downloadsHost').innerHTML;
  assert.match(html, /<h3>Exports<\/h3>/);
  // FC-00115: one payroll card; each entity's report is its dropdown, with the same buttons.
  for (const k of ['payroll', 'payroll:0', 'payroll:1']) {
    api.setPayCardKey(k);api.renderDownloadsPanel();const h2 = api.__sandbox.document.getElementById('downloadsHost').innerHTML;
    assert.ok(h2.includes(`exportCardNow('${k}','xlsx')`) && h2.includes(`exportCardNow('${k}','pdf')`), k + ' has Excel and PDF buttons');
  }
  api.setPayCardKey('payroll');
  assert.ok(html.includes("exportCardNow('timecards','xlsx')"));
  assert.ok(html.includes("exportCardNow('settings','xlsx')"));
  assert.match(html, /Include per-day breaks/, 'the settings export option lives on its card');
  assert.match(html, /Download Weekly Payroll Packet/, 'FC-00116: the packet saves several at once (In batch is gone, FC-00115)');
  // The old per-report button block and the second Export Settings button are gone from the page.
  const page = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'index.html'), 'utf8');
  assert.ok(!/>Export Settings \(\.xlsx\)</.test(page), 'settings export only on its card');
});

test('test_entity_report_has_only_that_entity', async () => {
  const { api, saved } = setup();
  const files = await api.exportCardNow('payroll:1', 'xlsx');
  assert.deepEqual(saved, ['Hefner_0809to0815_AllEmployeesPayroll.xlsx']);
  assert.equal(files.length, 1);
  const ws = report(api);
  assert.match(ws.rows[1][1].value, /^PAYROLL REPORT — HEFNER/);
  assert.deepEqual(names(ws).sort(), ['BO BEST', 'CY COLE']);
  const grand = ws.rows.find(r => r && r[1] && r[1].value === 'HEFNER TOTAL');
  assert.equal(xlNum(grand[api.COMBINED_COLS.total + 1]), 15 * 8 + 15 * 4.25, 'the total is this entity only');
  assert.ok(!ws.rows.some(r => r && r[1] && /^GRAND TOTAL/.test(r[1].value)), 'FC-00080: one entity, no grand total');
  assert.equal(api.getExportScope(), null, 'scope is put back after the export');
});

test('test_combined_report_for_ticked_entities', async () => {
  const { api, saved } = setup();
  await api.exportCardNow('payroll', 'xlsx');
  assert.match(report(api).rows[1][1].value, /^COMBINED PAYROLL REPORT/);
  assert.deepEqual(names(report(api)).sort(), ['ANN ABLE', 'BO BEST', 'CY COLE']);
  api.setCombinedEntity(1, false);
  await api.exportCardNow('payroll', 'xlsx');
  assert.equal(saved.at(-1), 'Nirvana_0809to0815_AllEmployeesPayroll.xlsx', 'named after the ticked entities');
  assert.deepEqual(names(report(api)), ['ANN ABLE']);
  assert.match(report(api).rows[1][1].value, /^PAYROLL REPORT — NIRVANA 11TH/);
});

test('test_entity_pdf_fits_and_has_only_that_entity', async () => {
  const { api, saved } = setup();
  const n0 = api.__lastAutoTableCalls.length;
  await api.exportCardNow('payroll:0', 'pdf');
  assert.deepEqual(saved, ['Nirvana_0809to0815_AllEmployeesPayroll.pdf']);
  const body = api.__lastAutoTableCalls.slice(n0).flatMap(c => c.options.body);
  const cells = body.map(r => (r[0] && typeof r[0] === 'object' ? r[0].content : r[0]));
  assert.ok(cells.includes('ANN ABLE') && !cells.includes('BO BEST'));
});

test('test_stop_asks_only_about_the_exported_entity', async () => {
  const { api, rows, saved } = setup();
  api.unapproveReviewRow(rows[1].id); // a HEFNER row
  await api.exportCardNow('payroll:0', 'xlsx');
  assert.equal(api.payGateIsOpen(), false, 'a NIRVANA-only report does not stop on a HEFNER row');
  assert.equal(saved.length, 1);
  await api.exportCardNow('payroll:1', 'xlsx');
  assert.equal(api.payGateIsOpen(), true, 'the HEFNER report asks first');
  assert.equal(api.unpaidReviewRows().length, 1);
  api.payGateLeaveOut(api.unpaidReviewRows()[0].row.id);
  await new Promise(r => setTimeout(r, 0));
  assert.equal(saved.at(-1), 'Hefner_0809to0815_AllEmployeesPayroll.xlsx', 'the waiting export runs, same entity');
});

test('test_batch_zip_with_entity_reports', async () => {
  const { api, saved } = setup();
  const zips = [];
  api.__sandbox.JSZip = class { constructor() { this.files = {}; zips.push(this); } file(n, d) { this.files[n] = d; } async generateAsync() { return new api.__sandbox.Blob(); } };
  api.setDownloadTick('payroll:1', 'xlsx', true);
  api.setDownloadTick('snapshot', 'json', false);
  await api.downloadZip();
  assert.equal(saved.length, 1);
  assert.deepEqual(Object.keys(zips[0].files).sort(), [
    'Hefner_0809to0815_AllEmployeesPayroll.xlsx', 'Nirvana_Hefner_0809to0815_AccountantFile.xlsx',
    'Nirvana_Hefner_0809to0815_AllEmployeesPayroll.pdf', 'Nirvana_Hefner_0809to0815_AllEmployeesPayroll.xlsx',
    'Nirvana_Hefner_0809to0815_EmployeeRegister.xlsx', 'Nirvana_Hefner_0809to0815_AllEmployeesTimecards.xlsx'].sort());
});

test('test_one_preview_in_export_format', () => {
  const { api } = setup();
  api.renderPayroll();
  const doc = api.__sandbox.document;
  assert.equal(doc.getElementById('allEntityPreviewHost').innerHTML, '', 'the separate all-entity preview is gone');
  const m = api._fc13PreviewModel();
  assert.deepEqual(m.headers, api.COMBINED_HEADERS);
  const C = api.COMBINED_COLS;
  const cy = m.rows.find(r => r.kind === 'data' && r.cells[0] === 'CY COLE');
  assert.equal(cy.cells[C.hours], '4.25', 'decimal hours');
  assert.ok(!m.headers.includes('H:MM'), 'no H:MM column (FC-00065)');
  const sub = m.rows.filter(r => r.kind === 'subtotal');
  assert.ok(sub.every(r => r.cells[C.hours] && r.cells[C.total]), 'hours and actual total are totalled');
  assert.equal(C.final, undefined, 'FC-00071: no Rounded Final unless included');
  // The preview can show one entity's report instead.
  api.setPreviewKey('payroll:1');
  const m1 = api._fc13PreviewModel();
  assert.match(m1.rows[0].cells[0], /^PAYROLL REPORT — HEFNER/);
  assert.ok(!m1.rows.some(r => r.kind === 'data' && r.cells[0] === 'ANN ABLE'));
});

test('test_preview_flags_unconfirmed_off_schedule_person', () => {
  const { api } = setup();
  const e = api.entities[0];
  const r = api.processReviewRow({ empName: 'Zed Newby', date: '2026-08-10', clockIn1: '09:00', clockOut1: '12:00', confidence: 0.95, source: 'TC', originalName: 'z.jpg' }, e);
  e.intake.reviewRows.push(r); api.approveReviewRow(r.id); api.syncActualsFromReview();
  const m = api._fc13PreviewModel();
  const z = m.rows.find(x => x.kind === 'data' && /ZED/.test(x.cells[0]));
  assert.match(z.flag, /not confirmed/, 'flagged on screen, as the old all-entity preview did');
  assert.match(api.renderPayrollExportPreviewHtml(), /not confirmed/);
});

// Review fix: two card clicks in a row (the second before the first file is written) run one
// after the other; afterwards every screen covers all entities again, and each file has its own.
test('test_overlapping_card_exports_leave_no_scope_behind', async () => {
  const { api, saved } = setup();
  await Promise.all([api.exportCardNow('payroll:0', 'xlsx'), api.exportCardNow('payroll:1', 'xlsx')]);
  assert.equal(api.getExportScope(), null);
  assert.deepEqual(api._collectExportData().map(d => d.entityName), ['NIRVANA 11TH', 'HEFNER']);
  assert.deepEqual(saved, ['Nirvana_0809to0815_AllEmployeesPayroll.xlsx', 'Hefner_0809to0815_AllEmployeesPayroll.xlsx']);
  assert.ok(api.downloadStatus('payroll:1').ok, 'the other card is not "No payroll rows yet"');
});

// Review fix: a one-entity export does not ask about another entity's unconfirmed break.
test('test_entity_export_asks_only_about_its_own_break', async () => {
  const { api } = setup();
  api.entities[1].breakMinutesSet = false;
  const asked = [];
  api.__sandbox.confirm = (m) => { asked.push(m); return true; };
  await api.exportCardNow('payroll:0', 'xlsx');
  assert.equal(asked.filter(m => /Break minutes not confirmed/.test(m)).length, 0);
  await api.exportCardNow('payroll:1', 'xlsx');
  assert.equal(asked.filter(m => /Break minutes not confirmed for: HEFNER/.test(m)).length, 1);
});

// Review fix: two entities with the same file label never overwrite each other in the zip.
test('test_same_file_names_get_a_number', async () => {
  const { api } = setup();
  api.entities[1].name = 'NIRVANA 11TH';
  api._syncDownloads();
  const out = await api._buildFiles([{ key: 'payroll:0', fmt: 'xlsx' }, { key: 'payroll:1', fmt: 'xlsx' }]);
  const n = out.map(f => f.name);
  assert.equal(new Set(n).size, 2, JSON.stringify(n));
});

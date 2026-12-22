// FC-00069: "Scheduled, no approved punches" shows each day in its own box with that day's
// scheduled shift and a count; a box goes to that day on the person's tab. Invented data only.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp, resetToSingleEntity } = require('./load-app');

const WEEK = ['Aug 9 2026', 'Aug 10 2026', 'Aug 11 2026', 'Aug 12 2026', 'Aug 13 2026', 'Aug 14 2026', 'Aug 15 2026'];
const SH = ['2:30PM-9:45PM', '8:20AM-4:50PM', 'OFF', '8:20AM-4:50PM', 'OFF', '1:10PM-7:40PM', 'OFF'];
function setup() {
  const api = loadApp({ savedNames: true });
  api.__sandbox.alert = () => {}; api.__sandbox.confirm = () => true;
  const e = resetToSingleEntity(api, { id: 0, name: 'Alpha Test', employees: [{ name: 'Avery', shifts: SH }], dateLabels: WEEK, breakMinutes: 0, breakMinutesSet: true });
  api._syncEntityCode(e); api.ensureIntakeState(e);
  const r = api.processReviewRow({ empName: 'Avery', date: '2026-08-10', clockIn1: '09:00', clockOut1: '17:00', clockIn2: '', clockOut2: '', confidence: 0.95, source: 'TC', originalName: 'a.jpg' }, e);
  e.intake.reviewRows.push(r); api.approveReviewRow(r.id);
  api.setTab('intake');
  e.intake.activeEmpTab = 'Avery';
  return { api, e };
}

// FC-00129: the red boxes became day tiles: every day of the week, scheduled against punched.
test('test_one_box_per_missing_day', () => {
  const { api, e } = setup();
  const html = api.renderReviewTableHtml(e, 0);
  assert.equal((html.match(/class="day-tile /g) || []).length, 7, 'one tile per day of the week');
  assert.equal((html.match(/class="day-tile st-missing"/g) || []).length, 3, 'Sun, Wed and Fri: scheduled, no punches');
  assert.equal((html.match(/class="day-tile st-ok"/g) || []).length, 1, 'Mon: approved');
});

test('test_box_shows_scheduled_shift', () => {
  const { api, e } = setup();
  const t = api.dayTilesData(e, 0, 'Avery');
  assert.equal(t[0].shift, '2:30PM-9:45PM'); assert.equal(t[0].state, 'missing'); assert.equal(t[0].sched, 7.25);
  assert.equal(t[1].state, 'ok'); assert.equal(t[1].act, 8);
  assert.equal(t[2].state, 'off');
  assert.match(api.renderReviewTableHtml(e, 0), /data-iso="2026-08-09"[^>]*title="[^"]*scheduled 2:30PM-9:45PM"/);
});

test('test_count_matches_boxes', () => {
  const { api, e } = setup();
  // A row read but not approved is amber (to approve), not red.
  const r = api.processReviewRow({ empName: 'Avery', date: '2026-08-12', clockIn1: '08:20', clockOut1: '16:50', clockIn2: '', clockOut2: '', confidence: 0.95, source: 'TC', originalName: 'b.jpg' }, e);
  e.intake.reviewRows.push(r);
  const t = api.dayTilesData(e, 0, 'Avery');
  assert.equal(t[3].state, 'pending');
  assert.equal(api.scheduledNoPunchDays(e, 'Avery').length, 3, 'still unpaid until approved (FC-00051 unchanged)');
});

test('test_click_targets_day_row', () => {
  const { api, e } = setup();
  const html = api.renderReviewTableHtml(e, 0);
  assert.match(html, /onclick="scrollToReviewDay\('2026-08-12'\);return false"/);
  assert.match(html, /<tr class="day-head"><td colspan="\d+" data-iso="2026-08-12">/, 'the day row it goes to carries the date');
  assert.equal(api.scrollToReviewDay('2026-08-12'), false, 'no page in the test harness: nothing to scroll, no error');
});

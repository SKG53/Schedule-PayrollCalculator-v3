// FC-00105: the Payroll tab's Bonuses and Paid-without-a-schedule panels use the tool's look
// (the Register tab's boxes, lists and small buttons). Styles only. Invented names only.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { setup } = require('./fc70-helpers');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const css = html.slice(0, html.indexOf('</style>'));
const rule = (sel) => { const m = css.match(new RegExp('(^|\\n|\\})' + sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\{([^}]*)\\}')); return m ? m[2] : null; };

test('test_bonus_panel_is_a_card_in_the_tool_colours', () => {
  const r = rule('.bonus-panel');
  assert.ok(r, 'a .bonus-panel rule');
  assert.match(r, /background:var\(--surface\)/);
  assert.match(r, /border:1px solid var\(--border\)/);
  assert.doesNotMatch(r, /#F59E0B|#FFFBEB/, 'no orange box on cream');
  assert.doesNotMatch(rule('.bonus-person'), /#FDE68A/);
});

test('test_payroll_tab_controls_have_the_register_look', () => {
  assert.ok(rule('.mini-btn'), 'small buttons styled everywhere, not only in some tables');
  assert.match(rule('.mini-btn'), /font-family:'Outfit'/);
  const boxes = css.split('\n').find(l => l.startsWith('.bonus-panel select,'));
  assert.ok(boxes, 'one rule for the panels\' boxes and lists');
  ['.bonus-panel select', '.bonus-panel input[type=number]', '.bonus-panel input[type=text]', '.ns-pay select', '.ns-pay input[type=number]', '.paydates-bar input[type=date]', '.fc13-preview-choose select', '.dl-names select']
    .forEach(s => assert.ok(boxes.includes(s), s));
  assert.match(boxes, /border-radius:8px/);
  assert.match(boxes, /font-family:'Outfit'/);
  assert.match(rule('.break-detail-row input[type=text]'), /font-family:'Outfit'/);
});

test('test_panels_render_with_the_styled_controls_and_pay_unchanged', () => {
  const api = setup();
  const before = api.bonusTotals(0, 'Avery Atest');
  api.addBonus(0, 'Avery Atest', { type: 'monthly', amount: 30, pay: 'deposit' });
  api.openBonusEditor(0, 'Avery Atest');
  const h = api.__sandbox.document.getElementById('bonusPanel').innerHTML;
  assert.match(h, /class="bonus-panel"/);
  assert.match(h, /class="mini-btn"[^>]*>Add bonus</);
  assert.equal(before.total, 0);
  assert.equal(api.bonusTotals(0, 'Avery Atest').total, 30);
});

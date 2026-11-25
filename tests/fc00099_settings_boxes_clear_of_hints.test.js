// FC-00099: in Settings, the "Images read at once" number box and the Auto-retry tick box sit above
// their hint lines instead of on top of them (the hints pull up 10 px under a box that has room).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('test_number_box_in_settings_is_styled_like_the_others', () => {
  assert.match(html, /#settingsOverlay input\[type=number\]\{display:block;width:120px;[^}]*margin-bottom:14px/);
  assert.ok(!/\.overlay-panel input\[type=number\]/.test(html), 'other panels\' number boxes stay inline');
});

test('test_auto_retry_row_leaves_room_for_its_hint', () => {
  assert.match(html, /#settingsOverlay label\.check-row\{margin-bottom:14px\}/);
  assert.match(html, /<label class="check-row"[^>]*>\s*<input type="checkbox" id="autoEscalateInput"/);
  // Every hint in Settings follows a box or row that has its own 14 px below it.
  const panel = html.slice(html.indexOf('id="settingsOverlay"'), html.indexOf('</div>', html.indexOf('id="hoursFmtInput"')));
  const before = panel.split('<p class="hint">').slice(0, -1).map(s => s.trim().split('\n').pop().trim());
  before.forEach(t => assert.match(t, /^(<input type="(password|number|text)"|<\/select>|<\/label>)/, t.slice(0, 60)));
});

// FC-00098: clicking a name to rename it: Enter saves once (one "Rename?" question, not two),
// Escape cancels (no question, no rename), leaving the box saves. Invented names only.
const test = require('node:test');
const assert = require('node:assert/strict');
const { setup } = require('./fc70-helpers');

function editName(api, keys) {
  const calls = [];
  api.__sandbox.confirm = msg => { calls.push(msg); return true; };
  const listeners = {};
  const input = { style: {}, value: '', focus() {}, select() {},
    addEventListener(t, f) { (listeners[t] = listeners[t] || []).push(f); } };
  const span = { dataset: { ent: '0', name: 'Avery Atest', screen: 'payroll' }, replaceWith() {} };
  const doc = api.__sandbox.document, gid = doc.getElementById, ce = doc.createElement;
  doc.getElementById = id => id === 'nm1' ? span : gid(id);
  doc.createElement = () => input;
  try {
    api._fc7StartNameEdit('nm1');
    input.value = 'Avery Ztest';
    const fire = (t, ev) => (listeners[t] || []).forEach(f => f(ev));
    keys.forEach(k => {
      if (k === 'blur') fire('blur', {});
      else fire('keydown', { key: k, preventDefault() {} });
    });
  } finally { doc.getElementById = gid; doc.createElement = ce; }
  return calls;
}
const names = api => Object.values(api.session.roster.byId).filter(r => r && r.entity === 0).map(r => r.canonical_name);

test('test_enter_then_blur_asks_once', () => {
  const api = setup();
  const calls = editName(api, ['Enter', 'blur']);
  assert.equal(calls.length, 1, 'one question');
  assert.ok(names(api).includes('Avery Ztest'));
});

test('test_escape_then_blur_cancels', () => {
  const api = setup();
  const calls = editName(api, ['Escape', 'blur']);
  assert.equal(calls.length, 0, 'no question');
  assert.ok(names(api).includes('Avery Atest') && !names(api).includes('Avery Ztest'), 'not renamed');
});

test('test_leaving_the_box_saves', () => {
  const api = setup();
  const calls = editName(api, ['blur']);
  assert.equal(calls.length, 1);
  assert.ok(names(api).includes('Avery Ztest'));
});

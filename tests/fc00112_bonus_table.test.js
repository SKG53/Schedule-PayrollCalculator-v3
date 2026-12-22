// FC-00112: bonuses in their own table. The payroll reports' main table is the pay before bonuses;
// this run's bonuses follow in their own table, with a summary (PAY, BONUSES, PAID). The accountant
// file's Gross Total is the pay; its deposit bonuses are listed below it. Invented names and figures.
const test = require('node:test');
const assert = require('node:assert/strict');
const { xlNum, xlFormulaMismatches } = require('./xl-helpers');
const { setup, completeAccountant } = require('./fc70-helpers');

// Avery: Deposit, 42.5 h × $12 = $525 (40 h + 2.5 OT). Bram: Cash, $510. Cora: Deposit + Cash ($300 deposit), $510.
// Dane: Contract Check, $150. Eden: Deposit, $532. Fern (Beta Test): Deposit, $320.
const withBonuses = () => {
  const api = setup();
  api.addBonus(0, 'Avery Atest', { type: 'specialty', amount: 50, pay: 'deposit', note: 'Inventory help' });
  api.addBonus(0, 'Bram Btest', { type: 'monthly', amount: 20.5, pay: 'cash' });
  api.addBonus(0, 'Cora Ctest', { type: 'weekly', amount: 25, pay: 'cash' });
  api.addBonus(0, 'Dane Dtest', { type: 'specialty', amount: 15, pay: 'contract' });
  api.addBonus(1, 'Fern Ftest', { type: 'specialty', amount: 40, pay: 'depcheck' });
  return api;
};
const dataRow = (m, name) => m.rows.find(r => r.kind === 'data' && r.cells[0] === name);

test('test_main_table_is_the_pay_before_bonuses', () => {
  const api = withBonuses();
  const m = api._fc13PreviewModel(), H = m.headers;
  assert.equal(H.indexOf('Bonus'), -1, 'no Bonus column on the main table');
  const cell = (n, h) => dataRow(m, n).cells[H.indexOf(h)];
  assert.equal(cell('Avery Atest', 'Total'), '$525.00');
  assert.equal(cell('Avery Atest', 'Deposit'), '$525.00');
  assert.equal(cell('Bram Btest', 'Cash'), '$510.00');
  assert.equal(cell('Cora Ctest', 'Cash'), '$210.00');
  assert.equal(cell('Dane Dtest', 'Check'), '$150.00');
  // What is paid did not change: the full breakdown keeps the bonuses.
  const full = api._collectExportData().flatMap(d => d.rows).find(r => r._empName === 'Avery Atest')._breakdown;
  assert.equal(full.deposit, 575);
  assert.equal(api.reportColumns().some(c => c.key === 'bonus'), false, 'Bonus left the column pool');
});

test('test_bonus_table_lines_groups_and_summary', () => {
  const api = withBonuses();
  const bm = api._reportBonusModel(api._reportData());
  assert.deepEqual(bm.cols, ['employee', 'paidBy', 'type', 'note', 'amount', 'deposit', 'check', 'cash', 'envelope']);
  assert.equal(bm.ents.length, 2);
  const alpha = bm.ents[0];
  assert.equal(alpha.entityName, 'Alpha Test');
  assert.deepEqual(JSON.parse(JSON.stringify(alpha.vals)), { amount: 111, deposit: 50, check: 15, cash: 46 }, 'Bram: $20.50 bonus, cash rounds 530.50 → 531, so $21 ($20.50 + $0.50 rounded with pay); Cora $25; Avery $50; Dane $15');
  const bram = alpha.groups[0].people.find(p => p.name === 'Bram Btest');
  assert.equal(bram.lines.length, 2);
  assert.equal(bram.lines[1].type, 'Rounded with pay');
  assert.equal(bram.lines[1].cash, 0.5);
  assert.equal(bram.envelope, 531, 'the whole cash: pay and bonus');
  const cora = alpha.groups[0].people.find(p => p.name === 'Cora Ctest');
  assert.equal(cora.envelope, 235, '$210 pay cash + $25 bonus');
  const fern = bm.ents[1].groups[0].people[0];
  assert.equal(fern.lines[0].paidBy, 'Deposit via Check');
  assert.equal(fern.lines[0].deposit, 40);
  // Summary: pay + bonuses = paid, to the cent, in every column.
  const paidNow = { deposit: 0, check: 0, cash: 0 };
  api._collectExportData().forEach(d => d.rows.forEach(r => { const p = api.payParts(r._breakdown); paidNow.deposit += p.deposit; paidNow.check += p.contract; paidNow.cash += p.cash; }));
  const S = Object.fromEntries(bm.summary.map(s => [s.key, s.vals]));
  assert.equal(S.paid.deposit, Math.round(paidNow.deposit * 100) / 100);
  assert.equal(S.paid.check, paidNow.check);
  assert.equal(S.paid.cash, paidNow.cash);
  assert.equal(S.paid.amount, Math.round((S.pay.amount + S.bonus.amount) * 100) / 100);
  // The preview shows the table under the main one.
  const pm = api._fc13PreviewModel();
  assert.ok(pm.bonusPreview);
  assert.ok(pm.bonusPreview.rows.some(r => r.cells[0] === 'PAID — PAY + BONUSES'));
  assert.ok(api.renderPayrollExportPreviewHtml().includes('BONUSES — PAID ON TOP OF THE PAY IN THE MAIN TABLE'));
});

test('test_executive_bonuses_have_their_own_block', () => {
  const api = setup({ exec: true });
  api.setRole(0, 'Gale Gtest', 'executive');
  api.addBonus(0, 'Gale Gtest', { type: 'specialty', amount: 100, pay: 'deposit' });
  api.addBonus(0, 'Avery Atest', { type: 'specialty', amount: 10, pay: 'deposit' });
  const bm = api._reportBonusModel(api._reportData());
  assert.deepEqual(bm.ents[0].groups.map(g => g.g), ['EMPLOYEES', 'EXECUTIVE']);
});

test('test_hidden_entity_is_not_listed_but_counted', () => {
  const api = withBonuses();
  assert.equal(api.getToolSetting('reportBonusHidden'), 'None');
  assert.equal(api.setBonusHidden(1, true), true);
  assert.equal(api.getToolSetting('reportBonusHidden'), 'Beta Test');
  const bm = api._reportBonusModel(api._reportData());
  assert.deepEqual(bm.ents.map(e => e.entityName), ['Alpha Test']);
  assert.equal(bm.hiddenEnts[0].vals.amount, 40);
  assert.ok(bm.summary.some(s => s.label === 'BONUSES NOT SHOWN — BETA TEST'));
  const S = Object.fromEntries(bm.summary.filter(s => s.key !== 'hidden').map(s => [s.key, s.vals]));
  assert.equal(S.paid.amount, Math.round((S.pay.amount + S.bonus.amount + 40) * 100) / 100);
  // It rides in the Tool Settings file.
  assert.ok(api._toolSettingsRows().some(r => r[0] === 'Payroll report · Bonuses hidden for' && r[1] === 'Beta Test'));
  api.setBonusHidden(1, false);
  assert.equal(api.getToolSetting('reportBonusHidden'), 'None');
});

test('test_no_bonus_means_no_table_and_no_sheet', async () => {
  const api = setup();
  assert.equal(api._reportBonusModel(api._reportData()), null);
  await api.exportCombinedExcel();
  assert.deepEqual(api.__lastExcelWorkbook.worksheets.map(w => w.name).includes('Bonuses'), false);
});

test('test_excel_bonuses_sheet_is_live_and_ties', async () => {
  const api = withBonuses();
  await api.exportCombinedExcel();
  const wb = api.__lastExcelWorkbook, ws = wb.worksheets.find(w => w.name === 'Report'), bs = wb.worksheets.find(w => w.name === 'Bonuses');
  assert.ok(bs, 'a Bonuses sheet');
  assert.deepEqual(xlFormulaMismatches(wb, ws).bad, []);
  assert.deepEqual(xlFormulaMismatches(wb, bs).bad, [], 'every bonus formula agrees');
  const C = api.COMBINED_COLS;
  const av = ws.rows.find(r => r && r[C.employee + 1] && r[C.employee + 1].value === 'Avery Atest');
  assert.equal(xlNum(av[C.total + 1]), 525);
  assert.equal(xlNum(av[C.deposit + 1]), 525);
  const paid = bs.rows.find(r => r && r[1] && r[1].value === 'PAID — PAY + BONUSES');
  const pay = bs.rows.find(r => r && r[1] && r[1].value === 'PAY — MAIN TABLE');
  assert.ok(String(pay[5].value.formula).includes("'Report'!"), 'PAY reads the main table live');
  const paidNow = { deposit: 0, cash: 0 };
  api._collectExportData().forEach(d => d.rows.forEach(r => { const p = api.payParts(r._breakdown); paidNow.deposit += p.deposit; paidNow.cash += p.cash; }));
  assert.equal(Math.round(xlNum(paid[6]) * 100) / 100, Math.round(paidNow.deposit * 100) / 100, 'Deposit paid');
  assert.equal(xlNum(paid[8]), paidNow.cash, 'Cash paid');
  assert.ok(ws.rows.some(r => r && r[1] && /on the Bonuses sheet/.test(String(r[1].value))), 'the report points to the sheet');
});

test('test_pdf_has_the_bonus_table', async () => {
  const api = withBonuses();
  await api.exportCombinedPdf();
  const t = (api.__sandbox.__lastAutoTableCalls || []).map(c => c.opts || c);
  assert.ok(t.some(x => JSON.stringify(x).includes('PAID — PAY + BONUSES')), 'the bonus table is in the PDF');
});

test('test_accountant_file_pay_then_deposit_bonuses', async () => {
  const api = withBonuses();
  completeAccountant(api);
  assert.equal(api.ACCT_COLS.some(c => c[0] === 'bonus'), false, 'no Bonus column');
  const data = api._acctData();
  const av = data[0].rows.find(r => r._empName === 'Avery Atest')._acct;
  assert.equal(av.payGross, 525);
  assert.equal(av.gross, 575, 'what the accountant deposits, for the tie-out');
  const bm = api._bonusModel(data, { acct: true });
  assert.deepEqual(bm.cols, ['employee', 'type', 'note', 'amount']);
  assert.equal(bm.all.amount, 90, 'Avery $50 + Fern $40 by deposit');
  assert.match(bm.ents[1].groups[0].people[0].lines[0].note, /paid by check/i);
  assert.equal(api.acctSelfCheck(data).ok, true, api.acctSelfCheck(data).problems.join('; '));
  assert.ok(api.acctTieOut(data).every(t => t.ok));
  await api.exportAccountantFile();
  const wb = api.__lastExcelWorkbook, ws = wb.worksheets[0];
  assert.deepEqual(xlFormulaMismatches(wb, ws).bad, []);
  const tot = ws.rows.find(r => r && r[1] && r[1].value === 'TOTAL DEPOSITS — PAY + BONUSES');
  const deposits = data.reduce((a, d) => a + d.rows.reduce((b, r) => b + r._acct.gross, 0), 0);
  assert.equal(Math.round(xlNum(tot[api.AC.gross + 1]) * 100) / 100, Math.round(deposits * 100) / 100);
});

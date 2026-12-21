# FC-00111 — Accountant override: a fixed weekly deposit, with the actual pay and the difference on the payroll report

**Date:** 2026-12-21 · **Slice:** M · **Risk:** Medium · **Status:** done · **Affected entities:** All

## What
A person can have an **Accountant amount**: a fixed weekly deposit that the accountant pays, whatever their hours come to.

1. **Where it is set:** a new field, "Accountant amount ($/week)", on the person's line in the Employee Register, with "from week of" (the first week it applies; a date inside a week means that week's Sunday). Blank = off. A new amount starts with this run's week unless a week is chosen. Saved in the register file (new last columns "Accountant Amount", "Accountant From") and the snapshot.
2. **What they are paid:** the Accountant amount, all by deposit. No cash and no check from the pay itself, whatever the hours. Pay Method and Deposit Amount stay as they were and are ignored while the amount applies. A bonus is still paid the way it is set (deposit, deposit via check, cash or contract check), on top of the amount.
3. **Payroll reports (combined, preview, Excel, PDF):** the row keeps the actual pay: Hours, Over time, Rate, Bonus and **Total = actual** (hours × rate + bonus, still a live formula in the Excel). Method shows Deposit. Deposit = the amount (+ deposit bonuses), Cash = cash bonuses only. Two new columns, **Accountant** (the amount) and **Difference** (Deposit + Check + Cash − Total, a live formula), show only when someone in the run has an amount; subtotals and grand totals sum them.
4. **Accountant file:** the person's line shows the amount as Salary and Gross, no hours (plus a deposit bonus in its Bonus column). The file's totals include it, so its grand total still equals the report's Deposit for all entities.
5. **Payroll tab:** the Deposit cell shows the amount with an "Accountant $…" marker; Cash shows $0. The Paid-without-a-schedule panel says "deposit (accountant amount)".
6. **Short week (FC-00085):** never asked for a person with an amount.

## Why
The owner, 2026-12-14: "This will be a custom override that is ONLY relevant for the accountant. I still need to know what her actual hours worked is and what that amount adds up to." "I also need a column to show the difference between the final amount actual and whatever my accountant override amount is." "no more cash for her, she will just get the deposit". Until now he edited the accountant file by hand every week.

## Where in UI
Employee Register (person's line); Payroll tab row; export preview; payroll reports; accountant file.

## Touches
`computePayBreakdown` and `_collectExportData` (override last, after bonuses: `_withAcctOverride`), `payParts`, register sub-row fields and setters (`setAcctOverride`, `regSetAcctAmt`, `regSetAcctFrom`), record mirror (`acct_amt`, `acct_from`), register file export/import (`PAYROLL_SETTINGS_HEADERS`, `REGISTER_COLS`), import staging labels, History labels, report columns (`acctAmt`, `acctDiff`, auto like Deposit Entity), Excel row (`_fxAcctOverride`), `_acctLine`, Payroll tab cells.

## Risk
Medium: changes a person's deposit and cash. Nobody without an amount changes; the report's columns are unchanged unless someone has one.

## Reversibility
One revert commit. Clearing the field turns it off.

## Definition of Done
1. Invented week: a Deposit + Cash person, 42.5 h × $12 = $510, amount $700 from the run week: Total $510.00, Deposit $700.00, Cash $0, Accountant $700.00, Difference +$190.00. A Deposit person at $532 with $450: Deposit $450, Difference −$82.
2. A start week after the run: pays exactly as before.
3. Bonuses: +$50 deposit and +$20 cash → Total $580, Deposit $750, Cash $20, Difference +$190.
4. Accountant file: the line is Salary $700, no hours; the file's total = the report's deposits.
5. Excel recalculates with zero formula mismatches; the Total cell is still a formula.
6. Register file round-trips the amount and week; an older file without the columns leaves people as they are.
7. No one has an amount → every export has the same columns as today, and pay on the real regression weeks is unchanged.

## Out of scope
Changing the person's accountant note (a register note the owner edits).

## Assumptions
Hours above the amount do not add cash ("no more cash for her"); the Difference can be negative. The amount is weekly, per person record. Bonuses are paid on top, as set (the Difference therefore compares everything paid with the Total).

## Open questions
None.

**Approved:** the owner, 2026-12-21: "Approved. Build. I'll test in tool".

## Tests
`tests/fc00111_accountant_override.test.js` (11): the amount as the whole deposit; a negative difference; start week; on/off and default week; bonuses on top; no short week; accountant line and total; report columns only when used; Excel row live and tying; register file round trip; accountant file export. Older tests updated for the two new register columns and report columns (fc00041, fc00071, fc00073, fc00077, fc00078, fc00086, fc00092, fc00103).

## As built (2026-12-21)
- Built on main `3e92b70`; 789 tests.
- Bonuses are paid on top of the amount, as set (the card's Assumptions); the Difference compares everything paid with the Total.
- The Method column says Deposit for such a row; the Payroll tab's Deposit cell shows the amount with an "Accountant" marker, Cash $0.
- A new amount starts with the run's week; a date inside a week counts as that week's Sunday.
- When the two columns show, the PDF's font shrinks in proportion (about 9.5 → 8.2 pt with Deposit Entity on) so nothing wraps; with no amount set every export is as before.
- Real-week regression (6 weeks): 0 pay differences. Real-week check with one amount set: only that row changes; accountant total = report deposit; LibreOffice recalc 0 mismatches.

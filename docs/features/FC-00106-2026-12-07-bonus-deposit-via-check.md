# FC-00106 — A bonus can be paid "Deposit via Check"

**Date:** 2026-12-07 · **Slice:** S · **Risk:** Low · **Status:** done · **Affected entities:** All

## What
A bonus's **Paid by** list gets a fourth choice: Deposit, **Deposit via Check**, Cash, Contract Check.

A Deposit via Check bonus is a deposit the accountant pays as a paper check:
- it is money paid through the accountant, so it counts exactly like a Deposit bonus: in the person's Deposit on the payroll report (preview, Excel, PDF) and in the Bonus and Gross Total on the accountant file, paid on the deposit pay date;
- the accountant file's Notes for that person say so: the bonus's note followed by "(paid by check)", or "Bonus paid by check" when the bonus has no note (FC-00108);
- the Employee Register file's Bonuses sheet writes "Deposit via Check" in Paid By and reads it back.

Contract Check (a check the owner writes, on the Friday after the week, never on the accountant file) is unchanged.

## Why
The owner: "I also want the option to pay bonus as "Deposit" but via check. So "Deposit via Check"".

## Where in UI
Payroll tab, Bonuses this run, Paid by.

## Touches
`BONUS_PAY_LABEL` (`depcheck`), `bonusTotals` (a Deposit via Check bonus adds to `deposit`; `depcheck` is kept for notes), `_ingestBonusRows` ("deposit via check"), the bonus button's title, `_acctBonusNotes` (FC-00108).

## Risk
Low: pay math reuses the Deposit path unchanged.

## Reversibility
One revert commit. A saved Deposit via Check bonus then reads as Deposit.

## Definition of Done
1. Paid by offers Deposit via Check.
2. Pay, Deposit and totals for a Deposit via Check bonus equal those for the same Deposit bonus, for every pay method.
3. The accountant file includes it in Bonus and Gross Total and notes "paid by check".
4. The register file round-trips it.

## Out of scope
A separate check column for it on the payroll report.

## Assumptions
The accountant issues this check (the owner was asked whether the accountant or he writes it; built on "the accountant" because the option is named Deposit). If he writes it himself, the change is small: it would behave like Contract Check instead.

## Open questions
Who writes the check: the accountant (as built) or the owner?

**Approved:** the owner, 2026-12-07: "I also want the option to pay bonus as "Deposit" but via check", then "Package up all your edits".

## Tests
`tests/fc00106_deposit_via_check.test.js`.

## As built (2026-12-07)
- Built as carded: for every pay method the pay, deposit and totals equal those of the same Deposit bonus.

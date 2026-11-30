# FC-00103 — Deposit + Cash by hours: the first N hours by deposit to the cent, the rest in cash

**Date:** 2026-11-30 · **Slice:** M · **Risk:** Medium · **Status:** done · **Affected entities:** All

## What
A Deposit + Cash person who is paid hourly can be given **Deposit by hours** (e.g. 40) on the Employee Register. Each week:
- Deposit = N × rate, to the cent, when the week's pay reaches it; otherwise the whole pay (all deposit, no cash).
- Cash = the rest, at straight time, rounded to the dollar.
- The typed Deposit Amount is not used while hours are set; blank turns it off.
- There is no short-week question (under N hours is simply all deposit).
- A cash bonus stays in cash; a deposit bonus is added to the deposit.
- The accountant file shows the person as hours × rate (Regular Hours = the deposit hours), not as a salary.
- The payroll tab shows the deposit with "N h deposit" under it.

Example: 47.5 hours at $13.33 → deposit $533.20, cash $100 ($99.98 rounded).

## Why
The owner needs some people paid their first 40 hours by deposit at the exact amount and the rest in cash, without typing a figure each week.

## Where in UI
Employee Register (per entity line, when Deposit + Cash and Hourly): "Deposit by hours". Payroll tab: the Deposit cell.

## Touches
`_normDepHours`, `depositHoursOf`, `setDepositHours`, `regSetDepHours`, `_hoursCap`; `getSplitMeta` (adds `cap`, `capHours`); `_computeBothBreakdown` (by-hours branch); `_withBonuses`; `shortWeekInfo` (none for by hours); Excel formulas `_fxDeposit`, `_fxCash`, `_fxAddBonus` (MIN(total, N × rate)); `_acctLine`; record field `dep_hours` (history label, staged import "Deposit by hours"; register file column "Deposit Hours", last; People sheet column, last).

## Risk
Medium: pay math. Covered by tests for over and under the hours, cents, bonuses, Excel formulas and the accountant line; the Excel formulas mirror the tool's figures.

## Reversibility
One revert commit; blank the hours to turn it off for a person.

## Definition of Done
1. Over N hours: deposit = N × rate to the cent; cash = the rest rounded to the dollar.
2. Under N hours: all deposit, no cash, no short-week question.
3. Excel recalculation gives the same deposit and cash.
4. The accountant file shows hours × rate and ties to the deposit.
5. Round-trips through the Employee Register file.

## Out of scope
Overtime at 1.5× for these people (the owner chose straight time); flat or semi-monthly people.

## Assumptions
The accountant file shows hours × rate (recommended to the owner; he asked to build everything without choosing).

## Open questions
None.

**Approved:** the owner, 2026-11-30: "There might be a situation where an employee needs to receive 40 hours a week on deposit and then the rest in cash. But not rounded, the actual deposit amount." Overtime: "it would be at straight time." Build: "Build everything please".

## Tests
`tests/fc00103_deposit_by_hours.test.js`.

## As built (2026-11-30)
- Built as carded. Browser check on this week's real data: one person set to 40 hours shows the deposit with "40 h deposit" on the payroll tab, and the accountant line becomes 40 × rate with the same gross.
- Tests: 751 of 751 pass.

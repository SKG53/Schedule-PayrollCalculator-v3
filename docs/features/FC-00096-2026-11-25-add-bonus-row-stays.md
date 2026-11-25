# FC-00096 — "Add bonus" adds a row you can fill in

**Date:** 2026-11-25 · **Slice:** S · **Risk:** Low · **Status:** done · **Affected entities:** All

## What
On the Payroll tab, "Add bonus" in the Bonuses panel adds a new bonus row at $0.00 that stays on screen, so the amount, type, paid-by and note can be filled in. Each click adds one more row. A $0 bonus pays nothing and is not written to the Employee Register; it starts paying as soon as an amount over $0 is typed.

## Why
The owner, 2026-11-25: the Add bonus button "adds $0 and hides it". The panel listed only bonuses over $0, so the new $0 row was saved but never shown, and the button looked like it did nothing.

## Where in UI
Payroll tab → "+ Bonus" on a person's row → Bonuses this run panel → Add bonus.

## Touches
`_bonusCounts` (split), new `_bonusInWeek`; `renderBonusPanel` (which people and rows it lists).

## Risk
Low. What a bonus pays is unchanged: only bonuses over $0 are paid, as before.

## Reversibility
One revert commit.

## Definition of Done
1. Add bonus shows a new $0.00 row at once; two clicks show two rows.
2. The row stays listed after the panel or the Payroll tab is redrawn, and after Close.
3. A $0 row changes no pay; typing an amount pays it.
4. A $0 bonus of another week is not listed; the register file still leaves $0 bonuses out.

## Out of scope
Anything else about bonuses.

## Assumptions
- A $0 row the owner never fills in may stay in the snapshot; it pays nothing and Remove deletes it.

## Open questions
None.

**Approved:** the owner, 2026-11-25: "I think honestly it's only the ad bonus bug."

## Tests
`tests/fc00096_add_bonus_shows.test.js`.

## As built (2026-11-25)
- `_bonusCounts(b, week)` now returns `amount > 0 && _bonusInWeek(b, week)`; `_bonusInWeek` holds the week rules unchanged.
- `renderBonusPanel`: people = anyone with a bonus in this week (any amount) plus the person being edited; rows = bonuses in this week (any amount) plus a recurring one stopped last week, as before.
- Browser check on the owner's Nov 15–21 snapshot: Add bonus shows one $0.00 row (before: none); typing 25 adds $25.00 to the person's pay; Remove puts the deposit total back to the same amount as before. The old build shows no row (bug reproduced).
- Tests: 723 of 723 pass.

# FC-00137 — Export preview: the report's figures as tiles

**Date:** 2026-12-21 · **Slice:** S · **Risk:** Low · **Status:** done · **Affected entities:** All

## What
The "On this report" box shows tiles instead of a plain grid: a wide **Total pay** tile (Total paid with bonuses), then Deposit, Check, Cash and People, each with a colour edge matching the report (Cash yellow). With bonuses each tile shows what is paid, and under it "pay $X + bonuses $Y". Accountant view: Total deposits, Gross pay, Bonuses by deposit, People.

## Why
Owner: "The stats on the right of 5.exports need to look more like stylized elements, not plain text. Hard to read right now".

## Where in UI
Exports tab → Export preview.

## Touches
`_pvTotalsHtml`; CSS `.pv-tiles`, `.pv-tile`, `.pv-t-*`.

## Risk
Low: display only; the same controls and pay rules (6 real weeks: same pay).

## Reversibility
One revert commit.

## Definition of Done
1. Each tile equals `previewTotals()`; Deposit + Check + Cash = Total. 2. With a bonus: Total paid and the pay + bonuses line.

## Out of scope
The register file, CSV and PDF (unchanged); Add employee; Paid without a schedule.

## Assumptions
None beyond the What.

## Open questions
None.

**Approved:** the owner, 2026-12-21, after seeing the screenshots: "Yes".

## Tests
`tests/fc00137_138_tiles_register.test.js`; register tests fc00084, fc00086, fc00092, fc00108 and preview tests fc00113–120, fc00121–131, fc00132–136 updated to the new labels.

## As built (2026-12-21)
- Built on main `6691616`; checked in a browser on the real Dec 13–19 week; 827 tests pass.

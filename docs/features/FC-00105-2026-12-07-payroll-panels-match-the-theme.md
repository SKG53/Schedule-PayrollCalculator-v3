# FC-00105 — Payroll tab: the Bonuses and Paid-without-a-schedule panels match the rest of the tool

**Date:** 2026-12-07 · **Slice:** S · **Risk:** Low · **Status:** done · **Affected entities:** All

## What
The Payroll tab's panels use the same look as the rest of the tool:
- **Bonuses this run:** the panel is a white card with the tool's border and corners (as the Exports and week-over-week panels), not an orange box on cream. Its Add bonus, Close and Remove buttons, its lists (Type, Paid by, Recurring end) and its boxes (Amount, Note) look like the Employee Register's buttons, lists and boxes.
- **Paid without a schedule** (Payroll tab copy): the This week and Deposit part boxes and the Pay Method and Role lists look like the Employee Register's. (Their styles only applied inside the Register tab.)
- The same sweep over the Payroll tab also fixes: the Pay dates boxes, the Aliases / Final pass / Notes boxes under each person (they used the browser's default font), the export preview's "Show" list and the Exports names list.

Appearance only: no amount, setting or behaviour changes.

## Why
The owner, on the bonus panel: "This whole thing is weirdly not on theme. make sure it matches the theme of the rest of the tool". On the Paid without a schedule panel: "this too is not on theme, fix too".

## Where in UI
Payroll tab: Bonuses this run, Paid without a schedule, Pay dates bar, the per-person detail row, Export preview, Exports.

## Touches
CSS only: `.bonus-panel` and its children, a global `.mini-btn`, themed `select` / `input` rules for `.bonus-panel`, `.ns-pay`, `.paydates-bar`, `.fc13-preview-choose`, `.dl-names`, and the font of `.break-detail-row` text boxes.

## Risk
Low: styles only.

## Reversibility
One revert commit.

## Definition of Done
1. On the Payroll tab no visible box, list or button outside the payroll grid uses the browser's default look or font (checked with a browser sweep on a real week).
2. The Bonuses panel is a white card with the tool's border; its controls match the Register tab's.
3. The Payroll-tab Paid without a schedule table looks like the Register tab's.
4. No pay figure, export or setting changes.

## Out of scope
The payroll grid itself (its controls already have the tool's look).

## Assumptions
"The theme" is the look of the Employee Register tab and the Exports panel: white cards, light grey borders, rounded boxes, the Outfit font.

## Open questions
None.

**Approved:** the owner, 2026-12-07: "make sure it matches the theme of the rest of the tool", "this too is not on theme, fix too", then "Package up all your edits".

## Tests
`tests/fc00105_payroll_panels_theme.test.js`.

## As built (2026-12-07)
- Built as carded. A browser sweep of the Payroll tab on a real week found no box, list or button left in the browser's default look (before: the bonus panel, the Paid without a schedule table, the pay date boxes, the detail boxes, two lists).
- Pay unchanged on 6 real weeks.

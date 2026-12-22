# FC-00114 — The Export preview, reorganized: what to show, what is on it, its columns, its totals

**Date:** 2026-12-22 · **Slice:** M · **Risk:** Low · **Status:** done · **Affected entities:** All

## What
The preview's controls are one panel in three labelled groups:
1. **Show:** buttons for All entities (combined), each entity and Accountant file (was a dropdown). The payroll card's report follows (FC-00115).
2. **On the report:** Pay-date line (FC-00113); for the combined view, the entities in it (the same ticks as the card); the Bonus table ticks per entity with each one's bonus total (FC-00112).
3. **Columns:** the column chips, folded under one line ("12 of 25 … tick to show, drag to move"); open it to change them.
Under it, a line of **totals for the view shown**: People, Total pay, Deposit, Check, Cash, and when there are bonuses: Bonuses and Paid (pay + bonuses) by Deposit, Check and Cash. For the accountant file: People, Gross pay, Bonuses by deposit, Total deposits. The bonus table (FC-00112) shows under the main table.

## Why
Owner, 2026-12-21: "I want the on screen export viewer to be organized better. The toggles easier to read and use, the area cleaned up. Ultimtaely, I want the ability to see all the data in one, and all the data by entity, like now. Relevant Totals, etc. should be shown here. Toggles for data and visiblity and columns should be reorganized to be easier to use."

## Where in UI
Payroll tab → Export preview.

## Touches
`renderFc00013PreviewPanel`, `_pvControlsHtml`, `_pvViewLabel`, `_entityBonusTotal`, `previewTotals`, `_pvTotalsHtml`, `setPreviewKey`; CSS `.pv-*`.

## Risk
Low: display only.

## Reversibility
One revert commit.

## Definition of Done
1. The panel shows Show / On the report / Columns, and the totals line.
2. Totals: combined = every row the run pays; one entity = its own; accountant = pay, bonuses by deposit, deposits.
3. Switching view updates the payroll card (FC-00115).

## Out of scope
The editable copy's own controls.

## Assumptions
Totals count people paid this run (not the $0 "Not paid this week" rows).

## Open questions
None.

**Approved:** the owner, 2026-12-21: "117 - Weekly Snapshot / 116 - yes it should include payroll and accountant PDFs. Individual entities too, organized well inside the zip file / 118 - Let's do a checklist style guide mode that teaches people how to use the tool. Guide Mode can be toggled on or off near the dark mode toggle / Build all".

## Tests
`tests/fc00113_120_exports_guide.test.js` (fc114); fc00092 updated for the Show buttons.

## As built (2026-12-22)
- Built on main `51b8b00` with FC-00112 to FC-00120 together.
- The Columns group starts folded; its state is kept while the page is open.

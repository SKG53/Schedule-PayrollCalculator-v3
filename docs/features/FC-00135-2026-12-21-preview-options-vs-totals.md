# FC-00135 — Export preview: report options and the report's totals in separate boxes

**Date:** 2026-12-21 · **Slice:** S · **Risk:** Low · **Status:** done · **Affected entities:** All

## What
Above the preview, two boxes side by side (stacked on a narrow screen): **Report options** (Show, Pay-date line, entities in the combined report, bonus table, Columns) and **On this report · ALL** (the totals grid and the number of people for the view shown).

## Why
Owner: "The sum ups of what's on the reports needs to be a separate section from all the togglable settings for the exports".

## Where in UI
Exports tab → Export preview.

## Touches
`_pvControlsHtml`; CSS `.pv-boxes`, `.pv-opts`, `.pv-sum`.

## Risk
Low: layout and data entry only; pay is computed as before.

## Reversibility
One revert commit.

## Definition of Done
1. The options box has no totals; the totals box names the view.

## Out of scope
Pay rules; Actuals Intake keeps the word "rows" (owner: "We do have to call them Rows for now").

## Assumptions
None beyond the What.

## Open questions
None.

**Approved:** the owner, 2026-12-21: "Yes build and  push".

## Tests
`tests/fc00132_136_start_newemp_exports.test.js`; updated fc00056 (tab shows the display name), fc00113–120 and fc00121–131 (two preview boxes).

## As built (2026-12-21)
- Built on main `f670db2`; 6 real weeks give the same pay; checked in a browser on the real Dec 13–19 week.

# FC-00132 — Start tab: two plain choices; the register load moves to the Employee Register tab

**Date:** 2026-12-21 · **Slice:** S · **Risk:** Low · **Status:** done · **Affected entities:** All

## What
The Start tab asks "Which week are you working on?" and shows two cards. **A new week** ("Every week · start here"): when to use it, what comes in from last week's snapshot (everyone, rates, pay methods, bonuses, tool settings) and what is left behind (hours, timecards, schedules, pay dates, notes, the break confirmation), then "check the Employee Register preview and press Apply". **A week already in progress** ("Same week · pick up again"): carry on a week stopped part-way, or look at or fix a finished week; everything exactly as saved; pick that week's own snapshot. Loading an Employee Register file by hand moves to a fold at the top of the Employee Register tab, "only when there is no Weekly Snapshot"; a line under the Start cards links there. The controls are the same.

## Why
Owner: "1 and 2 makes sense but I couldn't really tell that from the tool. I needed you to clarify here. So I think you need to fix the look and the explanation" and, on loading the register by hand, "why would we even have to do this? We have the snapshot". It stays (never remove a feature) for a week with no snapshot, off the Start tab.

## Where in UI
Start tab; Employee Register tab.

## Touches
Markup `#startTab`, `#continueWeekCard`, `#regLoadFold` (holds `#payrollToolbar`); `GUIDE_STEPS` register step text; CSS `.start-*`.

## Risk
Low: layout and data entry only; pay is computed as before.

## Reversibility
One revert commit.

## Definition of Done
1. Start shows the two cards with when / comes in / left behind and no register load. 2. The register tab holds the same load controls in a fold.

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

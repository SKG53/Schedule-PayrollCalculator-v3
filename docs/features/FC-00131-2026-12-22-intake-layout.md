# FC-00131 — Actuals Intake: one entity at a time, the upload area folded after OCR

**Date:** 2026-12-22 · **Slice:** M · **Risk:** Low · **Status:** done · **Affected entities:** All

## What
Entity tabs (like Payroll) show one entity at a time. Once rows are in, the week-folder box and each entity's upload and OCR area fold into one line ("Upload & OCR · 9 images read ✓"); they open again with a click, while OCR runs, or with Add more timecards. The legend folds too. Only the review stays open.

## Why
Owner: "The Actuals tab is really hard to scroll through bc it's so long and has so many things on it. Any ideas on collapsing or organizing so  it's easier to. Use and navigate?".

## Where in UI
Actuals Intake.

## Touches
`renderIntake`, `activeIntakeIdx`, `setIntakeEntity`, `_intakeUploadOpen`, `_intakeUploadSummary`, `scrollToIntakeUpload`; CSS `.intake-fold`.

## Risk
Low: layout and workflow only; pay is computed as before (6 real weeks: 0 differences).

## Reversibility
One revert commit.

## Definition of Done
1. One entity shown; the others hidden. 2. Folds closed once rows are in. 3. Real week: the tab goes from about 5,600 px to one entity's review.

## Out of scope
Pay rules and file contents (unchanged).

## Assumptions
None beyond the What.

## Open questions
None.

**Approved:** the owner, 2026-12-21: "Yes to the rest, build them and push them to git too".

## Tests
`tests/fc00121_131_layout.test.js`; older tests updated where the layout moved (fc00008, fc00024, fc00045, fc00051, fc00069, fc00071, fc00093, fc00113–120).

## As built (2026-12-22)
- Built on main `4c71a9a` with FC-00121 to FC-00131 together; checked in a browser on the real Dec 13–19 week.

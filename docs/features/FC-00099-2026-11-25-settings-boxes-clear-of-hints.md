# FC-00099 — Settings: the number box and the Auto-retry line no longer sit on their hints

**Date:** 2026-11-25 · **Slice:** S · **Risk:** Low · **Status:** approved · **Affected entities:** All

## What
In Settings, "Images read at once" was a small unstyled box drawn on top of its hint line, and the hint covered the middle of the box, so clicking it often hit the hint instead. The "Auto-retry with Pro" line overlapped its hint the same way. The number box now looks like the other Settings boxes (120 px wide) with its hint below it, and the Auto-retry line has room under it.

## Why
Found in the full check of the tool the owner asked for on 2026-11-25.

## Where in UI
Settings (top right).

## Touches
CSS for `#settingsOverlay` only (number box; `label.check-row`); the Auto-retry label gets the `check-row` class.

## Risk
Low. Layout only, and only in Settings: number boxes in other panels (the week-folder sort bar) are unchanged.

## Reversibility
One revert commit.

## Definition of Done
1. In Settings the number box is clickable anywhere on it and its hint is fully below it.
2. The Auto-retry hint is fully below its line.
3. Other panels look the same.

## Out of scope
Anything else in Settings.

## Assumptions
None.

## Open questions
None.

**Approved:** the owner, 2026-11-25: "Check everything and anything possible. Make sure it all works as intended".

## Tests
`tests/fc00099_settings_boxes_clear_of_hints.test.js`.

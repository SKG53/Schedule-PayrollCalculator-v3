# FC-00126 — Settings → Advanced: report columns, names on exports, file labels, editable copy

**Date:** 2026-12-22 · **Slice:** S · **Risk:** Low · **Status:** done · **Affected entities:** All

## What
These move into Settings → Advanced (they apply at once): the payroll report column chips, names on exports, file labels and Make an editable copy. The preview says "12 of 25 · change them in Settings → Advanced"; the Exports panel no longer shows the name and label controls.

## Why
Owner agreed to "Move rarely used options into Settings → Advanced" ("Yes").

## Where in UI
Settings → Advanced.

## Touches
`_settingsAdvancedHtml`, `renderSettingsAdvanced`, `openSettings`, `renderDownloadsPanel`, `_reportColsNoteText`.

## Risk
Low: layout and workflow only; pay is computed as before (6 real weeks: 0 differences).

## Reversibility
One revert commit.

## Definition of Done
1. Advanced shows the four; the preview has no chips and no copy button.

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

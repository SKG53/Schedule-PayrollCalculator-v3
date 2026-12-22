# FC-00125 — The open file in the header; History, Open, Settings and Dark mode in More

**Date:** 2026-12-22 · **Slice:** S · **Risk:** Low · **Status:** done · **Affected entities:** All

## What
The header shows the file the tool has open (the Weekly Snapshot's name, "New week (from …)", or "No file open"), with **Saved ✓** or **Unsaved changes** (amber). Any change marks it unsaved; saving or opening a snapshot marks it saved. Undo, Save Weekly Snapshot and Guide Mode stay as buttons; Open Weekly Snapshot, History, Settings and Dark mode are in **More ▾**.

## Why
Owner: "We do need to display the file name up here - effectively the snapshot name, so we know what file the entire tool has loaded actively. Or say "unsaved" or something like that".

## Where in UI
Header.

## Touches
`fileLabelState`, `renderFileLabel`, `_markDirty` (from `_record` and `_checkpointDone`), `_markSaved`, `toggleMoreMenu`.

## Risk
Low: layout and workflow only; pay is computed as before (6 real weeks: 0 differences).

## Reversibility
One revert commit.

## Definition of Done
1. Opening a snapshot shows its name and Saved. 2. A change shows Unsaved changes. 3. More holds History, Settings, Dark mode and Open.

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

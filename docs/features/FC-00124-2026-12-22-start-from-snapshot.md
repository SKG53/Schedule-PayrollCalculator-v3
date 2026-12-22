# FC-00124 — Start each week from one file: the Weekly Snapshot

**Date:** 2026-12-22 · **Slice:** M · **Risk:** Medium · **Status:** done · **Affected entities:** All

## What
A **1. Start** tab, where the tool opens: **Start a new week** (pick last week's Weekly Snapshot) or **Continue a saved week** (open a Weekly Snapshot); below an OR, loading an Employee Register file by hand (an older Tool Settings file loads there too). Start a new week reads the snapshot, writes its Employee Register in memory as the file would be, takes its Tool Settings, then clears the tool: the entities keep their names (and codes), with no schedule, hours, timecards, pay dates or notes, and the break to confirm. The Tool Settings are loaded and the register goes through the usual preview (Apply). One Undo takes it back. Tool Settings no longer have their own file: they ride in the Weekly Snapshot (packet and cards 1–5). The Employee Register stays its own file.

## Why
Owner: "We shoukd start from one file. Even the tool settings can honestly be rolled into snapshot right? So it's really just employee register and then snapshot which makes sense bc I might actually need the employee register separately".

## Where in UI
Start tab; Exports.

## Touches
`startNewWeekFromSnapshot`, `startNewWeekFile`, `_carryFromSnapshot`, `_noteBlankState`, `_restoreBlank`; `EXP_ORDER`, `PACKET_FOLDERS`, `packetPlan`; markup `#startTab`; `currentTab` starts on Start.

## Risk
Medium: layout and workflow only; pay is computed as before (6 real weeks: 0 differences).

## Reversibility
One revert commit.

## Definition of Done
1. Fixture: after Start a new week the entities are named as before with no hours or schedule, settings carried, the label says unsaved, Undo restores. 2. Real Dec 13–19 snapshot in a browser: the register preview opens with the three entities matched.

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

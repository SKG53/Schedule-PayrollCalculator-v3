# FC-00133 — New employee: display name, employment type, accountant name, and where it goes

**Date:** 2026-12-21 · **Slice:** S · **Risk:** Low · **Status:** done · **Affected entities:** All

## What
The New employee dialog keeps First and Last name (the full name) and adds **Display name** (shown on tabs and reports), which starts as the first name in capitals and follows the first name until typed over; clearing it goes back to the default. Optional **Employment type** (W2 / 1099) and **Accountant name** join wage and pay method. A **Where this goes** box shows the full name and display name, the entity, ID and TNG ID (permanent), that the person is saved on the Employee Register and in its file and the Weekly Snapshot when saved, and what is still to set. Creating saves all of it in one Undo step.

## Why
Owner: "when I add a new employee, I want to be able to choose their full name and display name. Like the all caps first name that's displayed, I want to be able to type that in. It's a little hard when I have a new employee now to know exactly where to save them, what info is reachable, etc."

## Where in UI
Actuals Intake → + New employee (and the name dropdown).

## Touches
`openNewEmployeeDialog`, `setNewEmpField`, `newEmpDefaultDisplay`, `newEmpDisplayName`, `_newEmpHtml`, `_newEmpPreviewHtml`, `createNewEmployeeFromDialog`, `addNewEmployee` (extra.display / acctType / acctName).

## Risk
Low: layout and data entry only; pay is computed as before.

## Reversibility
One revert commit.

## Definition of Done
1. Display name QUINN by default, typed value kept, cleared returns to default. 2. Create saves display name, type and accountant name; one Undo removes the person.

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

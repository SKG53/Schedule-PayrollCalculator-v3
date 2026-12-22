# FC-00116 — Weekly Payroll Packet: every file of the week in one zip, in numbered folders

**Date:** 2026-12-22 · **Slice:** M · **Risk:** Low · **Status:** done · **Affected entities:** All

## What
A **Weekly Payroll Packet** box under the cards: an editable zip name (default **TNG Weekly PR MM.DD.YY-MM.DD.YY** for the run week; kept for the week like a card's file name; Reset) and **Download Weekly Payroll Packet**. Inside, one folder named like the zip:
- 1 Payroll Report Combined/ — the combined report, Excel and PDF; Entity Reports/<ENTITY>/ — each entity's report, Excel and PDF (two or more entities)
- 2 Reviewed Timecards/ — Excel
- 3 Accountant File/ — Excel and PDF
- 4 Employee Register/ — Excel
- 5 Tool Settings/ — Excel
- 6 Weekly Snapshot/ — the .json
Each file keeps its card's name. The unapproved-row stop asks once. A file that cannot be written yet (e.g. the accountant file before every deposit person has a type) is left out and named in the message. Every file can still be downloaded alone.

## Why
Owner, 2026-12-21: "All the files hsould be individually downloadable, but we need to add a comprehensive - "Weekly Payroll Packet" that exports all these / 1. Payroll Report Combined 2. Reviewed Timecards 3. Accountant File 4. Employee Register 5. Tool Settings 6. Weekly Snapshot - rename this / The name of the zip packet should also be chooseable but should default to / "TNG Weekly PR MM.DD.YY-MM.DD.YY"" and "116 - yes it should include payroll and accountant PDFs. Individual entities too, organized well inside the zip file".

## Where in UI
Payroll tab → Exports → Weekly Payroll Packet.

## Touches
`PACKET_FOLDERS`, `defaultPacketName`, `packetName`, `setPacketName`, `packetPlan`, `buildPacketFiles`, `downloadPacket`, `_packetHtml`; `_buildFilesNow` files carry `key` and `fmt`.

## Risk
Low: a new download; no data changes.

## Reversibility
One revert commit.

## Definition of Done
1. Fixture week: the plan lists the 12 files in the folders above; the zip holds them under one folder named "TNG Weekly PR 08.09.26-08.15.26".
2. The name is editable and resets.
3. A file that cannot be written is named in the message, the rest are saved.
4. Real Dec 13–19 week in the browser: 14 files, every workbook recalculates with 0 mismatches.

## Out of scope
Saving the zip into a folder on the computer (the browser saves it to Downloads).

## Assumptions
The packet takes the combined report as ticked on the card.

## Open questions
None.

**Approved:** the owner, 2026-12-21: "117 - Weekly Snapshot / 116 - yes it should include payroll and accountant PDFs. Individual entities too, organized well inside the zip file / 118 - Let's do a checklist style guide mode that teaches people how to use the tool. Guide Mode can be toggled on or off near the dark mode toggle / Build all".

## Tests
`tests/fc00113_120_exports_guide.test.js` (fc116, 2).

## As built (2026-12-22)
- Built on main `51b8b00` with FC-00112 to FC-00120 together.
- As specified.

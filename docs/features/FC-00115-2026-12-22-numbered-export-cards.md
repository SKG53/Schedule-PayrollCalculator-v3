# FC-00115 — Export cards numbered in order, one payroll card with a dropdown, no batch ticks, red PDF

**Date:** 2026-12-22 · **Slice:** M · **Risk:** Low · **Status:** done · **Affected entities:** All

## What
1. The cards are numbered in the order to export them: **1 Payroll report, 2 Reviewed timecards, 3 Accountant file, 4 Employee Register, 5 Tool Settings, 6 Weekly Snapshot.**
2. **One Payroll report card** with a dropdown: Combined (ticked entities) or one entity. Its name, status and buttons are those of the chosen report; it follows the Export preview's Show and the preview follows it. The per-entity cards are gone from the page (the reports are the same files).
3. "In batch" ticks and the two batch buttons are gone from the page; the Weekly Payroll Packet (FC-00116) saves everything at once. (The batch functions stay in the code; an older snapshot's ticks still load.)
4. PDF buttons are red; Excel stays green.

## Why
Owner, 2026-12-21: "Number the exports in the order that I am supposed to export them. Remvoe the "in batch" thing. Give PDF a different color - red - for th ebutton / Payroll report should have drop down options for combined vs. entity specific, matching the preview above".

## Where in UI
Payroll tab → Exports.

## Touches
`EXP_ORDER`, `EXP_CARD_ROWS` (6), `payCardKey`, `setPayCardKey`, `_payCardChoicesHtml`, `_expCardHtml`, `_downloadsHtmlInner`, `setPreviewKey`; CSS `.btn-pdf`, `.exp-num`, card grid span 6.

## Risk
Low: layout.

## Reversibility
One revert commit.

## Definition of Done
1. Six numbered cards in that order; no In batch; PDF buttons red.
2. The dropdown shows each entity's report with Excel and PDF; choosing it on the card or on the preview moves the other.
3. Every file still has its own buttons.

## Out of scope
File names (unchanged).

## Assumptions
The accountant view on the preview leaves the payroll card where it was.

## Open questions
None.

**Approved:** the owner, 2026-12-21: "117 - Weekly Snapshot / 116 - yes it should include payroll and accountant PDFs. Individual entities too, organized well inside the zip file / 118 - Let's do a checklist style guide mode that teaches people how to use the tool. Guide Mode can be toggled on or off near the dark mode toggle / Build all".

## Tests
`tests/fc00113_120_exports_guide.test.js` (fc115); fc00040, fc00059, fc00081, fc00093, fc00109 updated.

## As built (2026-12-22)
- Built on main `51b8b00` with FC-00112 to FC-00120 together.
- As specified.

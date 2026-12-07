# FC-00109 — One "Refresh all" for every export card

**Date:** 2026-12-07 · **Slice:** S · **Risk:** Low · **Status:** done · **Affected entities:** All

## What
The Exports panel gets one **Refresh all** button in its heading. It checks every card again with the tool's current data (ready or not, file names, the export preview), marks every card "checked at" the same time, and gives one summary: "All 10 ready" or "9 ready · 1 not ready: <card> (<first reason>)". The per-card Refresh buttons are removed.

Refresh changes no data. Every download is still built from the tool's current data at the moment it is clicked.

## Why
The owner: "i need a way to refresh all reports at once. don't need refresh button for each report. just one that refreshes for all reports".

## Where in UI
Payroll tab, Exports panel heading.

## Touches
`refreshAllExportCards`, `_downloadsHtmlInner`, `_expCardHtml` (no per-card button), the panel's hint text. `refreshExportCard` stays for code that uses it.

## Risk
Low.

## Reversibility
One revert commit.

## Definition of Done
1. One Refresh all in the Exports heading; no per-card Refresh.
2. It re-checks every card and the preview and gives one summary.
3. No data changes.

## Out of scope
Downloading everything at once (the batch buttons already do).

## Assumptions
None.

## Open questions
None.

**Approved:** the owner, 2026-12-07 (request above), then "Package up all your edits".

## Tests
`tests/fc00109_refresh_all.test.js`.

## As built (2026-12-07)
- Built as carded.

# Functionality Baseline

**Status: complete as of 2026-08-03, commit 8dbb955** (branch `tool-v2`); kept current by every
Feature Card since — last updated FC-00069 (2026-11-09).
**Reconciled against the v2 docs** (`CLAUDE.md`, `docs/DOMAIN.md`) the same day —
see the note at the head of §10.

This is the inventory of what the tool does today. Its purpose is to prevent silent
regressions. Compiled by reading the entire codebase: `index.html` (4,544 lines, the
whole app), both test files, `FORMATS.md`, `README.md`.

Keep it current. When a change alters described behavior, update this file in the same
commit.

---

## 1. Stack and structure

- **Language / framework:** Vanilla JavaScript, single-file app. All HTML, CSS, and JS
  live in `index.html`. No framework, no build step, no bundler. `package.json` holds only
  the test script (`npm test` → `node --test "tests/*.test.js"`).
- **File layout:**
  - `index.html` — the entire application (~275 KB). Structure: CSS (lines 12–440),
    HTML shell (442–646), then one `<script>` block: constants/state (649–790),
    utilities (792–880), entity management, schedule parsing/rendering/exports,
    payroll compute (`computePayrollForEntity`, 1543–1727), payroll render, settings
    overlay + localStorage, intake state/render, Gemini OCR, review table, actuals
    sync, unified payroll export system, actuals-intake export/import, payroll
    settings export/import, init (4840–4850).
  - `tests/break_and_sort.test.js` — Node unit tests that *mirror* (copy) the break
    override + sort helpers.
  - `tests/integration_smoke.test.js` — Node smoke test that loads the real
    `<script>` from `index.html` into a sandbox and exercises the real functions.
  - `FORMATS.md`, `README.md` — input-format and user docs.
- **Third-party dependencies (CDN, loaded at runtime from cdnjs):**
  - `xlsx` 0.18.5 (SheetJS) — reading uploaded .xlsx
  - `exceljs` 4.4.0 — writing formatted .xlsx exports
  - `jspdf` 2.5.1 + `jspdf-autotable` 3.8.2 — PDF exports
  - Google Fonts (Outfit, IBM Plex Mono)
  - Google Gemini API (`generativelanguage.googleapis.com`) — OCR, called with a
    user-supplied API key
- **Serving:** GitHub Pages from `main`, root directory, as a static file. Anything
  committed to `main` is live immediately.

## 2. Where state lives

- **Parsed intake data:** in-memory. `entities[]` array; each entity holds
  `employees` (the schedule/roster), `actualDays` (computed punch data), and
  `intake.reviewRows` (OCR/manual/imported rows awaiting approval).
- **Roster/settings:** in-memory maps keyed by `wKey(entityId, empName)`:
  `wageRates`, `wageBlank`, `flatWages`, `flatWagesDisplayNames`, `payMethod`,
  `splitAmounts`, `breakOverrides`, `payrollSortMode`, `rosterActive`,
  `rosterAliases`. Entity-level: `breakMinutes`, `breakMinutesSet`. `rosterActive`
  stores only the `false` entries — absence means active, so the default is true
  everywhere. `rosterAliases` holds arrays of observed spellings, stored with the
  case typed and compared lower/trimmed.
- **Change log and checkpoints (FC-00039):** `session.log` records every change made
  through the dispatcher plus review-row edits, approvals, employee assignment and row
  add/delete; the History panel (header) lists it with a Revert per line. Before each big
  action a checkpoint copies the whole session in memory (image files referenced, not
  copied); the last 10 are kept and the header shows "Undo <action>". Neither is ever
  written to browser storage.
- **Computed payroll:** never stored — recomputed on every render by
  `computePayrollForEntity(idx)`.
- **Persistence — the tool is NOT fully stateless. Browser storage IS used:**
  - **`localStorage`** (settings overlay + OCR, lines 2431–2506, 2750, 2843):
    `pv26_api_key` (Gemini API key), `pv26_tc_model`, `pv26_ec_model`,
    `pv26_tc_model_custom`, `pv26_ec_model_custom`, `pv26_auto_escalate`,
    `pv26_model` (legacy, cleared on save).
  - **`sessionStorage`: none.** The `pv26_unlocked` flag was removed with the login
    gate in Phase 0.
  - No cookies, no IndexedDB.
  - **Permitted.** CLAUDE.md rule 3 explicitly allows API credentials and model/UI
    preferences in `localStorage`; only payroll data, roster, wages and
    settings-file content are barred, and none of those are stored. No payroll
    data reaches any browser store.
- **What survives a refresh:** the Gemini API key, model choices, and auto-escalate
  flag (localStorage). All schedule/actuals/payroll data is gone — correct. Leaving or
  refreshing with changes since the last snapshot asks first (FC-00037).
- **Session snapshot (FC-00037):** Save snapshot downloads one JSON file
  (`SPCalcSessionSnapshot` v1) with the whole session; Open snapshot restores every screen.
  Images are listed by SHA-256 with a ≤ 15 KB thumbnail and re-attached by content.
- **Settings export fields:** `Entity | Employee | Wage/hour | Type | Flat Amount |
  Pay Method | Deposit Amount | Deposit Typed As | Active | Aliases` (schema tag
  `SPCalcPayrollSettingsV3`), optionally + 15 break columns: `Default Break (min)`
  and per-day `<Day> Break` / `<Day> Break Status` pairs (tag
  `SPCalcPayrollSettingsV2` appended to the description). Round-trip: wage
  (including explicit-blank state), type, flat amount, pay method, typed deposit +
  whole/decimal flag, the active flag and the alias list survive. Aliases are a JSON
  array in one cell (`["Variant One","Domino, Jane"]`), so commas and quotes
  inside a name round-trip; a hand-typed comma-separated cell is accepted as a
  fallback. Break columns survive only when the "Include per-day breaks" toggle is on
  for both export AND import. The importer matches on **column name**, so V1 and V2
  files still load and any column they lack takes its default (`Active` → true,
  aliases left untouched). **Not carried:** the roster itself, which still comes from
  the schedule file. A second sheet, **Tool Settings** (`Setting | Value`), carries
  owner-level values: week-over-week hours swing and pay swing % (FC-00041).

## 3. Screens

Three top-level tabs (leaving Schedules is blocked until every entity with employees
has a name):

Header: **Undo <last big action>** (FC-00039), **Save snapshot** / **Open snapshot**
(FC-00037), **History** (every change with Revert), Settings.

1. **Schedules** — per-entity sub-tabs (+ Entity to add, Remove button, which asks first
   and is undoable). Upload
   .xlsx schedule or start blank; edit shifts inline (`6:45AM - 2:15PM` / `OFF`,
   overnight supported); set new week start date (headers recalc); Employee/Manager
   view toggle (manager adds per-day hours rows); at the top, "Load last week's settings
   file" (FC-00047): prompts until a file is loaded or skipped, opens the file's entities,
   same preview and Apply as the Payroll tab; info chips (weekly hours per
   employee, >40h highlighted); calendar view with per-hour staffing counts
   (warn threshold: ≥4 before 4:30 PM, ≥5 after — hard-coded, NOT the domain's
   3-minimum coverage rule); flags panel (see §6). Export: Employee Schedule (the
   Manager Report button was removed, FC-00050). "copy last week" fills the entity's
   schedule from last week's snapshot with dates +7 days (FC-00053). Hours read h:mm
   (decimal) by default; Settings → "Hours shown as" switches (FC-00049, screens only).
2. **Actuals Intake** — at the top, one **week folder / Drive zip** drop zone (Choose
   folder / Choose zip): subfolders map to entities, every image is classified by
   Gemini looking at it, the owner checks a sort screen, Start OCR queues each image to
   its entity's typed list; already-loaded images are skipped (FC-00053). Then
   per-entity blocks. Three drop zones: Timecard photos,
   EasyClocking screenshots, Mixed/Auto-Classify — the Mixed box also takes a folder or
   zip (Folder / "Images or zip" buttons) and shows the same thumbnail sort screen as the
   week drop, scoped to that entity, before anything is OCR'd; thumbnails open full size
   on click (FC-00055). The sort screen (FC-00062): a summary per entity on top; per entity
   images being looked at, Unsure, Timecard photos, EasyClocking screenshots; each image has
   Timecard / EasyClocking / Unsure toggles; moved images glide and are outlined; scroll
   position and thumbnails kept on every redraw. The sort screen opens the moment a folder or zip
   is dropped; a bar at its top says Working (opening, checking for images already loaded n of N,
   looking at the images n of N with a count per entity, retries) or, when done, green "Ready —
   press Start OCR" or amber "Waiting for you" naming each need with a Show me button; the Unsure
   pills go to those images (FC-00067). While OCR runs, one bar at the top of the
   page (sticky) shows the whole run: images done of all queued, the entity now, the ones
   next, failures, then "OCR finished" (FC-00063). Run OCR (Gemini; images read at once = the browser preference "Images read at once", 1–10, default 3, set in Settings or on the sort and OCR bars, also used for typing images; a run keeps its number; rate-limit failures show "try fewer at once" (FC-00068);
   auto-retry 3 attempts with 12 s delay, per-file retry buttons, optional
   auto-escalate to Pro below 75% confidence). Review table split into per-employee
   sub-tabs plus "Unrecognized"; inline edit of name (dropdown of schedule names, confirmed people not on the
   schedule marked "(not on schedule)", and "+ New employee…"; picking a person saves the
   card's spelling to them, FC-00047),
   date (committed on blur or Enter, never mid-typing, FC-00054), up to 3 punch pairs (text
   inputs, `845` → `8:45 AM` and `500p` → `5:00 PM` on blur; focus moves to the box the
   user clicked or tabbed to even when the table redraws, FC-00054; the table's
   horizontal/vertical scroll position survives every commit re-render); flag pills;
   per-row / per-employee / per-entity approve & unapprove ("Approve all" for an entity asks
   first, FC-00057); each employee tab lists every day of the pay week with that day's
   hours and the week total in words and decimal ("12 Hours 34 Minutes (12.57)", FC-00064),
   each scheduled shift with its length, rows from outside the pay week in their own
   section, and "+ add row" on any day (FC-00057); a tab carries an orange dot until every
   row of that person is approved or left out (FC-00057); a time or date changed by hand
   is blue, with the OCR value on hover (FC-00057); "+ New employee" on the tab bar and in
   the row dropdown opens the New employee dialog — first and last name (blank last = the
   entity name), optional wage and method, and the permanent ID shown before Create; IDs
   continue after the highest ever issued, which the settings file carries (FC-00056); tick boxes with **Merge
   rows…** (preview first) and **⇹ Split** on multi-pair rows (FC-00043); "Ignore Time
   Cards" per employee; manual row add (entity-level and employee-level). Rows, tabs and
   payroll follow the person (alternate spelling, former name, suggestion), not only the
   exact spelling (FC-00046). Unrecognized lists each OCR name with "Add as new employee",
   or "Matches archived" + Reactivate (FC-00047/48); a confirmed person not on the schedule
   gets a "(not on schedule)" tab. Punctuality pills against the loaded shift (late,
   clock-out off the end, worked a day off) are information only; each employee tab
   names scheduled days with no approved punches (FC-00051). A row left out of pay shows
   "Left out of pay" with Undo (FC-00049). Import/export of the Actuals Intake .xlsx
   (round-trip; "Left out" in the Approved column). The Actuals PDF button was removed
   (FC-00050).
3. **Payroll** — per-entity sub-tabs. Mandatory break bar (minutes + explicit
   Confirm; unconfirmed shows orange and export asks to confirm). Weekly Actuals
   grid (sched vs punches per day, status coloring, per-day hours, and the day's break:
   gap / "min." / "set", FC-00049). Four sub-tabs:
   *Time Card Data* (expected/actual break + hours, diff, avg in/out lateness,
   40 h+ flag), *Stats* (FC-00051: expected vs worked, late days, early and
   stayed-late minutes and cost, breaks, 40 h+, entity total), *Labor Cost* (FC-00052:
   cost per day tied to the payroll Actual, scheduled vs actual, 24 × 7 cost/headcount
   grid, semi-monthly cost line) and *Payroll Calculation* (Active checkbox, wage input,
   Hourly/Flat/Semi-monthly toggle — Semi-monthly takes an amount per half-month and a
   "Paid this run" tick pre-set by the 1st/15th rule, FC-00052; pay method Deposit/Cash/Deposit+Cash, split deposit input, Actual Total /
   Rounded Final / Diff, plus a per-day break override row per employee). Sort toggle:
   schedule order vs pay-type grouping (Cash → Deposit+Cash → Deposit). The Weekly Actuals
   grid has an Hours / Cost toggle: Cost shows each day as hours × rate (flat-paid people
   in their own line), totals equal the Labor Cost sheet (FC-00058). The old all-entity
   preview was folded into the export preview (FC-00059). Settings import is on the
   settings card; the settings export is in the Exports panel (FC-00059).
   Settings import opens a **preview** first (FC-00038): changes, identity changes, new,
   not in file, unchanged and red rows to decide; nothing applies until Apply. Applied
   late, it matches the session's people to the file's (FC-00046); archived-but-worked
   people and match conflicts are listed in red. IDs the tool made itself show "ID
   pending" until a settings file is loaded. A missing rate on an hourly person with
   hours is a red cell and a "Rate missing" export status line (FC-00048).
   Below them, **Since last week** (FC-00041): load last week's snapshot to list new /
   missing people, setting changes, hours or pay swings and entity totals (read-only).
   At the bottom, **Exports** (FC-00059, replaces the FC-00040 Downloads list): one card
   per file with Excel / PDF buttons, a ✓ / ⚠ status and a tick for batch download
   (Download selected or one zip): the combined Payroll report (with entity tick boxes
   choosing who is on it), one Payroll report per entity (same headers and formatting,
   only that entity), Reviewed timecards, Settings (with "include break columns"),
   Snapshot. File names `<labels>_<MMDDtoMMDD>_…` (a repeated name in one batch gets `_2`).
   Exports run one at a time; a one-entity export's prompts, notes and status cover only that
   entity. "Include per-day breaks" sits beside Import and on the Settings card (one setting). A payroll download first lists every
   unapproved row with punches in the pay week (Approve / Leave out) (FC-00049).
   "Names on exports" (FC-00045): FIRST LAST (default, FC-00050) / As saved / FIRST;
   printing only.
   Below it, the read-only *export preview* (FC-00013, one preview since FC-00059) shows
   whichever payroll card is selected, in the export's own columns (no H:MM column since
   FC-00065) and the notes rows; it has a "Make editable
   copy" button (FC-00024): an independent, in-memory scratch table where every cell
   is editable, exportable as-is to .xlsx/.pdf, refreshable from the preview, and
   never written back to session data, the roster or the preview.

## 4. Upload and parsing

- **Accepted files:** schedules `.xlsx/.xls/.csv` (first sheet; header row located by
  a cell equal to `name`; day columns matched by day-name prefix; optional date row
  under the header). Actuals images (`image/*`) via OCR. Actuals .xlsx via the
  intake import (extended `SPCalcActualsIntakeV1` schema, or legacy combined
  FORMATS.md schema as fallback). Payroll settings .xlsx.
- **Source recognition:** by which drop zone the file entered — TC (timecard photo),
  EC (EasyClocking screenshot), or Mixed (auto-classified TC vs EC by a
  `gemini-2.0-flash-lite` call). Rows created in-app are MN; rows from a legacy
  combined xlsx import are XL.
- **OCR:** Google Gemini, user-selectable models (default TC = 2.5 Pro,
  EC = 2.5 Flash; custom model names supported). Prompts include the entity's
  roster names, week dates, and full per-employee schedule anchors (shift times) to
  disambiguate AM/PM and overnights. Structured JSON output with per-row
  `confidence` 0.0–1.0; <0.75 flags "Low OCR confidence"; optional auto-escalation
  re-runs low-confidence TC images with Pro. Images >2048 px or >1.5 MB are
  downscaled client-side before upload. No year is hardcoded (FC-00028): prompts carry the
  week's dates or today + the New Year rule, and a TC/EC date more than 120 days from the
  reference (mid-week, else today) is moved to the nearest year and flagged
  `Year corrected (OCR read YYYY) — verify date`.
- **Name matching** (`matchEmployeeName`): exact case-insensitive → auto-applied;
  else **registered alias** → auto-applied to the canonical name, silently and with
  no flag (returns `{exact, viaAlias:true}`); else substring/first-name containment
  → suggestion (row keeps OCR text, flag "Name unsure", bucketed under the suggested
  employee, and `syncActualsFromReview` routes its punches to the suggested schedule
  name); else Levenshtein similarity ≥ 0.85 → suggestion; else "Not on schedule".
- **Parse failure:** schedule — `alert()` and nothing loads. OCR — per-file error
  status with retry buttons after 3 auto-attempts; failed file's rows are excluded.
  Row-level anomalies (missing punch, bad sequence, >2 pairs, outside week) become
  flags, not rejections; structurally invalid rows (one-sided pair) cannot be
  approved.

## 5. Calculation

- **Hours formula** (`computePayrollForEntity`, lines 1626–1666): per employee-day,
  punch pairs are aggregated to `totalMin` (sum of pair minutes), `firstIn`, and
  `lastOut`. Then:
  ```js
  workedH = totalMin/60;
  spanH   = lastOut - firstIn;
  actualBreakH_raw = max(0, spanH - workedH);
  effectiveBreakH  = override != null
      ? max(0, min(override/60, spanH))          // per-day override, 0 allowed
      : max(mandBreakH, actualBreakH_raw);       // mandatory-break FLOOR
  billableH = max(0, spanH - effectiveBreakH);
  ```
  Weekly `actualHours` = Σ billableH. Pay = actualHours × wage (rounded 2 dp).
- **BREAK RULE — the answer to the +0.50 h question:** billable hours are **span
  minus break**, not the sum of worked pairs. The deducted break is
  `max(entity mandatory break, actual gap between pairs)` unless a per-day override
  exists. Consequences:
  - If the actual gap ≥ mandatory break, billable = sum of pairs (matches domain).
  - **If the employee took no break (single pair) or a shorter one, the mandatory
    break is deducted anyway.** With a 30-minute entity break, an employee who
    worked one continuous shift loses exactly 0.50 h per day relative to their
    punches. This is the +0.50 h discrepancy: it is invisible in exports because
    the "Actual Break Hrs" column reports the *effective* (deducted) break, not the
    true observed gap (line 1649).
  - **This is intended behavior**, confirmed by `docs/DOMAIN.md` ("Hours —
    span-based, not pair-sum") and CLAUDE.md hard rule 1. The span basis stops
    duplicate or overlapping punches from inflating a day; the floor is business
    policy set per entity at runtime. Do not replace it with a pair-sum, and never
    change or default a break value in code. Exports writing the *effective* break
    into "Actual Break Hrs" is likewise expected, not a bug.
- **Overnight shifts:** pair duration `dur = out - in; if (dur < 0) dur += 24`.
  Multi-pair overnight fix: a pair whose clock-in is earlier than the previous
  pair's adjusted clock-out is advanced by 24 h so span math stays correct
  (parseActuals 1487–1499, syncActualsFromReview mkPair 3774–3782).
- **MN vs TC/EC (same employee + date) — FC-00029:** `syncActualsFromReview` merges
  all approved rows for the same employee+date, then drops every OCR pair that
  overlaps a manual pair (row gets `_superseded`, badge "⤳ replaced by manual
  entry"). Non-overlapping pairs from every source still add. **Per box (FC-00042):**
  each date/time box keeps its own OCR value in `_ocr[box]`; a box is edited when its
  value differs (blue box, tooltip "Edited — OCR read …"). Any edited box makes the row
  `source='MN'` (badge "✎ edited (was TC)"); a pair is manual when its In or Out box is
  edited, and a hand-typed row is manual throughout. Setting a box back to its OCR value
  clears that box only. On OCR
  re-run (whole batch or one image) MN rows — including reviewer-edited ones — are kept.
- **Rounding:** pay per row = 2 dp. Cash = `Math.round` to whole dollars.
  Deposit = 2 dp. `roundingFactors` is legacy no-op. Split ("Deposit + Cash",
  `_computeBothBreakdown` 755–772): typed whole-number deposit → deposit kept
  exact, cash = round(remainder), Rounded Final may differ from Actual; typed
  decimal deposit or no entry → cash = round(total − requested), clamped to
  [0, floor(total)], deposit recomputed as total − cash (absorbs the cents), so
  deposit + cash == total exactly.
- **Flat-rate employees:** `flatWages[wKey]` overrides pay entirely
  (`row.pay = flatAmount`); hours ignored. Flat employees not on the schedule and
  not in actuals still export via `getFlatWageRows` (zero-hour retention for flat
  extras). Seeded from current computed pay when toggled.
- **Employee filtering:** actuals are filtered to the schedule week's ISO dates
  (skipped entirely if the schedule has no date row — see §10 defect 7), and
  aggregated by `empName + dayIdx` (day-of-week, not date). "Ignored" employees'
  punches are excluded at the calculation boundary only (data preserved in intake).
- **Special cases:** none hard-coded per employee or entity. `OT_THRESHOLD = 40`:
  informational flag, straight time — except a Deposit (Deposit-only, hourly) person, whose
  hours over 40 are paid at 1.5× (FC-00070, `_applyDepositOt`, `row.otPaidH`). Wage explicitly blanked (`wageBlank`)
  renders blank and is excluded from money totals; wage 0/unset shows `—`.
- **Orphans** (in actuals, not on schedule): computed identically (same break
  logic), flagged `(orphan)`, included in totals.
- **Display name resolution** (`resolveDisplayName`, 1602–1614): upgrades a
  schedule name to the longest OCR full name; includes a fuzzy cross-key pass
  (`k.includes(firstWord)`) that can attach another employee's full name — see
  §10 defect 8.

## 6. Flags and validation

Schedule tab (`renderFlags`, per entity):
- Overtime >40 h/week (red)
- Insufficient days off — fewer than 2 (amber)
- 6+ consecutive days (red)
- Long shift >10 h in a day (amber)
- Overstaffing — 5+ concurrent employees between 7 AM and 11 PM (amber)

Calendar view (not surfaced as a flag): per-hour headcount turns red at ≥4 before
4:30 PM / ≥5 after. **This is an overstaffing warning; there is NO understaffing /
minimum-coverage check (domain's "3 minimum" rule is unimplemented).**

Intake review rows (`recomputeRowFlags`): Name missing · Name unsure (fuzzy) ·
Not on schedule · Date missing · Outside week · Check clock-in/out (one-sided pair,
per pair) · No clock-in · Sequence error (per pair, duration ≤0 or >24 h) ·
Low OCR confidence (<75%) · Too many punch pairs (>2) · Escalated to Pro ·
verbatim Gemini notes. Any flag ⇒ needs review. Approval is blocked (row and bulk)
while any pair is one-sided.

Payroll day-status classification: off / noshow / ignored / unsched / late-in
(>10 m) / early-in (<−15 m) / early-out (<−10 m) / late-out (>15 m) / over / under
(±30 m daily hours diff). 40 h+ flag in Time Card Data. Non-flag validation:
entity-name-required gate on leaving Schedules; unconfirmed break `confirm()`
prompt on export; `collectAllFlags` (no-show / unsched / orphan / 40 h+ rollup)
exists but currently has **no caller** — dead code.

## 7. Exports

**Since FC-00050 (2026-10-19)** the screen offers only: the Payroll report (Combined
Excel — sheets Report, Hours (FC-00060), Stats (FC-00051), Labor Cost (FC-00052) — and a
landscape-letter PDF one page wide), a Payroll report per entity (FC-00059, same writer
scoped to one entity), the Reviewed timecards Excel, the Payroll Settings file, the
Snapshot and the Employee Schedule. The combined report's standard columns are Entity, Employee,
Method, Hours, Over time, Rate, Actual Total, Deposit, Contract Check, Cash (FC-00059; the H:MM
column was removed by FC-00065; Over time FC-00070; Contract Check FC-00071). Since FC-00077 the
owner chooses and orders the columns on the export preview (see "Added by FC-00077"). Since FC-00074 there is also the Accountant file card. Subtotal and grand-total labels span from the first text column to the first total column in the
Excel and the PDF. Money text in the PDF, the preview and on screens reads `$1,234.56`,
`-$0.17`, `+$0.13` (FC-00065).
**FC-00060:** the Hours sheet has one row per person-day with real dates and times
(punch pairs, break, hours as formulas); the report's Hours cell is
`ROUND(SUM('Hours'!…),2)`, so editing a punch in Excel recalculates pay. Stats and Labor
Cost cells are formulas over their inputs. The Timecards Excel writes real dates and times
plus Punched Hours and OCR Values columns (re-import restores the OCR values, so blue
boxes survive). **FC-00061:** pay, deposit and cash round half-cents away from zero, like
Excel's ROUND. The other writers below still exist in the code
but have no button. A payroll export stops on unapproved rows first (FC-00049).

**Seventeen buttons, 11 distinct exports** — the "six known" are the six payroll
report kinds; four more exist beyond the payroll group.

Payroll group (6 kinds × Excel + PDF, `_exportExcel`/`_exportPdf`; single sheet
"Report" / single PDF, entities stacked with subtotals + grand total; filename
`<Kind>_Week_of_<ISO>.xlsx/.pdf`; break-confirmation prompt first):
1. **Cash-Only Report** — rows with method cash or both; Cash Portion column; grouped Cash→Both→Deposit.
2. **Deposit-Only Report** — method deposit or both; Deposit Portion column.
3. **Combined Report** — all rows; Method/Hours/Rate/Actual Total/Deposit/Cash/Rounded Final/Diff.
4. **Time Card Data** — expected vs actual break/hours, diff, avg in/out (signed minutes), OT flag.
5. **Payroll Calculation** — break, hours, wage/flat, mode, method, deposit, cash, totals, diff.
6. **Full Report** — Time Card Data + Payroll Calculation stacked in one sheet/page.

Others:
7. **Employee Schedule** (.xlsx, per entity) — Name + 7 day columns, styled.
8. **Manager Report** (.xlsx, per entity) — adds per-day hours rows, weekly totals, TOTAL row.
9. **Actuals Intake** (.xlsx re-importable + .pdf record) — all review rows
   (approved AND unapproved, unapproved highlighted), "All Entities" sheet + one
   sheet per entity, 17 columns (first 10 = FORMATS.md combined schema), tag
   `SPCalcActualsIntakeV1`.
10. **Payroll Settings** (.xlsx re-importable) — 8 columns, +15 break columns when
    toggled (tags V1/V2, see §2).
11. *(Legacy aliases `exportPayroll`/`exportPayrollPdf`/`exportActualsExcel` map to
    the above.)*
12. **Edited Copy** (.xlsx + .pdf, FC-00024) — written straight from the scratch
    table's current cells, combined-report layout and palette fills; numeric-looking
    currency/hours cells are written as numbers with the usual formats. Filename
    `Combined_Week_of_<ISO>_Edited_Copy.xlsx/.pdf`.

**Formatting: every currency and hours cell in every .xlsx export is a real number
with a number format** — `$#,##0.00` for currency, `0.00` for hours, and
`+$#,##0.00;-$#,##0.00` for the signed Diff columns. `rowFn` returns wrapper objects
(`xlMoney` / `xlHours` / `xlMoneySigned`); `_exportExcel` unwraps to the raw value and
applies `numFmt`, `_exportPdf` unwraps to display text. Absent values keep their `—` /
blank placeholders, which `SUM` ignores. The Payroll Settings export carries
`$#,##0.00` on Wage/hour, Flat Amount and Deposit Amount; its importer strips `$` and
thousands separators so the round-trip still parses. The Manager Report's hours cells
were already numeric and now carry `0.00`. PDFs remain rendered text by design.

**Live formulas (FC-00033).** Payroll reports write each derived cell as a formula with
the tool's value as the cached result: Actual Total `ROUND(Hours*Rate,2)` (rounding digits
honored; flat amounts and no-actuals rows are input values), Cash `ROUND(Total,0)` or the
split formula, Deposit `ROUND(Total,2)` or the split formula, Rounded Final `Deposit+Cash`,
Diff `Rounded Final−Actual Total`; Time Card Diff `Actual−Expected`. Subtotals are
`SUM()` over the entity's rows (`spec.totals`, shared with the PDF writer); the grand
total sums the subtotal cells. Payroll Calculation subtotals now sit under Actual Hrs,
Deposit, Cash, Actual Total and Rounded Final (they used to land in Diff); Time Card
subtotals cover Expected Hrs, Actual Hrs and Diff. Manager Report weekly and TOTAL cells
are SUMs; the Edited Copy's subtotal/grand cells are SUMs over the typed values. Zero
amounts are numeric 0 with a `"—"`/blank zero format. Workbooks set `fullCalcOnLoad`.
The Actuals Intake and Payroll Settings exports stay values (they are re-import files).

There is no deck export (BUILD_SPEC §7 is unbuilt), no entity fills, no numeric
cross-check block.

**Every entity with rows is exported** (FC-00027): an entity with approved actuals but no
schedule appears in every payroll export, the Combined preview and the all-entity preview,
and its unconfirmed break triggers the same pre-export prompt. Only entities with no rows at
all are skipped.

**Exports are never gated** (FC-00023): duplicate employee names and flagged /
needs-review rows show an informational banner and inline "Possible duplicate —
double-check" flag, but every export always writes its file. The only remaining
pre-export prompt is the unconfirmed-break `confirm()`, which the user answers.

## 8. Settings

- **Stored:** see §2. In-app Settings overlay = Gemini key + model choices only
  (localStorage). Payroll settings (.xlsx) = wages/type/flat/method/deposit
  (+ optional breaks).
- **Import:** settings file matched by entity **name** (unmatched entities skipped
  and reported), then per-employee by name key. Blank wage cell imports as
  explicit-blank. Break columns applied only when the include-breaks toggle is on;
  status column drives override set/clear.
- **Aliases:** per-employee list edited on the break-detail strip in the Payroll
  Calculation grid (comma-separated in the input, JSON array in the file). Matched on
  intake ahead of any fuzzy guess and applied with no flag. An alias that duplicates
  another employee's canonical name, another employee's alias, or the employee's own
  name is **refused** and reported — two similarly-named people at one entity have
  been conflated in this data before, and an alias is the mechanism that would do it
  silently. Refusals surface on both the UI edit and the settings import.
- **Active flag:** per-employee checkbox in the Payroll Calculation grid, stored in
  `rosterActive` and carried in the settings file. It gates two things:
  `parseSchedule` (loading a **new** week — inactive employees on the incoming
  schedule are left out and named in a toast; if every employee on the file is
  inactive the load is refused) and, since FC-00035, **this week's preview and
  exports**: `_collectExportData` and the all-entity preview drop unchecked people.
  They stay visible (dimmed, "left out of export" pill) in Payroll Calculation, whose
  totals exclude them. The preview and every export toast name who was left out; a
  person left out with hours or pay is a red warning. The settings file still lists
  them (Active = No).
- **Missing roster entry for an intake employee:** the row buckets under
  "Unrecognized" (or a fuzzy suggestion); if approved with a non-schedule name it
  becomes an **orphan** row in payroll — computed, flagged, exported with
  `(orphan)`. No active/inactive flag exists anywhere; departed employees persist
  as long as they're on a schedule file.

## 9. Undocumented behavior

1. **Mandatory break is a floor, not a fixed deduction** — deducted per worked day
   even when the punches show no break; the longer of (mandatory, actual gap) is
   what's deducted; and the exported "Actual Break Hrs" is this effective value,
   masking the deduction. Per-day overrides (any value including 0) are exact and
   win over both.
2. **Billable hours are span-based** (first-in→last-out minus effective break),
   not pair-sum — equivalent only when the actual gap ≥ mandatory break.
3. **MN supersedes overlapping TC/EC** per employee+date (FC-00029); non-overlapping
   pairs merge additively. A reviewer edit to an OCR row's times/date makes it MN.
4. **Approval gate:** only explicitly approved review rows reach payroll. If an
   entity has zero approved rows, previously synced `actualDays` (e.g. from a
   legacy xlsx import) are preserved rather than wiped.
5. **Fuzzy-suggested rows silently pay under the suggested schedule name** once
   approved — the punches route to the schedule employee even though the row still
   displays the OCR text.
6. **"Ignore Time Cards"** per employee: punches excluded from payroll at the calc
   boundary, day renders "IGNORED" instead of NO SHOW, data retained in intake.
7. **There is no authentication.** The tool loads straight to the Schedules tab.
   The former login gate was deleted in full in Phase 0 — this is by design, not an
   oversight. See DECISIONS.md Settled #14.
8. **Schedule data goes to Google:** OCR prompts embed the full roster and every
   employee's scheduled shifts (schedule anchors) plus week dates.
9. **Auto-escalation:** low-confidence (<75%) TC rows optionally re-OCR'd with
   Gemini 2.5 Pro; mixed-zone images classified TC/EC by gemini-2.0-flash-lite.
10. **Wage blank ≠ wage zero:** clearing a wage marks the employee explicitly
    blank; they render `—` and are excluded from money totals and export sums.
11. **Flat-wage extras:** a flat employee not on any schedule and absent from
    actuals still appears in exports (deliberate zero-hour retention for flat pay).
12. **Display-name upgrading:** payroll rows show the longest full name seen in
    OCR for that employee, found partly by fuzzy containment across employees.
13. **Week filtering is visible (FC-00032):** actuals dated outside the schedule's date
    labels are not paid; each excluded employee-day is listed in a banner on the
    entity's Payroll tab, summarized above the Combined preview and in every payroll
    export toast. If the schedule has no date row, nothing is filtered and a red
    banner says the filter is off.
14. **Aggregation is by day-of-week**, not by date (relevant only if the week
    filter is inactive — then multiple weeks fold onto the same weekday).
15. **Entity identity:** wages/methods/overrides key on a stable per-session
    entity `id`, so renames are safe, but deleting an entity orphans its settings;
    settings .xlsx import re-binds by entity *name*.
15a. **Permanent employee IDs** (FC-00036): the settings file is the master roster.
    Its IDs are registered before any row is applied (`_noteSeenEmployeeId`), so new
    people continue after the highest file ID; a session-minted record sitting on a
    file ID is moved aside (`_rekeyRecord`), never renamed into the file's person;
    session records that are a file person under another spelling are merged
    (`_mergeProvisionalRecords`, file values win) and every name reference is
    rewritten to the canonical name; remaining new people are renumbered after the
    file's highest ID so load order never changes an ID. `_aliasNorm` ignores case,
    periods and repeated spaces. Schedules load under canonical names
    (`_canonicalNameFor`); OCR/intake alias hits resolve even for people not on the
    schedule. The settings export keeps every file person (inactive and unscheduled
    included), sorted by ID.
16. **Overstaffing thresholds are hard-coded** (5+ flags; calendar warn at 4/5 by
    time of day); there is no minimum-coverage validation at all.
17. **OCR keeps manual rows:** re-running OCR clears prior TC/EC rows but preserves
    MN rows; per-image re-run drops and replaces only that image's unedited rows —
    reviewer-edited (MN) rows from that image are kept (FC-00029).
17a. **Images join by job id** (FC-00030): each upload is a job with a unique id; rows
    carry `imageJobId`; thumbnails and re-runs use it. Jobs accumulate across batches.
17b. **One-row re-read** (FC-00034): "↻ This row" on any OCR row re-reads just that
    employee+date from its image (focus prompt names employee, date and current
    reading; EC picks the nearest clock-in). **Since FC-00042 nothing changes at once:**
    a comparison line appears under the row with the re-read value under each box and a
    Current | Re-read toggle (Current by default), plus Use all re-read / Keep all
    current / Apply / Discard. While it waits the row is unapproved, flagged and cannot
    be approved. Apply (undoable, logged) sets each Re-read box to the new value and makes
    it that box's OCR value; Current boxes, edits included, are untouched; the employee
    never changes. Discard restores the earlier approval. No match leaves the row
    unchanged. Other rows are never touched.
18. **Break-confirmation friction is deliberate:** every entity has
    `breakMinutesSet`; exports prompt if any entity is unconfirmed; changing the
    default with per-day overrides present opens a 3-way modal (keep/overwrite/
    cancel).
19. **Legacy combined-actuals import** (10-column FORMATS.md file) still works via
    the intake import's fallback path — rows go straight to payroll with **no
    review/approval step**, filtered by exact entity-name match.
20. **Employee rename keeps the id** (FC-00007, FC-00022): entry points are the Payroll
    click-to-edit name, the Payroll-Calc "Rename Employee" button, the Actuals Intake
    per-employee name, and the Schedules name input. A rename relabels the roster record,
    rewrites the name everywhere it is stored by value (schedule rows, intake review rows
    and sub-tab state, loaded actuals, flat-wage display names), keeps the old name as an
    alias, and records it as a former name so a stale reference still resolves to the
    same id instead of minting a new, empty record.

## 10. Known defects found while reading

> **Reclassified after the v2 docs landed.** Three items originally listed here as
> defects are confirmed *intended behavior* by `docs/DOMAIN.md` and `CLAUDE.md`
> rules 1–3, and have been moved to §9 (undocumented → now documented behavior):
> span-based hours, the mandatory-break floor, and additive MN merging. Do not
> "fix" them. The MN overlap rule was decided 2026-10-07 and built in FC-00029.

1. ~~All export currency/hours cells are text strings.~~ **Fixed** — every `rowFn`,
   subtotal and grand-total cell now writes a number with `$#,##0.00` / `0.00`.
   See §7. (`_writeActualsIntakeSheet` was listed here in error: that sheet has no
   currency or hours columns, and its Confidence cell was already numeric.)
2. ~~Avg In/Out Diff columns in the Time Card Data export are always empty.~~
   **Fixed** — the export now reads `avgInDiff`/`avgOutDiff`, the names the
   compute actually sets. Rendered as signed minutes (`+12m` / `-10m`), blank when
   the employee has no scheduled shift to compare against (orphans included).
   The on-screen table uses its own prose wording (`12m late`) and is unchanged.
3. **No minimum-coverage validation** — the domain's core schedule check (3 staff
   during open hours) is absent; only overstaffing is flagged, with hard-coded
   thresholds that don't match documented store hours.
4. **Week filter silently disabled without a date row** (1568): a schedule
   uploaded without dates lets any-dated actuals through, folded by weekday
   (see §9.13–14). No warning.
5. **`resolveDisplayName` fuzzy containment can cross employees** (1607–1612):
   `k.includes(firstWord)` can attach one employee's OCR full name to another
   whose first name is a substring. This is the same-rate/same-method conflation
   hazard DOMAIN.md warns about, reachable through code rather than data entry.
6. ~~Plain-text shared password in the public source.~~ **Fixed in Phase 0** — the
   entire login gate is deleted. The retired value survives in Git history from
   earlier commits of `index.html` and must never be reused.
7. **FORMATS.md is stale** (see §7): claims the combined-file Entity column
   "doesn't have to match the entity tab name" — but the legacy combined import
   filters rows by exact entity-name match, silently excluding mismatches; also
   documents none of the three newer re-importable schemas. Its "sample files are
   in this folder" line is now false — the new `.gitignore` excludes `*.xlsx`.
8. **Settings schema gaps** (confirmed against DOMAIN.md): `active` and `aliases`
   now exist; the roster itself still does not. The flat-amount-not-persisting defect
   could **not** be reproduced from code reading — `_gatherPayrollSettingsRows` does
   export `flatWages` — needs a live round-trip with a real settings file.
9. **`collectAllFlags` is dead code** (4820) — the no-show/unsched/orphan/40 h+
   rollup is computed nowhere and shown nowhere.
10. ~~No runner; `break_and_sort.test.js` mirrors helpers.~~ **Resolved.** Node is installed
    (v24.19.0 on the dev machine); every test file loads the real script through
    `tests/load-app.js`; `npm test` runs the suite (FC-00031).
11. **Weekly expected-break total overstates on short shifts:**
    `expectedBreakH = scheduledDays × mandBreak` charges a full break to every
    scheduled day, including shifts shorter than the break itself. The per-day
    cell floors at 0 and hides it; the weekly column does not.
12. **README.md overstates persistence:** "Everything lives in your browser's
    `localStorage`" — only the API key, model choices, and auto-escalate flag do.
    Schedules, punches, and payroll are memory-only. Under the v2 rule 3 table the
    storage itself is permitted; the sentence is simply inaccurate and invites the
    belief that payroll data is being retained.

## Added by FC-00066 to FC-00069 (2026-11-09)

- **Pay a day from outside the pay week (FC-00066).** On a person's review tab, a row under
  "Outside this pay week" has **Pay in this run**. Approved and turned on, the row keeps its real
  date and its hours and pay count in this run: payroll adds the day on its own (never onto the
  same weekday of the loaded week), the Hours sheet lists it on its date with the Note "Outside pay
  week · paid in this run", the Timecards Excel adds that mark to Flags, Stats leave it out,
  Labor Cost shows it on its own dated line (the week's labor cost still ties to the payroll
  Actual), and the Payroll tab shows a "+ … outside week" pill. The export stop asks about such a
  row while it is unapproved. The settings file's Tool Settings sheet gets one row per paid day:
  "Paid outside the pay week · <employee ID> · <date>" = "hh:mm–hh:mm · N.NN h · paid in the
  mm/dd/yy–mm/dd/yy run"; rows older than 60 days before the week drop out on export. Loading
  that file, a row of the same person and date with overlapping punches from another run is not
  paid ("Paid in the … run · not paid again", named on exports under "Not paid again"), with
  "Pay it anyway" (logged, undoable). An inactive person with such a day stays on the run's
  report as "NAME (final pay)"; otherwise inactive people are still left out (FC-00035).
- **Missing scheduled days as boxes (FC-00069).** "Scheduled, no approved punches · N days" lists
  each day in its own box with that day's scheduled shift; a box scrolls to the day's row.

## Added by FC-00070 to FC-00075 (2026-11-11)

- **Deposit overtime (FC-00070).** A Deposit-only hourly person's hours over 40 in the entity's
  week are paid at 1.5×: pay = rate × (hours + ½ × hours over 40), rounded like all pay. Hours
  stay the total; `row.otPaidH` is the part over 40. The payroll report's Over time column
  (after Hours) shows it; in Excel the Over time cell is `MAX(0,ROUND(H−40,2))` and Actual Total
  `ROUND((H+0.5×OT)×Rate,2)`. The Payroll table notes "N over 40 at 1.5×"; the 40h+ flag says
  overtime was paid. Cash, Deposit + Cash, Contract Check, Executive PR and Flat: straight time.
- **Report columns (FC-00071).** Contract Check prints in its own column; Rounded Final and Diff
  are optional (since FC-00077 both are chips on the export preview; "only when needed" and the
  Exports-card box were replaced). The layout is
  rebuilt by `_setCombinedLayout` in `_columnsFor('combined')`; writers read columns by name.
  An editable copy keeps its own columns.
- **Executive PR (FC-00072).** Pay method `exec`: Flat weekly amount, deposit. Report block per
  entity after its subtotal ("Executive PR — <entity>", rows, "<entity> Executive PR subtotal");
  GRAND TOTAL unchanged, then EXECUTIVE PR TOTAL and TOTAL WITH EXECUTIVE PR. Left out of Stats
  and Labor Cost.
- **Pay dates and accountant details (FC-00073).** `payDates()`: deposit (from the accountant's
  file or by hand) and cash/contract (Friday after the week, or by hand); `setPayDateByHand`
  warns first. Stored in session.toolSettings as `payDate:<kind>|<week start>`; on the report
  under the title; not in the settings file. Roster fields `acct_name`, `acct_type`,
  `acct_section`, `acct_note`; Payroll Settings columns Accountant Name, Employment Type,
  Accountant Section, Accountant Note (a blank note cell counts as cleared).
- **Accountant file (FC-00074).** `exportAccountantFile` / `acctFileModel`: the accountant's
  layout (sheet "Sheet2", Pay Period/Pay date, sections, hidden P–R formulas, banding, their bonus
  block when their file was loaded) with Deposit, Deposit + Cash and Executive PR people who are
  paid this run. Section names/order in Tool Settings "Accountant file · sections". Card status
  names what to look at. In the batch by default.
- **Accountant file check (FC-00075).** `loadAccountantFile` → `parseAccountantRows` →
  `applyAccountantFile` (one checkpoint): takes the deposit pay date (unless set by hand), section
  order, spellings, types, first notes; `acctMatchRow` answers a row (person of any entity,
  `__exec__`, `__skip__`); `acctCompare` lists differences. The loaded file is a snapshot part.

## Added by FC-00076 (2026-11-16)

- **Retry all failed.** `retryAllFailedOcr(entIdx|null)` retries every failed image (status err, file attached) of one entity or of all, as one checkpoint, on the OCR run bar, Images-read-at-once workers, `OCR_MAX_AUTO_ATTEMPTS` attempts each (`retryOcrJob(..., {quiet:true})`). Buttons: above each entity's image list and on the run bar (also as a strip when the bar is closed); shown only when nothing runs, refreshed when an OCR action ends (`_refreshOcrRetryButtons`).
- **Credits used up.** `_isCreditsErr` (HTTP 402 / "prepayment credits"): no further attempts, `_ocrRun.creditsOut` stops the rest of the run ("Not read: Gemini credits are used up"), the bar names the fix (`OCR_CREDITS_MSG`).

## Added by FC-00077 (2026-11-16)

- **Column picker.** `_reportColsBarHtml()` above the export preview: one chip per column of `_COMBINED_COL_DEFS` (22; `REPORT_COL_KEYS` is the standard order), checkbox `setReportColumnOn(key,on)` (Employee locked on), drag `_rcDragStart/_rcDragOver/_rcDrop` → `moveReportColumn(key,to,'before'|'after')`, Reset `resetReportColumns()`. The bar names the columns the Excel keeps hidden.
- **Setting.** Tool Setting `reportColumns` ("Payroll report · Columns"): every column in order, a left-out one marked " (off)" (`_reportColsFormat` / `_reportColsParse`; unknown words ignored, missing columns appended off, Employee forced on). `reportColumns()` also honours an older snapshot's `reportFinalDiff: Include`; the settings file's legacy row "Payroll report · Rounded Final and Diff columns" ticks or unticks those two (`_setFinalDiffOn`). `setReportFinalDiff`/`reportShowsFinalDiff` remain as wrappers.
- **Layout.** `_columnsFor('combined',nameKey,{forExcel})` → `_reportLayoutKeys(forExcel)`: ticked keys in order; for the Excel plus every input in `_COMBINED_COL_NEEDS` (closure), written hidden (`COMBINED_HIDDEN`, `ws.getColumn(i).hidden`). Contract Check is never brought in: left out, `isC` is false and a contract check counts under Deposit. `spec.labelCol` = first non-total, non-hidden column; `_spanTotalLabel(row,totals,labelCol)` and `_mergeTotalLabel(ws,row,totals,labelCol)` span from it to the next total. Cash tint follows `COMBINED_COLS.cash` (null when unticked).
- **New columns.** Mode (`_modeText`), H:MM (`xlHmm`, Excel `ROUND(H*60,0)/1440`, total via `hmm`/`hmmOf`), Break (`actualBreakH`), Scheduled Hours (`expectedH`), Hours vs Schedule (Excel `ROUND(H−Sched,2)`), Avg In/Out vs Schedule (`avgInDiff`/`avgOutDiff` as "+5m"), Accountant Name / Employment Type (roster `acct_name`/`acct_type`), Pay Date (`_rowPayDateText`: deposit date for Deposit and Executive PR, cash date for Cash and Contract Check, both for Deposit + Cash). Flat rows leave the hours-like columns blank. The editable copy keeps its own columns (`v:77` stops the FC-00065 H:MM upgrade).

## Added by FC-00078 to FC-00081 (2026-11-17)

- **Employee Register and TNG IDs (FC-00078).** Roster records gain `tng` (person ID, `TNG` + 5 digits) and `mgmt` ('Yes' = Management at that entity). `assignTngIds` gives IDs lazily (register save, Register tab) after `_tngHighWater()`; `tngOf`, `_personRecords`, `linkSamePerson`, `unlinkPerson`, `samePersonCandidates`. `acct_type` and `acct_note` follow the person. Entity codes: `_resolveEntityCode`, fixed by `ent.codeLocked`, saved as Tool Settings "Entity code · <name>". The settings file is the Employee Register (`Employee_Register_<date>.xlsx`): Payroll Settings (+ TNG ID, Management), Tool Settings, People, Register Info, This Week; `_checkRegisterAge` warns before an older file. Employee Register tab: `renderRegister`, filters, Excel / PDF / CSV. `_retireExecMethods` turns Executive PR into Deposit + flat + Management.
- **Bonuses (FC-00079).** `getBonuses`/`setBonuses`/`addBonus`/`updateBonus`/`removeBonus` on the record (`bonuses`); `bonusesThisRun` (Weekly + recurring carries, others only in their run week); `_withBonuses(bd)` adds `bonus`, `bonusDeposit`, `bonusCash`, `bonusContract` and recomputes deposit, cash and totals; `payParts(bd)` → {deposit, contract, cash}. Bonus panel per Payroll row; This Week sheet in the register.
- **Payroll report (FC-00080).** One model, `_reportModel(spec,data,opts)`: per entity `band`, `group` (EMPLOYEES / MANAGEMENT by `_reportIsMgmt`), `data`, `subtotal`, `enttotal`, `note`; `grand` when there are two or more entities. Rows sorted by `_reportSortFn` (cash, contract, both, deposit). Writers: `_writeReportXl(ws,spec,data,title)` (SUM formulas: group rows, entity = its subtotals, grand = entity totals; a page break before each entity; landscape, fit to width, header row repeated) and `_writeReportPdf(doc,spec,data,startY)` (one autoTable per entity page, styles on each cell). Colors: `REPORT_COLORS` (cash yellow FFF0A8 / F7DF6E / EFCB3F, subtotal ECEAE3, entity total C9C6BC, grand 111111) and each preset's `band`. Columns pool order: Employee, Type, Method, Hours, Over time, Rate, Bonus, Total, Deposit, Check, Cash, then Entity (off) and the optional columns; `_REPORT_COL_OLD_NAMES` reads the old names, and a list naming "Actual Total" moves to the new standard. With Over time ticked (`spec.split`), Hours is straight time and `_fxPayBlock(...,{otSplit,sumExpr})` writes Over time from the Hours sheet and Total = `(H+1.5×OT)×Rate`. `_payDatesLine()` reads "Deposit paid … | Cash and Check paid …". The preview model (`v:80`) adds `fgs`, `boldCols`, `centerCols`; the editable copy writes `band`/`group`/`enttotal` rows.
- **Accountant file (FC-00081).** Replaces FC-00074/75. `_acctLine(r)` (deposit people and deposit bonuses), `_acctData()`, `_acctSpec()` (a report spec with `ACCT_COLS`, drawn by `_writeReportXl` / `_writeReportPdf`), `exportAccountantFile()` (sheet "Accountant") and `exportAccountantPdf()`, `acctTieOut()` (Gross against Deposit per entity), `acctFileModel()` for the panel. Week note: `getAcctWeekNote`/`setAcctWeekNote` (Tool Setting `acctNote:<record>|<week start>`, not in the register). The `acctSections` setting, the loaded-file snapshot part (now ignored on open) and FC-00075's loading and matching are gone.

## Added by FC-00082 (2026-11-17)

- **Bonus weeks.** `_bonusCounts(b,week)`: one-off = `b.week === week`; recurring Weekly = `b.week <= week <= b.endWeek` (blank end: still going). `stopBonus(entId,name,id,'after'|'before'|'')` sets `endWeek`; `_bonusWeekText`. `addBonus` refuses without schedule dates. A file row without a week takes the register's week (`_bonusDefaultWeek`). This Week sheet: Week and End Week (`_isoOfCell` reads m/d/yy back).
- **Live bonus rows.** `_fxPayBlock` builds the pay-before-bonus formulas, then `_fxAddBonus` (mirrors `_withBonuses`): Total = base + Bonus; Deposit / Check / Cash = their formula on `(Total − Bonus)` + that part of the bonus. Every report spec that uses `_fxPayBlock` gets it.
- **Heading on every page.** `REPORT_PDF_TOP` (62 pt) and `_pdfHeadingEveryPage(doc,title,dates)` after the tables (title, dates line, Page x of y). Excel: `printTitlesRow '1:<header>'` and a `Page &P of &N` footer.
- **Accountant self-check.** `acctSelfCheck(data)` → {ok, problems, noteWarnings}: each row's Gross from its printed columns (to the cent), each subtotal / entity total / grand total from the lines above, and the tool's own words checked against `ACCT_PROCESS_WORDS`. `_acctCheckOrBail` stops both exports. Gross is `ROUND(ROUND((Regular+1.5×Overtime)×Rate,2)+Bonus,2)` for everyone. `acctTieOut()` compares with this week's payroll deposits (`payParts`, contract checks never included).

## Added by FC-00083 (2026-11-17)

- **Register file** (`exportPayrollSettingsExcel`): Payroll Settings, People, Bonuses (`_writeBonusesSheet`, every bonus with Week and End Week), Paid Days (`_paidOutSettingsRows`), Register Info (`_registerStamp` + `_registerIdRows`: highest TNG ID, highest former ID per entity, entity codes). `_toolSettingsRows` now holds settings only.
- **Tool Settings file:** `exportToolSettingsExcel()` (`TNG_ToolSettings_<date>.xlsx`, sheets Tool Settings and About). The `toolsettings` Exports card. `importPayrollSettingsFile` routes a file with Tool Settings and no Payroll Settings to `_importToolSettingsWb` (one checkpoint). A register's Register Info and Paid Days rows, and an older file's Tool Settings rows, all go through `_ingestToolSettings`.
- **Week check:** `_readRegisterInfo(wb)`; `_setRegisterLoaded` on Apply; `registerWeekStatus()` returns none, unknown, norun, ok, older or newer (ok = the same week or the week before). `_checkRegisterWeekNow()` runs after Apply and after `parseSchedule`, once per register and week. `_okToIssueTngIds` is the confirmation inside `assignTngIds`. `_registerWeekLine()` is the Register tab's line. The `registerLoaded` snapshot part.
- **Highest TNG ID per browser:** `TNG_BROWSER_HIGH_KEY` (`_tngBrowserHigh`, `_noteBrowserTngHigh`), part of `_tngHighWater()`. It is raised by `_noteTngSeen`, `assignTngIds`, the register save and `openSnapshotData`.

## Added by FC-00084 (2026-11-17)

- **Paid without a schedule:**
  - **Record fields:** `nosched:'Yes'` and `ns_carry` ({amount, paid, week}, from the loaded register), both set through `rosterFieldSet`.
  - **This week's choice:** the tool-setting key `nsWeek:<id>|<week>` ('keep' or 'skip'), labelled by `_toolSettingLabel`. It is not written to either file.
  - **Status:** `noSchedRecords()`, `noSchedStatus(rec)` (unchecked, kept, changed, skip, new, inactive), `noSchedStatusText`, `noSchedUnchecked()` and `_nsReminderHtml`, shown on the Register and Payroll tabs.
  - **Setters:** `keepNoSched`, `setNoSchedSkip`, `setNoSchedAmount`, `setNoSchedMethod`, `setNoSchedDeposit`, `setNoSchedActive`, and `addNoSchedPerson(entIdx, first, last, {amount, method, deposit, mgmt})` (one checkpoint).
  - **Section:** `_noSchedSectionHtml()` on the Register tab.
  - **Pay:** `getFlatWageRows` already pays them; `_nsSkipped` leaves out a person marked not paid this week.
- **Register file:** `PAYROLL_SETTINGS_HEADERS` adds Paid Without Schedule, Last Paid and Last Paid Week, written in `_gatherPayrollSettingsRows` and read in `_ingestPayrollSettings`.
- **Accountant:**
  - `_acctCardHtml()` is the Accountant file card's extra (pay dates, self-check, `<details>` week notes) and replaces `_acctPanelHtml`.
  - The Register tab edits `acct_name` and `acct_note`.
  - Status reasons now point to the card and to the Register tab.

## Added by FC-00085 (2026-11-19)

- **Deposit Entity:** record field `dep_ent` (entity name; blank = where they work) through `rosterFieldSet`; `setDepositEntity`, `getDepositEntityId`, `getDepositEntityName`, `depositElsewhere`, `_anyDepositElsewhere`, `_entityFromSection` (an older file's Accountant Section). Register file column Deposit Entity (last of `PAYROLL_SETTINGS_HEADERS`). `_acctData()` groups by Deposit Entity. Report column `depEnt` (auto: shown only when used, `_AUTO_REPORT_COLS`).
- **Short week:** `shortWeekInfo`, `_bothFor` (every Deposit + Cash breakdown goes through it), `setShortWeekChoice`, `shortWeekList`, `shortWeekUndecided`, `_shortWeekHtml`; tool-setting key `swDep:<recId>|<week>` (not in either file). `_fxPayBlock` writes a fixed Total for a row paid at the deposit.
- **Accountant file:** `acctBlockers()`; `_acctCheckOrBail` refuses an incomplete file; the card lists what is missing.
- **One rate:** `_rateSiblings`, `_spreadRate` (from `setWage`, one checkpoint), `rateConflicts`, `setPersonRate`, `_rateConflictHtml` (Register and Payroll tabs).
- **Breaks:** `punchedBreakMin`, `breakSummary`, `_breakRowHtml` (a Breaks line under each person in Weekly Actuals). Display only.
- **Snapshot:** `saveSnapshot` and Download all call `assignTngIds()` before building it.

## Added by FC-00086 (2026-11-23)

- **Register tab:** `renderRegister()` draws one main row per person from `registerPeople()` and a line per entity record (`_regSubRowHtml`), the entity picker (`_regEntityPicker`), Add employee (`_regAddHtml`, `_regAddFromForm`, `regAddEmployee`) and the Paid-without-a-schedule view (`_noSchedSectionHtml` over `registerFlatRows()`). Filters: `_registerVisiblePeople()` (`_registerVisible()` returns its records).
- **Setters:** `setPersonField`, `getPersonField`, `setPersonActive`, `regSetRate`, `regSetMethod`, `regSetPay`, `regSetFlat`, `regSetDeposit`, `regSetMgmt`, `regSetDepEnt`, `regSetNoSched`, `regToggleEntity`; all through `dispatch` / `_withCheckpoint`.
- **Names:** record fields `full_name`, `display_name` (`_applyRecordMirror`, History labels); `_setRecordName`; register file columns Full Name and Display Name (last of `PAYROLL_SETTINGS_HEADERS`); preview fields `fullName`, `displayName`; `REGISTER_COLS` adds them after Deposit Entity.
- **TNG IDs:** `registerRows()` no longer calls `assignTngIds()`; `exportRegisterCsv` and `exportRegisterPdf` do.
- **Reused with new options:** `addNoSchedPerson(..., {semi})`, `addNewEmployee(..., {deposit, mgmt})`.

## Added by FC-00087 (2026-11-23)

- **Display Name (display only):** `displayNameForRecord(rec)` (the record's trimmed `display_name`, else one on another record with the same TNG ID, else '') and `displayNameOf(entId, name, fallback)` (resolves with `_resolveRecordNoMint`, never mints; no Display Name gives exactly the name shown before). Never used for matching, keys, `wKey`, aliases or file lookups.
- **Exports:** `_makeNameFormatter` prints a person's Display Name as typed and otherwise defers to `_makeSavedNameFormatter` (the FC-00045 formatter, unchanged). The accountant file keeps `acct_name` / `_savedNameFor`; the reviewed-timecards file keeps the matching name.
- **Screens:** `inlineEditableNameHtml` shows it (except on the schedule screen; `data-name` keeps the matching name for renaming), the payroll summary cards, Stats (`entityStats` `display`), Labor Cost (screen and sheet), short-week, one-rate and bonus panels, the out-of-week notice, the export approval check, Actuals Intake person tabs and heading, week over week.
## Added by FC-00088 (2026-11-23)

- **TNG IDs on save only:** `registerRows()` does not number; `exportRegisterCsv`/`exportRegisterPdf` call `assignTngIds()` first.
- **Older file, numbered browser:** `_tngFreshRisk`, `_tngFreshWarning`; `_okToIssueTngIds` asks once per opened file (`session._tngFreshAnswer`, reset by `openSnapshotData` and `applyStagedSettings`).
- **Register rows:** grouped by `tng || record id`; unnumbered rows show "pending".
## Added by FC-00089 (2026-11-23)

- **Payroll tab, people paid without a schedule:** `noSchedOnPayroll(ent)` (the entity's FC-00084 records not on this week's schedule or punches), `_nsPayrollSectionHtml(ent)` (the "Paid without a schedule · N" table above the Payroll tab's sub-tabs), `_nsPayRow` / `_nsPaysText` (what the row pays, from `getFlatWageRows` and `computePayBreakdown`).
- **Counts and cards:** `_payrollEmpCount(ent)` in `renderPayrollEntityTabBar` and the entity header; `_nsPayrollCards` / `_nsPayrollChipsHtml` appended to the summary cards.
- **Reminder:** `_nsPayrollReminderHtml()` on the Payroll tab (count, entities, both places); the Register tab keeps `_nsReminderHtml(false)`.
- **Setters:** `setNoSchedAmount(id, val, screen)`, `keepNoSched(id, screen)`, `setNoSchedSkip(id, on, screen)` take an optional screen (default register). Pay unchanged.

## Added by FC-00090 (2026-11-23)

- **File names:** `_stemFileName(suffix, ext)`; the register's Excel/PDF/CSV are `<stem>_EmployeeRegister.<ext>` (`_EmployeeRegister_WithBreaks.xlsx`), Tool Settings `<stem>_ToolSettings.xlsx`.

## Added by FC-00091 (2026-11-25)

- **Keep your place:** `_keepPlace(host, draw)` / `_kpWrap(host, again)` wrap every full redraw in answer to the owner: `renderRegister`, `renderPayroll`, `renderPayrollEntityContent`, `renderBonusPanel`, `renderFc00013PreviewPanel`, `renderDownloadsPanel`, `renderWowPanel`, `renderIntake`, `refreshReviewTable`, `renderOcrFileList`, `renderTable`, `renderScheduleContent`, `_rerenderAll`, `renderHistoryPanel`, `_renderStageOverlay`, `_renderNewEmp`, `_renderPayGate`, `_renderWeekDrop`. They put back folded parts, scroll boxes (offsets noted by a document `scroll` listener, `_kpNoteScroll`), the page scroll and the cursor (`_kpKey`/`_kpFind`: id, else tag, type, name and handlers plus place).
- **Cursor rules:** Enter stays in the box with its caret; Tab / Shift+Tab go to the box the browser was moving to; a mouse press on a box the redraw replaced gives it the cursor; a press on empty space leaves it (`_kpHold` notes the press; `_kpPending` covers a box drawn by a second redraw in the same press). A redraw not from the box itself puts back unsaved typing and sends `change` when the box is left.
- **Removed:** the timers in `setWage`, `setFlatAmount`, `setSplitDepositForRow` and `setRowBreakOverride` that re-focused the box just left.
- **Browser check:** `tests/browser/fc00091_keep_your_place.pw.js` (needs Playwright and `SNAP=`; not in `npm test`).

## Added by FC-00092 (2026-11-25)

- **On accountant file:** record field `acct_file` ('Always', 'Never'; absent = Auto), one value per person (`PERSON_FIELDS`, `setPersonField`, `linkSamePerson` and `regToggleEntity` carry it). `ACCT_FILE_CHOICES`, `_normAcctFile`, `acctFileChoice(rec)`, `setAcctFileChoice(rec, val, screen)` (one record, used by the register import), `_regAcctFileSel(p)` (the dropdown on the register main row, column "On accountant file" after Type). History label "On accountant file". `registerPeople` `acctFile`; `showAcct` also when Always.
- **Register file:** `PAYROLL_SETTINGS_HEADERS` ends with On Accountant File (blank = Auto), written in `_gatherPayrollSettingsRows`, read in `_ingestPayrollSettings` only when the column exists. Settings-import preview field `acctFile`.
- **Accountant file:** `_acctData()` leaves out Never (their deposits in `data.never`) and gives an Always person with no line a $0 line (`_acctZeroLine`; `_acctAbsentRow` for someone not in this week's payroll; Deposit Entity of the first active record), one line per person. `_acctLine` is unchanged (Auto). `_acctSpec` prints a $0 line's Gross Total as $0.00. `acctTieOut(data)` adds `never`, `neverList`, `payrollDeposit` and checks an entity that has only Never people; `_acctTieText` is the card's line.
- **Export preview:** Show "Accountant file" (`_previewKey` 'accountant', `_acctPreviewModel`); a line names the people left off by Never; no column chips and no editable copy in that view.
## Added by FC-00093 (2026-11-25)

- **Pay dates:** set only on the Payroll tab, `_payDatesBarHtml()` at the top of `renderPayrollEntityContent` (calls `setPayDateByHand`, same warning; `_afterPayDateChange` redraws). `payDateText(kind)` and `PAY_DATE_NOT_SET` ('(date not set)') are the one way a pay date prints: `_payDatesLine`, `_acctDatesLine`, `_rowPayDateText`. `downloadStatus` adds "Deposit pay date not set — set it on the Payroll tab (Pay dates)" to a payroll card when someone in its scope is paid by deposit and the date is missing (warning only). `acctBlockers` points to the Payroll tab.
- **Accountant card:** `_acctCardHtml(st, checked)` is now only the card's status line. `_acctStatusReasons(detail)` gives short reasons (counts, "— fix on …"); `detail` adds who (the tooltip). No pay date inputs, no `<details>` week notes, no self-check / tie-out list on the card; `acctBlockers`, `_acctCheckOrBail`, `acctSelfCheck` and `acctTieOut` unchanged. `setAcctWeekNote` / `getAcctWeekNote` stay (a note already set still prints); nothing on screen adds one.
- **Cards:** `_expCardHtml(d)` draws every card with `EXP_CARD_ROWS` (7) rows in order: `.exp-title`, `.exp-desc` (what / who / when), `.exp-opts`, `.exp-fname`, `.exp-btns` (format buttons and Refresh), `.exp-batch`, `.exp-status`. `.exp-card` uses `grid-template-rows:subgrid; grid-row:span 7` so rows line up across a line of cards (flex fallback). `_expStatusHtml(st, detail, checked)`: "✓ Ready" or "⚠ Not ready: <first reason>" with the rest under "N more". DOWNLOADS entries carry `what`, `who`, `when` (`_dlDesc`); `desc` is the three joined.
- **Refresh:** `refreshExportCard(key)` rebuilds DOWNLOADS, the card's status and file name, the payroll preview (payroll and accountant cards) and the panel; records the time in `_dlChecked` (memory only, shown "checked h:mm"); returns {key, ok, reasons, names} or null for a card that no longer exists. Changes no data.
- **File names:** tool-state key `fileName:<card key>|<week start or none>` (History label "File name · <card> · week of …"; in the snapshot; not in the Tool Settings or Register files). `defaultFileBase(key)`, `exportFileBase(key)`, `fileNameEdited(key)`, `setExportFileName(key, val)` (`_cleanFileBase`: drops a typed extension and characters a file name cannot have; the standard name or blank clears the key), `resetExportFileName(key)`. Used by `downloadFileNames`, `_buildFilesNow` (card buttons, Download batch files and zip) and `_stemFileName` (the Employee Register tab's Excel, PDF, CSV and Tool Settings, `_STEM_CARD`).
## Added by FC-00094 (2026-11-25)

- **TNG ID beside the Employee ID:** `tngIdText(entId, name)` (TNG ID, "TNG pending", or ''; resolves with `_resolveRecordNoMint`, never numbers, never creates a record), `_idsCellHtml(entId, name, empIdText)` (TNG ID line over the Employee ID line, classes `ids-tng` / `ids-pending` / `ids-emp`), `IDS_HEAD` (heading "TNG ID" over "Employee ID").
- **Where:** Actuals Intake review table; Payroll tab Weekly Actuals (Hours view), Time Card Data, Payroll Calculation and Paid without a schedule. Display only; exports unchanged.
## Added by FC-00095 (2026-11-25)

- **Image sort:** `imageColourShare`, `imageKindFromShare`, `localImageKind`; `classifyTimecardImage` returns TC/EC/UNSURE (picture check, then `gemini-2.5-flash-lite`); UNSURE is not retried; sorting works without a key.
## Added by FC-00096 (2026-11-25)

- **Bonuses panel:** `_bonusInWeek(b, week)` is the week test alone (recurring weekly: from its week to its end week; others: its own week); `_bonusCounts` = amount over $0 and `_bonusInWeek`. `renderBonusPanel` lists people and rows with `_bonusInWeek`; pay, totals and the register file still use `_bonusCounts` / amount over $0.
## Added by FC-00097 (2026-11-25)

- **Keep your place, Tab:** in `_kpRestore`, when the Tab target (by key or element) is not found after the redraw, the cursor goes to `_kpNextTabbable` of the box left (found again by its key); only when that box is gone too does the pending wait (`_kpSetPending`) apply.
## Added by FC-00098 (2026-11-25)

- **Click-to-rename:** `_fc7StartNameEdit` ends the edit once (`done` flag): Enter or blur commits (one `renameEmployeeViaDispatcher` call, one confirm), Escape cancels; the blur fired when the box is removed does nothing after either.
## Added by FC-00099 (2026-11-25)

- **Settings layout:** `#settingsOverlay input[type=number]` (block, 120 px, the Settings box look, 14 px below) and `#settingsOverlay label.check-row` (14 px below; the Auto-retry label). The shared `.overlay-panel` rules are unchanged.
## Added by FC-00100 (2026-11-30)

- **On payroll report:** record field `payroll_rpt` ('Always' or absent). `_collectReportData()` = `_collectExportData()` plus a $0 row (`_notPaid:true`, method text "Not paid this week", rate blank) per active Always record with no row; used only by the combined report's Excel, PDF and preview.
## Added by FC-00101 (2026-11-30)

- **Not the same person:** record field `not_same` (Employee IDs). `samePersonCandidates` skips pairs where either lists the other. `_rerenderAll` also redraws the Employee Register.
## Added by FC-00102 (2026-11-30)

- **Excel tidy:** `_xlBuffer(wb)` runs `_xlTidyWorkbook` then `writeBuffer`; it is the only `writeBuffer` call. The heading row is the first of rows 1–8 with at least three unmerged text cells (two for a two-column sheet).
## Added by FC-00103 (2026-11-30)

- **Deposit by hours:** record field `dep_hours`. `getSplitMeta` adds `cap` (N × rate) and `capHours` when set and the person is hourly with a rate. `_computeBothBreakdown`, `_withBonuses`, `_fxDeposit`/`_fxCash`/`_fxAddBonus` and `_acctLine` (kind hourly, reg = MIN(hours, N)) use it; `shortWeekInfo` returns null.
## Added by FC-00104 (2026-11-30)

- **Roles:** `isManagement` is 'Yes' only; `isExecutive` is 'Executive'; `_reportIsMgmt` is either (accountant grouping). `_reportModel` row kind `mgmttotal` ("Employees + Management total") before the EXECUTIVE group unless `spec.mergeExec`.
## Added by FC-00105 (2026-12-07)

- **Look:** `.bonus-panel` is a white card; a global `.mini-btn`; one rule styles `select`/text/number boxes in `.bonus-panel`, `.ns-pay`, `.paydates-bar`, `.fc13-preview-choose`, `.dl-names`, `.dl-line-names`; `.break-detail-row` text boxes use Outfit. No behaviour change.
## Added by FC-00106 (2026-12-07)

- **Bonuses:** `BONUS_PAY_LABEL.depcheck`; `bonusTotals` adds it to `deposit` and keeps `depcheck`; the register's Bonuses sheet reads "Deposit via Check".
## Added by FC-00107 (2026-12-07)

- **TNG IDs:** `previewNextTngId`, `_numberOnAdd` (in `createNewEmployeeFromDialog` and `regAddEmployee`), `giveTngIdNow` / `giveTngIdById` (a Give TNG ID button beside every "TNG pending" and in the Register's TNG ID cell). `assignTngIds` and its checks are unchanged.
## Added by FC-00108 (2026-12-07)

- **Notes:** `_acctBonusNotes`; `_acctLine` / `_acctZeroLine` join permanent · week · bonus; `setPersonWeekNote` sets the week note on every record of the person; Register columns Permanent Note and This Week's Note.
## Added by FC-00109 (2026-12-07)

- **Exports:** `refreshAllExportCards`; `refreshExportCard` stays for code that uses it.
## Added by FC-00110 (2026-12-07)

- **Report:** `_reportModel` row kind `grandx` (`gk` emp / mgmt / all) after each entity's rows and before the final `grand`; subtotal rows carry `grp`. The Excel fills their SUMs once every row exists; the PDF and preview show them; the editable copy sums them too.
## Added by FC-00111 (2026-12-21)

- Record fields `acct_amt` (amount, 2dp) and `acct_from` (ISO Sunday of the start week) on the person's record at an entity; set through `setAcctOverride` (History, Undo, snapshot).
- `computePayBreakdown` and `_collectExportData` apply `_withAcctOverride` after bonuses: deposit = amount + deposit bonuses, cash = cash bonuses, check = contract bonuses; `acctOverride`, `acctDiff` on the breakdown; no short week.
- `payParts` reads deposit/check/cash straight from such a breakdown.
- Register file: last columns Accountant Amount, Accountant From (older files: left as is).
- Report columns `acctAmt` (Accountant) and `acctDiff` (Difference), auto like Deposit Entity; Excel Difference is a live ROUND(Deposit+Check+Cash−Total); the PDF's type shrinks by the room they take.
- `_acctLine`: kind salary, salary = the amount.

## Added by FC-00112 to FC-00120 (2026-12-22)

- FC-00112: every export row carries `_payBd` (pay before bonuses, Accountant amount applied); `_reportData()` gives the payroll reports' rows with `_breakdown = _payBd` and `_fullBd`. The main table never includes a bonus; Bonus is not in the column pool (older settings words ignore it).
- FC-00112: the bonus table (`_bonusModel` → `_bonusFlatRows`) is drawn by `_writeBonusXl` (Bonuses sheet after Report; PAY reads the Report sheet's all-entity totals; live SUMs), `_writeBonusPdf` (its own page) and `_bonusPreviewModel` (under the preview). Summary PAY, BONUSES, [BONUSES NOT SHOWN — ENTITY], PAID; PAID equals what `payParts` pays. "Rounded with pay" lines carry any rounding. Cash envelope = full cash, for people with a cash bonus.
- FC-00112: Tool Setting "Payroll report · Bonuses hidden for" (entity names or None): hidden entities are not listed but counted.
- FC-00112: accountant file: no Bonus column; Gross Total = `payGross` (pay); `gross` stays pay + deposit bonus for the tie-out; deposit bonuses listed below (same columns, own PDF page) with PAY — GROSS TOTAL ABOVE, BONUSES, TOTAL DEPOSITS; `acctSelfCheck` checks the bonus table and pay + bonuses = deposits; a bonus's note is on its bonus line ("(paid by check)" kept).
- FC-00113: Tool Settings "Payroll report · Pay-date line" and "Accountant file · Pay-date line" (Show/Hide); `_reportDatesLine()` is the payroll reports' line.
- FC-00114: the preview panel's Show / On the report / Columns groups and `previewTotals()`.
- FC-00115: export cards in `EXP_ORDER`, numbered; one payroll card (`payCardKey`) following `setPreviewKey`; no In batch row (`EXP_CARD_ROWS` 6); `.btn-pdf` red. `downloadSelected` / `downloadZip` / `_dlTicks` remain.
- FC-00116: `packetPlan` / `buildPacketFiles` / `downloadPacket`: one zip named `packetName()` (default "TNG Weekly PR MM.DD.YY-MM.DD.YY", editable per week as `fileName:packet|<week>`), numbered folders; missing files named.
- FC-00117: snapshot label Weekly Snapshot, suffix WeeklySnapshot; any older snapshot opens.
- FC-00118: Guide Mode drawer (`GUIDE_STEPS` 14, `GUIDE_EXCEPTIONS`), preference `tng_guide`; hand ticks in memory only.
- FC-00119: theme preference `tng_theme`; `html[data-theme=dark]`; previews and files unchanged.
- FC-00120: Settings → Read me (`#readmeOverlay`).

## Added by FC-00121 to FC-00131 (2026-12-22)

- Tabs: 1. Start (where the tool opens), 2. Schedules, 3. Actuals Intake, 4. Payroll, 5. Exports, Employee Register. Leaving Schedules still needs every entity named.
- FC-00124: `startNewWeekFromSnapshot(snap,label)`: register + Tool Settings taken from the snapshot, tool reset to the blank state noted at load (`_noteBlankState`), entities kept by name/code with no week data and the break unconfirmed, Tool Settings ingested, register through the normal Load preview; one checkpoint. Files and packet are 1–5 (no Tool Settings file); `exportToolSettingsExcel` and loading a Tool Settings file remain.
- FC-00125: header file label (`fileLabelState`): snapshot name or New week (from …), Saved / Unsaved changes; `_record` and `_checkpointDone` mark unsaved; save/open marks saved. More menu: Open Weekly Snapshot, History, Settings, Dark mode.
- FC-00126: report column chips, names on exports, file labels and Make an editable copy live in Settings → Advanced (`renderSettingsAdvanced`).
- FC-00127: `.instructions` boxes hidden; with Guide Mode on each tab shows `_tabGuideHtml(tab)`.
- FC-00121: Show button "ALL"; totals grid under Show.
- FC-00122/123: preview and files on the Exports tab; packet first, OR, cards.
- FC-00128: `applyBreakAll(v)` sets and confirms every entity with data (one checkpoint).
- FC-00129: `dayTilesData` / `_dayTilesHtml`: 7 tiles per person (ok / pending / missing / extra / off); `scheduledNoPunchDays` unchanged.
- FC-00130/131: `intakeProgress`, entity tabs (`activeIntakeIdx`), folds for the week folder, each entity's upload/OCR area and the legend.

## Added by FC-00132 to FC-00136 (2026-12-21)

- FC-00132: Start tab has `#startNewWeekCard` (A new week) and `#continueWeekCard` (A week already in progress). `#payrollToolbar` (Load Employee Register, Include per-day breaks) is in `#regLoadFold` at the top of the Employee Register tab; same controls.
- FC-00133: New employee dialog: First, Last, Display name (`newEmpDisplayName`: typed value, else first name in capitals), wage, pay method, Employment type, Accountant name; `addNewEmployee` saves display_name, acct_type and acct_name inside its one checkpoint.
- FC-00134: `payrollSortModeOf(id)` is 'paytype' unless 'name' was chosen.
- FC-00135: preview header is `.pv-boxes` with `.pv-opts` (Show, On the report, Columns) and `.pv-sum` (totals grid).
- FC-00136: dates rows carry `dates:true`; the preview and the editable copy center them (Excel and PDF already did).

## Added by FC-00137 and FC-00138 (2026-12-21)

- FC-00137: `_pvTotalsHtml` draws `.pv-tiles` (Total pay / Total paid, Deposit, Check, Cash, People; accountant: Total deposits, Gross pay, Bonuses by deposit, People) from `previewTotals()`.
- FC-00138: `renderRegister` draws `<details class="rp">` per person (`_regPersonHtml`): summary line (TNG ID / Give TNG ID, names, `_regEntChip` per record, rate, `_regTagsHtml`), body groups Name, Pay, Accountant file, and `.rp-ent` per record from `_regSubFields` (`_regSubRowHtml` still wraps the same fields). `_regOpen` (memory), `regToggleOpen`, `regOpenAll`; a search to ≤3 people opens them.

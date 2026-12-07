# FC-00108 — Accountant notes: permanent, this week, and bonus notes

**Date:** 2026-12-07 · **Slice:** S · **Risk:** Low · **Status:** done · **Affected entities:** All

## What
Each person has two accountant notes on the Employee Register tab, and their bonus notes now print too:
1. **Permanent note** (the Standing note, renamed): prints on the accountant file every week until changed. Saved in the Employee Register file as before.
2. **This week's note** (new box beside it): prints on this run's accountant file only; next week it is blank. Kept with the run (Undo, History, the snapshot), not in the Employee Register file, so it never carries into another week. Needs the week's schedules loaded (the week decides it).
3. **Bonus notes:** the Note of each bonus paid this run through the accountant (Deposit, Deposit via Check) prints on the accountant file; a Deposit via Check bonus adds "(paid by check)" (FC-00106).

On the accountant file the Notes cell joins them in that order: permanent · this week · bonus.

## Why
The owner: "the bonus panel note SHOULD print on the accountat file" and "I need a temporary note (maybe weekly note?) and a "permanent" note for everyone".

## Where in UI
Employee Register tab: Permanent Note and This Week's Note columns. Payroll tab, Bonuses this run: Note.

## Touches
`_acctLine`, `_acctZeroLine` (notes), `_acctBonusNotes`, `setPersonWeekNote`, the register People table, `_PERSON_FIELD_LABEL.acct_note`.

## Risk
Low: text only. Accountant totals unchanged.

## Reversibility
One revert commit.

## Definition of Done
1. A permanent note prints every week; a week note prints only in its week; a deposit bonus's note prints in its week.
2. All three join in order with " · ".
3. Cash and Contract Check bonus notes do not print on the accountant file.
4. The week note is not written to the Employee Register file; the snapshot keeps it.
5. Totals and the self-check unchanged.

## Out of scope
Notes on the internal payroll report.

## Assumptions
A person at several entities: the week note is set for every entity record of that person, like the permanent note.

## Open questions
None.

**Approved:** the owner, 2026-12-07 (requests above), then "Package up all your edits".

## Tests
`tests/fc00108_accountant_notes.test.js`.

## As built (2026-12-07)
- Built as carded. On a real week the accountant file changed only by a bonus note that now prints; totals unchanged.

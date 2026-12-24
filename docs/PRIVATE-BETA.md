# SignalHarrier private beta readiness

Date: 2026-12-24. Status: **not ready to invite testers.** The planned beta features are built. The open items are reviews and decisions that need people. Nothing here approves a release, a deployment or an invitation.

## What the beta offers

Plan an audience from five synthetic signals, find mistakes in its rules, and download a worksheet for the person who builds it by hand. It runs in one browser page with no account, server or connection to Adobe.

It does not read pages, count visitors, create Adobe audiences or support signals outside the catalog.

## Readiness

| Gate | State | Evidence, or what closes it |
|---|---|---|
| Rule results match an independent evaluator | Engineering check done | `tests/scenarios.test.mjs` in CI |
| Drafts, worksheet and page never claim Adobe compatibility | Engineering check done | Tests in CI. [Mapping review](ADOBE-MAPPING-REVIEW.md) stays advisory |
| Automated accessibility, zoom and phone-width checks | Engineering check done | axe-core in Chrome at desktop, 640 px, 390 px and 320 px, in CI |
| Printed worksheet | Engineering check done. Paper open | Tables rebuilt from PDFs on A4 and US Letter, in CI. Not how it looks on paper |
| Other browsers | Engineering check done | Main journey in Firefox and in Safari on a Mac at 600 px and wider, and in Safari on a simulated iPhone, in CI |
| Keyboard | Engineering check done. A person's judgment open | Tester task 2 from a fresh page with real key presses only, in Chrome and Firefox, in CI |
| Screen reader | Input checked. Listening open | Names, roles, table headings and announcements that Chrome hands over, in CI |
| Work is not lost by accident | Code review passed at `6b75693`. Checked in Chrome and Firefox in CI. Safari and phones open | Separate undo for rules and site names, a question before a load discards unsaved work, and a warning before leaving. Phones may not show that warning. The page cannot see whether a download arrived, so the user confirms it. Closed pages cannot be recovered |
| ChatGPT review of the final commit | Open | `06e4a4e` was reviewed and merged as source code only. The commit chosen for the beta needs its own review |
| Hands-on checks | Open | Ramsey, with [the short list](HANDS-ON-CHECKS.md), on the version chosen for the beta |
| Practitioner reads the worksheet | Open | Someone who builds Target audiences answers [these questions](HANDS-ON-CHECKS.md#for-an-adobe-target-practitioner) |
| Review copy for people | Engineering check done | Pages that open from disk, built from one commit and compared with the packaged preview in Chrome and Firefox, in CI |
| Private deployment | Open | Ramsey approves the exact commit and address |
| Feedback route and invitations | Open | Ramsey decides, using the Harrier CX beta kit |

Each gate closes on its own. Passing one does not imply another.

**Not needed for this beta:** an Adobe sandbox, signal capture and custom signals. The first two each need separate approval from Ramsey.

## Hands-on checks before anyone is invited

### Already checked automatically

CI runs these on the built preview for every change, in desktop Chrome and, where noted, other browsers:

- The browser asks before a reload loses typed rules or site names, and stops asking once a file is confirmed (Chrome and Firefox).
- A confirmation disappears when the rules change and returns when they are changed back.
- In the discard question, Tab reaches both answers and not the page behind, Escape keeps everything, and focus returns to the button used.
- The page, guide and worksheet fit at 640 px and 320 px with no axe-core problems. Those widths stand in for 200% and 400% zoom of a 1280 px window. The browser's own zoom is not tested.
- A worksheet with all five signals and long site values, saved as A4 and US Letter PDFs in both directions, has every row once and in order, each text inside its own cell, all text and borders inside the margins, and an empty "Seen in Target" cell at least 26 mm wide.
- The main journey works in Firefox, in Safari on a Mac and in Safari on a simulated iPhone: results, exports, reopening, undo, the discard question and the worksheet. In Safari, the check hands the page a file instead of choosing one. On the simulated iPhone, it reads the prepared file instead of saving it, and clicks from a script because simulated taps do not reach the page.
- Tester task 2 can be finished with the keyboard alone, always moving forward, with focus visible at every step (Chrome and Firefox).
- Chrome gives screen readers a name for every control, group and checklist box, the column names of every worksheet table, and the full discard question.

A browser's question on leaving is best effort. Once a page is closed, nothing can be recovered.

### Still needs a person

[Hands-on checks](HANDS-ON-CHECKS.md) lists what no automated check can show. A simulated iPhone is not a phone, and the run's log names the model and iOS version it used. GitHub can cancel a Mac run before it starts. A cancelled run is not a pass: that check stays open for that commit. No simulated Android phone is checked.

## Questions this beta should answer

1. Can people say in their own words who an audience includes and what "unknown" means?
2. Would they hand the worksheet to the person who builds the audience, or write their own?
3. Which signals did they need that the catalog does not have?

## Facilitator notes

Testers follow the [review tasks](USER-GUIDE.md#review-tasks-for-testers). They take about 15 minutes. Do not help until the tester has said what they expect.

| Task | What the page should show |
|---|---|
| 1. Impossible audience | "This audience can never match", and "Matches 0 of 2". A visitor cannot be both new and returning |
| 2. Returning, mobile or tablet, not checkout | No problems, and "Matches 4 of 18". Device types sit in their own OR group |
| 3. Reopen the draft | The same rules, after selecting Validate & preview |
| 4. Read the worksheet | "Do not sign off yet", because the site names are missing. Adobe Target cannot import it |
| 5. Keyboard only | Every step can be finished, and focus is always visible |

A common mistake in task 2 is to put both device types in the AND group. The page should call that a contradiction. Note whether the tester understands the message.

## Stop the beta if

- the page or worksheet gives a result that the rule does not support,
- a tester believes a file can be imported into Adobe Target,
- a tester enters real customer or personal data, or
- the page makes any request beyond its own files.

# SignalHarrier private beta readiness

Date: 2026-12-23. Status: **not ready to invite testers.** The planned beta features are built. The open items are reviews and decisions that need people. Nothing here approves a release, a deployment or an invitation.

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
| Second browser | Engineering check done | Main journey in Firefox at 600 px and wider, in CI |
| Work is not lost by accident | Code review passed at `6b75693`. Checked in Chrome and Firefox in CI. Safari and phones open | Separate undo for rules and site names, a question before a load discards unsaved work, and a warning before leaving. Phones may not show that warning. The page cannot see whether a download arrived, so the user confirms it. Closed pages cannot be recovered |
| ChatGPT review of the final commit | Open | The stack was accepted at `c01fe07` for owner-only synthetic review, not for a beta. The commit chosen for the beta needs its own review |
| Manual keyboard, VoiceOver and NVDA pass | Open | A person, on the final combined version |
| Manual Safari, iPhone and Android check | Open | A person, on the final combined version |
| Practitioner reads the worksheet | Open | Someone who builds Target audiences follows it and says where it is unclear |
| Private deployment | Open | Ramsey approves the exact commit and address |
| Feedback route and invitations | Open | Ramsey decides, using the Harrier CX beta kit |

Each gate closes on its own. Passing one does not imply another.

**Not needed for this beta:** an Adobe sandbox, signal capture and custom signals. The first two each need separate approval from Ramsey.

## Hands-on checks before anyone is invited

### Already checked automatically

CI runs these on the built preview for every change, in desktop Chrome and, where noted, Firefox:

- The browser asks before a reload loses typed rules or site names, and stops asking once a file is confirmed (Chrome and Firefox).
- A confirmation disappears when the rules change and returns when they are changed back.
- In the discard question, Tab reaches both answers and not the page behind, Escape keeps everything, and focus returns to the button used.
- The page, guide and worksheet fit at 640 px and 320 px with no axe-core problems. Those widths stand in for 200% and 400% zoom of a 1280 px window. The browser's own zoom is not tested.
- A worksheet with all five signals and long site values, saved as A4 and US Letter PDFs in both directions, has every row once and in order, each text inside its own cell, all text and borders inside the margins, and an empty "Seen in Target" cell at least 26 mm wide.

A browser's question on leaving is best effort. Once a page is closed, nothing can be recovered.

### Still needs a person

Do these on the final version. Write down the device, browser, version and result.

1. **Safari on a Mac.** Do user guide tasks 1 to 4. Reload with a typed change and note whether Safari asks. Zoom to 200% and 400%.
2. **An iPhone and an Android phone.** Do tasks 1 to 4. Check that downloads can be found and opened. Note whether the browser asks before leaving.
3. **Paper.** Print a worksheet with long site values from Safari and one other browser. Write in "Seen in Target" with a pen.
4. **VoiceOver and NVDA.** Do tasks 2 and 4. Listen for the results, the discard question and the table headings.
5. **Keyboard only.** Do task 2 without a mouse and judge whether the order makes sense.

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

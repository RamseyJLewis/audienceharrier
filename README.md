# SignalHarrier

![SignalHarrier product mark](demo/product-mark.png)

**Make audience rules understandable.**

SignalHarrier is an audience design tool for personalization practitioners and implementation teams. It turns audience intent into explicit rules that can be reviewed, tested and handed off before an experience goes live.

Part of **Harrier CX** — independent tools for digital experience teams. Formerly LiftLab.Audience.

## Current state

This is a development preview under independent review, not a release. It works on a fixed catalog of synthetic signals and has no connection to a website or to Adobe Target.

You can:

- Compose nested AND/OR conditions and read the rule back in plain language.
- See which rules contradict each other, match everything or change nothing.
- Try synthetic visitors and see, rule by rule, why each one matches, does not match or is unknown.
- Save a neutral draft and reopen it later.
- Download a build worksheet with test visitors, as a printable page or Markdown, for the person who builds the audience by hand.

**Adobe Target compatibility is unverified.** Drafts are not Adobe import files, and the worksheet is a guide for human implementation and testing in your own tenant. No production integration or live signal capture is approved. The preview lists what is verified, advisory, proposed and not built; the source is [demo/capabilities.mjs](demo/capabilities.mjs).

## Run it locally

You need Node.js 24 and Python 3, or any other static file server.

```sh
node scripts/build-preview.mjs
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist-preview
```

Open `http://127.0.0.1:8000/`. The build refuses to overwrite an existing `dist-preview` folder, so remove that folder before you rebuild. Then follow the [user guide](docs/USER-GUIDE.md), which the build also packages as `guide.html`.

## Free-first access and Founder Mode

The audience builder, typed nested rules, synthetic eligibility, neutral drafts, worksheets and local import/export are intended to remain free without an account.

Continue building verified Adobe mappings, advanced integrations, scoped real data access, server-side authentication and persistent work and reports. Invited accounts get explicit feature grants and limits; Ramsey's private Founder Mode can use enabled capabilities and administer them. No vendor calls or real-data capture are enabled.

[Request Founder Access](https://ramseyjlewis.com/contact/) to contact Ramsey directly about advanced access. Requests are not sign-up, payment or administrative privileges. Existing preview access and release gates stay unchanged; no paid service, public access change or production deployment is authorized.

## Tech stack

| Part | Technology |
|---|---|
| Page | HTML, CSS and native JavaScript modules. No framework, bundler or runtime package |
| Rule engine | Deterministic JavaScript with three-valued logic: match, no match or unknown. No AI |
| Files | Versioned JSON for drafts (`harrier-audience-draft/2`) and site names (`harrier-site-terms/1`), HTML or Markdown for the worksheet |
| Storage and network | None. The page may load only its own files, enforced by a content security policy. Nothing is saved in the browser |
| Packaging | A Node.js script that copies an exact file list, renders the user guide and writes SHA-256 checksums |
| Checks | Node.js test runner, Chrome, Firefox and Safari through WebDriver, axe-core for accessibility, pdf.js to read printed worksheets back, and GitHub Actions. Both packages are for development only |

Adobe Target is a subject of the mapping review, not part of the stack. There is no Adobe SDK, API client or credential here.

## Run the checks

```sh
npm ci --ignore-scripts --omit=optional
node --test tests/*.test.mjs
node scripts/browser-check.mjs
node scripts/cross-browser-check.mjs firefox
node scripts/leave-check.mjs chrome firefox
node scripts/keyboard-check.mjs chrome firefox
node scripts/review-check.mjs chrome firefox
```

The Chrome check needs Chrome and a matching ChromeDriver, and includes automated accessibility checks. It also prints the worksheet as A4 and US Letter PDFs and checks its rows, cells and margins. The Firefox check runs the main journey and needs Firefox and geckodriver. The leave check confirms that both browsers really ask before unsaved work is lost. The keyboard check builds an audience with key presses only. The review check opens the review copy from disk and compares its results with the packaged preview. CI runs all of them on every pull request, and runs the main journey in Safari on a Mac and on a simulated iPhone. Automated checks find only some accessibility problems.

## How it works

### Rules
A draft is a tree of groups and conditions, with up to 3 group levels, 6 groups and 12 conditions. Validation rejects unknown fields, duplicate siblings, cycles and values of the wrong type. Drafts from version 1 are refused rather than misread.

### Unknown results
A missing signal gives "unknown", never "not equal". The preview explains each result with the same paths used in the draft.

### Audience checks
Every combination of synthetic values is tested. Findings cover the declared signal types only: one text value, or a whole number from zero up for cart items. The combination count is not an audience size, reach or traffic estimate.

### Adobe mapping review
Each condition gets candidate Target categories and open questions from [public documentation](docs/ADOBE-MAPPING-REVIEW.md). It produces no Adobe payload.

### Build worksheet and site names
You can type in your site's own parameter names and category values. They appear in the worksheet only, which cannot be signed off while a needed name is missing. SignalHarrier checks their format and obvious personal-data patterns, and never compares them with a site or Adobe Target. Do not enter personal data.

### Reopening and undoing
Files are read on the device and are not uploaded. Undo switches between the previous and loaded version and keeps edits to both. Rules and site names have separate undo steps. The page asks before a load would discard unsaved work, and most browsers ask before you close the page with it. A download counts as saved only after you confirm that you have the file, because the page cannot tell whether it arrived.

### Test scenarios
[fixtures/signal-scenarios.json](fixtures/signal-scenarios.json) holds hand-written audiences, visitors and expected results that the tests use.

## Legacy prototype

`V-1.js` and `V-2` are the original browser-console scripts, written in browser JavaScript with DOM APIs. They are kept for history and are not in the preview package. They read cookies, identifiers and page data and insert HTML into the page. Do not run them on real or client sites. Their "Adobe Target" output was never verified.

## Documentation

- [User guide](docs/USER-GUIDE.md)
- [Private beta readiness](docs/PRIVATE-BETA.md)
- [Adobe mapping review](docs/ADOBE-MAPPING-REVIEW.md)
- [Proposed privacy and capture design](docs/PRIVACY-CAPTURE-DESIGN.md), which is not permission to capture
- [Proposed decisions](docs/DECISIONS.md)
- [Roadmap](ROADMAP.md) and [design and development instructions](AGENTS.md)

## License

MIT (existing license terms unchanged).

Built by [Ramsey Lewis](https://ramseyjlewis.com).

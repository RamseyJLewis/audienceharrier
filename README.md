# SignalHarrier

![Product mark](demo/product-mark.png)

Part of **Harrier CX Systems** (working brand), formerly LiftLab.Audience. Audience rule composition and eventual reviewed Adobe Target export.

## Safe offline demo
Build the allowlisted preview with `node scripts/build-preview.mjs`, serve only its output (e.g. `python3 -m http.server 8000 --bind 127.0.0.1 --directory dist-preview`) and open `http://127.0.0.1:8000/`. Compose rules from the synthetic signal catalog, validate and download neutral draft JSON. This export is **not Adobe Target-ready**; adapter compatibility must be verified. No network requests, page inspection, identifiers or keys are needed in the demo.

## Legacy prototype
The prior documentation describes a console tool for runtime signal scanning and a Target audience export. Its actual implementation and mappings need review before use. Do not run on real/client pages or read/export cookies, personal/profile IDs or sensitive runtime values.

- Tests: `node --test tests/*.test.mjs`
- [User guide](docs/USER-GUIDE.md) · [Build roadmap](ROADMAP.md) · [Design and development instructions](AGENTS.md)

Existing MIT licensing is unchanged.

## Rule engine (version 2)
The neutral export now uses an explicit recursive group/condition AST (up to 3 group levels, 6 groups and 12 conditions). AND/OR groups preserve nesting; allowed enum operators compare fixture values and the bounded integer cart-items fixture supports at-least/at-most. Strict plain data validation rejects unknown fields, malformed or duplicate siblings, accessors, cycles, and incompatible value types. The synthetic eligibility preview returns match/no-match/unknown using three-valued logic; missing data never becomes a not-equals match. JSON round-trip validation treats a v1 draft as unsupported rather than misinterpreting its grammar. This is an intentional preview schema version change, not an Adobe-compatible format.

A static inventory of both legacy files found cookie/identifier references, DOM access and HTML insertion. The legacy files remain unchanged, excluded from preview packaging, and must not be run on client pages. Real capture, Adobe export mapping and browser permissions are separate review milestones.

The preview additionally shows a [documentation-backed Adobe mapping review](docs/ADOBE-MAPPING-REVIEW.md) per condition. It identifies candidate concepts, same-parameter AND group risks and tenant-contract requirements, but does not produce an Adobe payload or verify eligibility in Target. Run `node --test tests/*.test.mjs`; with Chrome and matching ChromeDriver run `node scripts/browser-check.mjs`. CI retains synthetic screenshots separately from the browser-only preview.

### Eligibility explanations
The synthetic preview includes expandable rule-by-rule reasoning for each of the three fixed fixtures. Paths mirror the neutral draft and mapping review. Observations are from the predefined catalog only; missing signals are unknown. Real visitor eligibility and Adobe compatibility are not established. The [proposed privacy capture design](docs/PRIVACY-CAPTURE-DESIGN.md) is a separate reviewed milestone, not permission to capture.

### Audience checks
After validation, the preview describes the rule in plain language and tests it against every synthetic value combination. It reports rules that can never match, match everything, or have no effect. Findings cover the declared signal types only: one text value, or a whole number from zero up for cart items. The combination count is not an audience size, reach or traffic estimate.

### Synthetic scenarios
[fixtures/signal-scenarios.json](fixtures/signal-scenarios.json) holds hand-written audiences, signal snapshots and expected results. In the preview, “Try a synthetic visitor” evaluates a visitor assembled from catalog values. Nothing is read from a page.

### Reopening drafts
Open a saved draft or load an example from the top of the composer. Loading replaces the current rules. “Undo load” switches between the previous and loaded rules and keeps edits to both, until the next load. The same applies when a site names file replaces typed names. Files are read on the device and are not uploaded or stored.

### Build worksheet
“Download build worksheet” produces a Markdown guide for building and testing the audience by hand. It lists made-up test visitors and their expected results from the SignalHarrier engine. It is not an Adobe import file, and Adobe Target results may differ.

### Your site’s names
You can type in the parameter names and category values your own site uses. They appear in the build worksheet and can be saved as a separate file. The worksheet cannot be signed off while a needed name is missing. SignalHarrier checks their format and obvious personal-data patterns only and never compares them with a site or Adobe Target. Do not enter personal data.

### What is verified
The preview lists each capability as verified on synthetic data, advisory, proposed or not built. The source is [demo/capabilities.mjs](demo/capabilities.mjs). Nothing is verified in Adobe Target or on a real site. See [proposed decisions](docs/DECISIONS.md).

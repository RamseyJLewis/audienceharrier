# SignalHarrier — build roadmap

## Product direction — December 25, 2026

The audience builder, typed nested rules, synthetic eligibility, neutral drafts, worksheets and local import/export are intended to remain free without an account.

Maintain the browser-only composer and improve reviewer handoff. Build production-quality authenticated integration adapters, bounded data contracts, durable ownership/persistence, per-account feature grants, quotas, cost caps, revocation and audited founder configuration. Do not introduce real capture or Adobe calls until their independent technical, privacy and authorization gates pass.

Maintain separate public, invited-member and private founder access. Invited users never acquire administrator privileges. Use server-side identity, role, explicit entitlements, operation scope, ownership and fail-closed gating for future advanced requests; no disabling UI controls as a security mechanism. Founder use is also subject to all feature-specific approvals, configurable quotas and hard spending ceilings. No subscription, payment processing or pricing tiers. A public release also requires exact-build, hands-on accessibility and privacy review; no tenant, adapter, capture or hosted integration approval is implied.

## Current state
`demo/` is an offline composer for synthetic audience rules with a neutral JSON draft, a build worksheet and optional site names. `V-1.js` and `V-2` are the legacy console scripts, kept unchanged and out of the preview package. Adobe compatibility remains unverified. The sprints below record how it got here.

## Next sprint
1. Inventory legacy script and establish a synthetic signal catalog; local read-only inspection of explicitly selected allowlisted signals only. No cookie values, ECID, profile IDs, personal info, full URLs, sensitive data-layer values, hidden form values or arbitrary getters. No automatic network requests, storage, telemetry or page mutation beyond opt-in tool UI.
2. Build a pure versioned audience rule AST and validator, with explicit grouping / AND-OR semantics, type-specific operators, bounded rule depth/count, duplicate/invalid checks and safe handling of missing signals. Show eligibility/evidence limitations to practitioners.
3. Verify each Adobe Target export mapping against current official API docs and isolated synthetic examples; distinguish supported/unsupported/unknown. Keep neutral draft export until validated. No automatic upload, API key, or vendor contact. Separate adapter and test matrices for at.js / Web SDK only where proven; don't claim cross-runtime compatibility without evidence.
4. Package a least-permission extension or reviewed bookmarklet only after security review, explicit user gesture, authorized page scope and safe cleanup. Avoid unsafe HTML insertion, remote fonts/scripts, leaking page state, or broad background access.
5. Build Harrier CX UX with accessible rule inputs, preview, clear warnings, export disabled until current draft validated, and keyboard/mobile tests. Use fixture-only demos for portfolio.

## Acceptance
- Tests for rule grammar, nesting limits, data sensitivity, malformed/unsupported vendor mappings, export roundtrip, shadow/host isolation, cancellation and teardown as applicable. No real-site/browser capture without explicit permission.
- First draft: two Node tests passed for synthetic rules and invalid inputs; browser executable unavailable, so real-browser and Adobe mapping checks remain pending. No customer data or vendor request performed.

## Implementation update — neutral rule engine
Implemented strict version 2 AST, bounded nested grouping, typed enum/numeric predicates, three-valued synthetic eligibility, JSON round-trip checks, nested composer UI and export invalidation on every edit. Static inventory of both legacy files confirms they need privacy review. Seven local Node tests pass including package checks. Adobe mapping, real-page capture and extension permissions remain unimplemented; browser/layout/keyboard acceptance remains open. No vendor contact or deployment.

## Release checks — sprint 3
- [x] Review candidate Adobe Target concepts against public vendor documentation; add a structured mapping-review advisory for the five fixture signals, with site contract and negation caveats. Neutral schema remains the only export. See [mapping review](docs/ADOBE-MAPPING-REVIEW.md).
- [x] Nine local Node tests pass, including mapping advisory and explicit no-vendor-payload tests.
- [x] Add real-browser CI gate for keyboard validation, nested typed rules, missing signals, local export, invalidation and narrow viewport. Retain synthetic screenshots for human review.
- [ ] Verify exact commit browser CI; review accessibility; validate actual vendor API payloads and tenant semantics separately. Do not enable capture, remote integration or deployment.

## Sprint 4 — explainable synthetic eligibility
- Each fixture now yields a bounded rule-by-rule explanation using the same validated AST evaluation: group precedence, path, predicate, observed synthetic value, match/no-match/unknown and reason.
- The preview offers expandable explanations, invalidated with the draft on edits; the neutral vendor-unverified export is unchanged. No new inputs, capture, identifiers, API calls or storage.
- 11 local tests pass, including nested AND/OR explanation, missing/negated signals and rejected unsafe fixture properties. Browser CI checks explanation visibility and edit invalidation; actual Adobe mapping and assistive technology review remain open.

## Sprint 5 — Harrier CX precision design language
- Owner-approved graphite/glacier identity, shared wing emblem, independent product accent and legible bright actions. Stats reports use light reading surfaces. No runtime imports, dependencies, telemetry, changes to statistical/rule/model logic, or vendor integrations.
- Re-run unit, preview packaging and loopback browser checks; review screenshots and print where applicable. Existing private hosted versions remain unchanged until explicitly updated after review.


## Sprint 6 — compatibility matrix and proposed privacy capture boundary
Advisory v2 flags same-parameter AND across group branches (default Adobe category multi-value behavior differs; custom expression requires review). All 12 neutral signal/operator pairs and 206 present-value combinations, missing data and unsafe-field examples tested. Local suite 15 passed. See [public-documentation compatibility review](docs/ADOBE-MAPPING-REVIEW.md) and [proposed capture design](docs/PRIVACY-CAPTURE-DESIGN.md). Neutral export still the only export; no live capture, extension, Adobe payload, vendor account or deployment.

## Sprint 7 — independent review remediation
- [x] Advisory v3 flags OR across different signals and OR over negated or numeric conditions, names candidate evaluators, and states that no desktop option was found.
- [x] Audience names reject bidirectional overrides, line separators and unpaired surrogates. Empty groups give an actionable message.
- [ ] Every Adobe mapping remains unverified against a tenant.

## Sprint 8 — audience checks and plain-language rules
- [x] Exhaustive checks report rules that never match, always match, or change nothing. Each finding says whether it holds for the declared typed domain (any text, or whole numbers from zero up) or only for the listed synthetic values.
- [x] A plain-language outline and a one-line reason for every fixture result. Composer labels use the same rule paths as the checks and the trace.
- [x] Rule problems are explained but do not block the neutral export (proposed; the draft is still valid and reviewable).
- [ ] Practitioner and assistive-technology review of the wording.

## Sprint 9 — synthetic scenarios and independent evaluation checks
- [x] Versioned hand-written scenarios cover signals arriving over time, boundaries, precedence, negation and rejected inputs. See `fixtures/signal-scenarios.json`.
- [x] A separate numeric oracle agrees with the engine on 4,000 seeded random rule and visitor pairs. Definite results also hold for every way of filling in missing signals.
- [x] The preview can evaluate a made-up visitor built from catalog values only.
- [ ] Known limit: conditions are evaluated one by one, so a contradictory rule returns unknown while its signal is missing. Audience checks report the contradiction.

## Sprint 10 — proposed capture policy and capability register
- [x] A pure capture policy with synthetic-only origins, fixed refusal codes and tests for over-collection, unsafe objects, navigation, expiry and reuse. Not connected or packaged.
- [x] `demo/capabilities.mjs` is the single register of verified, advisory, proposed and unbuilt functionality, shown in the preview. Tests stop vendor or capture work from being marked verified.
- [ ] Security review of the policy, then a separate decision on whether to build an extension prototype for a synthetic page.

## Sprint 11 — reopen drafts and start from examples
- [x] A saved draft reopens in the composer after strict validation. Files are limited to 64 KB, read on the device, and never echoed in errors.
- [x] Six examples load from the scenario library. Undoing a load keeps edits made to either version, until the next load.
- [ ] Drafts are not stored in the browser. Saving still means exporting a file.

## Sprint 12 — build worksheet and test visitors
- [x] A Markdown worksheet gives a practitioner the rule, problems to fix, candidate Target categories, open questions and a sign-off list. It is a manual guide, not a payload.
- [x] Test visitors isolate each condition: two visitors differ in one signal, and that condition alone decides both results. Numeric tests sit on both sides of the boundary.
- [x] The search for missing-signal rows covers every combination and names signals that can never cause unknown. Audiences with untestable or contradictory rules cannot be signed off.
- [ ] Nobody has used the worksheet against a Target tenant. Missing-signal rows ask the tester to record what happens instead of predicting it.

## Sprint 13 — site names in the worksheet
- [x] A team can type in its own parameter names and category values for page type, locale and cart items. The worksheet uses them and lists every name still missing.
- [x] Identifier-like parameters, addresses, links and long numbers are refused. Values that look alike in case, width, accents, spacing or number form are refused. These checks catch obvious patterns only and are not Adobe's comparison rules.
- [x] Sign-off stays blocked while a parameter name or a value needed by a rule or test visitor is missing.
- [x] Site names are saved in their own file. The neutral draft format is unchanged and never contains them.
- [ ] The categories are still fixed. Signals or values outside the catalog need a new draft version.

## Sprint 14 — user guide
- [x] A user guide explains results, the worksheet and the limits, with five review tasks for testers. A test keeps its limits and signal list in step with the code.
- [x] The proposed adapter contract adds the review's conditions: watch between calls, and prove isolation before any capture.
- [ ] No tester has used the guide yet.

## Sprint 15 — Harrier CX brand and README
- [x] The README and page use the reviewed product copy, and the README lists the technologies in this branch. Tests compare that list with the code.
- [x] ChatGPT's README pull request (#11) is merged into this branch, so its wording is reconciled once at the top of the stack.
- [ ] Domain and trademark clearance remain pending.

## Sprint 16 — accessibility and Firefox checks in CI
- [x] axe-core runs on the start, results, contradiction and error states, at desktop, 390 px and 320 px where the layout changes. A violation or an undecided item fails CI.
- [x] The main journey also runs in Firefox, at 600 px and wider.
- [ ] Screen readers, Safari and keyboard-only use still need a person.

## Sprint 17 — private beta gates
- [x] The browser asks before closing the page with unsaved rules or site names. Rules and site names have separate undo steps, and the page asks before a load would discard unsaved work. A download counts as saved only once the user confirms it.
- [x] [Private beta readiness](docs/PRIVATE-BETA.md) lists each gate with its evidence or the person who closes it, the questions to answer, and facilitator notes checked by a test.
- [ ] Every human gate is open.

## Sprint 18 — help and worksheet for people without a Markdown viewer
- [x] The preview includes the user guide as a page, built from `docs/USER-GUIDE.md`.
- [x] The worksheet downloads as one printable page with no script. Tests compare its text with the Markdown version and try hostile names.
- [x] Long site values no longer squeeze the column that testers write in.
- [ ] A person still has to do the hands-on checks in [private beta readiness](docs/PRIVATE-BETA.md).

## Sprint 19 — automate the beta checks that a browser can do
- [x] The worksheet is printed as A4 and US Letter PDFs with all five signals and long values, and the tables are rebuilt from the borders and text to check rows, cells, margins and writing room.
- [x] Chrome and Firefox are checked for their real question before unsaved work is lost.
- [x] Focus in the discard question, confirmation after edits, and the widths that stand in for 200% and 400% zoom are checked.
- [ ] Safari, phones, paper and screen readers need a person.

## Sprint 20 — combined review before the source merge
- [x] Undo rebuilds unfinished rules exactly. Before, an empty group that came after all 12 conditions was dropped, while the page said the rules were restored. A browser test covers undo and return at the limits.

## Sprint 21 — fewer checks for a person
- [x] The main journey also runs in Safari on a Mac and in Safari on a simulated iPhone, in CI.
- [x] Tester task 2 runs with real key presses only, in Chrome and Firefox. It found that focus stayed on "Add condition" and "Add group", after the new rule, so a keyboard had to go backwards. New rules now take focus.
- [x] Chrome's accessibility tree is checked for names, table headings, announcements and the discard question. Messages about loading were hidden while empty, which can stop a screen reader from announcing them. They now stay available.
- [x] [Hands-on checks](docs/HANDS-ON-CHECKS.md) holds what is left for a person and the questions for an Adobe Target practitioner.
- [ ] Nobody has done the hands-on checks yet.

## Sprint 22 — review copy and practitioner walkthrough
- [x] `node scripts/build-review.mjs` makes a folder of pages that open with a double-click, so checks on a computer need no hosting. It refuses uncommitted changes, names its commit on every page and is compared with the packaged preview in CI.
- [x] The practitioner questions are now a 15-minute walkthrough with one sample worksheet. Every page, the sample included, shows the full commit it came from.
- [ ] Phone checks still need an approved update of the private preview.

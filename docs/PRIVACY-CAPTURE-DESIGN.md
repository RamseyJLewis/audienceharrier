# Future capture design — proposed only, no capture implemented

The current product is a static synthetic composer with no browser permissions, no site capture and no Adobe connection. Do not run legacy console injection scripts against real pages or customer accounts.

## Least-privilege first slice
- Separate optional extension package; no background capture, no persistent host permissions, no wildcard URLs, no cookies, webRequest or storage permissions. Evaluate whether a user-invoked activeTab + isolated-world script can satisfy a future named authorized synthetic-origin fixture; permissions and platform behavior require independent review.
- Fail closed on unknown page/origin/frame/navigation, absent consent, changed tab or expired session. Only the explicitly selected top-level authorized page and a single intentional capture per gesture. No cross-origin frame, downloads, redirects, DOM mutations or extension-to-page command bridge.
- Do not access raw URL/query, user agent, storage, cookie, ECID, identifiers, forms, input values, data layer, DOM text, cart contents or arbitrary properties. No generic enumeration, getter execution, mutation or script injection from page values.
- Approved site contract supplies at most the five neutral signals; initial fixture envelope carries only typed bounded enum values or absence (unknown), integer cart count 0–5 and explicit source designation. Treat page-controlled data as untrusted and do not claim new/returning or device equivalence without validation.
- Display a local preview with each allowed field before an explicit user action; discard on revoke/navigation/time expiration. No automatic upload, storage, logs, analytics, vendor contact, remote fonts/scripts, data exfiltration or tenant changes. Export remains neutral and unverified.
- Reject all unsupported fields/types/values/accessors, raw strings replaced with enums only. Never include prohibited identifiers even hashed; no cross-tool linking or credential sharing.

## Gates before implementation
1. Confirm actual browser permission/read semantics and authorized synthetic origin; design explicit user-gesture and teardown contract.
2. Threat model and review extension package, CSP, no external destinations, isolated-world boundary and update mechanism.
3. Fixture-only tests for missing/unsafe fields, malformed input, accessor/trap boundaries, navigation race, cancellation, tab/frame scope, cleanup, no persistent state and no outbound activity. Independently validate using a controlled synthetic fixture without external network.
4. Validate Target audience operator, parameter types, missing semantics and exact authorized at.js or Web SDK tenant contract separately. No API export or connection until reviewed and explicitly authorized.

This is a proposed design, not permission to implement live capture.

## Proposed policy module (2026-12-23)

[`proposed/capture-contract.mjs`](../proposed/capture-contract.mjs) turns the rules above into pure, tested functions. It reads no page, is imported by nothing in the preview, and is not packaged. It accepts only reserved `.invalid` and `.test` origins, so it cannot be pointed at a real site without a reviewed code change.

| Threat | Control in the policy | Left for a future extension review |
|---|---|---|
| Collecting more than intended | The contract lists each parameter. Any extra field ends the session and nothing is kept. | The reader must look up only `parameters`. The policy cannot see what a reader touched and dropped. |
| Personal data in an allowed parameter | Only exact contract values become catalog values. Anything else is omitted with a fixed code and never echoed. Names that suggest identifiers are refused. | The name check is a word list and can miss a renamed identifier. A person must approve each contract. |
| Page code running during a read | Getters, inherited fields and unusual objects are refused without running getters. | A page Proxy can still run its own traps, so values must be copied in an isolated world first. |
| Capture without the person's intent | Exact origin, top-level page, user gesture and consent are all required. A second confirmation is needed after the preview. | The policy trusts these flags. The extension must take them from browser events, never from the page. |
| Page or consent changes mid-session | Capture and release each need fresh page facts: exact origin, document, top-level status and consent. Any change ends the session. | See the adapter contract below. Same-document route changes need a new `documentId`. |
| Stale approval | Contracts last at most 30 days. Sessions last 60 seconds and are single use. | Contract signing and revocation are not designed. |
| Clock rollback or failure | Both clocks must be finite and never run backwards between steps. Wall time must stay within the contract. Anything else ends the session. | A small backward time correction also ends a session. That is intended. |
| Data leaving the device | The module has no network, storage or logging. | Extension CSP, permissions and update review. |

### Trusted adapter contract

A future extension would sit between the browser and this policy. The policy cannot check that the adapter is honest, so a review must confirm that it:

1. Reads origin, document, top-level status and consent from browser APIs again **immediately before each** `capture` and `release` call. It never reuses earlier values or takes them from the page.
2. Calls `discard` as soon as consent is revoked, the tab navigates or closes, or the person cancels.
3. Supplies a monotonic clock that the page cannot influence, and treats any refusal as final.
4. Copies values in an isolated world before passing them in.
5. Watches for consent withdrawal, navigation and session expiry between calls, not only when a call is made.
6. Demonstrates its own isolation from page code with negative tests before any capture is allowed.

A missing or refused value is absent from the result, so the rule engine treats it as unknown.

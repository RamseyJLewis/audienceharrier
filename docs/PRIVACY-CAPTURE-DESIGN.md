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

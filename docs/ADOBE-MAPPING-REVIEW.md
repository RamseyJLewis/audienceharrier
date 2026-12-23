# Adobe Target compatibility review — 2026-12-22

This is a documentation review, not a verified Adobe payload, connector or tenant integration. No Adobe account, credential, API call, page capture or real client data was used.

| Neutral signal | Candidate Target concept | Gate |
|---|---|---|
| visitorType | Visitor Profile, new/returning | Documented concept. Validate actual definition, operator and missing-value semantics. |
| deviceType | Mobile/device targeting | Confirm desktop/mobile/tablet values against actual Target classification; do not infer a desktop rule from not-mobile. |
| pageType | Custom parameter | Tenant-defined allowlisted parameter, exact values, scope and lifecycle required. |
| locale | Custom parameter | Define site locale separately from browser language; confirm exact allowed values. |
| cartItems | Custom parameter | Confirm numeric encoding, comparison and missing-value semantics. No cart contents. |

Adobe documents combining AND and OR at appropriate rule levels. That is not proof that the neutral AST and unknown handling are equivalent to actual Target behavior. The Admin API documents an audiences creation endpoint and targeting rules; API-created audiences have editing restrictions. Do not create or upload an audience during synthetic tests.

## Approval path

1. Record an authorized synthetic tenant and approved at.js or Web SDK data contract (parameter name, category, values, type, lifecycle, privacy). No default raw cookies, IDs, free-text fields or URLs.
2. For each exact signal/operator pair and nested group shape, compare the approved vendor schema and isolated synthetic examples, including missing values, duplicate or unsupported operators, precedence, limits and the meaning of negation.
3. Only after independent validation, implement a separate fail-closed exporter, clearly identify the verified runtime and schema version, and obtain explicit approval before any API interaction. Neutral export remains the only export now.

Public documentation reviewed:
- [Creating audiences](https://experienceleague.adobe.com/en/docs/target/using/audiences/create-audiences/create-audience)
- [Visitor Profile](https://experienceleague.adobe.com/en/docs/target/using/audiences/create-audiences/categories-audiences/visitor-profile)
- [Mobile targeting](https://experienceleague.adobe.com/en/docs/target/using/audiences/create-audiences/categories-audiences/mobile)
- [Custom parameters](https://experienceleague.adobe.com/en/docs/target/using/audiences/create-audiences/categories-audiences/custom-parameters)
- [Target API overview](https://experienceleague.adobe.com/en/docs/target-dev/developer/api/target-api-overview)


## Additional December 23 compatibility gate
Adobe's [audience category guide](https://experienceleague.adobe.com/en/docs/target/using/audiences/create-audiences/categories-audiences/target-rules) documents OR behavior when multiple values are added within a category; same-parameter AND conditions require a custom expression. Applying default category operators could therefore silently misrepresent a neutral range (e.g. cartItems at least one AND at most three). Advisory v2 flags repeated signals across different children of an AND group, including nested branches. It does not create a custom expression, prove nested precedence, or serialize a vendor request. OR-only alternative groups were not flagged by advisory v2; see advisory v3 below.

All 12 neutral signal/operator pairs and 206 present-value evaluations, missing values, nested group risk and privacy-negative fixtures pass in the local suite (15 tests). This is neutral evaluation compatibility, not Adobe tenant compatibility. Retain the unverified neutral export and require an authorized synthetic tenant for the exact at.js / Web SDK data contract before implementing any vendor payload. No request was sent to Adobe APIs.

## Advisory v3 — independent review of PR #2

The independent review re-read the public pages above through a web reader that returns stored copies and summaries (copies dated November and December 2026). Confirm wording in the live documentation before relying on it.

| Documented by Adobe | Effect on the neutral draft |
|---|---|
| Rules across categories combine with AND; OR across categories needs an expression target. | **Gap in v2.** An OR group over different signals was not flagged, although a default mapping would narrow the audience. v3 reports `cross-signal-or`. |
| Multiple values in one category create an OR condition. | Plain equals alternatives stay unflagged. Negated or numeric alternatives are not described, so v3 reports `same-parameter-or-operators`. |
| Operators at the same rule level must match. | Consistent with one `logic` value per neutral group. It does not prove nested serialization. |
| Custom parameters list Equals, Does not equal, Is greater than or equal to, Is less than or equal to. | v3 shows these as candidate evaluator names. Names matching is not behavior matching. |
| Custom parameters also list separate “is present” and “is not present” evaluators. | Whether “Does not equal” matches an absent parameter is not stated. The neutral engine returns unknown, so negation stays gated. |
| Mobile offers Is Mobile Device, Is Mobile Phone and Is Tablet. | No desktop option was found. v3 says so on desktop conditions. Overlap between “mobile device” and tablets is untested. |
| Adobe's audience FAQ says equals compares numerically when both sides parse as numbers (for example “045” and “45”). | The neutral engine rejects numeric strings and only compares integers. Send an integer without padding in any future contract. The FAQ table has one surprising row (“1.230” equals “1”), so test numeric behavior in a tenant. |

No public schema for a nested audience `targetRule` was confirmed. The legacy `V-1.js` and `V-2` scripts build a JSON shape whose field names were not found in the reviewed public documentation, with a fixed top-level AND plus a per-condition combiner whose precedence is undefined. Treat that output as **unverified and unsafe to upload**.

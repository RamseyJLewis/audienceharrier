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
Adobe's [audience category guide](https://experienceleague.adobe.com/en/docs/target/using/audiences/create-audiences/categories-audiences/target-rules) documents OR behavior when multiple values are added within a category; same-parameter AND conditions require a custom expression. Applying default category operators could therefore silently misrepresent a neutral range (e.g. cartItems at least one AND at most three). Advisory v2 flags repeated signals across different children of an AND group, including nested branches. It does not create a custom expression, prove nested precedence, or serialize a vendor request. OR-only alternative groups are not flagged by this check; that is not Adobe equivalence.

All 12 neutral signal/operator pairs and 206 present-value evaluations, missing values, nested group risk and privacy-negative fixtures pass in the local suite (15 tests). This is neutral evaluation compatibility, not Adobe tenant compatibility. Retain the unverified neutral export and require an authorized synthetic tenant for the exact at.js / Web SDK data contract before implementing any vendor payload. No request was sent to Adobe APIs.

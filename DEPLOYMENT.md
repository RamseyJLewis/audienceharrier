# SignalHarrier deployment contract (proposed — not approved for live deployment)

**Status:** synthetic preview only. No production release, DNS purchase, cloud account changes, deployment role, customer/vendor requests, or paid calls are approved or enabled by this change. Harrier CX and product names are provisional.

## Access model (future release; no access change approved)

The audience builder, typed nested rules, synthetic eligibility, neutral drafts, worksheets and local import/export are intended to remain free without an account. A public release also requires exact-build, hands-on accessibility and privacy review; no tenant, adapter, capture or hosted integration approval is implied.

Continue building verified Adobe mappings, advanced integrations, scoped real data access, server-side authentication and persistent work and reports. Invited accounts get explicit feature grants and limits; Ramsey's private Founder Mode can use enabled capabilities and administer them. No vendor calls or real-data capture are enabled. Preview-state labels must match actual access. Distinct verified account, feature permission, current security-enabled state, revocation, ownership, quota and cost checks belong on the server for any advanced action. Only Ramsey may hold the private Founder administrative role; an invite is never an admin grant. Public release, hosting, any provider activation and usage spending require separate explicit approval. No subscription or payment infrastructure.

## Preview
- Run `node --test tests/*.test.mjs` and `node scripts/build-preview.mjs` with Node 24. The build requires a fresh `dist-preview/` path; remove only that generated directory yourself before rebuilding.
- CI runs only fixture tests and packages the exact web allowlist. It uploads a seven-day review artifact (no AWS credentials, OIDC permission, provider calls, or publishing). Reviewers may serve the archive locally on localhost; use only synthetic inputs.
- Artifact manifest lists byte-level SHA-256 checksums and explicitly marks preview non-production. Never upload the repository root or legacy console scripts.

## Production architecture (future, separate review)
- Central Harrier CX portal links to individual tool origins; proposed route: `audience.<approved-domain>`. Domain ownership and name availability not assumed. Distinct origins and per-product AWS roles keep tools independently deployable.
- Private S3 origin with Block Public Access, CloudFront Origin Access Control, HTTPS, versioned immutable release prefixes and security headers (CSP, referrer policy, frame-ancestors, nosniff). Test CSP against actual app; no external analytics/font calls by default.
- Dedicated Harrier CX development and production environments; no resources, permissions or networking shared with TagHarrier's isolated worker account or personal portfolio. Keep static/public tools unauthenticated when possible. Paid AI endpoints need isolated Lambda/API Gateway, scoped auth, server-only provider secret, per-user/global request and token budgets, timeout and kill switch.
- Infrastructure as code reviewed separately before any apply. Create explicit account/region checks and spending alerts. Budget targets are not hard spend caps; test service-level enforcement.
- Only after product gates pass, add a distinct, manual production workflow with protected GitHub environment, exact repo/environment OIDC trust, read-only source permissions and narrowly scoped roles for one bucket, one prefix, one distribution. No long-lived AWS keys. No PR deployment credentials. Pin actions; approve exact commit and artifact hash. Do not grant generic account/admin access.
- Publish versioned tested assets to an immutable release prefix, validate from a staging origin, then switch the approved distribution's release origin/prefix; retain the last verified revision and rollback by restoring it. Verify routing, TLS, security headers, content hashes and no private/legacy assets; allow for CDN propagation.
- Do not collect client page contents or secrets. No customer data in test fixtures or logs; validate separate privacy and retention terms before admitting real data.

## Release gates
Validated rule grammar and Adobe adapter mapping, synthetic-only browser tests, privacy/permissions and authorized scope review before extension capture; no automatic upload.
- Real-browser desktop/mobile keyboard, accessibility, no unexpected network requests, and content verification.
- Peer review of code, threat model, and deployment/rollback procedure; then explicit user authorization for actual account changes, DNS, vendor contacts, spend, and release. Do not merge simply because preview CI passes.

## Current ChatGPT Sites release and rollback (proposed, approval required)

SignalHarrier is rehearsed at https://audience-harrier.jazzyweaver6.chatgpt.site, owner-only. The recorded current rehearsal version is `appgprj_6b2ad157f6048191a5e2e029d72cf235~appgver_e78658b3df0c819193618c0b4906956c`; the retained earlier owner-only version is `appgprj_6b2ad157f6048191a5e2e029d72cf235~appgver_d2928aa311e481919f2fb514f4a4c371`. Neither is a public rollback target: the current release findings are open. A new fixed package requires a new exact artifact receipt, delta review and human gates.

1. Before publication, Ramsey records the exact final version, manifest/artifact digest, reviewed audience, current private access policy and explicit rollback decision in the release ledger. Verify the native Sites version/source and successful deployment. Use only the approved owner-only rehearsal until gates pass.
2. Ramsey, as owner, is the rollback operator; an authorized assistant may execute only the separately approved actions. On a broken workflow, material content/security regression, incorrect scope, unexpected network/storage access or public link failure, stop rollout and immediately return the affected Site to owner-only access using the native access setting. Confirm owner-only policy, no external users/groups, and signed-out refusal; withdraw the portal from public access too if a canonical tool cannot be reached. Do not use a prior known-defective version as a public fallback.
3. If recovery of the private rehearsal itself is needed, after explicit approval restore the retained exact version above using Sites version history or its verified matching archive; confirm a successful deployment at that version/source, owner-only access, and smoke-test using synthetic input. If the version cannot be restored or confirmed, keep access private and stop.
4. Rehearse version restoration and the signed-out access check only with Ramsey's exact approval before release; this document does not claim that rehearsal has occurred. Record the evidence/operator and final newly approved rollback target. At public release verify response headers (including framing protection, nosniff and referrer policy where supported), redirects, missing pages and download/print behavior; do not imply unavailable host protections. If any required check fails, stop and resolve or obtain the relevant technical review.

No audience change, rollback, production infrastructure, provider or spending is approved by this document. Publish independently approved tools before the portal.

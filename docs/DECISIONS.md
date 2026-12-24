# SignalHarrier decisions

All entries are **Proposed** until Ramsey accepts them after independent review.

| ID | Proposal | Reason | Alternative |
|---|---|---|---|
| SH-01 | Rule problems warn but do not block the neutral export. | The draft is valid, and a reviewer may need to see the problem. | Block export when an audience can never match. |
| SH-02 | Missing signals return unknown, including for “does not equal”. | Absence is not evidence. Adobe’s reviewed pages do not state its own behavior. | Treat absence as “not equal”, which could include visitors by mistake. |
| SH-03 | Findings separate the declared typed domain from listed values only. | Real sites have values outside the synthetic catalog. | Report catalog results as absolute. |
| SH-04 | Adobe mapping stays advisory, with `apiReady: false`. | No public nested rule schema or tenant behavior was confirmed. | Emit a guessed payload, as the legacy scripts do. |
| SH-05 | The capture policy exists as an unconnected module limited to synthetic origins. | It can be reviewed before any permission or page access exists. | Start with an extension prototype. |
| SH-06 | Over-collection ends a capture instead of dropping the extra fields. | Extra fields mean the reader is wrong and should not be trusted. | Keep allowed fields and ignore the rest. |
| SH-07 | Capture and release each need fresh page facts and clocks that never run backwards. Any doubt ends the session. | Review of PR #6 showed both steps succeeding after a clock rollback. | Check only the document, as in the first version. |
| SH-08 | The MVP handoff to Adobe Target is a manual worksheet with test visitors. | It is useful now and needs no vendor access or guessed payload. | Wait for a verified exporter before offering any handoff. |
| SH-09 | Site names are typed by hand, kept in a separate file, and never added to the neutral draft. | The draft stays free of site details and its format does not change. | Add site names to the draft in a new version. |

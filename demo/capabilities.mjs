// Single register of what exists. “verified” means verified on synthetic data by
// the named tests. It never means verified in Adobe Target or on a real site.
const entry=(name,status,detail,evidence=[])=>Object.freeze({name,status,detail,evidence:Object.freeze(evidence)});
export const statusLabels=Object.freeze({verified:'Verified on synthetic data',advisory:'Advisory only',proposed:'Proposed, not connected','not-built':'Not built'});
export const capabilities=Object.freeze([
 entry('Audience rules, nesting and limits','verified','Typed rules with AND/OR groups and strict validation.',['tests/smoke.test.mjs','tests/compatibility-matrix.test.mjs']),
 entry('Match, no match and unknown results','verified','Checked against an independent implementation.',['tests/scenarios.test.mjs','tests/eligibility-trace.test.mjs']),
 entry('Contradiction and redundancy checks','verified','Covers every catalog value combination. Not an audience size.',['tests/audience-analysis.test.mjs','tests/scenarios.test.mjs']),
 entry('Neutral draft export','verified','Harrier CX format. Adobe Target does not accept it.',['tests/smoke.test.mjs']),
 entry('Reopen saved drafts and examples','verified','Files are read on this device only and must match the neutral format.',['tests/drafts.test.mjs']),
 entry('Build worksheet and test visitors','verified','Expected results come from the SignalHarrier engine. A person builds and tests by hand.',['tests/worksheet.test.mjs']),
 entry('Your site’s names in the worksheet','verified','Typed in by hand and checked for format only. Never compared with a site or an Adobe account.',['tests/site-terms.test.mjs']),
 entry('Adobe Target mapping guidance','advisory','Based on public documentation. No tenant, account or API was used.',['tests/mapping-review.test.mjs']),
 entry('Signal capture policy','proposed','A tested policy for synthetic contracts. It cannot read a page.',['tests/capture-contract.test.mjs']),
 entry('Browser extension or page capture','not-built','Needs a security review and separate approval.'),
 entry('Adobe Target export or upload','not-built','Needs an authorized synthetic tenant and separate approval.'),
 entry('at.js and Web SDK connections','not-built','No runtime has been tested.')
]);

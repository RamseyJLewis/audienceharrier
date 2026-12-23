# SignalHarrier

**Make audience rules understandable.**

SignalHarrier is an audience design tool for personalization practitioners and implementation teams. It is being built to turn audience intent into explicit rules that can be reviewed, tested and handed off before an experience goes live.

Part of **Harrier CX** — independent tools for digital experience teams.

## Current state

This repository began as a browser-console audience prototype (formerly LiftLab.Audience). That legacy implementation is retained for history, not recommended for real sites or client data. Do not run it on production pages or capture cookies, identifiers or profile values.

The newer [development preview](https://github.com/RamseyJLewis/signalharrier/pull/8) separates rule authoring from live data collection:

- Compose nested AND/OR conditions against a typed synthetic signal catalog.
- Understand synthetic eligibility through rule-by-rule explanations and identify contradictory or redundant conditions.
- Save neutral audience drafts and generate a manual implementation and test worksheet.

**Adobe Target compatibility is unverified.** Neutral exports are not Adobe import payloads; the worksheet is a guide for human implementation and tenant-specific testing. No production integration or live signal capture is approved.

## Tech stack

- **Legacy prototype:** browser JavaScript and DOM APIs.
- **Development preview:** HTML, CSS, native JavaScript modules, a deterministic rule engine and versioned JSON.
- **Quality checks:** Node.js test runner, browser automation and GitHub Actions in the development branch.

The development preview needs no external API, credentials or database.

## Explore locally

See the [development branch](https://github.com/RamseyJLewis/signalharrier/tree/claude/project-thread-4ihzg8-worksheet) for the synthetic demo, build instructions and mapping review. The preview is still under independent review.

## License

MIT (existing license terms unchanged).

Built by [Ramsey Lewis](https://ramseyjlewis.com).

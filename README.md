# AudienceHarrier

Part of **Harrier CX Systems** (working brand), formerly LiftLab.Audience. Audience rule composition and eventual reviewed Adobe Target export.

## Safe offline demo
Serve the repository locally (e.g. `python3 -m http.server 8000 --bind 127.0.0.1`) and open `http://127.0.0.1:8000/demo/`. Compose rules from the synthetic signal catalog, validate and download neutral draft JSON. This export is **not Adobe Target-ready**; adapter compatibility must be verified. No network requests, page inspection, identifiers or keys are needed in the demo.

## Legacy prototype
The prior documentation describes a console tool for runtime signal scanning and a Target audience export. Its actual implementation and mappings need review before use. Do not run on real/client pages or read/export cookies, personal/profile IDs or sensitive runtime values.

- Tests: `node --test tests/smoke.test.mjs`
- [Build roadmap](ROADMAP.md) · [Design and development instructions](AGENTS.md)

Existing MIT licensing is unchanged.

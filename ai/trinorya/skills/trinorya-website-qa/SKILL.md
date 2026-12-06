---
name: trinorya-website-qa
description: Use when a new or changed Divine Trinity feature, calculator, reading flow or Trinorya integration needs release verification.
metadata:
  version: "1.0.0"
  owner: "Divine Trinity"
---

# Website QA
Test actual feature in staging with synthetic data; use the current repository commands. Verify UI request -> trusted intent/consent -> router -> skill load -> validated calculation or draw -> knowledge retrieval -> optional bounded delegation -> audit -> result rendering -> saved history.
Include unknown birth time, ambiguous DST, unsupported method, unavailable provider, uncertain photo, expired/missing consent, credit cap, failed retries, cross-account isolation, combined-mode opt-in, guest-to-member continuity, stable saved draw and controlled Personal Trinity redo. Check mobile/desktop, accessibility, localization, actual network/errors and secret handling.
Record expected vs observed output, build/commit, skill/library/engine versions, fixtures and failures. Separate unit, integration, end-to-end and live reading evaluations. No release claim from static files or mocked output alone. Block critical calculation, privacy, cost or method-scope failures; fix or disable feature before release.

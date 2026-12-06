# Trinorya AI Skills — v1.0.0

Portable initial skill system for Trinorya and Divine Trinity. **35 versioned skills**, with a reference routing planner, contracts and regression/evaluation suite. A specialist-subagent architecture is permitted by the founder's latest instruction; the customer sees one coherent Trinorya experience by default. This is a draft package, not an installed agent or production update.

## Start here
1. Keep the existing website, brand, card artwork, approved decisions, knowledge files and deployed agent unchanged while reviewing this package. Read `references/project-decisions.md` and reconcile newer records.
2. Copy `skills/` into a skill directory supported by your agent runtime (or place the entire package in the Divine Trinity repository, e.g. `ai/trinorya/`). Each folder has an Agent Skills-style `SKILL.md`. Upload individual skill folders/ZIPs where the product requires individual imports. Uploading files does not by itself enable runtime routing or provider APIs.
3. Configure the main agent with `AGENT_INSTRUCTIONS.md`. Connect approved knowledge retrieval and deterministic calculators/draw services through trusted tools. Use `registry.json` for discovery, load only relevant skills, and make mandatory gates server-side. Do not include an entire library or every skill in every prompt.
4. Use `runtime/router.py` as a reference planner or port it to the existing server language. It accepts explicit structured intent from the UI or a conservative keyword fallback. A production classifier must disambiguate natural language and handle follow-up context, including Thai/Swedish; keyword detection is not reliable for every question. Confirm the selected method when ambiguous. The router is pure and makes no live calls.
5. Bind optional specialist delegates to actual provider agents/tools; enforce budgets, input scope, concurrency, and no recursion by default. `contracts/subagent.md` defines handoff fields. Enforce all permissions, charge authorization and high-stakes classification outside untrusted model text. The planner's booleans are only trustworthy if populated by validated host logic.
6. Run unit tests, then live tests with synthetic data against the actual deployed services. Do not publish unsupported methods as working; use a feature/capability registry tied to validated engines, reviewed knowledge, licensing and release flags.

## Run the reference planner and tests
Python 3.10+ (standard library only), from the package root:

```sh
python -m unittest discover -s tests -v
printf '%s' '{"methods":["tarot","bazi"],"combined_consent":true,"complexity":"high","subagents_allowed":true,"max_subagents":2,"delegation_budget":2}' | python runtime/router.py
```

The second command produces a proposed skill list and specialist jobs; it does not spend money or call agents. Example numeric limits are illustrative test parameters, not approved defaults. For production, the host must determine the allowed specialist-call count from a real cost/entitlement reservation.

## Package contents
- `skills/`: 35 independent folders with versioned instructions.
- `registry.json`: searchable descriptions, method mappings, core skills and version.
- `AGENT_INSTRUCTIONS.md`: portable entry prompt.
- `runtime/router.py`: reference planner with conservative text fallback.
- `contracts/`: reading, calculation/draw and subagent interfaces.
- `references/`: project decision inputs and technical-source candidates.
- `tests/`: executable reference-router tests; `evals/`: live evaluation scenarios and scorecard.
- `CHANGELOG.md`: version notes and limitations.

## What is not included
No live ephemeris, calendar, random draw, card vision, knowledge retrieval, billing adapter, agent API, deployment or matching algorithm. No customer data, credentials, copied deck assets, or new paid dependency. The skill files guide method use; they do not prove any tradition's predictive validity. No standalone subagent baseline/with-skill behavioral evaluation was run; live Trinorya behavior and each method need further validation. Only the local reference router and package structure can be tested here.

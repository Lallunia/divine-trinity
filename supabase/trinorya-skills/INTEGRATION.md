# How Trinorya AI Skills 1.0.0 is wired into Divine Trinity

This folder is the reviewed package, kept as delivered (35 skills, registry, contracts, references, evals, the Python reference router and its tests). It sits under `supabase/`, so GitHub Pages never publishes it. The website does not change. Everything runs inside the `trinorya-journey` Supabase function, which serves both **Ask Trinorya** and the **Tarot Studio** interpretation.

## Request flow

1. The browser sends the visitor's confirmed scope (practices, depth, draw, shared profile fields, approved cost), the same as before.
2. `supabase/functions/_shared/skill-router.ts` is a TypeScript port of `runtime/router.py`, with parity tested against the Python on 45 cases. It plans the skills from trusted server values only:
   - the selected practices, mapped from site keys (`western` → `western-astrology`, `thai` → `thai-astrology`, `fengshui` → `feng-shui`);
   - whether the request is a follow-up;
   - whether a birth time is known.

   Several ticked practices are planned as a **comparison**, matching the approved side-by-side behaviour. They are never merged into one reading. Visitor text cannot change the plan.
3. The six core skills are always loaded, plus the method skills, calculation, continuation and delegation skills the plan needs. They are rendered as a `TRINORYA SKILLS` block in front of the existing prompt. Safety is always sent in full. Other skills are sent in full while they fit the size budget, and as one-line descriptions after that.
4. Calculation tools:
   - **Western chart:** the server recomputes the chart the browser sent from the visitor's shared birth data. It uses the site's own `natal.js` and Astronomy Engine, embedded in `_shared/chart-engine.generated.ts`. If the placements agree, the chart is labelled verified. If they disagree, the chart is withheld and Trinorya is told why.
   - **BaZi:** when BaZi is selected and the birth data is shared, the four pillars come from the site's `astrotools.js`, which is checked against published charts in `tools/check-astrotools.js`. Without a birth time there is no hour pillar, and dates on a solar-term or Lichun boundary are marked uncertain.
5. The knowledge library works as before: `trinorya/knowledge-v1.21.0.json` is loaded by commit-pinned URL and checked against its SHA-256. The `knowledge-retrieval` skill tells Trinorya to cite the entry ids supplied in the KNOWLEDGE COLLECTION block.
6. Credits are unchanged. `dt_journey_quote`, `dt_journey_begin` and `dt_journey_finish` receive exactly the same inputs as before, so no tariff or consent rule changed. The skills tell Trinorya never to offer extra draws or charges inside an answer.
7. The trace returned to the visitor and saved with the reading now includes:
   - `skills`: the registry version, plan status, loaded `id@version` entries, summarized skills, limitations, authorized specialist roles and character count;
   - `calculation`: the chart and BaZi status, the engine hash and which fields were checked. No raw birth data is included.

## Server switches (Supabase function secrets)

| Variable | Default | Effect |
| --- | --- | --- |
| `TRINORYA_SKILLS` | `on` | `off` sends exactly the pre-integration prompt. Use it as a rollback without redeploying, and as the evaluation baseline. |
| `TRINORYA_SUBAGENTS` | `off` | `on` lets the router authorize specialist subagents for complex readings: several practices, or a detailed reading with a large spread or a calculated method. |
| `TRINORYA_MAX_SUBAGENTS` | `2` (0–4) | The number of specialist calls authorized per request. This is a count, not credits. The visitor's price does not change. |
| `TRINORYA_SUBAGENT_CEILING` | `4` (0–8) | A hard stop. If the saved agent starts more subagent turns than this, the server stops waiting, settles the request as failed and releases the visitor's reservation. |
| `TRINORYA_SKILL_CHARS` | `16000` (4000–40000) | The size budget for full skill text in one prompt. This is the main API-cost lever. |

## Build and test

```sh
node tools/build-trinorya-skills.js           # after changing a skill, natal.js, astrotools.js or the Astronomy Engine vendor file
node tools/build-trinorya-skills.js --check   # fails if a generated file is out of date
node --test tools/preview/tests/*.test.*      # includes trinorya-skills.test.mjs (router parity, adapter, gates, live path with fixtures)
(cd supabase/trinorya-skills && python3 -m unittest discover -s tests -v)
node tools/trinorya-eval.mjs                  # offline before/after evaluation → tools/preview/eval-results/
OPENAI_API_KEY=… node tools/trinorya-eval.mjs --live --repeat=5   # live: real saved agent, OpenAI allowance, no visitor credits
```

## Before production

- Deploy `trinorya-journey` to a staging project first, run the live evaluation, and review the outputs blind with the rubric in `evals/README.md`.
- The saved agent's own instructions live in the OpenAI project (agent `agent_6b11…`). They are not in this repository. Consider adding `AGENT_INSTRUCTIONS.md` there. Subagents only run if the saved agent has them configured. The server can authorize, count and stop them, but it cannot configure them.
- `references/project-decisions.md` cites knowledge v1.22. The deployed edition is v1.21.0. Reconcile them before relying on v1.22-only content.

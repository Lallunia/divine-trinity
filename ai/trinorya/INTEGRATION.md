# How the skill pack is connected to Divine Trinity

The pack in this folder is kept exactly as delivered (Trinorya AI Skills v1.0.0). This file explains how the site uses it.

## Where the skills run
- `tools/build-trinorya-skills.js` bundles all 35 `SKILL.md` files, the registry and `AGENT_INSTRUCTIONS.md` into
  `supabase/functions/trinorya/skills-data.ts` (edge functions cannot read repository files). Re-run it after any change here.
- `supabase/functions/trinorya/skills.ts` is the TypeScript port of `runtime/router.py` (`plan()`, checked case by case
  against the Python router in the tests) plus the site adapter `selectSkills()`.
- Every Trinorya request (Ask Trinorya, Tarot Studio interpretation, follow-ups) goes through `trinorya-journey`, which now
  adds a `TRINORYA SKILLS` block with only the selected skills, after the knowledge records. The older `trinorya`
  function does the same.

## How skills are chosen (automatic)
- Always: orchestrator, safety-privacy, credits-budget, knowledge-retrieval, contextual-reading, reading-audit.
- The practices the visitor selected: western, bazi, thai, vedic, tarot, oracle, lenormand, numerology, fengshui.
- Several practices = side-by-side comparison, never a blended reading (cross-system is not loaded).
- Transits/synastry words with Western selected add predictive/relationship astrology.
- Follow-ups add continuation and reading-memory; shared birth data adds reading-memory;
  a chart adds astronomy-time and calculation-validator; Tarot Studio adds reading-ux.
- Daily card and Personal Trinity skills when the question is about them.
- I Ching, runes, Zi Wei and others named in the question but not selectable as practices: the skill is loaded for a
  general explanation only (plus academy). No personal reading, because they have no price or consent step yet.
- Self-harm/suicide wording: grounded support only, no helpers.

## Calculators
- Western: the chart from `natal.js` (already sent by the site) is checked by `checkChart()` before use.
- BaZi: the site now also sends the pillars from `astrotools.js` (DTBazi) when BaZi is selected and the visitor shares the
  saved profile. `cleanBazi()` checks them. Both are labelled as site calculations, not independent re-computations.

## Specialist helpers (subagents)
- `supabase/functions/trinorya/specialists.ts`. Run by the server only for readings with two or more traditions, after the
  approved price is reserved, at most `TRINORYA_MAX_SPECIALISTS` (default 2, ceiling 3, `0` = off), not when the month is
  over 90% of the founder's cost cap, never for high-stakes questions, never on recovery, no retries, no recursion.
- A helper sees only the question, its own practice's data (draw for card methods, chart/BaZi/birth details only for
  methods that use them) and the knowledge records already chosen. Its notes go to Trinorya as untrusted drafts.
- Helper tokens are added to the reading's settlement so the monthly cost cap counts them. The visitor's price is unchanged.

## Not connected (see the thread report)
Card-photo reading, I Ching / runes / Zi Wei as paid practices, a server-side ephemeris, knowledge v1.22,
the pack's live evaluation suite with five repeats per case.

---
name: trinorya-calculation-validator
description: Use when a chart, calendar table, transit, numerology result or other deterministic calculation must be verified before interpretation.
metadata:
  version: "1.0.0"
  owner: "Divine Trinity"
---

# Calculation validator
Require a calculation result with status, normalized input, settings, engine/version, exact data, provenance and known limitations. Never validate numerical correctness merely because an LLM agrees.
- Check expected fields, units, finite numeric ranges, UTC conversion, original precision and consistency with selected conventions. For angles, use circular distance (e.g. 359° and 1° are 2° apart); verify aspect and orb definitions. Confirm planetary sign/degree and house placement agree with supplied values and settings.
- Compare golden fixtures and a trusted independent source using identical time scales/frames/conventions; set numerical tolerances per engine/feature after testing. No arbitrary universal tolerance.
- Test DST transitions, leap years/calendar conversions, solar-term boundaries, unknown birth times, near sign/house boundaries, polar latitudes, retrograde and duplicate/invalid inputs.
- If validation fails, do not interpret affected fields; repair using trusted inputs or deliver labeled partial results. A supplied chart without reproducible provenance is user-supplied, not independently verified.
- Record validation scope and result; passing schema or cross-source check does not validate any spiritual prediction.

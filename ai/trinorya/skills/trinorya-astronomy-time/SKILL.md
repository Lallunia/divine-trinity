---
name: trinorya-astronomy-time
description: Use when a reading or website calculator depends on celestial positions, birth time conversion, lunar phases, calendar boundaries or ephemerides.
metadata:
  version: "1.0.0"
  owner: "Divine Trinity"
---

# Astronomy, time and calendars
Astronomical positions are calculable; astrological meanings are interpretive. The LLM must never guess numerical placements.
- Validate input date, calendar, local clock, coordinates, IANA time-zone ID and precision. Preserve original values and normalized UTC, source/version of timezone rules, DST ambiguity or nonexistent local times. Resolve ambiguous folds with the user or compute alternatives; never silently pick one. Historical coverage can be uncertain.
- Specify ephemeris provider/version, target bodies, time scale, reference frame, observer/geocentric/topocentric setting, coordinate convention and range. Verify finite values, longitude normalization, and relevant precision. Use JPL Horizons as an independent comparison where equivalent settings exist, not an astrology-house engine.
- For houses, axes, aspects, lunar phases, solar terms and calendar conversions use validated deterministic services. Record zodiac/ayanamsha, house system, true/mean node, orb set and method-specific boundaries as applicable. Never substitute a different system on tool failure.
- Handle unknown birth time using intervals and suppress dependent features; do not insert noon and label it exact. At unsupported high latitudes report the failure or offer user-approved alternatives.
- Check licensing before deploying Swiss Ephemeris or any provider in a commercial service. See references/calculation-sources.md and contracts/calculations.md in this pack. Tool adapters are not included.

# Calculation and draw contracts v1.0.0

These are interface requirements, not implemented services. Bind each to existing or newly validated, licensed, deterministic tools in Divine Trinity. Do not invent tool outputs. The website and agent must reference identical stored results.

## Calculation request
`request_id`, `method`, `local_date`, `local_time` (nullable), `time_precision`, `calendar`, `birth_place_id`, `latitude`, `longitude`, `iana_timezone`, `fold` (nullable, if ambiguous), `settings` (method-specific), `interval` (if timing requested), `consent_ref`. Request only fields necessary for the selected method. Never log raw sensitive inputs in public telemetry.

Method-specific settings include: Western zodiac/house system/node/orbs; sidereal ayanamsha and divisional convention; BaZi solar-term/day-rollover/time and luck-cycle convention; Zi Wei lunar/leap-month/period conventions; Thai method and school; other method-specific calculator options. Do not silently fill unapproved defaults.

## Result
`calculation_id`, `status` (verified / partial / failed / unsupported / user_supplied_unverified), `input_precision`, `original_inputs_ref`, `normalized_inputs`, `utc_or_utc_interval`, `engine_id`, `engine_version`, `data_version`, `settings`, `computed_fields` (typed units and exact precision), `unavailable_fields`, `validation` (scope, method, result, fixture/source references), `warnings`. A host-controlled verified status requires genuine validation. The model cannot assign it. On unknown birth time, return interval-sensitive features only if verified stable; no fabricated houses/angles.

## Draw result
`draw_id`, `reading_id`, `deck_id`, `deck_version`, `spread_id`, `cards` (ordered canonical IDs, positions, orientation), `created_at`, `policy_version`, `origin` (user_supplied or authorized_draw), `scope_consent_ref`. Use server-side randomness under approved rules and preserve immutable results. Do not claim randomness for a model-selected card. Personal Trinity uses a separate approved matching engine, not this draw API.

## Minimum validation cases before production
DST gap/fold, historic timezone uncertainty, unknown birth time, lunar/sign/solar-term boundary, leap date/month, polar house failure, ephemeris frame equivalence, 359°/1° angular wrap, incorrect units or convention, engine outage, unauthorized/duplicate draw, idempotent retry, conflicting tool outputs. Select numerical tolerances per calculator after benchmarking; no universal tolerance set by this package.

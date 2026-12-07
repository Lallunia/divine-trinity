# Changelog

## 1.1.0 — 2026-12-07 (weekly update)
- trinorya-i-ching 1.1.0: deterministic cast checks (bottom-up lines, coin values 6/7/8/9, coin vs yarrow probabilities, relating hexagram only from 6/9 lines, no invented lines), named multi-line convention, Swedish/Thai names.
- trinorya-runes 1.1.0: full Elder Futhark order in three ættir, system separation (Younger Futhark/Futhorc), honest sourcing layers; reversals and blank rune marked as modern conventions; symmetrical runes cannot reverse.
- trinorya-zi-wei 1.1.0: required lunar inputs, how Life Palace and Zi Wei star are placed, 12 palaces, 14 major stars, four transformations, cycles, Three Harmonies vs Flying Star schools, birth-hour ambiguity handling.
- Router (runtime/router.py and supabase/functions/trinorya/skills.ts): new method words: hexagram, Book of Changes/Förändringarnas bok, I-Ching/Yi Jing, อี้จิง; rune/runor/runorakel, อักษรรูน/หินรูน; zi wei/ziwei.
- Tests: 3 new router tests (23 total). Evals: IC01-02, RU01-02, ZW01-02 (not yet run live).
- Sources checked: Wikipedia "I Ching divination", "Elder Futhark", "Ziwei doushu" (Dec 2026). Not changed: calculators, prices, knowledge edition.

## 1.0.0 — 2026-12-06
- Initial 35 modular skills, portable agent entry instructions and skill registry.
- Optional budget-bounded specialist subagents, with Trinorya coordinating the public response; supersedes the earlier single-runtime-agent restriction.
- Reference routing logic and structural/regression tests; contracts for evidence, calculations, draws and delegation.
- Preserves independent traditions by default, Personal Trinity constraints and explicit charge/draw consent.
- Draft status: no live integration, deployed model evaluation, calculator validation, pricing changes or approved knowledge changes. Future releases must record live regression evidence and increment versions of changed skills and the package.

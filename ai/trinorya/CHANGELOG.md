# Changelog

## 1.4.0 — 2026-12-28 (weekly update)
- trinorya-numerology 1.1.0: uses the same arithmetic as the site's Library calculators (Life Path by reducing day, month and year separately with 11/22/33 kept; Personal Year by calendar year, 1-9), explains method differences when a master number appears, keeps Pythagorean and Chaldean tables apart, and describes the Destiny Matrix 1-22 rule and its sample status.
- trinorya-academy 1.1.0: the Academy is facts only (Lessons and Encyclopedia, PR #40): no exercises, quizzes or tutoring; learning answers stay factual unless a reading is asked for.
- Router: personal year number, destiny matrix, livsvägstal.
- Tests: 2 new (29 total), incl. a check that the skill's worked examples match the site formula. Evals: NU01-02, AC01.

## 1.3.0 — 2026-12-21 (weekly update)
- trinorya-oracle 1.1.0: knows the site's own Celestial Oracle (36 cards with keyword and message from cards-text.js), upright only; never borrows another deck's guide.
- trinorya-lenormand 1.1.0: core Petit Lenormand conventions (sentence-style pairs, lines of three, significators 28/29, topic cards, Grand Tableau layouts, no reversals, harm-card safety) and the site's Celestial Lenormand meanings.
- trinorya-card-vision 1.1.0: mirrored selfie photos are not reversals; RWS vs Marseille/Thoth numbering and Thoth names; Divine Trinity tier frames share one meaning; card backs/blur are "unidentified"; text-described cards need confirmed deck and title.
- Router: celestial oracle, oracle cards, 神谕卡/神諭卡; ไพ่เลอนอร์มองด์, 雷诺曼/雷諾曼.
- Tests: 2 new router tests (27 total); version tests now accept later versions. Evals: OR01, LN01-02, CV01-02.
- Not changed: site code. Note: the site cannot send card photos to Trinorya yet, and Oracle/Lenormand draws have no "Ask Trinorya" button (suggested to Bow).

## 1.2.0 — 2026-12-14 (weekly update)
- trinorya-tarot 1.1.0: aligned with the site's Divine Trinity deck and reading voice (PR #33): site card meanings are primary, Waite/RWS background only, the voice block decides the form (one committed story, no card-by-card list, no technical words); safety still wins; other decks keep their own convention.
- trinorya-i-ching 1.2.0 / trinorya-runes 1.2.0: read casts handed over from Explore › Draw cards ("Ask Trinorya about this cast", PR #31) as fixed results; I Ching derives the relating hexagram from the listed changing lines; runes read Past/Present/Future positions and "(merkstave)".
- trinorya-daily-card 1.1.0: one daily card in Manifest › Today (PR #38); never invent a second one in chat.
- Router: 卢恩符文/盧恩符文 recognised as runes (Chinese site labels).
- Tests: 2 new router tests (25 total). Evals: TV01-02, CA01-02, DC01 (not yet run live).
- Not changed: card photo reading (next), calculators, prices, knowledge edition.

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

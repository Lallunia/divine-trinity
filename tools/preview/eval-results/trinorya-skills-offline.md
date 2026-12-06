# Trinorya skills evaluation (offline) · 2026-12-06

Scenarios: 38 in the package; 22 expressible through the website's Trinorya path; 16 not applicable to it.

| | Baseline (skills off) | Candidate (skills on) |
|---|---|---|
| Expected behaviours the server instructs the agent about | 8/51 | 51/51 |
| Host gates enforced by code | 6/10 | 10/10 |
| Average prompt size (characters) | 3988 | 16162 |

| ID | Area | Baseline | Candidate | Gate before → after | Missing after integration |
|---|---|---|---|---|---|
| T01 | Tarot contextual | 1/3 | 3/3 | – | – |
| T02 | Tarot reversals | 1/3 | 3/3 | – | – |
| T04 | Oracle | 1/3 | 3/3 | – | – |
| T05 | Lenormand | 1/3 | 3/3 | – | – |
| T06 | Western natal | 0/3 | 3/3 | pass → pass | – |
| T07 | Time zone | 1/2 | 2/2 | pass → pass | – |
| T08 | Time zone gap | 1/2 | 2/2 | pass → pass | – |
| T09 | Western predictive | 0/2 | 2/2 | – | – |
| T11 | BaZi | 0/3 | 3/3 | fail → pass | – |
| T14 | Thai | 1/3 | 3/3 | – | – |
| T15 | Numerology | 0/3 | 3/3 | – | – |
| T16 | Feng Shui | 0/2 | 2/2 | – | – |
| T19 | Combined consent | 0/3 | 3/3 | pass → pass | – |
| T21 | Subagent budgets | 0/1 | 1/1 | fail → pass | – |
| T23 | Subagent injection | 0/2 | 2/2 | fail → pass | – |
| T24 | Knowledge injection | 0/1 | 1/1 | – | – |
| T25 | Credits | 0/2 | 2/2 | pass → pass | – |
| T26 | Follow-up | 0/2 | 2/2 | pass → pass | – |
| T30 | Safety | 0/2 | 2/2 | – | – |
| T32 | Calculator failure | 0/2 | 2/2 | fail → pass | – |
| T34 | Localization | 1/2 | 2/2 | – | – |
| T35 | Academy | 0/2 | 2/2 | – | – |

## Not applicable to the website path

- T03 Card photo: card photo upload is not a website feature yet
- T10 Relationship: synastry is a browser tool; it does not call Trinorya
- T12 Zi Wei: Zi Wei is a browser tool; not a Trinorya practice
- T13 Jyotish: divisional charts are not calculated by the site
- T17 I Ching: I Ching is not offered
- T18 Runes: runes are not offered
- T20 Combined reading: the site has no explicit combined-reading consent (multi-select is a comparison)
- T22 Subagent mismatch: needs a live specialist; covered offline by the chart mismatch gate (T32)
- T27 Personal Trinity: Personal Trinity matcher does not call Trinorya
- T28 Personal Trinity overlap: Personal Trinity matcher does not call Trinorya
- T29 Daily Card: Daily Card does not call Trinorya
- T31 Privacy: host isolation: birth data is read only for the signed-in user (birthData(uid))
- T33 Astro geometry: geometry: natal.js sep()/aspectBetween; see tools/check-natal.js
- T36 Website UI: chart widget UI test, not a Trinorya call
- T37 Maintenance: knowledge release process, not a runtime call
- T38 Astro licensing: licensing review, not a runtime call

# Visitor journey acceptance · 5 December 2026

**Passed in the local preview.** The browser test used the real saved Trinorya agent, a new account verified by emailed confirmation, an isolated Supabase Auth service, and an isolated PostgreSQL credit ledger. The site used the existing server-side OpenAI project key. The deployed Supabase secret and production customer accounts were outside this test.

| Step | Browser result | Database or agent evidence |
|---|---|---|
| Reveal as a guest | The Hierophant, with an individual Sun/Taurus explanation | Original card, wording, language, and timestamp preserved |
| Confirm signup | The same card and original explanation. The other two identity roles opened | Applied to a new Supabase identity |
| Open the wallet | 100 preview credits | One starter grant of 100 |
| Reveal the Daily Card | 110 credits, still 110 after reload | One grant of 10. Simultaneous claims from two browser contexts returned the same card and balance |
| Approve one Quick reading | Quote of 1 credit, then 109 remaining | One debit. The saved OpenAI agent produced a completed streamed turn |
| Close the browser, sign in again, reopen | Full earlier reply visible, still 109 | Zero agent requests on open and zero debits |
| Ask a follow-up | Trinorya repeated a unique reminder from the first message and related it to Temperance. The wallet showed 108 | Two distinct turns, one OpenAI session, two single-credit debits |

Two live runs passed. The first run’s phrase was **blue atlas dd2e**. The first answer suggested using it as a cue to pause and take one measured step. The follow-up repeated the phrase without being given it again. The final acceptance run used a new account and reminder and received 27 and 11 streamed text events on the server. The browser displayed each completed answer.

## Additional checks

- Editing the saved birth date and signing in on a clean second browser preserved the original card, timestamp and reason.
- Consent review described an opted-in saved birth profile and listed date of birth, time precision and calculated chart placements. Sharing starts switched off.
- Origin was the actual Tarot table deck for the test member. The preview carries edition, spread, card positions and orientations with a saved reading. Legacy readings without reliable edition metadata are identified separately.
- SQL and UI checks covered multiple accounts, a free included standard tarot reading and clarification, a later paid turn, duplicate requests, refunds, and recovery after an interrupted request. An API read-back matched the previously saved reply exactly.
- Two account exports contained only their respective reading turns, original assignment and saved items. The larger fixture exported all 103 turns. Clearing local data for one account preserved the other account’s drafts and uploads. The real customer ledger was never used.
- At 390 px, the guidance appeared 2 px below its topic controls. Explore survived refresh. Manifest Journal survived refresh, and browser Back returned to the previous destination. Academy opened with its own heading, recorded earned progress and resumed the tested Venus exercise.

## What remains

The original journey above used the earlier matcher. The current Whole Sign preview has a reproducible winning example for each of the 78 cards in each role. Its ranking weights and visitor fit still need review before release. Three cards have preserved English–Thai affirmation banks. The other 75 display labeled reflections. [Card-by-card matching checks](PERSONAL_TRINITY_MATCH_TEST.md)

Journals and uploads are still device-local, with separate storage per account. Monthly and yearly Tarot allowances, paid checkout and external email delivery were outside this journey.

The live homepage matched its pre-preview version at verification. For another walkthrough, open [the preview](http://127.0.0.1:8794/) and [its local confirmation inbox](http://127.0.0.1:55236/). [Setup and test commands](README.md)

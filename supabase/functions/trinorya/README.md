# Serverfunktionen Trinorya

Tar emot frågor från "Fråga Trinorya" på sajten och frågar OpenAI. Nyckeln finns bara här.

- `handler.ts`: all logik. `index.ts`: startar funktionen i Supabase.
- Hemlighet som Bow lägger in i Supabase: `OPENAI_API_KEY`. (`SUPABASE_URL`, `SUPABASE_ANON_KEY` och `SUPABASE_SERVICE_ROLE_KEY` finns automatiskt.)
- Valfritt: `TRINORYA_ORIGINS` (vilka sidor som får anropa), standard `https://lallunia.github.io` + lokal förhandsvisning.
- Driftsätts med `verify_jwt = false`: funktionen kontrollerar själv inloggningen mot `/auth/v1/user`.
- Kräver SQL-filen `supabase/migrations/20261203d_trinorya.sql` (krediter, kostnadstak, statistik).
- Trinorya är avstängd tills ägaren slår på henne under Trinorya i /admin.

Integritet (DT-041): frågor, svar och födelsedata sparas aldrig. `trn_usage` har bara dag, metoder, djup, tokens, kostnad och status. Loggarna innehåller bara felkoder.

Sajten: `trinorya.js` (läggs bredvid `auth.js`) och ändringen i `index.html` görs av `site-patches/trinorya-index.py`.

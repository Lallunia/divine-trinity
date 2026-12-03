# Anslutningspunkt för Freebuff som verklig Chief of Staff

Den här delen är förberedd men **avstängd**. Inga externa konton, integrationer eller betalda anrop finns. Valet av AI-leverantör är öppet.

## Hur det fungerar

All status i portalen räknas fram ur uppdragets händelser på servern (`server/missions.js`). Både demosimulatorn (`server/providers/demo.js`) och en verklig Freebuff skickar händelser genom samma funktion, `Missions.emitEvent()`. Därför fungerar organisationsschemat, ljusringarna, svaret och godkännandet likadant i båda lägena.

| Händelse | Vem | Effekt i schemat |
| --- | --- | --- |
| `agent.started` `{subtask}` | valfri agent | symbolen lyser, status **Arbetar** |
| `agent.delegated` `{to, subtask}` | **bara Freebuff** | specialisten får sitt deluppdrag |
| `agent.waiting` `{on: [...]}` | **bara Freebuff** | status **Väntar** |
| `agent.source` `{source: {path, lines, excerpt, found}}` | valfri agent | visas under Använda källor |
| `agent.progress` `{note}` | valfri agent | visas i händelseloggen |
| `agent.completed` `{result}` | valfri agent | ljuset slocknar, status **Klar** |
| `agent.failed` `{error}` | valfri agent | ljuset slocknar, status **Fel** |
| `agent.cancelled` | valfri agent | ljuset slocknar, status **Ledig** |
| `mission.answer` `{version, content}` | **bara Freebuff** | slutsvaret visas med Godkänn / Begär ändring |
| `mission.failed` `{error}` | – | uppdraget markeras som fel |

Varje `agent.source` måste ange `source.scope`, och den måste ingå i agentens behörigheter. När AI-körning är pausad, budgeten har tagit slut med hårt stopp eller agentens kostnadstak är nått, nekas `agent.started`. Rapportera kostnad per steg med `data.costSek`.

Godkännande, ändringsbegäran, avbrott och delning görs bara av ägaren i portalen och kan inte skickas av Freebuff.

## Slå på det senare

1. Skapa en lång slumpad nyckel, t.ex. `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`.
2. Starta portalen i externt läge:
   ```bash
   AGENT_MODE=external FREEBUFF_RUNTIME_TOKEN=<nyckeln> npm start
   ```
   Märkningen ”Demoläge” byts då mot ”Verklig Freebuff (extern process)” och nya uppdrag köas.
3. Freebuff körs som en separat process på samma dator eller server och:
   - hämtar uppdrag: `GET /api/runtime/missions` (svar: uppdrag, prompt, valt planunderlag, eventuell ändringsbegäran, teamet),
   - hämtar det en agent får se: `GET /api/runtime/agents/<agent>/context/<område>` (t.ex. `research`/`planunderlag`). Servern nekar med 403 om rollen saknar behörighet (se sidan Behörigheter),
   - rapporterar status: `POST /api/runtime/missions/<id>/events` med `{ "type", "agent", "data" }`,
   - skickar huvudena `Authorization: Bearer <nyckeln>`, `Content-Type: application/json` och `X-DT-Admin: 1`.
4. Freebuff-processen anropar den AI-leverantör du väljer, delegerar till underagenterna (som egna anrop eller egna processer) och rapporterar varje steg tillbaka. Specialisterna rapporterar till Freebuff, och bara Freebuff lämnar `mission.answer`.

## Hemligheter

- API-nycklar till AI-leverantören ligger bara i Freebuff-processens miljövariabler på servern. De skickas aldrig till webbläsaren och checkas aldrig in i git.
- `FREEBUFF_RUNTIME_TOKEN` är bara till för anslutningen mellan Freebuff och portalen.
- Kostnadsgränser bör sättas hos leverantören innan något körs. Inget av detta är gjort ännu och kräver ditt godkännande.

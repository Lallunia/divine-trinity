# Anslutningspunkt för Freebuff som verklig Chief of Staff

Den här delen är förberedd men **avstängd**. Inga externa konton, integrationer eller betalda anrop finns. Valet av AI-leverantör är öppet.

## Hur det fungerar

All status i portalen räknas fram ur uppdragets händelser i tabellen `adm_events` (se `assets/logic.js`, funktionen `state`). I demoläget lägger databasen in förskrivna händelser med tider framåt i tiden. En verklig Freebuff ska skriva in samma sorts händelser, i realtid. Därför fungerar organisationsschemat, ljusringarna, svaret och godkännandet likadant i båda lägena.

| Händelse (`type`) | Vem (`agent`) | Effekt i schemat |
| --- | --- | --- |
| `agent.started` `{subtask}` | valfri agent | symbolen lyser, status **Arbetar** |
| `agent.delegated` `{to, subtask}` | **bara Freebuff** | specialisten får sitt deluppdrag |
| `agent.waiting` `{on: [...]}` | **bara Freebuff** | status **Väntar** |
| `agent.source` `{source: {path, lines, excerpt, found, scope}}` | valfri agent | visas under Använda källor |
| `agent.progress` `{note}` | valfri agent | visas i händelseloggen |
| `agent.completed` `{result}` | valfri agent | ljuset slocknar, status **Klar** |
| `agent.failed` `{error}` | valfri agent | ljuset slocknar, status **Fel** |
| `mission.answer` `{version, content}` | **bara Freebuff** | slutsvaret visas med Godkänn / Begär ändring |
| `mission.failed` `{error}` | – | uppdraget markeras som fel |

En trigger i databasen (`adm_events_validate`) nekar händelser som bryter mot reglerna: bara Freebuff får delegera, vänta och svara, och varje källas `scope` måste ingå i rollens behörigheter (sidan Behörigheter). Rapportera kostnad per steg med `data.costSek`.

Godkännande, ändringsbegäran, avbrott och delning görs bara av ägaren i portalen.

## Slå på det senare (kräver ditt godkännande)

1. Välj AI-leverantör och sätt ett kostnadstak hos leverantören.
2. Skapa en Supabase Edge Function (eller en egen server) som kör Freebuff. Den:
   - hittar nya uppdrag i `adm_missions` som inte har några händelser,
   - läser planunderlaget i `adm_plan_docs` bara för de roller som får se det,
   - anropar AI-leverantören, delegerar till specialisterna och skriver varje steg som en rad i `adm_events` med `visible_at = now()`.
3. Sätt `adm_settings.mode` till `"external"`, så byts märkningen ”Demoläge” och databasen slutar lägga in demomanus.

## Hemligheter

- AI-leverantörens nyckel och Supabase service role-nyckeln ligger bara som hemligheter i Edge Function-miljön. De skickas aldrig till webbläsaren och checkas aldrig in i git.
- Webbläsaren använder bara den publika nyckeln i `assets/config.js`. Den ger ingen åtkomst utan inloggning, eftersom allt skyddas av regler i databasen.

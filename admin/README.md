# Divine Trinity · privat adminportal

Din privata kontrollpanel för det interna AI-teamet: **Freebuff – Chief of Staff** och sex specialister (Marketing & Creative, Research & Knowledge, Localization, Customer Support, Technology & Quality, Business Operations). Du ger Freebuff ett uppdrag, ser vilka som arbetar genom att deras symboler lyser, och läser och godkänner Freebuffs samlade svar på samma sida.

Portalen är en **egen app med egen server** i mappen `admin/`, eftersom den publika sajten är statisk. Den publika sajten, Supabase-inloggningen för besökare och Trinoryas kundkonsultationer berörs inte. Trinorya är separat från det interna teamet.

## Starta (första gången)

Kräver Node.js 18.17 eller nyare (`node -v`). Inga paket behöver installeras.

```bash
cd admin
npm run create-owner     # skapar ditt ägarkonto (namn, e-post, lösenord på minst 12 tecken)
npm start                # startar portalen
```

Öppna sedan **http://127.0.0.1:8790/** och logga in.

- Byta ägarens lösenord: `npm run create-owner -- --new-password`
- Köra testerna: `npm test`
- Annan port: `ADMIN_PORT=8800 npm start`

Servern lyssnar bara på din egen dator (127.0.0.1). All data sparas i `admin/data/portal.json`, som aldrig checkas in i git.

## Founder Control Center

Menyn högst upp leder till:

- **AI-teamet**: organisationsschemat, uppdrag och Freebuffs svar.
- **Director's Inbox**: varje ärende visar förhandsvisning, utfört arbete, kontroller och vilket beslut som behövs. Du kan välja Godkänn, Begär ändring, Avvisa eller Skjut upp.
- **Översikt**: sammanfattning för idag eller de senaste 7 dagarna, budget, teamstatus och drift.
- **Uppdrag & leveranser**: register över alla uppdrag, deluppdrag och versioner.
- **Behörigheter**: vad varje roll får se och använda, vad den aldrig får göra, kostnadstak och minne. Servern kontrollerar detta.
- **Ekonomi**: månadsbudget, hårt stopp, kostnad per medarbetare och uppdrag, och en knapp som pausar ny kostsam AI-körning.
- **Innehåll & konstverk**: kortlekarnas status, från import till publicerad. Celestial Genesis läses från sajtens `deck/web-deck.json`.
- **Kunskap & lokalisering**, **Marknad**, **Kunder & support**, **Drift & säkerhet** och **Logg**.

Det som ännu saknar riktig data är märkt **Exempeldata** eller **Ej kopplat**. Kraven kommer från planmappen, se `Decisions/Current/01_Senaste_krav_for_Claude.md` och `Planning/Original_Handoff/00_CLAUDE_BUILD_HANDOFF.md`.

## Demoläge – simulerade agenter (0 kr)

Som standard kör portalen i demoläge. Ingen AI anropas, inget konto eller API-nyckel behövs och kostnaden är 0 kr. Alla texter i svaren är **förskrivna mallar** och märks så i gränssnittet. En lokal simulator skickar uppdragets händelser genom samma mekanism som en verklig Freebuff ska använda (se [docs/FREEBUFF-ANSLUTNING.md](docs/FREEBUFF-ANSLUTNING.md)).

Prova provuppdraget: klicka **Fyll i provuppdraget** och **Skicka till Freebuff**. Kedjan blir:
Freebuff tar emot och lyser → Research & Knowledge lyser → Customer Support lyser → Freebuff lyser igen och lämnar slutsvaret. De fyra övriga står kvar som Ledig.

## Planunderlag och källor

Mapparna `Planning/` och `Decisions/` bredvid `admin/` läses in automatiskt. Du kan också lägga planfiler i `admin/planunderlag/` (md, txt, html, json eller csv). Då kan du välja dem som underlag och Research & Knowledge citerar fil och radnummer. Finns ingen fil, eller nämner den inte ämnet, visas **”Källa behöver bifogas”**. Planfilerna följer inte med i git.

## Åtkomst

- Ingen öppen registrering. Ägarkontot skapas bara med `npm run create-owner`.
- **Åtkomst → Bjud in en anhörig** skapar en engångslänk (giltig 24 timmar, 3 eller 7 dagar). Inget mejl skickas: du skickar länken själv.
- Anhöriga kan läsa och kommentera de uppdrag du delar med dem (**Aktivitet → Delas med**). De kan inte skapa uppdrag, godkänna eller se planunderlaget.
- **Återkalla åtkomst** loggar ut personen direkt. Behörigheten kontrolleras på servern vid varje begäran, även i en redan öppen flik.
- En kopierad direktlänk till ett uppdrag ger ingen åtkomst: man måste vara inloggad och uppdraget måste vara delat.

## Säkerhet i korthet

Lösenord sparas som scrypt-hash. Sessioner och inbjudningar lagras bara som SHA-256 av sin kod. Kakan är HttpOnly och SameSite=Strict, ändringar kräver ett eget huvud och samma ursprung, inloggning bromsas efter fem felförsök och sidorna har en strikt innehållspolicy (inga externa skript, typsnitt eller anrop).

Portalen är byggd för att köras lokalt. Ska den köras på en server senare behövs HTTPS (sätt då `ADMIN_COOKIE_SECURE=1`) och en genomgång innan den görs nåbar utifrån.

> Obs: GitHub Pages publicerar hela `main`. Om `admin/` slås ihop till `main` blir de statiska filerna i `admin/public/` synliga på Pages (utan server och utan data). Undanta mappen i Pages-flödet innan en sådan sammanslagning.

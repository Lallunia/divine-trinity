# Freebuff-teamet

Den här mappen gör Freebuff-appen till Divine Trinitys riktiga AI-team i adminportalen (/admin).

- `AGENTS.md`: instruktionerna Freebuff följer (roller, flöde, regler).
- `dt.mjs`: kommandona Freebuff kör för att hämta uppdrag och rapportera steg. Kräver Node 18 eller nyare. Pratar bara med portalens tre Freebuff-funktioner i Supabase.
- `.dt-freebuff-nyckel`: din hemliga Freebuff-nyckel (skapas av dig, checkas aldrig in).

## Kom igång

1. Lägg mappen på din Mac, t.ex. `~/Desktop/Freebuff-teamet`.
2. I portalen: **Drift & säkerhet → Freebuff-appen → Skapa Freebuff-nyckel**. Kopiera nyckeln.
3. Spara nyckeln i filen `.dt-freebuff-nyckel` i mappen (bara nyckeln, en rad).
4. Välj **Freebuff-appen** i samma ruta. Nya uppdrag väntar då på Freebuff i stället för demoläget.
5. Öppna mappen som projekt i Freebuff-appen och skriv **”hämta uppdrag”** (en gång) eller **”bevaka uppdrag”** (Freebuff tar nya uppdrag direkt tills du säger stopp).

Testa kopplingen utan Freebuff: `node dt.mjs uppdrag` ska visa en lista (kanske tom).

## Säkerhet

- Nyckeln ger bara tillgång till tre saker: läsa uppdrag som väntar på Freebuff, läsa planunderlag som hör till uppdraget (för roller som får det) och rapportera steg. Den kan inte godkänna, dela, bjuda in eller ändra budget.
- Stäng av nyckeln i portalen om den har kommit ut. Skapa sedan en ny.
- Budgetpaus och hårt stopp under Ekonomi gäller även Freebuff-appen.

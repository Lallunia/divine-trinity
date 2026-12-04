# Divine Trinity · privat adminportal (/admin)

Din privata kontrollpanel för det interna AI-teamet: **Freebuff – Chief of Staff** och sex specialister (Marketing & Creative, Research & Knowledge, Localization, Customer Support, Technology & Quality, Business Operations). Du ger Freebuff ett uppdrag, ser vilka som arbetar genom att deras symboler lyser, och läser och godkänner Freebuffs samlade svar på samma sida.

Portalen ligger under **/admin** på webbplatsen. Sidorna är vanliga statiska filer, och inloggning, data och behörigheter sköts av webbplatsens Supabase-projekt (`divine-trinity`, gratisnivån, Stockholm). Ingen egen server behövs. Trinoryas kundkonsultationer berörs inte, och Trinorya är separat från det interna teamet.

## Filer

| Fil | Innehåll |
| --- | --- |
| `index.html`, `assets/app.js`, `assets/control.js` | AI-teamet och Founder Control Center |
| `login.html`, `assets/login.js` | Inloggning till portalen |
| `inbjudan.html`, `assets/inbjudan.js` | Engångslänk för anhöriga |
| `assets/backend.js` | All kontakt med Supabase |
| `assets/logic.js` | Teamet, behörigheter, demomanus och statusberäkning |
| `assets/config.js` | Supabase-adress och publik nyckel (publishable, får synas) |
| `vendor/supabase-2.45.4.min.js` | supabase-js, lokal kopia |
| `../supabase/migrations/20261203_admin_portal.sql` | Tabeller (`adm_*`), regler (RLS), triggers och funktioner |

## Installera databasen (en gång, redan gjort 3 dec 2026)

1. Kör `supabase/migrations/20261203_admin_portal.sql` i Supabase SQL Editor.
2. Lägg in ägarens e-post (den checkas aldrig in i git):
   ```sql
   insert into public.adm_settings (key, value) values ('owner_email', to_jsonb('din@epost.se'::text));
   ```

## Första inloggningen

1. Skapa ett konto på webbplatsens vanliga inloggningssida (`/login.html`) med ägarens e-post, och bekräfta e-posten.
2. Gå till `/admin/` och logga in. Första gången blir kontot ägare, men bara om e-posten stämmer med `owner_email`, är bekräftad och ingen ägare finns.
3. Alla andra konton nekas tills du bjuder in dem.

Supabase inbyggda e-post skickar bara till projektets teammedlemmar och har låga gränser. Innan anhöriga eller besökare skapar konton behövs en egen e-postleverantör (SMTP), vilket kräver ditt godkännande.

## Founder Control Center

Menyn högst upp leder till:

- **AI-teamet**: organisationsschemat, uppdrag och Freebuffs svar.
- **Director's Inbox**: förhandsvisning, utfört arbete, kontroller och beslut (Godkänn, Begär ändring, Avvisa eller Skjut upp).
- **Översikt**, **Uppdrag & leveranser**, **Behörigheter**, **Ekonomi**, **Innehåll & konstverk** (Celestial Genesis läses från sajtens `deck/web-deck.json`), **Kunskap & lokalisering**, **Marknad**, **Kunder & support**, **Drift & säkerhet** och **Logg**.

Det som ännu saknar riktig data är märkt **Exempeldata** eller **Ej kopplat**.

## Demoläge – simulerade agenter (0 kr)

Ingen AI anropas och kostnaden är 0 kr. Svaren är **förskrivna mallar** och märks så. När du skickar ett uppdrag bygger sidan ett manus, och databasen lägger in händelserna med tider framåt i tiden. Regler i databasen visar bara händelser vars tid har passerat, så symbolerna tänds i tur och ordning: Freebuff → Research & Knowledge → Customer Support → Freebuff med slutsvaret. Sidan frågar databasen ungefär varje sekund medan ett uppdrag pågår.

## Planunderlag och källor

Under **Planunderlag** på AI-teamets sida laddar du upp planmappen eller enskilda filer (md, txt, html, json, csv). De sparas i databasen och bara ägaren kan läsa dem. Research & Knowledge citerar fil och radnummer. Finns ingen fil, eller nämner den inte ämnet, visas **”Källa behöver bifogas”**.

## Åtkomst och säkerhet

- Bara ägaren och inbjudna anhöriga kommer in. Allt kontrolleras i databasen (RLS och funktioner), inte bara i sidan.
- **Åtkomst → Bjud in en anhörig** skapar en engångslänk (24 timmar, 3 eller 7 dagar). Koden sparas bara som SHA-256 och tas bort ur adressfältet när länken öppnas.
- Anhöriga kan läsa och kommentera uppdrag du delar med dem. De kan inte skapa uppdrag, godkänna eller se planunderlag och kontrollcentret.
- **Återkalla åtkomst** gäller vid nästa förfrågan, även i en redan öppen flik.
- Bara Freebuff får delegera, vänta eller lämna svar, och varje källa måste ligga inom rollens behörighet. Databasen nekar annat.
- Alla beslut loggas. Sidorna har en strikt innehållspolicy: skript bara från egen sajt, anrop bara till sajten och Supabase.
- Service role-nyckeln och framtida AI-nycklar används aldrig i webbläsaren och checkas aldrig in.

## Testa lokalt

Testerna körs mot en lokal Postgres med samma migration (se PR-beskrivningen). De täcker inloggning, ägarbootstrap, provuppdraget, version 2, godkännande, alla vyer, inbjudan, delning, kommentarer och återkallelse.

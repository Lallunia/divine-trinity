'use strict';
/* Vad varje roll får se och använda, och vad den aldrig får göra.
   Bygger på planen: 06_BUSINESS_AND_FINANCIAL_PLAN.md (rolltabellen rad 162–170),
   09_UI_UX_DECISIONS_AND_COLLECTION_ECONOMY.md (rad 96–105) och
   02_Practices_founder_and_visuals_183-199.md (H190).
   Servern kontrollerar detta för varje källa en agent använder och för varje
   begäran från en framtida riktig Freebuff. */

const SCOPES = {
  planunderlag: 'Planer och beslut',
  kunskap: 'Godkänd kunskap och metodpaket',
  innehall: 'Kortlekar, konstverk och versioner',
  oversattningar: 'Översättningar och terminologi',
  marknad: 'Marknadsföringskö och material',
  support: 'Supportärenden (avidentifierade)',
  ekonomi: 'Kostnader, budget och krediter (sammanställt)',
  teknik: 'Kod, tester och drift',
  statistik: 'Avidentifierad användarstatistik',
};

/* Aldrig tillgängligt för någon agent, och går inte att slå på. */
const FORBIDDEN = [
  'Privata läsningar och chattar',
  'Födelsedata',
  'Betalningsuppgifter',
  'Lösenord, API-nycklar och åtkomst',
];

/* Kräver alltid ditt godkännande, oavsett roll. */
const NEEDS_FOUNDER = [
  'Publicera något',
  'Spendera pengar eller köpa tjänster',
  'Ändra priser, krediter eller odds',
  'Driftsätta eller ändra åtkomst',
  'Nya tolkningar, metoder eller traditioner',
];

const DEFAULT_ROLES = {
  freebuff: {
    scopes: ['planunderlag', 'kunskap', 'innehall', 'oversattningar', 'marknad', 'ekonomi', 'teknik', 'statistik'],
    tools: ['Delegera till specialisterna', 'Förbereda ärenden i Director\'s Inbox', 'Kontrollera underlag och resultat', 'Klassa risk (INT-22)'],
    never: ['Höja budgeten', 'Godkänna sina egna större ändringar'],
    costLimitSek: 60,
  },
  marketing: {
    scopes: ['planunderlag', 'innehall', 'marknad', 'oversattningar'],
    tools: ['Skriva budskap och utkast', 'Lägga utkast i marknadsföringskön', 'Föreslå kollektionsmaterial'],
    never: ['Se privata kunduppgifter', 'Starta betalda annonser'],
    costLimitSek: 20,
  },
  research: {
    scopes: ['planunderlag', 'kunskap', 'innehall'],
    tools: ['Granska källor och rättigheter', 'Föreslå kunskapsuppdateringar', 'Förbereda metodpaket'],
    never: ['Publicera overifierade metoder'],
    costLimitSek: 20,
  },
  localization: {
    scopes: ['oversattningar', 'kunskap', 'innehall', 'marknad'],
    tools: ['Översätta godkänt material (EN, TH, ZH)', 'Hålla terminologin enhetlig', 'Granska kunskapsändringar'],
    never: ['Påstå att en text har granskats av en modersmålstalare när den inte har det'],
    costLimitSek: 15,
  },
  support: {
    scopes: ['support', 'kunskap', 'planunderlag'],
    tools: ['Formulera svar på kundfrågor', 'Föreslå supportflöden', 'Eskalera till dig'],
    never: ['Besluta om återbetalningar', 'Hantera integritetsärenden utan att eskalera'],
    costLimitSek: 15,
  },
  technology: {
    scopes: ['teknik', 'planunderlag', 'statistik'],
    tools: ['Granska krav och kod', 'Köra och läsa tester', 'Följa kostnad per anrop'],
    never: ['Driftsätta', 'Ändra nycklar eller åtkomst utan godkännande'],
    costLimitSek: 15,
  },
  operations: {
    scopes: ['ekonomi', 'planunderlag', 'statistik'],
    tools: ['Bedöma kostnader och beroenden', 'Räkna på krediter och budget', 'Ta fram offerter att jämföra'],
    never: ['Köpa något', 'Besluta i skatte- eller juridikfrågor', 'Ändra priser'],
    costLimitSek: 15,
  },
};

module.exports = { SCOPES, FORBIDDEN, NEEDS_FOUNDER, DEFAULT_ROLES };

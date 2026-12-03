'use strict';
/* Divine Trinitys interna AI-team: exakt två nivåer.
   Freebuff är Chief of Staff och den enda som delegerar.
   Trinorya (kundkonsultationerna på sajten) är separat och ingår inte här. */

const CHIEF = {
  id: 'freebuff',
  name: 'Freebuff',
  role: 'Chief of Staff',
  summary: 'Tar emot uppdrag, delegerar till specialisterna och sammanställer svaret till dig.',
};

const SPECIALISTS = [
  { id: 'marketing', name: 'Marketing & Creative', summary: 'Tar fram budskap och kreativt material.' },
  { id: 'research', name: 'Research & Knowledge', summary: 'Granskar källor och föreslår kunskapsuppdateringar.' },
  { id: 'localization', name: 'Localization', summary: 'Översätter och anpassar godkänt material.' },
  { id: 'support', name: 'Customer Support', summary: 'Formulerar tydliga svar på kundfrågor.' },
  { id: 'technology', name: 'Technology & Quality', summary: 'Granskar krav, teknik och testresultat.' },
  { id: 'operations', name: 'Business Operations', summary: 'Bedömer drift, kostnader och beroenden.' },
];

const AGENT_IDS = [CHIEF.id, ...SPECIALISTS.map((s) => s.id)];

module.exports = { CHIEF, SPECIALISTS, AGENT_IDS };

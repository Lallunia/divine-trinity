'use strict';
/* Anslutningspunkt för Freebuff som verklig Chief of Staff (avstängd som standard).

   Läge: AGENT_MODE=external och FREEBUFF_RUNTIME_TOKEN=<lång slumpad hemlighet>.
   Då startar portalen ingen simulator. Nya uppdrag köas i stället, och en separat
   Freebuff-process (valfri AI-leverantör, körs på samma dator/server) hämtar dem och
   rapporterar status tillbaka via /api/runtime/*. Händelserna går genom samma
   Missions.emitEvent() som demoläget, så adminvyn och ljusringarna fungerar likadant.

   API-nycklar till en AI-leverantör hör hemma i Freebuff-processens miljö på servern,
   aldrig i webbläsaren och aldrig i git. Se docs/FREEBUFF-ANSLUTNING.md. */
const crypto = require('crypto');

class ExternalProvider {
  constructor({ missions, token }) {
    this.missions = missions;
    this.tokenHash = token ? crypto.createHash('sha256').update(token).digest() : null;
  }

  get label() { return 'Verklig Freebuff (extern process)'; }

  get enabled() { return !!this.tokenHash; }

  start() { /* köas: Freebuff-processen hämtar via GET /api/runtime/missions */ }

  resumeAll() {}

  authorize(header) {
    if (!this.tokenHash) return false;
    const m = /^Bearer\s+(.+)$/.exec(header || '');
    if (!m) return false;
    const got = crypto.createHash('sha256').update(m[1]).digest();
    return crypto.timingSafeEqual(got, this.tokenHash);
  }

  /* Uppdrag som väntar på eller pågår hos Freebuff. */
  queue() {
    return this.missions.store.data.missions
      .filter((m) => m.mode === 'external')
      .map((m) => ({ m, st: this.missions.state(m.id) }))
      .filter(({ st }) => !st.terminal)
      .map(({ m, st }) => ({
        id: m.id, title: m.title, prompt: m.prompt, createdAt: m.createdAt, round: st.round,
        changeRequest: st.lastChange, sourceIds: m.sourceIds,
        started: st.timeline.some((e) => e.type === 'agent.started'),
      }));
  }
}

module.exports = { ExternalProvider };

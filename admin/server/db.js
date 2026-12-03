'use strict';
/* Liten JSON-lagring för en lokal, privat portal med få användare.
   Varje ändring skrivs direkt till disk (tmp-fil + rename), så en omladdning
   eller omstart av servern visar samma läge. */
const fs = require('fs');
const path = require('path');

const EMPTY = () => ({
  meta: { version: 1, seq: 0, createdAt: new Date().toISOString() },
  users: [],
  sessions: [],
  invites: [],
  missions: [],
  events: [],
  shares: [],
  comments: [],
  approvals: [],
});

class Store {
  constructor(dir) {
    this.dir = dir;
    this.file = path.join(dir, 'portal.json');
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    if (fs.existsSync(this.file)) {
      this.data = Object.assign(EMPTY(), JSON.parse(fs.readFileSync(this.file, 'utf8')));
    } else {
      this.data = EMPTY();
      this.save();
    }
  }

  save() {
    const tmp = this.file + '.' + process.pid + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 1), { mode: 0o600 });
    fs.renameSync(tmp, this.file);
  }

  /* Kör en ändring och spara. */
  tx(fn) {
    const out = fn(this.data);
    this.save();
    return out;
  }

  nextSeq() {
    this.data.meta.seq += 1;
    return this.data.meta.seq;
  }
}

module.exports = { Store };

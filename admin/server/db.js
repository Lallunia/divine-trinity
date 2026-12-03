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
  inbox: [],
  audit: [],
  settings: {},
  content: [],
  knowledge: [],
  marketing: [],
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
    this.stamp = this.fileStamp();
  }

  fileStamp() {
    try { const st = fs.statSync(this.file); return st.mtimeMs + ':' + st.size; } catch (e) { return null; }
  }

  /* Läs om filen om någon annan har ändrat den, t.ex. npm run create-owner
     medan servern redan är igång. Annars skulle servern inte känna till kontot
     och kunna skriva över det vid nästa sparning. */
  refresh() {
    const now = this.fileStamp();
    if (now && now !== this.stamp) {
      this.data = Object.assign(EMPTY(), JSON.parse(fs.readFileSync(this.file, 'utf8')));
      this.stamp = now;
    }
  }

  save() {
    const tmp = this.file + '.' + process.pid + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 1), { mode: 0o600 });
    fs.renameSync(tmp, this.file);
    this.stamp = this.fileStamp();
  }

  /* Kör en ändring och spara. */
  tx(fn) {
    this.refresh();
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

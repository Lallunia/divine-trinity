#!/usr/bin/env node
'use strict';
/* Skapa det första ägarkontot lokalt (ingen öppen registrering finns).
     npm run create-owner
   Byt ägarens lösenord senare:
     npm run create-owner -- --new-password
   Lösenordet skrivs aldrig ut och sparas bara som scrypt-hash i admin/data/. */
const path = require('path');
const readline = require('readline');
const { Store } = require('../db');
const { Auth, MIN_PASSWORD } = require('../auth');

const dataDir = process.env.ADMIN_DATA_DIR || path.resolve(__dirname, '..', '..', 'data');
const store = new Store(dataDir);
const auth = new Auth(store);
const changePassword = process.argv.includes('--new-password');

/* Läser rader; döljer inmatningen för lösenord när vi kör i en terminal. */
function makeAsker() {
  const tty = process.stdin.isTTY;
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: tty });
  const queue = [];
  const waiting = [];
  rl.on('line', (l) => (waiting.length ? waiting.shift()(l) : queue.push(l)));
  let hidden = false;
  if (tty) {
    rl._writeToOutput = function (s) {
      if (hidden && !/\r|\n/.test(s)) return;
      rl.output.write(s);
    };
  }
  return {
    ask(q, hide = false) {
      process.stdout.write(q);
      hidden = hide && tty;
      return new Promise((resolve) => {
        const done = (v) => { if (hidden) process.stdout.write('\n'); hidden = false; resolve(v.trim()); };
        if (queue.length) done(queue.shift()); else waiting.push(done);
      });
    },
    close: () => rl.close(),
  };
}

(async () => {
  const io = makeAsker();
  try {
    if (changePassword) {
      if (!auth.owner()) throw new Error('Inget ägarkonto finns ännu. Kör utan --new-password först.');
      const pw = await io.ask(`Nytt lösenord (minst ${MIN_PASSWORD} tecken): `, true);
      const pw2 = await io.ask('Upprepa lösenordet: ', true);
      if (pw !== pw2) throw new Error('Lösenorden matchar inte.');
      auth.setOwnerPassword(pw);
      console.log('Klart. Ägarens lösenord är bytt och gamla sessioner är utloggade.');
      return;
    }
    if (auth.owner()) {
      console.log('Det finns redan ett ägarkonto. Byt lösenord med:  npm run create-owner -- --new-password');
      process.exitCode = 1;
      return;
    }
    console.log('Skapa ägarkontot för Divine Trinitys adminportal.\n');
    const name = await io.ask('Ditt namn: ');
    const email = await io.ask('E-post (används bara för inloggning): ');
    const pw = await io.ask(`Lösenord (minst ${MIN_PASSWORD} tecken): `, true);
    const pw2 = await io.ask('Upprepa lösenordet: ', true);
    if (pw !== pw2) throw new Error('Lösenorden matchar inte.');
    const u = auth.createOwner({ name, email, password: pw });
    console.log(`\nKlart. Ägarkontot för ${u.email} är skapat.\nStarta portalen med  npm start  och logga in på http://127.0.0.1:8790/`);
  } catch (e) {
    console.error('Fel: ' + e.message);
    process.exitCode = 1;
  } finally {
    io.close();
  }
})();

'use strict';
/* Konton, sessioner och inbjudningar.
   - Ingen öppen registrering: konton skapas bara via ägar-CLI:t eller en inbjudan.
   - Lösenord: scrypt med unikt salt.
   - Sessioner och inbjudningslänkar lagras bara som SHA-256 av token.
   - Varje begäran läser användaren på nytt, så återkallad åtkomst gäller direkt. */
const crypto = require('crypto');

const SESSION_DAYS = 14;
const MIN_PASSWORD = 12;

function sha256(s) {
  return crypto.createHash('sha256').update(String(s)).digest('hex');
}

function token(bytes = 32) {
  return crypto.randomBytes(bytes).toString('base64url');
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = crypto.scryptSync(String(password), salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$16384$8$1$${salt.toString('base64')}$${key.toString('base64')}`;
}

function verifyPassword(password, stored) {
  if (!stored || typeof stored !== 'string') return false;
  const [algo, N, r, p, saltB64, keyB64] = stored.split('$');
  if (algo !== 'scrypt') return false;
  const expected = Buffer.from(keyB64, 'base64');
  const key = crypto.scryptSync(String(password), Buffer.from(saltB64, 'base64'), expected.length, {
    N: Number(N), r: Number(r), p: Number(p),
  });
  return crypto.timingSafeEqual(key, expected);
}

// Används när e-posten inte finns, så att svarstiden inte avslöjar vilka konton som finns.
const DUMMY_HASH = hashPassword(token());

function normEmail(e) {
  return String(e || '').trim().toLowerCase();
}

function validEmail(e) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 200;
}

function checkPassword(pw) {
  if (typeof pw !== 'string' || pw.length < MIN_PASSWORD) return `Lösenordet behöver minst ${MIN_PASSWORD} tecken.`;
  if (pw.length > 200) return 'Lösenordet är för långt.';
  return null;
}

function publicUser(u) {
  return { id: u.id, name: u.name, email: u.email, role: u.role, createdAt: u.createdAt, revokedAt: u.revokedAt || null };
}

class Auth {
  constructor(store) {
    this.store = store;
    this.failures = new Map(); // nyckel -> { count, until }
  }

  owner() {
    return this.store.data.users.find((u) => u.role === 'owner' && !u.revokedAt) || null;
  }

  createOwner({ email, name, password }) {
    if (this.owner()) throw new Error('Det finns redan ett ägarkonto.');
    email = normEmail(email);
    if (!validEmail(email)) throw new Error('Ogiltig e-postadress.');
    const pwErr = checkPassword(password);
    if (pwErr) throw new Error(pwErr);
    name = String(name || '').trim().slice(0, 80) || 'Ägare';
    return this.store.tx((d) => {
      const u = { id: crypto.randomUUID(), email, name, role: 'owner', passwordHash: hashPassword(password), createdAt: new Date().toISOString(), revokedAt: null };
      d.users.push(u);
      return publicUser(u);
    });
  }

  setOwnerPassword(password) {
    const pwErr = checkPassword(password);
    if (pwErr) throw new Error(pwErr);
    const o = this.owner();
    if (!o) throw new Error('Inget ägarkonto finns ännu.');
    this.store.tx((d) => {
      o.passwordHash = hashPassword(password);
      d.sessions = d.sessions.filter((s) => s.userId !== o.id);
    });
  }

  /* Enkel bromsning mot lösenordsgissning. */
  throttled(key) {
    const f = this.failures.get(key);
    return f && f.until > Date.now() ? Math.ceil((f.until - Date.now()) / 1000) : 0;
  }

  noteFailure(key) {
    const f = this.failures.get(key) || { count: 0, until: 0 };
    f.count += 1;
    if (f.count >= 5) f.until = Date.now() + Math.min(15 * 60, 2 ** (f.count - 5) * 30) * 1000;
    this.failures.set(key, f);
  }

  login(email, password, ip) {
    email = normEmail(email);
    const keys = ['ip:' + ip, 'email:' + email];
    const wait = Math.max(...keys.map((k) => this.throttled(k)));
    if (wait) return { error: `För många försök. Vänta ${wait} sekunder.`, status: 429 };
    const user = this.store.data.users.find((u) => u.email === email);
    const ok = verifyPassword(password, user ? user.passwordHash : DUMMY_HASH) && user && !user.revokedAt;
    if (!ok) {
      keys.forEach((k) => this.noteFailure(k));
      return { error: 'Fel e-post eller lösenord, eller så har åtkomsten återkallats.', status: 401 };
    }
    keys.forEach((k) => this.failures.delete(k));
    return { user, token: this.createSession(user) };
  }

  createSession(user) {
    const t = token();
    const now = Date.now();
    this.store.tx((d) => {
      d.sessions = d.sessions.filter((s) => Date.parse(s.expiresAt) > now);
      d.sessions.push({ hash: sha256(t), userId: user.id, createdAt: new Date(now).toISOString(), expiresAt: new Date(now + SESSION_DAYS * 864e5).toISOString() });
    });
    return t;
  }

  /* Körs vid varje begäran: sessionen och användaren måste fortfarande vara giltiga. */
  userForToken(t) {
    if (!t) return null;
    const h = sha256(t);
    const s = this.store.data.sessions.find((x) => x.hash === h);
    if (!s || Date.parse(s.expiresAt) <= Date.now()) return null;
    const u = this.store.data.users.find((x) => x.id === s.userId);
    if (!u || u.revokedAt) return null;
    return u;
  }

  logout(t) {
    if (!t) return;
    const h = sha256(t);
    this.store.tx((d) => { d.sessions = d.sessions.filter((s) => s.hash !== h); });
  }

  /* ---------- inbjudningar (engångslänk, tidsbegränsad, inget mejl) ---------- */
  createInvite(owner, { label, hours }) {
    hours = Math.min(Math.max(Number(hours) || 48, 1), 24 * 7);
    const t = token();
    const inv = {
      id: crypto.randomUUID(),
      hash: sha256(t),
      label: String(label || '').trim().slice(0, 80) || 'Anhörig',
      role: 'relative',
      createdBy: owner.id,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + hours * 3600e3).toISOString(),
      usedAt: null,
      usedBy: null,
      revokedAt: null,
    };
    this.store.tx((d) => d.invites.push(inv));
    return { invite: publicInvite(inv), token: t };
  }

  findUsableInvite(t) {
    if (!t || typeof t !== 'string') return null;
    const h = sha256(t);
    const inv = this.store.data.invites.find((i) => i.hash === h);
    if (!inv || inv.usedAt || inv.revokedAt || Date.parse(inv.expiresAt) <= Date.now()) return null;
    return inv;
  }

  acceptInvite(t, { name, email, password }) {
    const inv = this.findUsableInvite(t);
    if (!inv) return { error: 'Inbjudan är ogiltig, redan använd, återkallad eller har gått ut.', status: 410 };
    email = normEmail(email);
    if (!validEmail(email)) return { error: 'Ogiltig e-postadress.', status: 400 };
    const pwErr = checkPassword(password);
    if (pwErr) return { error: pwErr, status: 400 };
    if (this.store.data.users.some((u) => u.email === email)) return { error: 'Det finns redan ett konto med den e-postadressen.', status: 409 };
    const user = this.store.tx((d) => {
      const u = {
        id: crypto.randomUUID(), email, role: inv.role,
        name: String(name || '').trim().slice(0, 80) || inv.label,
        passwordHash: hashPassword(password), createdAt: new Date().toISOString(), revokedAt: null, invitedBy: inv.createdBy,
      };
      d.users.push(u);
      inv.usedAt = new Date().toISOString();
      inv.usedBy = u.id;
      return u;
    });
    return { user, token: this.createSession(user) };
  }

  revokeInvite(id) {
    return this.store.tx((d) => {
      const inv = d.invites.find((i) => i.id === id);
      if (!inv || inv.usedAt) return false;
      inv.revokedAt = new Date().toISOString();
      return true;
    });
  }

  /* Återkalla en anhörigs åtkomst: kontot spärras, sessioner och delningar tas bort. */
  revokeUser(id) {
    return this.store.tx((d) => {
      const u = d.users.find((x) => x.id === id);
      if (!u || u.role === 'owner' || u.revokedAt) return false;
      u.revokedAt = new Date().toISOString();
      d.sessions = d.sessions.filter((s) => s.userId !== id);
      d.shares = d.shares.filter((s) => s.userId !== id);
      return true;
    });
  }
}

function publicInvite(i) {
  const now = Date.now();
  let state = 'aktiv';
  if (i.usedAt) state = 'använd';
  else if (i.revokedAt) state = 'återkallad';
  else if (Date.parse(i.expiresAt) <= now) state = 'utgången';
  return { id: i.id, label: i.label, createdAt: i.createdAt, expiresAt: i.expiresAt, usedAt: i.usedAt, state };
}

module.exports = { Auth, publicUser, publicInvite, sha256, token, hashPassword, verifyPassword, normEmail, MIN_PASSWORD };

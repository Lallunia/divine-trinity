/* Inbjudan för anhöriga: en engångslänk som ägaren skapar. Koden ligger efter # i länken
   och skickas aldrig i adressen till någon server. Databasen kontrollerar att den gäller,
   att den inte redan är använd och att den inte är återkallad. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const B = window.DTBackend;
  const KEY = 'dt.admin.invite';
  // Koden sparas tillfälligt i den här webbläsaren, så att den finns kvar om e-posten
  // måste bekräftas först. Den tas bort när inbjudan är använd.
  let token = location.hash.slice(1);
  try {
    if (token) localStorage.setItem(KEY, token);
    else token = localStorage.getItem(KEY) || '';
  } catch (e) { /* privat läge: koden finns bara i den här fliken */ }
  history.replaceState(null, '', location.pathname);
  const forget = () => { try { localStorage.removeItem(KEY); } catch (e) { /* */ } };
  const err = (m) => { $('err').textContent = m || ''; };
  let newAccount = true;

  function setMode(isNew) {
    newAccount = isNew;
    $('tabNew').setAttribute('aria-selected', String(isNew));
    $('tabOld').setAttribute('aria-selected', String(!isNew));
    $('nameRow').hidden = !isNew;
    $('pw2Row').hidden = !isNew;
    $('pwHint').hidden = !isNew;
    $('password').autocomplete = isNew ? 'new-password' : 'current-password';
    $('password').minLength = isNew ? 12 : 1;
    $('submitBtn').textContent = isNew ? 'Skapa mitt konto' : 'Logga in och ta emot';
  }

  async function accept(name) {
    try {
      await B.sb.rpc('adm_accept_invite', { p_token: token, p_name: name || '' }).then(({ error }) => { if (error) throw error; });
      forget();
      location.replace('index.html');
    } catch (e) { err(e.message || 'Det gick inte att ta emot inbjudan.'); }
  }

  (async () => {
    if (!token) { $('lead').textContent = 'Länken saknar inbjudningskod. Be ägaren om en ny länk.'; return; }
    const { data, error } = await B.sb.rpc('adm_check_invite', { p_token: token });
    if (error || !data) { forget(); $('lead').textContent = 'Inbjudan är ogiltig, redan använd, återkallad eller har gått ut. Be ägaren om en ny länk.'; return; }
    $('lead').textContent = `Inbjudan till ${data.label}. Gäller till ${new Date(data.expiresAt).toLocaleString('sv-SE', { dateStyle: 'medium', timeStyle: 'short' })}. Länken fungerar en gång.`;
    $('name').value = data.label;
    $('name1').value = data.label;
    const { data: s } = await B.sb.auth.getSession();
    if (s.session) {
      $('who').textContent = s.session.user.email;
      $('signedIn').hidden = false;
    } else {
      $('f').hidden = false;
      setMode(true);
    }
  })();

  $('acceptBtn').addEventListener('click', () => accept($('name1').value));
  $('otherBtn').addEventListener('click', async () => { await B.sb.auth.signOut(); $('signedIn').hidden = true; $('f').hidden = false; setMode(true); });
  $('tabNew').addEventListener('click', () => setMode(true));
  $('tabOld').addEventListener('click', () => setMode(false));

  $('f').addEventListener('submit', async (e) => {
    e.preventDefault();
    err('');
    const email = $('email').value.trim();
    const password = $('password').value;
    if (newAccount) {
      if (password.length < 12) { err('Lösenordet behöver vara minst 12 tecken.'); return; }
      if (password !== $('password2').value) { err('Lösenorden matchar inte.'); return; }
      const { data, error } = await B.sb.auth.signUp({ email, password, options: { data: { display_name: $('name').value.trim() }, emailRedirectTo: location.href.split('#')[0] } });
      if (error) { err(error.message); return; }
      if (!data.session) {
        $('f').hidden = true;
        $('lead').textContent = 'Kontot är skapat. Bekräfta din e-post via länken i mejlet och öppna sedan den här sidan igen i samma webbläsare. Inbjudan väntar på dig här.';
        return;
      }
      await accept($('name').value);
    } else {
      const { error } = await B.sb.auth.signInWithPassword({ email, password });
      if (error) { err(/confirm/i.test(error.message) ? 'Bekräfta din e-post först.' : 'Fel e-post eller lösenord.'); return; }
      await accept('');
    }
  });
})();

/* Inloggning till adminportalen med samma Supabase-konto som sajten.
   Inloggningen i sig ger ingen åtkomst: databasen släpper bara in ägaren och inbjudna anhöriga. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const B = window.DTBackend;
  const params = new URLSearchParams(location.search);
  const next = params.get('next') || '';
  const target = 'index.html' + (/^(\?uppdrag=[0-9a-f-]{36})?(#[a-z]+)?$/.test(next) ? next : '');

  function notice(msg) {
    $('notice').textContent = msg;
    $('notice').hidden = !msg;
  }
  async function tryEnter() {
    try {
      await B.me(true);
      location.replace(target);
      return true;
    } catch (e) {
      if (e.status === 403) { notice(e.message); $('signOut').hidden = false; }
      else if (e.status !== 401) notice(e.message);
      return false;
    }
  }
  if (params.get('nekad')) notice(params.get('nekad'));
  history.replaceState(null, '', location.pathname + (next ? '?next=' + encodeURIComponent(next) : ''));
  B.sb.auth.getSession().then(({ data }) => { if (data.session && !params.get('nekad')) tryEnter(); else if (data.session) $('signOut').hidden = false; });

  $('signOut').addEventListener('click', async () => { await B.sb.auth.signOut(); notice(''); $('signOut').hidden = true; });
  $('f').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('err').textContent = '';
    notice('');
    const btn = e.target.querySelector('button[type=submit]');
    btn.disabled = true;
    try {
      const { error } = await B.sb.auth.signInWithPassword({ email: $('email').value.trim(), password: $('password').value });
      if (error) {
        $('err').textContent = /confirm/i.test(error.message) ? 'E-postadressen är inte bekräftad ännu. Klicka på länken i bekräftelsemejlet först.' : 'Fel e-post eller lösenord.';
        return;
      }
      await tryEnter();
    } finally { btn.disabled = false; }
  });
})();

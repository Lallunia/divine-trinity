(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const token = location.hash.slice(1);
  // Ta bort token ur adressfältet direkt, så den inte ligger kvar i historiken.
  history.replaceState(null, '', '/inbjudan');
  const post = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-DT-Admin': '1' }, body: JSON.stringify(body) })
    .then(async (r) => ({ ok: r.ok, data: await r.json().catch(() => ({})) }));

  (async () => {
    if (!token) { $('lead').textContent = 'Länken saknar inbjudningskod. Be ägaren om en ny länk.'; return; }
    const r = await post('/api/invite/check', { token });
    if (!r.ok) { $('lead').textContent = r.data.error || 'Inbjudan gäller inte.'; return; }
    $('lead').textContent = `Inbjudan till ${r.data.label}. Gäller till ${new Date(r.data.expiresAt).toLocaleString('sv-SE', { dateStyle: 'medium', timeStyle: 'short' })}. Länken fungerar en gång.`;
    $('name').value = r.data.label;
    $('f').hidden = false;
  })();

  $('f').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('err').textContent = '';
    if ($('password').value !== $('password2').value) { $('err').textContent = 'Lösenorden matchar inte.'; return; }
    const r = await post('/api/invite/accept', { token, name: $('name').value, email: $('email').value, password: $('password').value });
    if (!r.ok) { $('err').textContent = r.data.error || 'Det gick inte att skapa kontot.'; return; }
    location.href = '/';
  });
})();

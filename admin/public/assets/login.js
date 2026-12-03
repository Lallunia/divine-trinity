(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  fetch('/api/config').then((r) => r.json()).then((c) => { $('noOwner').hidden = c.ownerExists; }).catch(() => {});
  $('f').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('err').textContent = '';
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-DT-Admin': '1' },
      body: JSON.stringify({ email: $('email').value, password: $('password').value }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) { $('err').textContent = d.error || 'Inloggningen misslyckades.'; return; }
    const next = new URLSearchParams(location.search).get('next') || '';
    location.href = /^\/uppdrag\/[0-9a-f-]{36}$/.test(next) ? next : '/';
  });
})();

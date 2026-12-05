/* Divine Trinity · accounts (Supabase Auth). Shared by login.html and index.html.
   Needs vendor/supabase-2.45.4.min.js and auth-config.js loaded first.
   Exposes window.DTAuth. Guest/Visitor mode never depends on this file. */
(function(){
  const cfg = window.DT_SUPABASE || {};
  const ready = !!(cfg.url && cfg.key && window.supabase && window.supabase.createClient);
  let client = null;
  if(ready){
    try{
      client = window.supabase.createClient(cfg.url, cfg.key, {
        auth:{ persistSession:true, autoRefreshToken:true, detectSessionInUrl:true, flowType:"pkce", storageKey:"dt.auth" }
      });
    }catch(e){ console.warn("[DTAuth] could not start Supabase", e); client = null; }
  }

  // Page that Supabase e-mails link back to (confirm sign-up, reset password).
  const loginUrl = () => new URL("login.html", location.href).href.split("#")[0].split("?")[0];

  // Capture the reveal at signup, so an email confirmation on another device keeps it.
  function guestHome(){
    try{ return JSON.parse(localStorage.getItem("dt.home:guest") || "null") || {}; }catch(e){ return {}; }
  }

  // Site language (shared Home preference). Saved on the account so Supabase e-mails use it.
  function siteLang(){
    try{ const l = (JSON.parse(localStorage.getItem("dt.prefs") || "{}") || {}).lang; return ["en","th","zh","zht"].includes(l) ? l : "en"; }catch(e){ return "en"; }
  }
  function syncLang(res){
    try{
      const u = res && res.data && res.data.user, l = siteLang();
      if(client && u && (u.user_metadata || {}).lang !== l) client.auth.updateUser({ data:{ lang:l } }).catch(() => {});
    }catch(e){}
    return res;
  }

  const notReady = () => Promise.resolve({ data:null, error:{ code:"not_configured", message:"not_configured" } });

  const DTAuth = {
    configured: !!client,
    client,
    async session(){ if(!client) return null; const { data } = await client.auth.getSession(); return data.session || null; },
    async user(){ const s = await this.session(); return s ? s.user : null; },
    onChange(fn){ if(!client) return () => {}; const { data } = client.auth.onAuthStateChange((ev, s) => fn(ev, s)); return () => data.subscription.unsubscribe(); },
    signIn(email, password){ return client ? client.auth.signInWithPassword({ email, password }).then(syncLang) : notReady(); },
    signUp(email, password, name){
      if(!client) return notReady();
      const meta = { display_name: name || null, lang: siteLang() };
      const h = guestHome();
      if(h.guest && h.guest.date) meta.guest_birth = h.guest;
      if(h.guestRevealed && window.DTIdentity.valid(h.originals?.[0], 0)) meta.guest_identity = h.originals[0];
      return client.auth.signUp({ email, password, options:{ data: meta, emailRedirectTo: loginUrl() } });
    },
    resetPassword(email){ return client ? client.auth.resetPasswordForEmail(email, { redirectTo: loginUrl() + "?reset=1" }) : notReady(); },
    updatePassword(password){ return client ? client.auth.updateUser({ password }) : notReady(); },
    signOut(){ return client ? client.auth.signOut() : notReady(); },
    loginUrl
  };
  window.DTAuth = DTAuth;
})();

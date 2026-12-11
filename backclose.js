/* Divine Trinity · the Back button closes an open window first.
   When a window (card reveal, settings, birth form, observatory, demo box, conversation list)
   opens, one extra step is added to the browser history. Pressing Back (phone back gesture,
   browser arrow) then closes the window and leaves the page as it was. The next Back changes page.
   If the window is closed with its own button, the extra step is taken away again. */
(function(){
  const $ = s => document.querySelector(s);
  const app = name => { const f = window.DTApp && window.DTApp[name]; if(typeof f === "function") f(); };
  const click = el => { if(el && !el.disabled) el.click(); };
  // [is it open?, how to close it]. The newest kind of window is listed first.
  const WINDOWS = [
    [() => [...document.querySelectorAll("body > .trv")].pop(), w => { const go = w.querySelector(".trv-go"); if(go && !go.disabled) go.click(); }],
    [() => $("body > .dm-veil"), w => click(w.querySelector(".dm-x"))],
    [() => $("body > .ap-veil"), w => click(w.querySelector(".ap-later"))],
    [() => { const g = $("#gform"); return g && !g.hidden && g.classList.contains("show") ? g : null; }, () => app("closeGuestForm")],
    [() => { const o = $("#obs"); return o && o.classList.contains("show") ? o : null; }, () => app("closeObs")],
    [() => { const s = $("#sheet"); return s && s.classList.contains("show") ? s : null; }, () => app("closeSheet")],
    [() => { const a = $("#ask-side"); return a && a.classList.contains("open") && getComputedStyle(a).position === "fixed" ? a : null; }, () => app("closeHist")]
  ];
  const openWindow = () => { for(const [find, close] of WINDOWS){ const w = find(); if(w) return () => close(w); } return null; };

  let marked = false;      // our extra history step is in place
  let skipPop = 0;         // Back presses we make ourselves, to remove the extra step
  let unmarkT = 0;

  // A button inside a window that opens another page: let the new page take the place of
  // the extra step, so no empty Back press is left behind.
  const push = history.pushState.bind(history);
  history.pushState = function(state, title, url){
    if(history.state && history.state.dtWindow && !(state && state.dtWindow)){
      marked = false; clearTimeout(unmarkT);
      return history.replaceState(state, title, url);
    }
    return push(state, title, url);
  };

  function sync(){
    const open = !!openWindow();
    if(open && !marked){
      clearTimeout(unmarkT);
      push(Object.assign({}, history.state, {dtWindow:true}), "", location.href);
      marked = true;
    } else if(!open && marked){
      // Wait a moment: one window often closes just before the next one opens.
      clearTimeout(unmarkT);
      unmarkT = setTimeout(() => {
        if(openWindow() || !marked) return;
        marked = false;
        // Only step back if the extra step is still the current one (no page change happened meanwhile).
        if(history.state && history.state.dtWindow){ skipPop++; history.back(); }
      }, 350);
    }
  }

  addEventListener("popstate", () => {
    if(skipPop){ skipPop--; return; }
    const close = openWindow();
    if(close){ marked = false; close(); setTimeout(sync, 400); }
  });

  function start(){
    const watch = new MutationObserver(sync);
    watch.observe(document.body, {childList:true});
    ["#gform", "#obs", "#sheet", "#ask-side"].forEach(s => { const el = $(s); if(el) watch.observe(el, {attributes:true, attributeFilter:["class", "hidden"]}); });

    // "Skip to content" jumps to the page content instead of changing the address (which opened Home).
    const skip = $(".skip-link"), main = $("#main");
    if(skip && main) skip.addEventListener("click", e => { e.preventDefault(); main.focus({preventScroll:true}); main.scrollIntoView({block:"start"}); });
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();

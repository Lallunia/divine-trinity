// Trinorya · server function for "Ask Trinorya" and the Tarot Studio interpretation.
// The OpenAI key is only read here, from the secret OPENAI_API_KEY. It never reaches the browser.
// OpenAI retains the session transcript. Supabase accounts for usage through the existing credit RPCs.
// Knowledge: the Divine Trinity knowledge collection (knowledge.ts). Each request gets only the records that fit it,
// and the response carries a trace with the knowledge version and the entry ids that were supplied.

import { AGENT_ID, askAgent, recoverAgent, UnsettledTurn } from "./agent-session.ts";
import { loadKB, retrieve, type DrawCard } from "../trinorya/knowledge.ts";
import { planForSite, policyFrom, skillBlock } from "../_shared/skill-router.ts";
import { baziFacts, verifyChart } from "../_shared/chart-verify.ts";

type Env = Record<string, string | undefined>;

const METHODS: Record<string, string> = {
  western: "Western astrology (tropical zodiac, planets, houses, aspects)",
  bazi: "BaZi / Four Pillars of Destiny (八字)",
  thai: "Thai astrology, เลข 7 ตัว 9 ฐาน (seven numbers, nine bases)",
  vedic: "Vedic astrology / Jyotisha (sidereal zodiac, nakshatras)",
  tarot: "Tarot (Rider–Waite–Smith tradition; use the stated deck edition for artwork)",
  oracle: "Oracle cards (deck-specific guidebooks)",
  lenormand: "Petit Lenormand (36 cards, read in combinations)",
  numerology: "Numerology (life path and personal year numbers)",
  fengshui: "Feng Shui (Kua number, elements, directions)",
};
const LANG: Record<string, string> = { sv: "Swedish", en: "English", th: "Thai", zh: "Simplified Chinese", zht: "Traditional Chinese" };

function cors(origin: string | null, env: Env) {
  const allowed = (env.TRINORYA_ORIGINS || "https://lallunia.github.io,http://127.0.0.1:8765,http://localhost:8765")
    .split(",").map((s) => s.trim());
  const ok = origin && allowed.includes(origin);
  return {
    "Access-Control-Allow-Origin": ok ? origin! : allowed[0],
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

const json = (body: unknown, status: number, h: Record<string, string>) =>
  new Response(JSON.stringify(body), { status, headers: { ...h, "Content-Type": "application/json" } });

const clip = (s: unknown, n: number) => (typeof s === "string" ? s.slice(0, n) : "");

async function rpc(env: Env, fn: string, args: unknown) {
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY!, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  if (!r.ok) throw new Error(`rpc ${fn} ${r.status}`);
  return r.json();
}

async function currentUser(env: Env, auth: string | null): Promise<string | null> {
  if (!auth || !auth.startsWith("Bearer ")) return null;
  const r = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: env.SUPABASE_ANON_KEY || env.SUPABASE_SERVICE_ROLE_KEY!, Authorization: auth },
  });
  if (!r.ok) return null;
  const u = await r.json();
  return typeof u?.id === "string" ? u.id : null;
}

async function birthData(env: Env, uid: string) {
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/profiles?id=eq.${uid}&select=birth`, {
    headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY!, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` },
  });
  if (!r.ok) return null;
  const rows = await r.json();
  const b = rows?.[0]?.birth;
  if (!b || typeof b !== "object") return null;
  const keep: Record<string, string> = {};
  for (const k of ["date", "time", "tmode", "place", "city", "country", "tz", "timezone", "lat", "lon", "unknownTime"]) {
    if (b[k] !== undefined && b[k] !== null && b[k] !== "") keep[k] = String(b[k]).slice(0, 80);
  }
  return Object.keys(keep).length ? keep : null;
}

const CARD_ID = /^(MA(0\d|1\d|2[01])|(WA|CU|SW|PE)(0[1-9]|1[0-4]))$/;
function cleanDraw(d: unknown): DrawCard[] {
  if (!Array.isArray(d)) return [];
  return d.slice(0, 13).map((c: any) => ({
    id: String(c?.id || c?.card_id || "").toUpperCase(),
    rev: c?.rev === true || c?.orientation === "reversed",
    pos: clip(c?.pos ?? c?.position, 80),
  })).filter((c) => CARD_ID.test(c.id));
}

export async function handle(req: Request, env: Env, services: { currentUser: typeof currentUser; birthData: typeof birthData; rpc: typeof rpc; verifyChart?: typeof verifyChart } = { currentUser, birthData, rpc }): Promise<Response> {
  const h = cors(req.headers.get("Origin"), env);
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  if (req.method !== "POST") return json({ error: "method" }, 405, h);

  let body: any;
  try { body = await req.json(); } catch { return json({ error: "bad_request" }, 400, h); }

  const q = clip(body?.q, 1200).trim();
  const methods = Array.isArray(body?.methods) ? [...new Set(body.methods.filter((m: unknown) => typeof m === "string" && METHODS[m as string]))] as string[] : [];
  const depth = ["quick", "std", "det"].includes(body?.depth) ? body.depth : "std";
  const lang = LANG[body?.lang] ? body.lang : "en";
  const mode = body?.mode === "tarot" ? "tarot" : "ask";
  if (!q || !methods.length) return json({ error: "bad_request" }, 400, h);

  if (body?.dry_run) return json({ error: "unsupported_request" }, 400, h);
  // The secret was first saved as "OPENAI_API_" (name cut short); both names work.
  const openaiKey = env.OPENAI_API_KEY || env.OPENAI_API_;
  if (!openaiKey) return json({ error: "not_configured" }, 503, h);
  const uid = await services.currentUser(env, req.headers.get("Authorization"));
  if (!uid) return json({ error: "login" }, 401, h);

  // Knowledge first: if the edition cannot be loaded and verified, answer without spending credits.
  let kbx;
  try { kbx = await loadKB(env); } catch (e) {
    console.log(JSON.stringify({ trinorya: "knowledge_unavailable", reason: (e as Error).message }));
    return json({ error: "knowledge" }, 503, h);
  }

  const sharedFields: Set<string> = new Set(Array.isArray(body?.profile_fields) ? body.profile_fields : []);
  const shareBirth = body?.useProfile === true && sharedFields.size > 0;
  let birth: Record<string,string> | null = null;
  if (shareBirth) {
    const saved = await services.birthData(env, uid).catch(() => null);
    if (!saved) return json({ error: "profile_changed" }, 409, h);
    birth = Object.fromEntries(Object.entries(saved).filter(([field]) => sharedFields.has(field)));
    if (!Object.keys(birth).length || Array.from(sharedFields).some(key => !(key in birth!))) {
      return json({ error: "profile_changed" }, 409, h);
    }
  }
  const sessionId = body.session_id ?? null;
  if (sessionId !== null && (typeof sessionId !== "string" || !/^sess_[a-zA-Z0-9_-]+$/.test(sessionId))) return json({ error: "bad_conversation" }, 400, h);
  // Continue the saved spread and edition across browsers. A new draw starts a separate reading.
  const prior = sessionId ? await services.rpc(env, "trn_reading_context", {p_user:uid, p_session:sessionId}) : null;
  if (sessionId && (!prior || prior.mode !== mode || (prior.tarot_ticket || null) !== (body?.tarot_ticket || null))) {
    return json({error:"bad_conversation"}, 409, h);
  }
  const draw = cleanDraw(prior ? prior.draw : body?.draw);
  const spread = clip(prior ? prior.spread : body?.spread, 30);
  const deck = clip(prior ? prior.edition : body?.deck, 80);
  const sentChart = shareBirth && methods.includes("western") && body?.chart && typeof body.chart === "object" ? body.chart : null;
  const context = clip(body?.context, 600);

  // Trinorya AI Skills: the server picks the skills from trusted values (selected practices, saved conversation,
  // shared birth data), recomputes the visitor's chart and authorizes specialist subagents only by policy.
  const policy = policyFrom(env);
  let calc: ReturnType<typeof verifyChart> | null = null;
  if (policy.enabled && sentChart) {
    try { calc = (services.verifyChart || verifyChart)(sentChart, birth); }
    catch { calc = { status: "unverifiable", engine_id: "unavailable", checked: [], differences: [], reason: "engine_error" }; }
  }
  // BaZi pillars from the site's own checked engine, only from birth fields the visitor chose to share.
  const bazi = policy.enabled && methods.includes("bazi") && birth ? baziFacts(birth) : null;
  // A chart that disagrees with the saved birth data is never shown to the model.
  const chart = calc?.status === "mismatch" ? null : sentChart;
  const skillPlan = policy.enabled ? planForSite({ methods, mode, followup: !!sessionId, depth, drawCount: draw.length,
    chart: sentChart, birth }, policy) : null;

  const R = retrieve(kbx, { q, history: [], methods, mode, draw, spread, chart });
  const kb = kbx.kb;
  const title = (id: string) => kb.cards.find((c) => c.id === id)?.name || id;

  const user = [
    `Question: ${q}`,
    `Selected practices: ${methods.map((m) => `${m} = ${METHODS[m]}`).join("; ")}`,
    mode === "tarot" ? "Request: interpret this tarot spread as one connected reading for the question." : "",
    draw.length ? `DRAW (fixed; deck: ${deck || "edition unknown — do not attribute artwork to a deck"}; spread: ${spread || "custom"}):\n${draw.map((c, i) => `${i + 1}. ${c.pos || "position " + (i + 1)}: ${title(c.id)} (${c.id}) ${c.rev ? "reversed" : "upright"}`).join("\n")}` : "",
    !draw.length && !deck && R.entries.includes("divination.oracle.which-deck") ? "Deck: NOT stated. The person has not said which deck (tarot, oracle or Lenormand, and which edition) the card comes from, nor its printed title. Ask for both before giving any meaning or reversal rule." : "",
    draw.length ? "Use card identities for traditional symbolism. Only attribute artwork details or assignment reasons if the supplied sources explicitly support this exact edition or assignment." : "",
    context ? `Context the person gave: ${context}` : "",
    chart && (calc?.status === "verified" || calc?.status === "partial")
      ? `VERIFIED CHART (calculated in the visitor's browser and recomputed by the server from the saved birth data with the same engine, ${calc.engine_id}; ${calc.status === "verified" ? "placements, degrees and angles agree" : "signs agree; birth time unknown, so no exact degrees, Ascendant, Midheaven or houses"}; do not change or add values):\n${JSON.stringify(chart).slice(0, 3000)}`
      : chart ? `CHART FROM VISITOR APPLICATION (browser-calculated placements, not independently verified by the server; do not invent missing values):\n${JSON.stringify(chart).slice(0, 3000)}` : "",
    bazi && bazi.status !== "unavailable" ? `CALCULATED BAZI (computed by the server from the shared birth data with the site's BaZi engine ${bazi.engine_id}, checked against published charts; status ${bazi.status}${bazi.uncertain ? "; uncertain: " + bazi.uncertain.join(", ") + " (birth time unknown; say so instead of choosing)" : ""}; do not change or add pillars):\n${JSON.stringify({ pillars: bazi.pillars, day_master: bazi.day_master, visible_elements: bazi.visible_elements })}` : "",
    calc?.status === "mismatch" ? "Chart: the placements sent by the visitor's browser did not match the saved birth data, so they were withheld. Do not state any placements; suggest reopening My Cosmic Profile to refresh the chart." : "",
    birth ? `Saved birth data (raw, no calculated placements): ${JSON.stringify(birth)}` : (body?.useProfile ? "Birth data: none saved." : "Birth data: not shared."),
    `Answer language: ${LANG[lang]}`,
    `Requested reading depth: ${depth}`,
    `Today's date: ${new Date().toISOString().slice(0, 10)}`,
    R.text,
  ].filter(Boolean).join("\n\n");
  const skills = skillPlan ? skillBlock(skillPlan, policy, [
    `Calculation status: ${[calc ? "Western chart " + calc.status + (calc.reason ? " (" + calc.reason + ")" : "") : "",
      bazi ? "BaZi " + bazi.status + (bazi.reason ? " (" + bazi.reason + ")" : "") : ""].filter(Boolean).join("; ") ||
      (methods.some((m) => m !== "tarot" && m !== "oracle" && m !== "lenormand") ? "no calculated values were supplied; never invent chart placements or pillars, and show any simple arithmetic (such as a numerology sum) step by step" : "not needed")}.`,
    `Knowledge library: Divine Trinity knowledge collection v${kbx.kb.knowledge_version}; ground meanings in the KNOWLEDGE COLLECTION block below and cite entry ids.`,
    sessionId ? "This is a follow-up in a saved conversation: keep the same cards, positions, orientations and practices." : "",
  ].filter(Boolean)) : null;
  const prompt = skills ? skills.text + "\n\n" + user : user;

  const traceOf = (answer: any, model: string) => ({
    knowledge_version: kb.knowledge_version, edition_date: kb.edition_date,
    entries_supplied: R.entries, answers_supplied: R.answers, reasons: R.why,
    entries_used_by_model: Array.isArray(answer?.used_entries) ? answer.used_entries.filter((x: unknown) => typeof x === "string" && (kb.entries[x as string] || R.answers.includes(x as string))).slice(0, 20) : [],
    public_sources_supplied: R.sourcesUsed, cards_named_in_text: R.detectedCards,
    draw_sent: draw.map((c) => ({ id: c.id, rev: c.rev, pos: c.pos })), chart_sent: !!chart, mode, model,
    skills: skillPlan ? { registry_version: skillPlan.registry_version, status: skillPlan.status, methods: skillPlan.methods,
      loaded: skills!.loaded.map((s) => s.id + "@" + s.version), summarized: skills!.summarized, limitations: skillPlan.limitations,
      subagents_authorized: skillPlan.subagents.map((a) => a.role), chars: skills!.chars } : { status: "off" },
    calculation: { chart: calc, bazi: bazi ? { status: bazi.status, engine_id: bazi.engine_id, reason: bazi.reason, uncertain: bazi.uncertain } : null },
  });


  const id = body.request_id;
  const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
  const ticket = body.tarot_ticket ?? null;
  if (typeof id !== "string" || !uuid.test(id) || !Number.isSafeInteger(body.approved_cost) ||
      body.approved_cost < 0 || !Number.isSafeInteger(body.approved_daily) || body.approved_daily < 0 || body.approved_daily > body.approved_cost || (ticket !== null && (typeof ticket !== "string" || !uuid.test(ticket)))) {
    return json({error:"consent_required"}, 400, h);
  }
  // Bind an intent to the visitor-approved input, independent of server time or knowledge updates.
  const input = JSON.stringify([q, methods, depth, lang, mode, sessionId, ticket, draw, spread, deck,
    sentChart, context, !!body.useProfile, body.profile_fields || [], body.approved_cost, body.approved_daily]);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input)));
  const fingerprint = Array.from(digest, b => b.toString(16).padStart(2, "0")).join("");
  const begin = await services.rpc(env, "dt_journey_begin", {p_user:uid, p_id:id, p_fingerprint:fingerprint,
    p_methods:methods, p_depth:depth, p_mode:mode, p_session:sessionId, p_ticket:ticket, p_max:body.approved_cost,p_daily:body.approved_daily});
  const recover = begin?.reason === "pending" && typeof begin.session_id === "string";
  if (!begin?.ok && !recover) {
    const reason = begin?.reason || "denied";
    const status = reason === "credits" ? 402 : ["off","cap"].includes(reason) ? 503 : 409;
    return json({error:reason, request_id:id}, status, h);
  }
  if (begin.replay) return json(begin.replay, 200, h);

  let result;
  if(recover){
    const checked = await recoverAgent(openaiKey!, uid, begin.session_id, begin.turn_id, id).catch(() => null);
    if(!checked || checked.state === "pending") return json({error:"pending", request_id:id}, 409, h);
    if(checked.state === "done") result = checked.result;
  } else {
    try {
      result = await askAgent(openaiKey!, uid, sessionId, prompt, id, async (session, turn) => {
        const saved = await services.rpc(env, "dt_journey_checkpoint", {p_user:uid,p_id:id,p_session:session,p_turn:turn});
        if(!saved?.ok) throw Error("checkpoint_failed");
      }, { subagentCeiling: policy.enabled ? policy.ceiling : undefined });
    } catch (e) {
      if(e instanceof UnsettledTurn) return json({error:"pending", request_id:id}, 409, h);
      console.error("Saved agent request failed", e instanceof Error ? e.message : "unknown");
    }
  }
  const response = result ? {
    session_id:result.sessionId,
    answer:{overview:result.reply.answer, followups:result.reply.follow_up_questions, team_request_id:result.reply.team_request_id},
    draw:draw.map(c => ({card_id:c.id, title:title(c.id), position:c.pos || "", orientation:c.rev ? "reversed" : "upright"})),
    trace:{...traceOf(null,result.model), agent_id:AGENT_ID, session_id:result.sessionId, turn_id:result.turnId,
      text_deltas:result.textDeltas, credit_usage_id:begin.usage, subagent_turns:result.subagentTurns ?? 0},
    usedProfile:!!birth,
  } : null;
  const record = result && response ? {response, session_id:result.sessionId, turn_id:result.turnId, q, methods, depth, mode,
    deck, spread, draw, answer:response.answer, usedProfile:!!birth, useProfile:!!body.useProfile,
    lang, request_id:id, tarot_ticket:ticket, cost:begin.cost} : null;
  const settlement = {p_user:uid, p_id:id, p_record:record, p_in:result?.usage?.input_tokens || 0,
    p_out:result?.usage?.output_tokens || 0};
  // Repeating settlement is safe after an ambiguous HTTP result. Never call the agent again here.
  for (let attempt=0; attempt<3; attempt++) {
    try {
      const settled = await services.rpc(env, "dt_journey_finish", settlement);
      if (!settled?.ok) return json({error:"settlement_failed"}, 409, h);
      return settled.response ? json(settled.response, 200, h) : json({error:"ai_failed"}, 502, h);
    } catch {
      if (attempt<2) await new Promise(resolve => setTimeout(resolve,150*(attempt+1)));
    }
  }
  return json({error:"settlement_pending", request_id:id}, 503, h);
}

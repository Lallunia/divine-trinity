// Trinorya · server function for "Ask Trinorya" and the Tarot Studio interpretation.
// The OpenAI key is only read here, from the secret OPENAI_API_KEY. It never reaches the browser.
// OpenAI retains the session transcript. Supabase accounts for usage through the existing credit RPCs.
// Knowledge: the Divine Trinity knowledge collection (knowledge.ts). Each request gets only the records that fit it,
// and the response carries a trace with the knowledge version and the entry ids that were supplied.

import { AGENT_ID, askAgent } from "./agent-session.ts";
import { loadKB, retrieve, type DrawCard } from "../trinorya/knowledge.ts";

type Env = Record<string, string | undefined>;

const METHODS: Record<string, string> = {
  western: "Western astrology (tropical zodiac, planets, houses, aspects)",
  bazi: "BaZi / Four Pillars of Destiny (八字)",
  thai: "Thai astrology, เลข 7 ตัว 9 ฐาน (seven numbers, nine bases)",
  vedic: "Vedic astrology / Jyotisha (sidereal zodiac, nakshatras)",
  tarot: "Tarot (Rider–Waite–Smith tradition; Celestial Genesis deck)",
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

export async function handle(req: Request, env: Env, services = { currentUser, birthData, rpc }): Promise<Response> {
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

  const dryRun = body?.dry_run === true;
  // The secret was first saved as "OPENAI_API_" (name cut short); both names work.
  const openaiKey = env.OPENAI_API_KEY || env.OPENAI_API_;
  if (!openaiKey && !dryRun) return json({ error: "not_configured" }, 503, h);
  const uid = await services.currentUser(env, req.headers.get("Authorization"));
  if (!uid) return json({ error: "login" }, 401, h);

  // Knowledge first: if the edition cannot be loaded and verified, answer without spending credits.
  let kbx;
  try { kbx = await loadKB(env); } catch (e) {
    console.log(JSON.stringify({ trinorya: "knowledge_unavailable", reason: (e as Error).message }));
    return json({ error: "knowledge" }, 503, h);
  }

  const birth = body?.useProfile ? await services.birthData(env, uid).catch(() => null) : null;
  const sessionId = body.session_id ?? null;
  if (sessionId !== null && (typeof sessionId !== "string" || !/^sess_[a-zA-Z0-9_-]+$/.test(sessionId))) return json({ error: "bad_conversation" }, 400, h);
  const draw = cleanDraw(body?.draw);
  const spread = clip(body?.spread, 30);
  const deck = clip(body?.deck, 80) || (draw.length ? "Celestial Genesis (78-card tarot, Rider–Waite–Smith card identities)" : "");
  const chart = body?.chart && typeof body.chart === "object" ? body.chart : null;
  const context = clip(body?.context, 600);

  const R = retrieve(kbx, { q, history: [], methods, mode, draw, spread, chart });
  const kb = kbx.kb;
  const title = (id: string) => kb.cards.find((c) => c.id === id)?.name || id;

  const user = [
    `Question: ${q}`,
    `Selected practices: ${methods.map((m) => `${m} = ${METHODS[m]}`).join("; ")}`,
    mode === "tarot" ? "Request: interpret this tarot spread as one connected reading for the question." : "",
    draw.length ? `DRAW (fixed; deck: ${deck}; spread: ${spread || "custom"}):\n${draw.map((c, i) => `${i + 1}. ${c.pos || "position " + (i + 1)}: ${title(c.id)} (${c.id}) ${c.rev ? "reversed" : "upright"}`).join("\n")}` : "",
    !draw.length && !deck && R.entries.includes("divination.oracle.which-deck") ? "Deck: NOT stated. The person has not said which deck (tarot, oracle or Lenormand, and which edition) the card comes from, nor its printed title. Ask for both before giving any meaning or reversal rule." : "",
    context ? `Context the person gave: ${context}` : "",
    chart ? `VERIFIED CHART (computed by the site's calculator; do not change it):\n${JSON.stringify(chart).slice(0, 3000)}` : "",
    birth ? `Saved birth data (raw, no calculated placements): ${JSON.stringify(birth)}` : (body?.useProfile ? "Birth data: none saved." : "Birth data: not shared."),
    `Answer language: ${LANG[lang]}`,
    `Requested reading depth: ${depth}`,
    `Today's date: ${new Date().toISOString().slice(0, 10)}`,
    R.text,
  ].filter(Boolean).join("\n\n");

  const traceOf = (answer: any, model: string) => ({
    knowledge_version: kb.knowledge_version, edition_date: kb.edition_date,
    entries_supplied: R.entries, answers_supplied: R.answers, reasons: R.why,
    entries_used_by_model: Array.isArray(answer?.used_entries) ? answer.used_entries.filter((x: unknown) => typeof x === "string" && (kb.entries[x as string] || R.answers.includes(x as string))).slice(0, 20) : [],
    public_sources_supplied: R.sourcesUsed, cards_named_in_text: R.detectedCards,
    draw_sent: draw.map((c) => ({ id: c.id, rev: c.rev, pos: c.pos })), chart_sent: !!chart, mode, model,
  });
  // Dry run (testing): shows exactly what Trinorya would receive. No AI call, no credits.
  if (dryRun) return json({ dry_run: true, trace: traceOf(null, "none"), prompt: user }, 200, h);

  const begin = await services.rpc(env, "trn_begin", { p_user: uid, p_methods: [...new Set(methods.map((m) => (m === "oracle" || m === "lenormand") ? "tarot" : m))], p_depth: depth });
  if (!begin?.ok) {
    const code = begin?.reason === "credits" ? 429 : begin?.reason === "off" || begin?.reason === "cap" ? 503 : 400;
    return json({ error: begin?.reason || "denied", credits: begin?.used !== undefined ? { used: begin.used, limit: begin.limit } : undefined }, code, h);
  }

  let result;
  try {
    result = await askAgent(openaiKey!, uid, sessionId, user);
  } catch (e) {
    console.error("Saved agent request failed", e instanceof Error ? e.message : "unknown");
  }
  await services.rpc(env, "trn_finish", {
    p_usage: begin.usage, p_user: uid, p_in: result?.usage?.input_tokens || 0,
    p_out: result?.usage?.output_tokens || 0, p_ok: !!result,
  });
  if (!result) return json({ error: "ai_failed" }, 502, h);

  return json({
    session_id: result.sessionId,
    answer: { overview: result.reply.answer, followups: result.reply.follow_up_questions,
      team_request_id: result.reply.team_request_id },
    draw: draw.map(c => ({ card_id: c.id, title: title(c.id), position: c.pos || "",
      orientation: c.rev ? "reversed" : "upright" })),
    trace: { ...traceOf(null, result.model), agent_id: AGENT_ID, session_id: result.sessionId, turn_id: result.turnId, text_deltas: result.textDeltas, credit_usage_id: begin.usage },
    usedProfile: !!birth, credits: { used: begin.used, limit: begin.limit },
  }, 200, h);
}

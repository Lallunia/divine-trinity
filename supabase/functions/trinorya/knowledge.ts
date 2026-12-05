// Trinorya · retrieval from the Divine Trinity knowledge collection.
// The visitor-safe build (tools/build-trinorya-knowledge.js) is fetched once per cold start from a
// commit-pinned URL and checked against its SHA-256, so the deployed function always reads the exact
// edition it was released with. Only the records relevant to one request are passed to the model.

type Env = Record<string, string | undefined>;
type Claim = { kind: string; text: string; sources: string[] };
type Entry = { title: string; method: string; kind?: string; tradition?: string; status: string; card_id?: string; group?: string; claims: Record<string, Claim> };
type Answer = { id: string; question: string; answer: string; entry_ids?: string[]; sources?: string[]; status?: string; topic?: string; convention?: string };
export type KB = {
  knowledge_version: string; edition_date: string;
  cards: { id: string; name: string; group: string }[];
  entries: Record<string, Entry>;
  sources: Record<string, { author: string; title: string; locator: string; url: string }>;
  answers: Answer[];
};

// Released edition. Update both lines (and redeploy) when a new edition is built.
export const KNOWLEDGE_URL = "https://raw.githubusercontent.com/Lallunia/divine-trinity/51a8c1aafd91ebd8f946f981058bfac21228598d/trinorya/knowledge-v1.21.0.json";
export const KNOWLEDGE_SHA256 = "bdd9853500e46f234cf7317f23b38063a3f889d150786c5c8e2eb08b71ab56d6";

let cache: { kb: KB; idx: Index } | null = null;

type Index = {
  cardNames: [RegExp, string][];               // card name -> card id (MA00, PE04 ...)
  lenNames: [RegExp, string][];                // Lenormand card title -> entry id
  words: { id: string; toks: Set<string> }[];  // entry search tokens (title + id)
  ans: { a: Answer; toks: Set<string> }[];
};

const STOP = new Set("a an the and or of in on at to for with my me i is are was be it this that what which how why do does did can could would should your you about from into as by not no yes if then than when where who whom has have had there their they them we our us very just also any some more most mean means meaning card cards tell read reading divine trinity entry one two three four five six seven eight nine ten ace page knight queen king cups wands swords pentacles upright reversed".split(" "));
// Which part of the collection each requested method may draw keyword matches from.
const FAMILY: Record<string, string[]> = {
  western: ["western-tropical.", "western.", "academy.", "calendar."], vedic: ["vedic."], bazi: ["chinese."], thai: ["thai.", "divination.thai."],
  tarot: ["tarot.", "divination.cards."], oracle: ["divination.oracle."], lenormand: ["divination.lenormand."],
  numerology: ["numerology."], fengshui: ["feng-shui."],
};
const toks = (s: string) => new Set(s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w)));

async function sha256(txt: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(txt));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

export async function loadKB(env: Env) {
  if (cache) return cache;
  const url = env.TRINORYA_KNOWLEDGE_URL || KNOWLEDGE_URL;
  const r = await fetch(url);
  if (!r.ok) throw new Error("knowledge_fetch_" + r.status);
  const txt = await r.text();
  const want = env.TRINORYA_KNOWLEDGE_SHA256 || KNOWLEDGE_SHA256;
  const got = await sha256(txt);
  if (got !== want) throw new Error("knowledge_checksum");
  const kb = JSON.parse(txt) as KB;
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const cardNames: [RegExp, string][] = kb.cards
    .slice().sort((a, b) => b.name.length - a.name.length)
    .map((c) => [new RegExp("\\b" + esc(c.name).replace(/ /g, "\\s+") + "\\b", "i"), c.id]);
  const lenNames: [RegExp, string][] = Object.entries(kb.entries)
    .filter(([id]) => /^divination\.lenormand\.card-\d\d$/.test(id))
    .map(([id, e]) => [new RegExp("\\b" + esc(e.title.replace(/^\d+\s*[·.-]?\s*/, "").split(/\s*[·(]/)[0]) + "\\b", "i"), id]);
  const words = Object.entries(kb.entries).map(([id, e]) => ({ id, toks: toks(e.title + " " + id.replace(/[.-]/g, " ")) }));
  const ans = kb.answers.map((a) => ({ a, toks: toks(a.question + " " + (a.topic || "")) }));
  cache = { kb, idx: { cardNames, lenNames, words, ans } };
  return cache;
}

export type DrawCard = { id: string; rev: boolean; pos?: string };
export type Retrieval = { entries: string[]; answers: string[]; why: Record<string, string>; text: string; sourcesUsed: string[]; detectedCards: string[] };

const SIGNS = ["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"];

// Single-word major titles (Strength, Death, Justice, Temperance, Judgment) are ordinary words too,
// so they only count as cards when the text is clearly about cards.
const COMMON = new Set(["MA08", "MA11", "MA13", "MA14", "MA20"]);
export function cardsInText(idx: Index, text: string): string[] {
  const found: { id: string; at: number }[] = [];
  const cardTalk = /\b(tarot|cards?|upright|reversed|spread|drew|drawn|draw)\b/i.test(text);
  let rest = text;
  for (const [re, id] of idx.cardNames) {
    if (COMMON.has(id) && !cardTalk) continue;
    const m = rest.match(COMMON.has(id) ? new RegExp(re.source) : re); // single-word titles: capitalised only
    if (m && m.index !== undefined) { found.push({ id, at: m.index }); rest = rest.slice(0, m.index) + " ".repeat(m[0].length) + rest.slice(m.index + m[0].length); }
  }
  return found.sort((a, b) => a.at - b.at).map((f) => f.id);
}

export function retrieve(kbx: { kb: KB; idx: Index }, o: {
  q: string; history: { q: string; a?: string }[]; methods: string[]; mode: string;
  draw: DrawCard[]; spread?: string; chart?: any;
}): Retrieval {
  const { kb, idx } = kbx;
  const out: string[] = []; const why: Record<string, string> = {};
  const add = (id: string, reason: string) => { if (kb.entries[id] && !out.includes(id)) { out.push(id); why[id] = reason; } };
  const allText = [o.q, ...o.history.map((h) => h.q)].join("\n");

  // 1 · exact card ids from the actual draw
  for (const c of o.draw) add("tarot.rws." + c.id.toLowerCase(), "drawn card " + c.id + (c.rev ? " reversed" : " upright") + (c.pos ? " in " + c.pos : ""));
  // 2 · cards named by the visitor
  const named = cardsInText(idx, allText);
  for (const id of named) add("tarot.rws." + id.toLowerCase(), "card named in the question");
  if (/lenormand/i.test(allText) || o.methods.includes("lenormand")) for (const [re, id] of idx.lenNames) if (re.test(allText)) add(id, "Lenormand card named in the question");
  // 3 · method conventions
  if (o.spread === "celtic") add("tarot.waite.celtic-cross", "spread: Celtic Cross");
  const oracle = o.methods.includes("oracle") || /\boracle\b|upside[- ]down|reversed card|guidebook/i.test(o.q) && !o.draw.length && !named.length;
  if (oracle) { add("divination.oracle.which-deck", "oracle: identify the deck first"); add("divination.oracle.reversal-source", "oracle: reversal rule is deck-specific"); add("divination.oracle.deck-guidebook", "oracle: guidebook lookup"); }
  if (o.methods.includes("lenormand") || /lenormand/i.test(o.q)) { add("divination.lenormand.enchantment-context-pair", "Lenormand: reading a pair"); add("divination.lenormand.editions", "Lenormand: editions"); }
  if (o.draw.length > 1 || named.length > 1) add("divination.cards.select-reading-method", "several cards: reading method");
  // 4 · verified chart placements
  const ch = o.chart;
  if (ch && ch.tradition === "western") {
    for (const p of ["sun", "moon"]) { const pl = ch.placements?.[p]; if (pl?.sign && pl.certain !== false) { add("western-tropical.planet." + p, "chart: " + p); add("western-tropical.sign." + String(pl.sign).toLowerCase(), "chart: " + p + " sign"); } }
    if (!ch.time_known) { add("western-tropical.lesson.uncertain-birth-time", "chart: birth time unknown"); add("western-tropical.angle.ascendant", "chart: Ascendant needs a birth time"); }
    else if (ch.asc?.sign) add("western-tropical.sign." + String(ch.asc.sign).toLowerCase(), "chart: Ascendant sign");
  }
  // 5 · keyword match on titles (only for what is still missing)
  const qt = toks(o.q);
  if (qt.size) {
    const fam = o.methods.flatMap((m) => FAMILY[m] || []);
    const scored = idx.words.filter((w) => !w.id.startsWith("tarot.rws.") && fam.some((f) => w.id.startsWith(f))).map((w) => { let s = 0; qt.forEach((t) => { if (w.toks.has(t)) s++; }); return [s, w.id] as [number, string]; })
      .filter(([s]) => s >= 2).sort((a, b) => b[0] - a[0]).slice(0, 4);
    for (const [s, id] of scored) add(id, "keyword match (" + s + ")");
  }
  for (const s of SIGNS) if (new RegExp("\\b" + s + "\\b", "i").test(o.q) && o.methods.some((m) => m === "western")) add("western-tropical.sign." + s, "sign named in the question");
  // paired answers
  const answers: Answer[] = [];
  if (qt.size) {
    idx.ans.map((x) => { let s = 0; qt.forEach((t) => { if (x.toks.has(t)) s++; }); return [s, x.a] as [number, Answer]; })
      .filter(([s]) => s >= 3).sort((a, b) => b[0] - a[0]).slice(0, 2).forEach(([, a]) => answers.push(a));
  }
  const ids = out.slice(0, 12);
  // render the block given to the model
  const used = new Set<string>();
  const lines: string[] = [`KNOWLEDGE COLLECTION v${kb.knowledge_version} (${kb.edition_date}). Records supplied for this request:`];
  for (const id of ids) {
    const e = kb.entries[id];
    lines.push(`\n[${id}] ${e.title}${e.card_id ? ` (card ${e.card_id}, ${e.group})` : ""} · method ${e.method}${e.tradition ? ` · tradition: ${e.tradition}` : ""} · status ${e.status}`);
    for (const [k, c] of Object.entries(e.claims)) {
      c.sources.forEach((s) => s !== "DT-ORIGINAL" && used.add(s));
      lines.push(`- ${k} [${c.kind}; sources: ${c.sources.join(", ")}]: ${c.text}`);
    }
  }
  for (const a of answers) {
    lines.push(`\n[${a.id}] Reviewed visitor answer to "${a.question}"${a.status ? ` (evidence: ${a.status})` : ""}: ${a.answer}`);
    (a.sources || []).forEach((s) => used.add(s));
  }
  if (used.size) {
    lines.push("\nPUBLIC REFERENCES (cite these when the visitor asks for a source):");
    for (const s of used) { const r = kb.sources[s]; if (r) lines.push(`${s} = ${r.author ? r.author + ", " : ""}${r.title}${r.locator ? ", " + r.locator : ""}${r.url ? " <" + r.url + ">" : ""}`); }
  }
  lines.push("DT-ORIGINAL = an original Divine Trinity example or reflection, not a historical source.");
  return { entries: ids, answers: answers.map((a) => a.id), why, text: lines.join("\n"), sourcesUsed: [...used], detectedCards: named };
}

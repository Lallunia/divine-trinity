// Builds trinorya/knowledge-v<ver>.json: the visitor-safe part of the team's knowledge
// collection that Trinorya (Supabase function "trinorya") retrieves from for readings.
// Run: node tools/build-trinorya-knowledge.js /path/to/Divine_Trinity_Knowledge_vX.json
//
// Kept: every entry with its original id, title, method, tradition, status and claims
// (each claim keeps its kind, text and source ids), the public references, the paired
// visitor answers and the editorially reviewed follow-up answers.
// Left out: Personal Trinity matching research (still under validation), research
// fixtures, claims that record product decisions, and the details of internal sources
// (they appear only as "Divine Trinity original" so a reader can tell them apart).
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const root = path.join(__dirname, "..");
const inFile = process.argv[2];
if (!inFile) { console.error("Usage: node tools/build-trinorya-knowledge.js <knowledge.json>"); process.exit(1); }
const K = JSON.parse(fs.readFileSync(inFile, "utf8"));

const pub = id => K.sources[id] && K.sources[id].visibility === "public_reference";
const skipEntry = (id, e) => /personal-trinity/.test(id) || /^personal_trinity/.test(e.method || "") || e.status === "research_fixture";
const skipClaim = c => !c || typeof c.text !== "string" || /^product/i.test(c.kind || "");

const entries = {}; const used = new Set(); let dropped = 0;
for (const [id, e] of Object.entries(K.entries)) {
  if (skipEntry(id, e)) { dropped++; continue; }
  const claims = {};
  for (const [k, c] of Object.entries(e.claims || {})) {
    if (skipClaim(c)) continue;
    const src = (c.sources || []).map(s => pub(s) ? (used.add(s), s) : "DT-ORIGINAL");
    claims[k] = { kind: c.kind || "", text: c.text.trim(), sources: [...new Set(src)] };
  }
  if (!Object.keys(claims).length) { dropped++; continue; }
  const o = { title: e.title, method: e.method, kind: e.kind, tradition: e.tradition, status: e.status, claims };
  if (e.card_id) { o.card_id = e.card_id; o.group = e.group; }
  entries[id] = o;
}
const sources = {};
for (const id of [...used].sort()) { const s = K.sources[id];
  sources[id] = { author: s.author || "", title: s.title || "", locator: [s.edition, s.locator].filter(Boolean).join(" · "), url: /^https?:\/\//.test(s.url || "") ? s.url : "" }; }

const answers = [];
const AR = (K.answer_reference && K.answer_reference.answers) || {};
for (const a of Object.values(AR)) {
  if (!a || !a.visitor || !a.visitor.answer) continue;
  answers.push({ id: "Q:" + a.id, question: a.question, answer: a.visitor.answer, convention: a.visitor.convention || "", entry_ids: (a.entry_ids || []).filter(x => entries[x]) });
}
const FU = (K.catalogue_follow_up_research && K.catalogue_follow_up_research.records) || {};
for (const [fid, r] of Object.entries(FU)) {
  if (r.public_wording_status !== "editorially_reviewed" || !r.public_answer_en) continue;
  answers.push({ id: "F:" + fid, question: r.question, topic: r.topic, status: r.status, answer: r.public_answer_en, sources: (r.source_ids || []).filter(pub) });
  (r.source_ids || []).filter(pub).forEach(s => { if (!sources[s]) { const x = K.sources[s]; sources[s] = { author: x.author || "", title: x.title || "", locator: [x.edition, x.locator].filter(Boolean).join(" · "), url: /^https?:\/\//.test(x.url || "") ? x.url : "" }; } });
}
const cards = ((K.card_catalogues || {}).celestial_genesis_card_identities || {}).cards || [];
const out = {
  knowledge_version: K.knowledge_version, edition_date: K.edition_date, built_from: path.basename(inFile),
  note: "Visitor-safe build for Trinorya. Claims keep the original kind and sources; DT-ORIGINAL marks Divine Trinity's own examples.",
  cards: cards.map(c => ({ id: c.id, name: c.name, group: c.group })),
  entries, sources, answers
};
const txt = JSON.stringify(out);
fs.mkdirSync(path.join(root, "trinorya"), { recursive: true });
const file = path.join(root, "trinorya", `knowledge-v${K.knowledge_version}.json`);
fs.writeFileSync(file, txt);
const sha = crypto.createHash("sha256").update(txt).digest("hex");
console.log(`${path.relative(root, file)}: ${Object.keys(entries).length} entries, ${Object.keys(sources).length} public sources, ${answers.length} answers, ${dropped} left out, ${(txt.length / 1024).toFixed(0)} KB, sha256 ${sha}`);

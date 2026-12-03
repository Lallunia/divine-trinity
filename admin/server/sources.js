'use strict';
/* Planunderlag: filer som Freebuffs team får använda som källor.
   Lägg filer i admin/planunderlag/ (eller ange fler mappar i PLAN_DIRS, separerade med ':').
   Bara textfiler läses. Inget lämnar datorn. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const EXT = new Set(['.md', '.txt', '.markdown', '.html', '.json', '.csv']);
const MAX_BYTES = 2 * 1024 * 1024;

class Sources {
  constructor(dirs) {
    this.dirs = dirs.filter(Boolean).map((d) => path.resolve(d));
  }

  list() {
    const out = [];
    for (const dir of this.dirs) {
      if (!fs.existsSync(dir)) continue;
      walk(dir, (file) => {
        const rel = path.relative(dir, file);
        if (path.basename(file).toLowerCase() === 'readme.md' && path.dirname(rel) === '.') return;
        const st = fs.statSync(file);
        if (st.size > MAX_BYTES) return;
        out.push({
          id: crypto.createHash('sha1').update(file).digest('hex').slice(0, 12),
          name: rel,
          dir: path.basename(dir),
          file,
          size: st.size,
          modifiedAt: st.mtime.toISOString(),
        });
      });
    }
    return out.sort((a, b) => a.name.localeCompare(b.name, 'sv'));
  }

  publicList() {
    return this.list().map(({ file, ...rest }) => ({ ...rest, mentionsWhoIAm: mentions(file, /who i am/i) }));
  }

  byIds(ids) {
    const all = this.list();
    return ids.map((id) => all.find((s) => s.id === id)).filter(Boolean);
  }

  /* Leta rader som matchar något av mönstren. Returnerar riktiga källhänvisningar (fil + rad). */
  cite(source, patterns, maxHits = 3) {
    let text;
    try { text = fs.readFileSync(source.file, 'utf8'); } catch (e) { return []; }
    const lines = text.split(/\r?\n/);
    const hits = [];
    for (let i = 0; i < lines.length && hits.length < maxHits; i++) {
      if (patterns.some((p) => p.test(lines[i]))) {
        const from = i;
        let to = i;
        while (to + 1 < lines.length && lines[to + 1].trim() && to - from < 3) to++;
        const excerpt = lines.slice(from, to + 1).join(' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().replace(/^([-*•]|\d+\.)\s+/, '').slice(0, 600);
        hits.push({ label: source.name, path: path.join(source.dir, source.name), lines: from === to ? `${from + 1}` : `${from + 1}–${to + 1}`, excerpt, found: true, scope: 'planunderlag' });
        i = to;
      }
    }
    return hits;
  }
}

function walk(dir, fn, depth = 0) {
  if (depth > 3) return;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name.startsWith('.')) continue;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, fn, depth + 1);
    else if (ent.isFile() && EXT.has(path.extname(ent.name).toLowerCase())) fn(p);
  }
}

function mentions(file, re) {
  try { return re.test(fs.readFileSync(file, 'utf8')); } catch (e) { return false; }
}

module.exports = { Sources };

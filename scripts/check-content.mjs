// Keeps the three languages in step: same keys, same placeholders, nothing empty, and every key the data uses exists.
import { readFileSync } from 'node:fs';
const read = (p) => JSON.parse(readFileSync(`src/game/data/${p}`, 'utf8'));
const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'string' ? [[p + k, v]] : flat(v, p + k + '.')));
const L = Object.fromEntries(['en', 'es', 'tr'].map((l) => [l, new Map(flat(read(`localization/${l}.json`)))]));
const bad = [], vars = (s) => (s.match(/\{\w+\}/g) ?? []).sort().join();
for (const l of ['es', 'tr']) {
  for (const [k, v] of L.en) { const w = L[l].get(k); if (w === undefined) bad.push(`${l}: missing ${k}`); else { if (!w.trim()) bad.push(`${l}: empty ${k}`); if (vars(v) !== vars(w)) bad.push(`${l}: placeholders differ in ${k}`); } }
  for (const k of L[l].keys()) if (!L.en.has(k)) bad.push(`${l}: extra ${k}`);
}
const need = (k) => { if (!L.en.has(k)) bad.push(`unknown text key ${k}`); };
const lines = Object.values(read('dialogue/ch01.json')).flat();
for (const b of lines) { if (b.k) need(b.k); for (const c of b.choice ?? []) { need(c.k); c.then.forEach((t) => need(t.k)); } }
const m = read('missions/ch01.json');
m.steps.forEach((s) => need(`m01.o.${s}`)); m.secondary.forEach((s) => need(`m01.s.${s}`)); m.notes.forEach((n) => need(`note.${n}.t`)); m.ring.forEach((s) => need(`sym.${s}`));
m.solution.forEach((s) => { if (!m.ring.includes(s)) bad.push(`symbol ${s} is not on the ring`); });
if (bad.length) { console.error('Content check failed:\n- ' + bad.join('\n- ')); process.exit(1); }
console.log(`Content OK: ${L.en.size} texts in 3 languages.`);

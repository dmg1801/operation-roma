// Checks the finished build and writes its service worker. Fails the build if anything is missing.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
const D = 'dist', bad = [];
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk(D).map((f) => relative(D, f).replaceAll('\\', '/')).filter((f) => f !== 'sw.js' && !f.startsWith('.'));
const has = (f) => files.includes(f);
for (const f of ['index.html', 'manifest.webmanifest']) if (!has(f)) bad.push(`missing ${f}`);
const html = readFileSync(join(D, 'index.html'), 'utf8');
const base = process.env.VITE_BASE ?? './';
for (const [, u] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  if (/^(https?:|data:)/.test(u)) continue;
  if (u.startsWith('/') && !(base !== './' && u.startsWith(base))) bad.push(`absolute path in index.html breaks on GitHub Pages: ${u}`);
  const p = u.replace(base, '').replace(/^\.\//, ''); if (!has(p)) bad.push(`index.html points to a missing file: ${u}`);
}
for (const i of JSON.parse(readFileSync(join(D, 'manifest.webmanifest'), 'utf8')).icons) if (!has(i.src)) bad.push(`missing icon ${i.src}`);
// every asset the code or the styles name
const T = { w: 3456, h: 2944, t: 864 };
for (let r = 0; r < Math.ceil(T.h / T.t); r++) for (let c = 0; c < T.w / T.t; c++) if (!has(`assets/environments/trevi_${c}_${r}.webp`)) bad.push(`missing map tile ${c},${r}`);
for (const s of ['diego', 'gozde', 'ordo', 'photographer', 'painter', 'waiter', 'touristA', 'touristB']) for (const e of ['webp', 'json']) if (!has(`assets/characters/${s}.${e}`)) bad.push(`missing sprite ${s}.${e}`);
for (const k of ['city', 'duo', 'lean', 'car', 'rail']) if (!has(`assets/backgrounds/${k}.webp`)) bad.push(`missing background ${k}`);
const audio = JSON.parse(readFileSync(join(D, 'assets/audio/audio.json'), 'utf8'));
for (const n of [...Object.keys(audio.loops), 'sfx', 'complete']) if (!has(`assets/audio/${n}.mp3`)) bad.push(`missing audio ${n}`);
const FACE = { D: 'diego', G: 'gozde', C: 'conti', N: 'nando', W: 'whitlock', L: 'livia', R: 'reader' };
const dlg = JSON.parse(readFileSync('src/game/data/dialogue/ch01.json', 'utf8'));
const LIMIT = { conti: ['neutral', 'serious'], whitlock: ['neutral', 'laugh'], livia: ['neutral', 'smile'], nando: ['neutral', 'laugh'], reader: ['neutral', 'serious'] };
for (const beats of Object.values(dlg)) for (const b of beats.flatMap((x) => (x.choice ? x.choice.flatMap((c) => c.then) : x.s ? [x] : []))) { const f = FACE[b.s], m = LIMIT[f] && !LIMIT[f].includes(b.m) ? 'neutral' : b.m; if (!has(`assets/portraits/${f}_${m}.webp`)) bad.push(`missing portrait ${f}_${m}`); }
for (const f of files.filter((x) => x.endsWith('.css'))) for (const [, u] of readFileSync(join(D, f), 'utf8').matchAll(/url\(["']?([^"')]+)["']?\)/g)) { if (u.startsWith('data:') || u.startsWith('#')) continue; if (u.startsWith('/') && base === './') bad.push(`absolute path in CSS: ${u}`); else if (base === './' && !existsSync(join(D, f, '..', u.split('?')[0]))) bad.push(`CSS points to a missing file: ${u}`); }
if (bad.length) { console.error('Build check failed:\n- ' + bad.join('\n- ')); process.exit(1); }
const hash = Object.fromEntries(files.map((f) => [f, createHash('sha256').update(readFileSync(join(D, f))).digest('hex').slice(0, 12)]));
const shell = files.filter((f) => /\.(html|js|css|webmanifest)$/.test(f) || /latin.*\.woff2$/.test(f) || /^(assets\/ui|assets\/backgrounds|icons)\//.test(f));
writeFileSync(join(D, 'sw.js'), readFileSync('scripts/sw.template.js', 'utf8').replace('/*FILES*/{}', JSON.stringify(hash)).replace('/*SHELL*/[]', JSON.stringify(shell)));
writeFileSync(join(D, '.nojekyll'), '');
console.log(`Build OK: ${files.length} files, ${(files.reduce((a, f) => a + statSync(join(D, f)).size, 0) / 1e6).toFixed(1)} MB in total.`);

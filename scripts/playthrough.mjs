// Plays the whole prologue in a real browser with real taps, keys and joystick drags, on several screens and languages.
// usage: node scripts/playthrough.mjs [url] [profile ...]   CHROME=/path/to/chrome
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const url = process.argv[2] ?? 'http://localhost:4173/operation-roma/';
const P = {
  phone: { viewport: { width: 844, height: 390 }, dpr: 2, touch: true, lang: 'es' }, small: { viewport: { width: 360, height: 740 }, dpr: 2, touch: true, lang: 'tr' },
  tablet: { viewport: { width: 1024, height: 768 }, dpr: 1, touch: true, lang: 'en' }, desktop: { viewport: { width: 1280, height: 720 }, dpr: 1, touch: false, lang: 'en' },
};
const pick = process.argv.slice(3).length ? process.argv.slice(3) : Object.keys(P);
mkdirSync('qa', { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
let failed = 0;
for (const name of pick) {
  const c = P[name], errors = [], missing = [];
  const ctx = await browser.newContext({ viewport: c.viewport, deviceScaleFactor: c.dpr, hasTouch: c.touch, isMobile: c.touch, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('response', (r) => { if (r.status() >= 400) missing.push(r.url()); });
  const shot = (n) => page.screenshot({ path: `qa/${name}-${n}.png` });
  const st = () => page.evaluate(() => { const s = window.__roma.game.scene.getScene('Mission'); return s.scene.isActive() && s.agents ? s.inspect() : null; });
  const until = async (f, what, ms = 90000) => { const t = Date.now(); for (;;) { const v = await f(); if (v) return v; if (Date.now() - t > ms) { await shot('stuck'); throw new Error(`${name}: timed out waiting for ${what} ${JSON.stringify(await st().catch(() => null))}`); } await sleep(120); } };
  const seen = (sel) => page.locator(sel).first().isVisible().catch(() => false);
  const press = async (sel) => { const l = page.locator(sel).first(); if (c.touch) await l.tap({ timeout: 8000 }); else await l.click({ timeout: 8000 }); };
  // checks that nothing overflows or overlaps on the current screen
  const layout = async (where) => {
    const r = await page.evaluate(() => {
      const out = [], W = innerWidth, H = innerHeight, vis = (e) => { const b = e.getBoundingClientRect(), s = getComputedStyle(e); return b.width > 0 && b.height > 0 && s.visibility !== 'hidden' && +s.opacity > 0.05 ? b : null; };
      if (document.documentElement.scrollWidth > W + 1) out.push('page scrolls sideways');
      const scr = [...document.querySelectorAll('.screen.in')].pop() ?? document.querySelector('#ui');
      const inScroll = (e) => e.closest('.scroll,.side,.tabs,.pausein,.paper');
      const btn = [...scr.querySelectorAll('button,p.say,h1,h2,.obj')].filter((e) => vis(e) && !e.closest('.out') && (!e.closest('.hud') || e.closest('.hud.in')));
      for (const e of btn) { const b = vis(e); if (!inScroll(e) && (b.left < -1 || b.right > W + 1 || b.top < -1 || b.bottom > H + 1)) out.push(`outside the screen: ${e.className || e.tagName} "${e.textContent.slice(0, 30)}"`); if (e.tagName === 'BUTTON' && (b.width < 40 || b.height < 40)) out.push(`small target ${Math.round(b.width)}x${Math.round(b.height)}: ${e.className}`); if (e.scrollWidth > e.clientWidth + 2 && e.clientWidth && !e.matches('.lockup')) out.push(`text overflows: "${e.textContent.slice(0, 40)}"`); }
      const bs = btn.filter((e) => e.tagName === 'BUTTON' && !inScroll(e));
      for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const a = vis(bs[i]), b = vis(bs[j]); if (bs[i].contains(bs[j]) || bs[j].contains(bs[i])) continue; const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (w > 3 && h > 3) out.push(`buttons overlap: ${bs[i].className} / ${bs[j].className}`); }
      return out;
    });
    for (const m of new Set(r)) { console.log(`  ! ${name} ${where}: ${m}`); failed++; }
  };
  let nLine = 0;
  /** Reads through dialogue, letters and choices until the player has control again (or `stop` holds). */
  const talk = async (stop) => {
    const t = Date.now();
    for (;;) {
      if (await stop()) return;
      if (Date.now() - t > 150000) { await shot('stuck'); throw new Error(`${name}: dialogue never ended`); }
      if (await seen('.letter.in .btn')) { await shot('letter'); await layout('letter'); await press('.letter.in .btn'); }
      else if (await seen('.opt')) { await shot(`choice${nLine}`); await layout('choice'); await press(nLine % 2 ? '.opt >> nth=0' : '.opt >> nth=1'); nLine++; await sleep(250); }
      else if (await seen('.dlg.in .box')) { if (nLine < 60 && nLine % 9 === 3) { await layout('dialogue'); } nLine++; await page.locator('.dlg .box').first().click({ timeout: 1500, position: { x: 60, y: 20 } }).catch(() => undefined); }
      await sleep(110);
    }
  };
  const free = async () => { const s = await st(); return s && !s.busy ? s : null; };
  const control = () => talk(async () => { const s = await st(); return s && !s.busy && !(await seen('.dlg')); });
  const goTo = async (x, y) => { const p = await page.evaluate(([x, y]) => { const s = window.__roma.game.scene.getScene('Mission'); return s.toClient({ x: (y - x) * 64, y: (x + y) * 32 }); }, [x, y]); return p; };
  /** Walks with taps, a screenful at a time, until close enough. */
  const walk = async (x, y, id, near = 0.7) => {
    await until(async () => {
      const s = await st(); if (!s) return false; if (id && s.offer === id) return true; if (s.busy) return true;
      const L = s[s.agent]; if (!id && Math.hypot(L.x - x, L.y - y) < near) return true;
      const p = await goTo(x, y), m = 95, q = { x: Math.max(m, Math.min(c.viewport.width - m - 60, p.x)), y: Math.max(m, Math.min(c.viewport.height - m, p.y)) };
      if (c.touch) await page.touchscreen.tap(q.x, q.y); else await page.mouse.click(q.x, q.y); await sleep(500); return false;
    }, `walking to ${x},${y} ${id ?? ''}`);
  };
  const doAct = async (id) => { await until(async () => { const s = await st(); if (s.busy) return true; if (s.offer !== id) return false; if (c.touch) await page.locator('.act').tap({ timeout: 700 }).catch(() => undefined); else await page.keyboard.press('KeyE'); await sleep(200); return (await st()).busy; }, `action ${id}`, 15000); };
  const at = async (x, y, id) => { await walk(x, y, id); if ((await free())) await doAct(id); await sleep(300); await control(); };
  /** Goes back as often as needed: a tap on a small screen can land on something else first. */
  const ensure = async (ok, x, y, id) => { for (let i = 0; i < 6; i++) { if (ok((await st()).state)) return; await at(x, y, id); } if (ok((await st()).state)) return; throw new Error(`${name}: could not finish ${id}`); };
  try {
    const t0 = Date.now();
    await page.goto(`${url}?inspect`); await until(() => seen('.gate.in .btn'), 'start gate'); await layout('gate'); await shot('00-gate');
    await press(`.gate .lang[lang=${c.lang}]`); await sleep(400); await press('.gate .btn'); await until(() => seen('.menu.in .item'), 'menu'); await sleep(900); await shot('01-menu'); await layout('menu');
    for (const [i, n] of [[1, 'missions'], [2, 'settings'], [3, 'credits']]) { await press(`.menu .item >> nth=${i}`); await sleep(600); await shot(`02-${n}`); await layout(n); await press('.panel .iconbtn'); await sleep(400); }
    await press('.menu .item >> nth=0'); await until(() => seen('.cineskip'), 'intro'); await sleep(3300); await shot('03-intro');
    if (name === 'phone' || name === 'desktop') { await until(async () => (await st()) !== null, 'mission'); await sleep(2500); await shot('04-trevi'); await until(() => seen('.intro-card.G.in'), 'card'); await sleep(1200); await shot('05-card'); await until(() => seen('.intro-card.D.in'), 'card'); await sleep(1200); await shot('06-card'); }
    else { await press('.cineskip'); await until(async () => (await st()) !== null, 'mission'); await sleep(1200); await press('.cineskip'); }
    await until(free, 'control'); await sleep(1500); await shot('07-start'); await layout('hud');
    // direct movement
    const a = (await st()).D;
    if (c.touch) { const cdp = await ctx.newCDPSession(page), x = c.viewport.width * 0.2, y = c.viewport.height * 0.75, ev = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts }); await ev('touchStart', [{ x, y }]); for (let i = 1; i <= 8; i++) { await ev('touchMove', [{ x: x - i * 3, y: y - i * 6 }]); await sleep(30); } await sleep(1200); await shot('08-joystick'); await ev('touchEnd', []); }
    else { await page.keyboard.down('KeyW'); await page.keyboard.down('ShiftLeft'); await sleep(1200); await page.keyboard.up('KeyW'); await page.keyboard.up('ShiftLeft'); }
    const b = (await st()).D; if (Math.hypot(a.x - b.x, a.y - b.y) < 1) throw new Error(`${name}: direct movement failed`);
    // pause, inventory, save
    if (c.touch) await press('.corner .mini >> nth=1'); else await page.keyboard.press('Escape'); await sleep(500); await shot('09-pause'); await layout('pause');
    await press('.pause .item >> nth=2'); await sleep(500); for (const i of [2, 3]) { await press(`.tab >> nth=${i}`); await sleep(250); await layout(`inventory tab ${i}`); } await shot('10-inventory'); await press('.panel:last-of-type .iconbtn'); await sleep(400);
    await press('.pause .item >> nth=1'); await sleep(300); await layout('objectives'); await press('.pause .iconbtn'); await sleep(300); await press('.pause .item >> nth=4'); await press('.pause .item >> nth=0'); await until(free, 'resume');
    await page.evaluate(() => { document.activeElement?.blur(); });
    await walk(14, 11.6).catch((e) => { throw e; }); 
    await until(async () => (await st()).busy, 'meeting'); await until(() => seen('.dlg.in .box'), 'dialogue'); await sleep(1500); await shot('11-dialogue'); await layout('dialogue'); await control();
    if ((await st()).step !== 'search') throw new Error(`${name}: expected search`);
    if (name === 'phone' || name === 'desktop') { await at(15.8, 9.75, 'inscription'); await at(19.6, 8.6, 'coin'); await at(22.7, 6.7, 'aqueduct'); await at(9.5, 9.2, 'reliefs'); await at(7.6, 8.3, 'coins'); }
    await walk(3.9, 8.5, 'waiter'); await sleep(200); await shot('12-waiter-prompt'); await layout('hud prompt'); if (await free()) await doAct('waiter'); await sleep(1800); await shot('13-waiter'); await control();
    await ensure((q) => q.step === 'symbols', 4.0, 4.8, 'ace'); if ((await st()).step !== 'symbols') throw new Error(`${name}: disc not found`);
    // save survives a reload
    const before = (await st()).state; await page.reload(); await until(() => seen('.gate.in .btn'), 'gate again'); await press('.gate .btn'); await until(() => seen('.menu.in .item.first'), 'menu again'); await sleep(500); await press('.menu .item >> nth=0'); await until(free, 'continue'); const after = (await st()).state; if (after.step !== before.step || after.items.length !== before.items.length || after.rel !== before.rel) throw new Error(`${name}: save lost`);
    if (after.agent === 'D') { if (c.touch) await press('.swap'); else await page.keyboard.press('KeyQ'); await sleep(300); }
    await at(11.0, 9.55, 'health'); if ((await st()).state.symbols.length) throw new Error('Gözde should not read symbols'); if (c.touch) await press('.swap'); else await page.keyboard.press('KeyQ'); await sleep(300);
    await walk(11.0, 9.55, 'health'); if (await free()) await doAct('health'); await sleep(1600); await shot('14-statue'); await control(); await ensure((q) => q.symbols.includes('health'), 11.0, 9.55, 'health'); await ensure((q) => q.symbols.includes('oceanus'), 14.2, 9.9, 'oceanus');
    for (let i = 0; i < 5 && (await st()).state.symbols.length < 3 && !(await st()).busy; i++) { await walk(17.4, 9.35, 'abundance'); if (await free()) await doAct('abundance'); await sleep(1500); if ((await st()).state.symbols.length < 3) await talk(async () => (await seen('.puzzle.in')) || ((await free()) && !(await seen('.dlg')))); if (await seen('.puzzle.in')) break; }
    await talk(() => seen('.puzzle.in')); await sleep(700); await shot('15-puzzle'); await layout('puzzle'); await press('.puzzle .btn.slim'); await layout('puzzle hint');
    const want = ['horn', 'shell', 'serpent'];
    for (let i = 0; i < 3; i++) for (let k = 0; k < 9; k++) { const u = await page.evaluate((i) => { const s = window.__roma.state, R = ['trident', 'horn', 'laurel', 'shell', 'column', 'serpent', 'sun', 'eye']; return R[(((-s.rings[i]) % 8) + 8) % 8]; }, i); if (u === want[i]) break; await press(`.ringrow[data-ring="${i}"] .turn >> nth=1`); await sleep(420); }
    await sleep(900); await shot('16-solved'); await talk(async () => { const s = await st(); return s && s.step === 'identify' && !s.busy; });
    await shot('17-identify');
    if (name === 'phone' || name === 'desktop') await at(10.2, 17.4, 'cobbles');
    await ensure((q) => q.observed.includes('whitlock'), 19.6, 11.6, 'whitlock'); await ensure((q) => q.observed.includes('livia'), 13.9, 21.0, 'livia'); for (let i = 0; i < 6 && !(await seen('.suspects')); i++) { await walk(7.3, 17.9, 'reader'); if (await free()) await doAct('reader'); await sleep(1500); await shot('18-reader'); await talk(async () => (await seen('.suspects')) || ((await free()) && !(await seen('.dlg')) && (await st()).state.observed.length < 3)); } await sleep(500); await shot('19-suspects'); await layout('suspects');
    if (name === 'desktop') { await press('.suspects .btn >> nth=0'); await sleep(900); await control(); await page.evaluate(() => { window.__roma.game.scene.getScene('Mission').openSuspects(); }); await sleep(500); }
    await press('.suspects .btn >> nth=2'); await talk(async () => { const s = await st(); return s && s.step === 'lift' && !s.busy; }); await sleep(600); await shot('20-lift'); await layout('hud lift');
    // tail him: stay behind, hold still when he looks round, close in when he stops
    let sneak = false, tries = 0; const setSneak = async (v) => { if (v !== sneak) { sneak = v; if (c.touch) await press('.round[aria-pressed]'); else await page.keyboard[v ? 'down' : 'up']('ShiftLeft'); } };
    await until(async () => {
      const s = await st(); if (!s) return false; if (s.step !== 'lift') return true; if (s.busy) { if (await seen('.dlg.in .box')) await page.locator('.dlg .box').first().click({ timeout: 800, position: { x: 60, y: 20 } }).catch(() => undefined); sneak = false; return false; }
      if (s.offer === 'take') { if (c.touch) await press('.act').catch(() => undefined); else await page.keyboard.press('KeyE'); return false; }
      const w = s.watcher, h = Math.hypot(w.h.x, w.h.y) || 1, bx = w.pos.x - (w.h.x / h) * 0.95, by = w.pos.y - (w.h.y / h) * 0.95, d = Math.hypot(s.G.x - w.pos.x, s.G.y - w.pos.y);
      if (d < 4 && s.watcher.mode === 'patrol' && !w.moving && s.state.distractUsed === undefined && tries++ % 14 === 0) { if (c.touch) await press('.round[data-n]').catch(() => undefined); else await page.keyboard.press('KeyF'); }
      await setSneak(d < 2.9); const p = await goTo(bx, by), m = 20; if (p.x < m || p.y < m || p.x > c.viewport.width - m || p.y > c.viewport.height - m) { await sleep(200); return false; }
      await page.evaluate(([x, y]) => window.__roma.input.onTap(x, y), [p.x, p.y]); await sleep(160); return false;
    }, 'taking the key', 240000);
    if (!c.touch) await page.keyboard.up('ShiftLeft');
    await talk(async () => { const s = await st(); return s && s.step === 'escape' && !s.busy; }); await sleep(500); await shot('21-escape'); await layout('hud escape');
    // the way out: use the photographer, then run for the arch
    await page.evaluate(() => { window.__roma.input.runToggle = true; });
    await until(async () => { const s = await st(); if (!s || s.flash || s.busy) return true; if (s.offer === 'whitlock') { if (c.touch) await page.locator('.act').tap({ timeout: 700 }).catch(() => undefined); else await page.keyboard.press('KeyE'); return false; } await page.evaluate(() => { const q = window.__roma.game.scene.getScene('Mission'); if (!q.lead.travelling) q.travel({ x: 19.7, y: 11.5 }); }); return false; }, 'the photographer'); await sleep(1300); await shot('22-flash');
    await until(async () => { const s = await st(); if (!s) return true; if (s.busy) { if (await seen('.dlg.in .box')) await page.locator('.dlg .box').first().click({ timeout: 800, position: { x: 60, y: 20 } }).catch(() => undefined); return false; } await page.evaluate(() => { window.__roma.input.runToggle = true; const q = window.__roma.game.scene.getScene('Mission'); if (!q.lead.travelling) q.travel({ x: -1.2, y: 16 }); }); return false; }, 'escaping', 150000);
    await until(() => seen('.dlg.in .box'), 'car'); await sleep(1200); await shot('23-car'); await layout('car');
    await talk(async () => await page.evaluate(() => !!window.__roma.game.scene.getScene('Epilogue').sky)); await until(() => seen('.dlg.in .box'), 'terrace'); await sleep(1800); await shot('24-terrace');
    await talk(() => seen('.complete.in')); await sleep(900); await shot('25-complete'); await layout('complete'); await page.locator('.complete .btn.gold').scrollIntoViewIfNeeded(); await press('.complete .btn.gold'); await until(() => seen('.menu.in .item'), 'menu at the end');
    if (errors.length || missing.length) throw new Error(`${name}: ${[...errors, ...missing].join(' | ')}`);
    console.log(`PASS ${name} (${c.viewport.width}x${c.viewport.height}, ${c.lang}) in ${Math.round((Date.now() - t0) / 1000)} s`);
  } catch (e) { failed++; console.log(`FAIL ${e.message}\n  errors: ${errors.join(' | ')} ${missing.join(' ')}`); }
  await ctx.close();
}
await browser.close();
process.exit(failed ? 1 : 0);

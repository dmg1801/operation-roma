import type { Choice, MissionDef, MissionResult, Profile } from '../types';
import { R } from '../GameRegistry';
import { ACHIEVEMENTS } from '../systems/AchievementManager';
import { InventoryManager } from '../systems/InventoryManager';
import { bondLevel, type MissionManager } from '../systems/MissionManager';
import { LANGS } from '../systems/LocalizationManager';
import { faceUrl } from './DialogueBox';
import { clock, h, ICON } from './dom';
import { Screen } from './UIManager';

const CHAPTERS = 10;
const head = (title: string, back: () => void): HTMLElement => h('header.top', null, h('button.iconbtn', { type: 'button', onclick: back, 'aria-label': R.t('ui.back'), 'data-quiet': '1', html: ICON.back }), h('h2', null, title));
const langRow = (): HTMLElement => h('div.langs', { role: 'group', 'aria-label': R.t('ui.language') }, LANGS.map((l) => h('button.lang', { type: 'button', lang: l.id, 'aria-pressed': String(R.settings.lang === l.id), onclick: () => { R.settings.lang = l.id; R.storeSettings(); void R.loc.set(l.id); } }, l.label)));
export const lockup = (): HTMLElement => h('h1.lockup', { 'aria-label': 'Operation Roma' }, h('span', { 'aria-hidden': 'true' }, 'OPERATION'), h('b', { 'aria-hidden': 'true' }, 'ROMA'));

export class StartGate extends Screen {
  constructor(private readonly go: () => void) { super('gate'); this.onBack = () => undefined; }
  protected render(): void {
    const start = (): void => { R.audio.unlock(); this.close(); this.go(); };
    this.el.append(h('div.gatein', null, lockup(), h('p.sub', null, R.t('ui.subtitle')), h('button.btn.gold.big', { type: 'button', autofocus: true, onclick: start }, R.t('ui.tapStart')), langRow()));
  }
}

export interface MenuActions { play(fresh: boolean): void; hasSave: boolean }
export class MainMenu extends Screen {
  constructor(private readonly a: MenuActions) { super('menu', false); }
  private async fresh(): Promise<void> { if (this.a.hasSave && !(await R.ui.confirm('ui.overwrite', 'ui.overwriteYes'))) return; this.a.play(true); }
  protected render(): void {
    const item = (k: string, f: () => void, cls = ''): HTMLElement => h('li', null, h('button', { type: 'button', class: `item ${cls}`, onclick: f }, R.t(`ui.${k}`)));
    this.el.append(
      h('div.title', null, lockup(), h('p.sub', null, R.t('ui.subtitle')), h('p.line', null, R.t('ui.tagline'))),
      h('nav.items', null, h('ul', null,
        this.a.hasSave && item('continue', () => this.a.play(false), 'first'), item('newGame', () => void this.fresh(), this.a.hasSave ? '' : 'first'),
        item('missions', () => new MissionsScreen(this.a).open()), item('settings', () => new SettingsScreen().open()), item('credits', () => new CreditsScreen().open())), langRow()),
    );
  }
}

export class MissionsScreen extends Screen {
  constructor(private readonly a: MenuActions) { super('panel'); }
  protected render(): void {
    const p: Profile = R.save.profile(), done = p.completed.ch01;
    const first = h('li.chap.live', null, h('div.shot', { style: 'background-image:url(assets/ui/ch01.webp)' }),
      h('div', null, h('h3', null, R.t('ch.1.t')), h('p.place', null, R.t('ch.1.p')), h('p', null, R.t('m01.desc')),
        done && h('p.done', null, h('i', { html: ICON.check }), `${R.t('ui.completed')} · ${R.t(`end.r${done.rank}`)} · ${clock(done.time)}`),
        h('div.row', null, this.a.hasSave && h('button.btn.gold', { type: 'button', onclick: () => { this.close(); this.a.play(false); } }, R.t('ui.continue')),
          h('button.btn', { type: 'button', class: this.a.hasSave ? 'btn' : 'btn gold', onclick: async () => { if (this.a.hasSave && !(await R.ui.confirm('ui.overwrite', 'ui.overwriteYes'))) return; this.close(); this.a.play(true); } }, R.t(done || this.a.hasSave ? 'ui.replay' : 'ui.play')))));
    const rest = Array.from({ length: CHAPTERS - 1 }, (_, i) => i + 2).map((n) => h('li.chap.shut', null, h('span.num', null, String(n)), h('div', null, h('h3', null, R.t(`ch.${n}.t`)), h('p.place', null, R.t(`ch.${n}.p`))), h('span.lock', { html: ICON.lock })));
    this.el.append(head(R.t('ui.missions'), () => this.back()), h('div.scroll', null, h('ol.chaps', null, first, h('li.note', null, R.t('ui.locked')), rest)));
  }
}

export class SettingsScreen extends Screen {
  constructor() { super('panel'); }
  protected render(): void {
    const s = R.settings;
    const slider = (k: 'master' | 'music' | 'sfx'): HTMLElement => {
      const out = h('output', null, `${Math.round(s[k] * 100)}`);
      const inp = h('input', { type: 'range', min: '0', max: '100', step: '5', id: `s-${k}`, oninput: (e: Event) => { s[k] = Number((e.target as HTMLInputElement).value) / 100; out.textContent = `${Math.round(s[k] * 100)}`; (e.target as HTMLElement).style.setProperty('--v', `${s[k] * 100}%`); R.storeSettings(); }, onchange: () => R.audio.play('coin', 0.6) });
      inp.value = String(s[k] * 100); inp.style.setProperty('--v', `${s[k] * 100}%`);
      return h('div.field', null, h('label', { for: `s-${k}` }, R.t(`ui.${k}`)), inp, out);
    };
    const toggle = (k: 'mute' | 'reduceMotion'): HTMLElement => h('div.field', null, h('span', { id: `l-${k}` }, R.t(`ui.${k}`)), h('button.switch', { type: 'button', role: 'switch', 'aria-checked': String(s[k]), 'aria-labelledby': `l-${k}`, onclick: () => { s[k] = !s[k]; R.storeSettings(); this.refresh(); } }, h('i')));
    const full = document.documentElement.requestFullscreen !== undefined;
    this.el.append(head(R.t('ui.settings'), () => this.back()), h('div.scroll', null, h('div.form', null,
      h('div.field.col', null, h('span', null, R.t('ui.language')), langRow()), slider('master'), slider('music'), slider('sfx'), toggle('mute'),
      h('div.field.col', null, h('span', null, R.t('ui.textSpeed')), h('div.langs', { role: 'group' }, (['slow', 'normal', 'instant'] as const).map((v) => h('button.lang', { type: 'button', 'aria-pressed': String(s.textSpeed === v), onclick: () => { s.textSpeed = v; R.storeSettings(); this.refresh(); } }, R.t(`ui.${v}`))))),
      toggle('reduceMotion'),
      full ? h('div.field', null, h('span', { id: 'l-fs' }, R.t('ui.fullscreen')), h('button.switch', { type: 'button', role: 'switch', 'aria-checked': String(!!document.fullscreenElement), 'aria-labelledby': 'l-fs', onclick: async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); } catch { R.ui.toast(R.t('ui.fsUnavailable')); } setTimeout(() => this.el.isConnected && this.refresh(), 150); } }, h('i')))
        : !matchMedia('(display-mode: standalone)').matches && h('p.help', null, R.t('ui.fsUnavailable')))));
  }
}

export class CreditsScreen extends Screen {
  constructor() { super('panel'); }
  protected render(): void {
    const b = (k: string): HTMLElement => h('section', null, h('h3', null, R.t(`cred.${k}`)), h('p', null, R.t(`cred.${k}B`)));
    this.el.append(head(R.t('ui.credits'), () => this.back()), h('div.scroll', null, h('div.credits', null, h('p.dedic', null, R.t('cred.for')), b('story'), b('art'), b('music'), b('tech'), h('p.help', null, R.t('cred.note')))));
  }
}

const objectives = (m: MissionManager): HTMLElement => h('div.objs', null, h('h3', null, R.t('m01.title')), h('p', null, R.t('m01.desc')), h('h4', null, R.t('ui.main')), h('p.mainobj', null, m.objective()),
  h('h4', null, R.t('ui.secondary')), h('ul', null, m.def.secondary.map((id) => { const v = m.secondary(id); return h('li', { class: v === true ? 'ok' : v === null ? 'no' : '' }, h('i', { html: v === true ? ICON.check : v === null ? ICON.cross : ICON.ring }), m.secondaryText(id)); })));

export class PauseScreen extends Screen {
  constructor(private readonly m: MissionManager, private readonly quit: () => void, private readonly tab: 'objectives' | null = null) { super('panel pause'); }
  private view: 'menu' | 'objectives' = this.tab ?? 'menu';
  protected render(): void {
    if (this.view === 'objectives') { this.el.append(head(R.t('ui.objectives'), () => { R.audio.play('back'); if (this.tab) this.close0(); else { this.view = 'menu'; this.refresh(); } }), h('div.scroll', null, objectives(this.m))); return; }
    const it = (k: string, f: () => void): HTMLElement => h('li', null, h('button.item', { type: 'button', onclick: f }, R.t(`ui.${k}`)));
    this.el.append(h('div.pausein', null, h('h2', null, R.t('ui.paused')), h('p.mainobj', null, this.m.objective()), h('nav.items', null, h('ul', null,
      it('resume', () => this.close0()), it('objectives', () => { this.view = 'objectives'; this.refresh(); }), it('inventory', () => new InventoryScreen(this.m).open()), it('settings', () => new SettingsScreen().open()),
      it('saveGame', () => R.ui.toast(R.t(this.m.store() ? 'ui.saved' : 'ui.saveFail'), 'gold')), it('toMenu', () => { this.m.store(); this.close(); this.quit(); })))));
  }
  private close0(): void { if (this.onBack) this.onBack(); else this.close(); }
}

type Tab = 'items' | 'notes' | 'dossiers' | 'achievements';
export class InventoryScreen extends Screen {
  private tab: Tab;
  constructor(private readonly m: MissionManager, tab: Tab = 'items') { super('panel'); this.tab = tab; }
  protected render(): void {
    const tabs = h('div.tabs', { role: 'tablist' }, (['items', 'notes', 'dossiers', 'achievements'] as Tab[]).map((t) => h('button.tab', { type: 'button', role: 'tab', 'aria-selected': String(t === this.tab), onclick: () => { this.tab = t; this.refresh(); } }, R.t(`ui.${t}`))));
    const card = (img: string, t: string, b: string, cls = ''): HTMLElement => h('li', { class: `card ${cls}` }, h('div.pic', { html: img }), h('div', null, h('h3', null, t), h('p', null, b)));
    const st = this.m.state;
    let list: HTMLElement[] = [];
    if (this.tab === 'items') list = new InventoryManager(st).list().map((i) => card(itemArt(i.icon), R.t(`item.${i.id}.t`), R.t(`item.${i.id}.b`), i.id === 'letter' ? 'hand' : ''));
    if (this.tab === 'notes') list = this.m.def.notes.filter((n) => st.notes.includes(n)).map((n) => card(itemArt('note'), R.t(`note.${n}.t`), R.t(`note.${n}.b`)));
    if (this.tab === 'dossiers') list = (['D', 'G'] as const).map((a) => card(`<img src="${faceUrl(a, 'neutral')}" alt="">`, R.t(`chr.${a}.name`), R.t(`chr.${a}.bio`), 'face'));
    if (this.tab === 'achievements') list = ACHIEVEMENTS.map((a) => card(R.ach.has(a) ? ICON.check : ICON.lock, R.t(`ach.${a}.t`), R.t(`ach.${a}.b`), R.ach.has(a) ? 'got' : 'todo'));
    this.el.append(head(R.t('ui.inventory'), () => this.back()), tabs, h('div.scroll', null, list.length ? h('ul.cards', null, list) : h('p.help', null, R.t('ui.empty'))));
  }
}
export function itemArt(k: string): string {
  const s = (b: string): string => `<svg viewBox="0 0 64 64" aria-hidden="true">${b}</svg>`;
  const paper = '<path d="M14 8h30l8 8v40H14z" fill="#e9dcc0"/><path d="M44 8l8 8h-8z" fill="#c2b08a"/><path d="M20 24h24M20 31h26M20 38h22M20 45h15" stroke="#5b4630" stroke-width="2" stroke-linecap="round"/>';
  return ({
    disc: s('<circle cx="32" cy="32" r="25" fill="#7a5a2c"/><circle cx="32" cy="32" r="25" fill="none" stroke="#d9ad5e" stroke-width="2.500"/><circle cx="32" cy="32" r="17" fill="#92703a" stroke="#d9ad5e" stroke-width="1.500"/><circle cx="32" cy="32" r="9" fill="#5e4420" stroke="#d9ad5e" stroke-width="1.500"/><path d="M32 7v7M32 50v7M7 32h7M50 32h7M14 14l5 5M45 45l5 5M50 14l-5 5M19 45l-5 5" stroke="#ecc981" stroke-width="2"/><path d="M32 2l4 6h-8z" fill="#ffe3a4"/>'),
    note: s(paper), letter: s('<g transform="rotate(-8 32 32)"><path d="M12 14h40v36H12z" fill="#f2e8d0"/><path d="M12 26h40M12 38h40" stroke="#d3c39c"/><path d="M17 20h29M17 32h31M17 44h18" stroke="#3c2f24" stroke-width="1.800" stroke-linecap="round" stroke-dasharray="5 2 8 2"/></g>'),
    key: s('<circle cx="19" cy="32" r="12" fill="none" stroke="#a9aeb8" stroke-width="5"/><path d="M12 34c4 3 10 3 14 0l-2 4H14zM19 26v8" fill="#a9aeb8" stroke="#a9aeb8" stroke-width="1.500"/><path d="M31 32h26M47 32v9M55 32v7M39 32v6" stroke="#a9aeb8" stroke-width="5" stroke-linecap="round"/>'),
    phone: s('<rect x="18" y="6" width="28" height="52" rx="5" fill="#15171f" stroke="#59607a" stroke-width="2"/><rect x="21" y="12" width="22" height="38" fill="#122b45"/><rect x="24" y="18" width="16" height="9" rx="2" fill="#7fc4e8"/><path d="M27 22.500h10" stroke="#0d2236" stroke-width="2"/>'),
  } as Record<string, string>)[k];
}

export class LetterScreen extends Screen {
  constructor(private readonly done: () => void) { super('over letter'); this.onBack = () => this.finish(); }
  private finish(): void { this.close(); this.done(); }
  protected render(): void { this.el.append(h('article.paper', null, h('p', null, R.t('item.letter.b')), h('button.btn.gold', { type: 'button', onclick: () => this.finish() }, R.t('ui.next')))); }
}

export class SuspectScreen extends Screen {
  constructor(private readonly def: MissionDef, private readonly pick: (id: string) => void) { super('panel'); }
  protected render(): void {
    this.el.append(head(R.t('ded.title'), () => this.back()), h('div.scroll', null, h('p.lead', null, R.t('ded.help')), h('ul.suspects', null, Object.entries(this.def.suspects).map(([id, s]) => h('li', null, h('img', { src: faceUrl(s, 'neutral'), alt: '' }), h('div', null, h('h3', null, R.t(`spk.${s}`)), h('dl', null, h('dt', null, R.t('ded.shoes')), h('dd', null, R.t(`ded.${s}.shoes`)), h('dt', null, R.t('ded.hand')), h('dd', null, R.t(`ded.${s}.hand`)))), h('button.btn.gold', { type: 'button', onclick: () => { this.close(); this.pick(id); } }, R.t('ded.pick')))))));
  }
}

export class CompleteScreen extends Screen {
  constructor(private readonly m: MissionManager, private readonly r: MissionResult, private readonly go: (where: 'menu' | 'replay') => void) { super('panel complete'); this.onBack = () => { this.close(); this.go('menu'); }; }
  protected render(): void {
    const r = this.r, b = bondLevel(r.rel);
    this.el.append(h('div.scroll', null, h('div.endgrid', null,
      h('div', null, h('h2', null, R.t('end.title')), h('p.chapname', null, R.t('m01.title')), h('p.rank', null, R.t(`end.r${r.rank}`)),
        h('dl.stats', null, h('dt', null, R.t('end.time')), h('dd', null, clock(r.time)), h('dt', null, R.t('end.bond')), h('dd', null, R.t(`end.b${b}`)), h('dt', null, R.t('end.reward')), h('dd', null, R.t('end.rewardT'))),
        h('div.bond', { 'aria-hidden': 'true' }, h('img', { src: faceUrl('D', b > 1 ? 'soft' : 'neutral'), alt: '' }), h('img', { src: faceUrl('G', b > 1 ? 'soft' : 'smirk'), alt: '', style: `margin-left:${[34, 18, 2, -22][b]}px` }))),
      h('div', null, h('ul.objs', null, this.m.def.secondary.map((id) => { const ok = r.secondary.includes(id); return h('li', { class: ok ? 'ok' : 'no' }, h('i', { html: ok ? ICON.check : ICON.cross }), R.t(`m01.s.${id}`, { n: this.m.state.notes.length })); })),
        h('div.nextup', null, h('h3', null, R.t('end.nextT')), h('p', null, R.t('end.nextB')), h('p.tbc', null, R.t('end.tbc'))),
        h('div.row', null, h('button.btn', { type: 'button', onclick: () => { this.close(); this.go('replay'); } }, R.t('ui.replay')), h('button.btn.gold', { type: 'button', autofocus: true, onclick: () => { this.close(); this.go('menu'); } }, R.t('ui.toMenu')))))));
  }
}
export type { Choice };

/** Character introduction: name, speciality and portrait slide in over the paused scene. */
export function agentCard(a: 'D' | 'G', ms: number): Promise<void> {
  const e = h('div', { class: `intro-card ${a}` }, h('img', { src: faceUrl(a, a === 'D' ? 'smile' : 'smirk'), alt: '' }), h('div', null, h('strong', null, R.t(`chr.${a}.name`)), h('p', null, R.t(`chr.${a}.role`))));
  return new Promise((done) => {
    let over = false;
    const end = (): void => { if (over) return; over = true; e.classList.remove('in'); setTimeout(() => e.remove(), 500); done(); };
    e.addEventListener('click', end); R.ui.layer.append(e); requestAnimationFrame(() => e.classList.add('in')); R.audio.play('whoosh', 0.5); setTimeout(end, ms);
  });
}
/** A line of film text: a place, a date or a thought. */
export function caption(text: string, cls: 'place' | 'thought'): { gone(): void } {
  const e = h('p', { class: `caption ${cls}` }, text); R.ui.layer.append(e); requestAnimationFrame(() => e.classList.add('in'));
  return { gone: () => { e.classList.remove('in'); setTimeout(() => e.remove(), 900); } };
}

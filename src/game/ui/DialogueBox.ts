import type { Choice, Line, SpeakerId } from '../types';
import { R } from '../GameRegistry';
import { h, ICON } from './dom';

const FACE: Record<SpeakerId, string> = { D: 'diego', G: 'gozde', C: 'conti', N: 'nando', W: 'whitlock', L: 'livia', R: 'reader' };
const HAS: Record<string, string[]> = { conti: ['neutral', 'serious'], whitlock: ['neutral', 'laugh'], livia: ['neutral', 'smile'], nando: ['neutral', 'laugh'], reader: ['neutral', 'serious'] };
const BLIP: Record<SpeakerId, [string, number]> = { D: ['blipD', 1], G: ['blipG', 1], C: ['blipG', 0.82], N: ['blipO', 0.85], W: ['blipO', 1.1], L: ['blipG', 0.92], R: ['blipO', 0.62] };
export const faceUrl = (s: SpeakerId, mood: string): string => { const f = FACE[s]; const m = HAS[f] && !HAS[f].includes(mood) ? 'neutral' : mood; return `assets/portraits/${f}_${m}.webp`; };

/** Portraits, typewriter text and choices. Diego stands on the left; whoever he is with stands on the right. */
export class DialogueBox {
  private readonly el: HTMLElement;
  private readonly left = h('img.port.l', { alt: '', draggable: 'false' });
  private readonly right = h('img.port.r', { alt: '', draggable: 'false' });
  private readonly name = h('strong.who');
  private readonly text = h('p.say');
  private readonly sr = h('p.sr', { 'aria-live': 'polite' });
  private readonly opts = h('div.opts');
  private readonly more = h('i.more');
  private readonly skipBtn: HTMLButtonElement;
  private who: [SpeakerId | null, SpeakerId | null] = [null, null];
  private line: Line | null = null;
  private choices: Choice[] | null = null;
  private timer = 0;
  private shown = 0;
  private full = '';
  private next: (() => void) | null = null;
  private pick: ((i: number) => void) | null = null;
  private lastTap = 0;
  onSkip?: () => void;
  onSpeaker?: (s: SpeakerId | null) => void;
  private readonly offLang: () => void;
  private readonly keys = (e: KeyboardEvent): void => {
    if (R.ui.blocked) return;
    if (this.pick && /^Digit[1-4]$/.test(e.code)) { const i = Number(e.code[5]) - 1; if (this.choices && i < this.choices.length) this.pick(i); }
    else if (!this.pick && ['Space', 'Enter', 'KeyE'].includes(e.code)) { if (document.activeElement === this.skipBtn && e.code !== 'KeyE') return; e.preventDefault(); if (!e.repeat) this.tap(); }
  };

  constructor(scene: { left: SpeakerId | null; right: SpeakerId | null }) {
    this.skipBtn = h('button.skip', { type: 'button', onclick: (e: Event) => { e.stopPropagation(); this.onSkip?.(); } });
    const box = h('div.box', null, this.name, this.text, this.opts, this.more);
    this.el = h('div.dlg', { onclick: () => this.tap() }, this.left, this.right, box, this.sr);
    this.el.append(this.skipBtn);
    this.setSides(scene.left, scene.right);
    R.ui.layer.append(this.el);
    requestAnimationFrame(() => this.el.classList.add('in'));
    window.addEventListener('keydown', this.keys);
    this.offLang = R.loc.onChange(() => this.relabel());
    this.relabel();
  }
  setSides(l: SpeakerId | null, r: SpeakerId | null): void {
    this.who = [l, r];
    ([[this.left, l], [this.right, r]] as const).forEach(([img, s]) => { img.hidden = !s; if (s) img.src = faceUrl(s, 'neutral'); img.classList.toggle('call', s === 'C'); });
  }
  private relabel(): void {
    this.skipBtn.textContent = R.t('ui.skip');
    if (this.line) { this.name.textContent = R.t(`spk.${this.line.s}`); this.full = R.t(this.line.k); this.shown = this.full.length; this.paint(); }
    if (this.choices) this.drawChoices();
  }
  private paint(): void {
    // the hidden remainder keeps line breaks stable while the text types itself
    this.text.replaceChildren(this.full.slice(0, this.shown), h('span.ghost', { 'aria-hidden': 'true' }, this.full.slice(this.shown)));
    this.more.classList.toggle('on', this.shown >= this.full.length && !this.choices);
  }
  say(l: Line): Promise<void> {
    this.line = l; this.choices = null; this.pick = null; this.opts.replaceChildren();
    if (!this.who.includes(l.s)) this.setSides(l.s === 'D' ? l.s : this.who[0], l.s === 'D' ? this.who[1] : l.s);
    const onLeft = this.who[0] === l.s, img = onLeft ? this.left : this.right;
    img.src = faceUrl(l.s, l.m); img.hidden = false;
    this.left.classList.toggle('dim', !onLeft); this.right.classList.toggle('dim', onLeft);
    this.el.dataset.who = l.s; this.el.classList.toggle('rtl', !onLeft);
    this.name.textContent = R.t(`spk.${l.s}`);
    this.full = R.t(l.k); this.sr.textContent = `${this.name.textContent}: ${this.full}`;
    this.shown = 0; this.onSpeaker?.(l.s);
    clearInterval(this.timer);
    const sp = R.settings.textSpeed;
    if (sp === 'instant') { this.shown = this.full.length; this.paint(); }
    else {
      const [blip, rate] = BLIP[l.s];
      let n = 0;
      this.paint();
      this.timer = window.setInterval(() => {
        this.shown++; this.paint();
        if (++n % 3 === 0 && /\S/.test(this.full[this.shown - 1] ?? '')) R.audio.play(blip, 0.32, rate * (0.96 + Math.random() * 0.08));
        if (this.shown >= this.full.length) { clearInterval(this.timer); this.onSpeaker?.(null); }
      }, sp === 'slow' ? 46 : 25);
    }
    return new Promise((r) => { this.next = r; });
  }
  private tap(): void {
    if (!this.line || this.pick) return;
    const now = performance.now();
    if (now - this.lastTap < 90) return;
    this.lastTap = now;
    if (this.shown < this.full.length) { clearInterval(this.timer); this.shown = this.full.length; this.paint(); this.onSpeaker?.(null); return; }
    const n = this.next; this.next = null; n?.();
  }
  /** Used by Skip: finishes the current line at once. */
  flush(): void { clearInterval(this.timer); this.onSpeaker?.(null); const n = this.next; this.next = null; n?.(); }
  choose(c: Choice[]): Promise<number> {
    this.choices = c; this.more.classList.remove('on'); this.skipBtn.hidden = true;
    this.line = null; this.name.textContent = R.t('spk.D'); this.text.replaceChildren(); this.el.dataset.who = 'D';
    this.left.classList.remove('dim'); this.right.classList.add('dim'); this.el.classList.remove('rtl');
    return new Promise((r) => {
      this.pick = (i) => { this.pick = null; this.choices = null; this.skipBtn.hidden = false; this.opts.replaceChildren(); R.audio.play('select'); r(i); };
      this.drawChoices();
      if (!R.input.usesTouch) this.opts.querySelector('button')?.focus({ preventScroll: true });
    });
  }
  private drawChoices(): void {
    this.name.textContent = R.t('spk.D');
    this.opts.replaceChildren(...this.choices!.map((c, i) => h('button.opt', { type: 'button', 'data-quiet': '1', onclick: (e: Event) => { e.stopPropagation(); this.pick?.(i); } }, h('kbd', null, String(i + 1)), h('span', null, R.t(c.k)), h('i', { html: ICON.back }))));
  }
  destroy(): void {
    clearInterval(this.timer); window.removeEventListener('keydown', this.keys); this.offLang();
    this.el.classList.remove('in'); setTimeout(() => this.el.remove(), 280);
  }
}

import type { AgentId, Vec } from '../types';
import { R } from '../GameRegistry';
import { h, ICON } from './dom';
import { faceUrl } from './DialogueBox';

export interface HudState { objective: string; agent: AgentId; canSwitch: boolean; sneak: boolean; distract: number | null; suspicion: number | null; prompt: { label: string; icon: string } | null }

/** The in-game interface: who you are, what to do, and only the buttons that work right now. */
export class HUD {
  private readonly el: HTMLElement;
  private readonly face = h('img', { alt: '', draggable: 'false' });
  private readonly other = h('img', { alt: '', draggable: 'false' });
  private readonly obj = h('p.obj');
  private readonly act: HTMLButtonElement; private readonly sw: HTMLButtonElement; private readonly run: HTMLButtonElement; private readonly dis: HTMLButtonElement;
  private readonly bag: HTMLButtonElement; private readonly pause: HTMLButtonElement;
  private readonly tag: HTMLElement;
  private readonly meter: HTMLElement; private readonly fill = h('i');
  private tip: HTMLElement | null = null;
  private last = '';
  on: Partial<Record<'act' | 'switch' | 'run' | 'distract' | 'bag' | 'pause' | 'objective', () => void>> = {};
  state: HudState = { objective: '', agent: 'D', canSwitch: false, sneak: false, distract: null, suspicion: null, prompt: null };
  private readonly off: () => void;

  constructor() {
    const b = (cls: string, k: keyof HUD['on'], html = ''): HTMLButtonElement => h(`button.${cls}` as 'button', { type: 'button', html, tabindex: '-1', onclick: () => this.on[k]?.() });
    this.act = b('act', 'act'); this.sw = b('swap', 'switch'); this.run = b('round', 'run', ICON.run); this.dis = b('round', 'distract', ICON.distract);
    this.bag = b('mini', 'bag', ICON.bag); this.pause = b('mini', 'pause', ICON.pause);
    this.sw.append(this.other);
    this.meter = h('div.meter', { hidden: true }, h('span'), h('div', null, this.fill));
    this.tag = h('div.tag', { hidden: true });
    this.el = h('div.hud', null, h('button.mission', { type: 'button', tabindex: '-1', onclick: () => this.on.objective?.() }, this.face, this.obj), h('div.corner', null, this.bag, this.pause), this.meter, h('div.pad', null, this.dis, this.sw, this.run, this.act), this.tag);
    R.ui.layer.append(this.el);
    this.off = R.loc.onChange(() => { this.last = ''; this.draw(); });
  }
  show(v: boolean): void { this.el.classList.toggle('in', v); }
  set(p: Partial<HudState>): void { Object.assign(this.state, p); this.draw(); }
  private draw(): void {
    const s = this.state, key = JSON.stringify([s.objective, s.agent, s.canSwitch, s.sneak, s.distract, s.prompt, R.input.runToggle, R.input.usesTouch]);
    if (s.suspicion !== null) { this.meter.hidden = false; this.fill.style.transform = `scaleX(${s.suspicion.toFixed(3)})`; this.meter.classList.toggle('hot', s.suspicion > 0.55); } else this.meter.hidden = true;
    if (key === this.last) return;
    this.last = key;
    const other: AgentId = s.agent === 'D' ? 'G' : 'D';
    this.face.src = faceUrl(s.agent, 'neutral'); this.other.src = faceUrl(other, 'neutral');
    if (this.obj.textContent !== s.objective) { this.obj.textContent = s.objective; this.obj.animate?.([{ opacity: 0 }, { opacity: 1 }], 500); }
    const lab = (e: HTMLElement, t: string): void => { e.setAttribute('aria-label', t); e.title = t; };
    this.sw.hidden = !s.canSwitch; lab(this.sw, R.t('ui.switchTo', { name: R.t(`spk.${other}`) }));
    this.run.innerHTML = s.sneak ? ICON.sneak : ICON.run; lab(this.run, R.t(s.sneak ? 'ui.sneak' : 'ui.run')); this.run.classList.toggle('on', R.input.runToggle); this.run.setAttribute('aria-pressed', String(R.input.runToggle));
    this.dis.hidden = s.distract === null; this.dis.disabled = !s.distract; this.dis.dataset.n = String(s.distract ?? ''); lab(this.dis, R.t('ui.distract'));
    lab(this.bag, R.t('ui.inventory')); lab(this.pause, R.t('ui.pause'));
    this.meter.firstElementChild!.textContent = R.t('hud.suspicion');
    this.act.hidden = !s.prompt;
    if (s.prompt) { this.act.innerHTML = ICON[s.prompt.icon] ?? ICON.hand; this.act.append(h('span', null, s.prompt.label)); this.tag.replaceChildren(h('kbd', null, 'E'), s.prompt.label); }
    this.tag.hidden = !s.prompt;
  }
  /** Places the desktop prompt next to its object. */
  moveTag(p: Vec | null): void { if (p) this.tag.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) translate(-50%, -100%)`; }
  hint(text: string | null, ms = 7000): void {
    this.tip?.remove(); this.tip = null;
    if (!text) return;
    const t = (this.tip = h('div.tip', { role: 'status' }, text)); this.el.append(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, ms);
  }
  destroy(): void { this.off(); this.el.remove(); }
}

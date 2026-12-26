import { R } from '../GameRegistry';
import { h } from './dom';

/** A full-screen panel or overlay. render() runs again whenever the language changes. */
export abstract class Screen {
  readonly el: HTMLElement;
  /** Back button, Escape and the like. Return false to refuse. */
  onBack?: () => void;
  private off?: () => void;
  private last: Element | null = null;
  constructor(cls: string, readonly modal = true) { this.el = h('section', { class: `screen ${cls}` }); if (modal) { this.el.setAttribute('role', 'dialog'); this.el.setAttribute('aria-modal', 'true'); } }
  protected abstract render(): void;
  refresh(): void { this.el.replaceChildren(); this.render(); }
  open(): this {
    this.last = document.activeElement;
    this.refresh();
    this.off = R.loc.onChange(() => this.refresh());
    R.ui.mount(this);
    requestAnimationFrame(() => this.el.classList.add('in'));
    if (this.modal && !R.input.usesTouch) (this.el.querySelector<HTMLElement>('[autofocus]') ?? this.el.querySelector<HTMLElement>('button:not([disabled])'))?.focus({ preventScroll: true });
    return this;
  }
  close(): void {
    this.off?.(); R.ui.unmount(this);
    this.el.classList.remove('in'); this.el.classList.add('out');
    setTimeout(() => this.el.remove(), 260);
    if (this.last instanceof HTMLElement && this.last.isConnected && this.modal) this.last.focus({ preventScroll: true });
  }
  protected back(): void { R.audio.play('back'); if (this.onBack) this.onBack(); else this.close(); }
}

export class UIManager {
  private readonly stack: Screen[] = [];
  private readonly toasts: HTMLElement;
  private readonly veil: HTMLElement;
  private readonly bars: HTMLElement;
  constructor(readonly layer: HTMLElement) {
    this.toasts = h('div.toasts', { 'aria-live': 'polite' });
    this.veil = h('div.veil'); this.bars = h('div.bars', null, h('i'), h('i'));
    layer.append(this.bars, this.veil, this.toasts);
    layer.addEventListener('click', (e) => { const b = (e.target as Element).closest('button'); if (b && !b.dataset.quiet) R.audio.play('select', 0.7); });
    layer.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse' && (e.target as Element).closest('button')?.contains(e.relatedTarget as Node) === false) R.audio.play('hover', 0.6); });
  }
  mount(s: Screen): void { if (s.modal) this.stack.push(s); this.layer.append(s.el); }
  unmount(s: Screen): void { const i = this.stack.indexOf(s); if (i >= 0) this.stack.splice(i, 1); }
  get top(): Screen | undefined { return this.stack[this.stack.length - 1]; }
  get blocked(): boolean { return this.stack.length > 0; }
  toast(text: string, kind: 'plain' | 'gold' = 'plain', ms = 3600): void {
    const e = h('div', { class: `toast ${kind}` }, text);
    this.toasts.append(e);
    while (this.toasts.children.length > 3) this.toasts.firstElementChild!.remove();
    setTimeout(() => { e.classList.add('out'); setTimeout(() => e.remove(), 400); }, ms);
  }
  fade(on: boolean, ms = 600): Promise<void> {
    this.veil.style.transitionDuration = `${ms}ms`; this.veil.classList.toggle('on', on);
    return new Promise((r) => { setTimeout(r, ms + 30); });
  }
  letterbox(on: boolean): void { this.bars.classList.toggle('on', on); document.body.classList.toggle('cine', on); }
  confirm(text: string, yes: string): Promise<boolean> {
    return new Promise((done) => {
      const s = new (class extends Screen {
        protected render(): void {
          this.el.append(h('div.sheet.small', null, h('p', null, R.t(text)), h('div.row', null, h('button.btn', { onclick: () => { this.close(); done(false); } }, R.t('ui.cancel')), h('button.btn.gold', { onclick: () => { this.close(); done(true); } }, R.t(yes)))));
        }
      })('over');
      s.onBack = () => { s.close(); done(false); };
      s.open();
    });
  }
}

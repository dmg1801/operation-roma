import { R } from '../GameRegistry';
import { h } from '../ui/dom';

/** Timing for cinematics, with a Skip button that makes every remaining wait return at once. */
export class Skippable {
  skipped = false;
  private readonly wakers = new Set<() => void>();
  private readonly btn: HTMLElement;
  private readonly off: () => void;
  constructor() {
    this.btn = h('button.cineskip', { type: 'button', onclick: () => this.skip() }, R.t('ui.skip'));
    R.ui.layer.append(this.btn);
    this.off = R.loc.onChange(() => { this.btn.textContent = R.t('ui.skip'); });
    window.addEventListener('keydown', this.key);
  }
  private readonly key = (e: KeyboardEvent): void => { if (e.code === 'Escape') this.skip(); };
  skip(): void { this.skipped = true; this.wakers.forEach((f) => f()); this.wakers.clear(); }
  wait(ms: number): Promise<void> {
    if (this.skipped) return Promise.resolve();
    return new Promise((r) => { const f = (): void => { clearTimeout(t); this.wakers.delete(f); r(); }; const t = setTimeout(f, ms); this.wakers.add(f); });
  }
  /** Waits for p, unless skipped first. */
  until(p: Promise<unknown>): Promise<void> {
    if (this.skipped) return Promise.resolve();
    return new Promise((r) => { const f = (): void => { this.wakers.delete(f); r(); }; this.wakers.add(f); void p.then(f); });
  }
  end(): void { this.btn.remove(); this.off(); window.removeEventListener('keydown', this.key); }
}

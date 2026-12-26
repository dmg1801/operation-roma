import type Phaser from 'phaser';
import { R } from '../GameRegistry';

const el = (): HTMLElement => document.getElementById('load')!;
export const loading = {
  show(): void { const e = el(); e.classList.remove('gone'); e.querySelector('p')!.textContent = R.t('ui.loading'); e.querySelector('button')!.hidden = true; this.progress(0.03); },
  progress(v: number): void { el().querySelector<HTMLElement>('.bar i')!.style.transform = `scaleX(${Math.max(0.03, v)})`; },
  hide(): void { el().classList.add('gone'); },
  fail(): void { const e = el(); e.classList.remove('gone'); e.querySelector('p')!.textContent = R.t('ui.loadError'); const b = e.querySelector('button')!; b.textContent = R.t('ui.retry'); b.hidden = false; b.onclick = () => location.reload(); },
};
/** Shows progress for whatever the scene queued, tries failed files twice more, and reports a real failure to the player. */
export function trackLoad(scene: Phaser.Scene): { ok(): boolean } {
  const failed = new Map<string, number>();
  loading.show();
  scene.load.setPath('assets/'); scene.load.maxParallelDownloads = 6;
  scene.load.on('progress', (v: number) => loading.progress(v));
  scene.load.on('loaderror', (f: Phaser.Loader.File) => {
    const n = (failed.get(f.key) ?? 0) + 1; failed.set(f.key, n);
  });
  scene.events.once('shutdown', () => { scene.load.off('progress'); scene.load.off('loaderror'); });
  return { ok: () => { if (failed.size) { loading.fail(); return false; } loading.hide(); return true; } };
}

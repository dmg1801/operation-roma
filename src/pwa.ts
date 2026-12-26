import { R } from './game/GameRegistry';
import { h } from './game/ui/dom';

/** Offline support. A new version is offered, never forced in the middle of a scene. */
export function registerUpdates(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator) || location.protocol !== 'https:' && location.hostname !== 'localhost') return;
  let reloading = false;
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloading) { reloading = true; location.reload(); } });
  const offer = (w: ServiceWorker): void => {
    if (document.querySelector('.update')) return;
    const e = h('div.update', { role: 'status' }, h('span', null, R.t('ui.updateReady')), h('button.btn.gold.slim', { type: 'button', onclick: () => w.postMessage('activate') }, R.t('ui.updateNow')), h('button.btn.slim', { type: 'button', onclick: () => e.remove() }, R.t('ui.later')));
    R.ui.layer.append(e);
  };
  navigator.serviceWorker.register('./sw.js').then((reg) => {
    if (reg.waiting && had) offer(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); }); });
    setInterval(() => void reg.update().catch(() => undefined), 60 * 60 * 1000);
  }).catch(() => undefined);
}

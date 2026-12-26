import './styles/main.css';
import { createGame } from './game/GameConfig';
import { R } from './game/GameRegistry';
import { registerUpdates } from './pwa';

async function start(): Promise<void> {
  const parent = document.getElementById('game')!, layer = document.getElementById('ui')!;
  await R.init(parent, layer);
  document.body.classList.toggle('calm', R.settings.reduceMotion);
  // text is measured and drawn with the real typefaces from the first frame
  await Promise.race([Promise.all([document.fonts.load('400 20px Marcellus'), document.fonts.load('400 17px "Jost Variable"')]), new Promise((r) => setTimeout(r, 2500))]).catch(() => undefined);
  R.game = createGame(parent);
  for (const ev of ['pointerdown', 'pointerup', 'keydown']) window.addEventListener(ev, () => R.audio.unlock(), { passive: true });
  // no accidental scrolling, pinching or double-tap zoom while playing
  document.addEventListener('touchmove', (e) => { if (!(e.target as Element).closest?.('.scroll,.side,.pausein,.paper,.tabs,input')) e.preventDefault(); }, { passive: false });
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('dblclick', (e) => e.preventDefault());
  if (new URLSearchParams(location.search).has('inspect')) (window as unknown as Record<string, unknown>).__roma = R;
  registerUpdates();
}
void start();

import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { EpilogueScene } from './scenes/EpilogueScene';
import { IntroScene } from './scenes/IntroScene';
import { MainMenuScene } from './scenes/MainMenuScene';
import { MissionScene } from './scenes/MissionScene';

/** Sharp on dense screens without wasting battery: never more than two device pixels per CSS pixel, nor 2.6 million in all. */
export function pixelRatio(): number {
  const d = Math.min(window.devicePixelRatio || 1, 2);
  return Math.max(1, Math.min(d, Math.sqrt(2_600_000 / Math.max(1, innerWidth * innerHeight))));
}
export function createGame(parent: HTMLElement): Phaser.Game {
  let r = pixelRatio();
  const game = new Phaser.Game({
    type: Phaser.AUTO, parent, backgroundColor: '#05070f', banner: false, disableContextMenu: true,
    scale: { mode: Phaser.Scale.NONE, width: Math.round(innerWidth * r), height: Math.round(innerHeight * r), zoom: 1 / r },
    render: { antialias: true, powerPreference: 'high-performance', roundPixels: false },
    fps: { target: 60, smoothStep: true }, audio: { noAudio: true },
    input: { keyboard: false, gamepad: false }, scene: [BootScene, MainMenuScene, IntroScene, MissionScene, EpilogueScene],
  });
  let t = 0;
  const fit = (): void => {
    clearTimeout(t);
    t = window.setTimeout(() => { r = pixelRatio(); game.scale.setZoom(1 / r); game.scale.resize(Math.round(innerWidth * r), Math.round(innerHeight * r)); window.scrollTo(0, 0); }, 60);
  };
  window.addEventListener('resize', fit); window.addEventListener('orientationchange', () => setTimeout(fit, 250)); window.visualViewport?.addEventListener('resize', fit);
  return game;
}

import Phaser from 'phaser';
import { createEffectTextures } from '../world/effects';

/** First scene: prepares shared textures, then hands over to the menu. */
export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  create(): void { createEffectTextures(this); this.scene.start('MainMenu', { gate: true }); }
}

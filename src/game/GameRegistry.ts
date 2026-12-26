import type Phaser from 'phaser';
import { SaveManager } from './systems/SaveManager';
import { LocalizationManager } from './systems/LocalizationManager';
import { AudioManager } from './systems/AudioManager';
import { AchievementManager } from './systems/AchievementManager';
import { InputManager } from './systems/InputManager';
import { UIManager } from './ui/UIManager';
import type { SaveData, Settings } from './types';

/** Services shared by every scene and screen. Created once in main.ts. */
class GameRegistry {
  game!: Phaser.Game;
  save!: SaveManager;
  settings!: Settings;
  loc!: LocalizationManager;
  audio!: AudioManager;
  ach!: AchievementManager;
  input!: InputManager;
  ui!: UIManager;
  /** The run being played, if any. */
  state: SaveData | null = null;

  async init(surface: HTMLElement, layer: HTMLElement): Promise<void> {
    this.save = new SaveManager();
    this.settings = this.save.settings();
    this.loc = new LocalizationManager();
    await this.loc.set(this.settings.lang).catch(() => this.loc.set('en'));
    this.audio = new AudioManager(this.settings);
    this.ach = new AchievementManager(this.save);
    this.input = new InputManager(surface, layer);
    this.ui = new UIManager(layer);
    this.ach.onUnlock = (id) => this.ui.toast(this.t('hud.newAch', { name: this.t(`ach.${id}.t`) }), 'gold');
  }
  t = (k: string, v?: Record<string, string | number>): string => this.loc.t(k, v);
  storeSettings(): void { this.save.storeSettings(this.settings); this.audio.apply(); document.body.classList.toggle('calm', this.settings.reduceMotion); }
}
export const R = new GameRegistry();

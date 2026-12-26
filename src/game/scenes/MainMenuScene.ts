import Phaser from 'phaser';
import { R } from '../GameRegistry';
import { trackLoad } from '../systems/AssetLoader';
import { MissionManager } from '../systems/MissionManager';
import type { MissionDef } from '../types';
import ch01 from '../data/missions/ch01.json';
import { MainMenu, StartGate } from '../ui/screens';
import { SKYLINE_ASSETS, SkylineBackdrop } from '../world/SkylineBackdrop';

export class MainMenuScene extends Phaser.Scene {
  private sky!: SkylineBackdrop;
  private menu: MainMenu | null = null;
  private track!: { ok(): boolean };
  private gate = false;
  constructor() { super('MainMenu'); }
  init(d: { gate?: boolean }): void { this.gate = !!d.gate; }
  preload(): void { this.track = trackLoad(this); SKYLINE_ASSETS(this); }

  create(): void {
    if (!this.track.ok()) return;
    this.sky = new SkylineBackdrop(this, 'menu');
    R.input.setEnabled(false); R.ui.letterbox(false); void R.ui.fade(false, 700); void R.audio.music('menu'); void R.audio.ambience(0);
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => { this.sky.pan = (p.x / this.scale.width) * 2 - 1; this.sky.lift = (p.y / this.scale.height) * 0.8 - 0.4; });
    if (this.gate) new StartGate(() => this.open()).open(); else this.open();
    this.events.once('shutdown', () => { this.menu?.close(); this.menu = null; });
  }
  private open(): void {
    const save = R.save.load();
    if (R.save.damaged) { R.ui.toast(R.t('ui.badSave'), 'plain', 7000); R.save.clear(); }
    this.menu = new MainMenu({ hasSave: !!save, play: (fresh) => void this.start(fresh) });
    this.menu.open();
  }
  private async start(fresh: boolean): Promise<void> {
    const old = fresh ? null : R.save.load();
    R.state = old ?? MissionManager.fresh(ch01 as unknown as MissionDef);
    if (!old) R.save.store(R.state);
    await R.ui.fade(true, 700);
    this.scene.start(old && old.flags.intro ? 'Mission' : 'Intro');
  }
  override update(t: number, dt: number): void { this.sky?.update(t, dt); }
}

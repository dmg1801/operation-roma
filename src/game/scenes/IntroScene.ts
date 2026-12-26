import Phaser from 'phaser';
import { R } from '../GameRegistry';
import { trackLoad } from '../systems/AssetLoader';
import { Skippable } from '../systems/Skippable';
import { caption } from '../ui/screens';
import { SKYLINE_ASSETS, SkylineBackdrop } from '../world/SkylineBackdrop';

/** Opening titles over the city. Can be skipped at any moment. */
export class IntroScene extends Phaser.Scene {
  private sky!: SkylineBackdrop;
  private track!: { ok(): boolean };
  constructor() { super('Intro'); }
  preload(): void { this.track = trackLoad(this); SKYLINE_ASSETS(this); }
  create(): void {
    if (!this.track.ok()) return;
    this.sky = new SkylineBackdrop(this, 'none');
    this.cameras.main.setZoom(1);
    void this.play();
  }
  private async play(): Promise<void> {
    const c = new Skippable();
    R.ui.letterbox(true); void R.audio.music('menu');
    if (!R.settings.reduceMotion) this.tweens.add({ targets: this.cameras.main, zoom: 1.16, duration: 15000, ease: 'Sine.InOut' });
    this.sky.pan = -1.5; await R.ui.fade(false, 1400); this.sky.pan = 1.5;
    for (const [k, cls, ms] of [['place', 'place', 2600], ['l1', 'thought', 3600], ['l2', 'thought', 4000]] as const) {
      if (c.skipped) break;
      const t = caption(R.t(`intro.${k}`), cls); await c.wait(ms); t.gone(); await c.wait(650);
    }
    c.end();
    await R.ui.fade(true, c.skipped ? 350 : 900);
    this.scene.start('Mission');
  }
  override update(t: number, dt: number): void { this.sky?.update(t, dt); }
}

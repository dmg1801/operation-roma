import Phaser from 'phaser';
import { R } from '../GameRegistry';
import dialogue from '../data/dialogue/ch01.json';
import ch01 from '../data/missions/ch01.json';
import { trackLoad } from '../systems/AssetLoader';
import { DialogueManager } from '../systems/DialogueManager';
import { MissionManager } from '../systems/MissionManager';
import type { DialogueFile, MissionDef } from '../types';
import { wait } from '../ui/dom';
import { caption, CompleteScreen } from '../ui/screens';
import { SKYLINE_ASSETS, SkylineBackdrop } from '../world/SkylineBackdrop';

/** The drive away, the terrace on the Oppian Hill, and the results. */
export class EpilogueScene extends Phaser.Scene {
  private sky: SkylineBackdrop | null = null;
  private track!: { ok(): boolean };
  constructor() { super('Epilogue'); }
  preload(): void { this.track = trackLoad(this); SKYLINE_ASSETS(this); }
  create(): void { if (this.track.ok()) void this.play(); }

  private async play(): Promise<void> {
    const st = R.state!, talk = new DialogueManager(dialogue as unknown as DialogueFile, st);
    R.input.setEnabled(false); R.ui.letterbox(true);
    // in the car
    const g = this.add.container(0, 0), W = (): number => this.scale.width, H = (): number => this.scale.height;
    const back = this.add.graphics(); const car = this.add.image(0, 0, 'car'); const lights: Phaser.GameObjects.Image[] = [];
    for (let i = 0; i < 9; i++) lights.push(this.add.image(0, 0, 'fx-glow').setBlendMode('ADD'));
    g.add([back, ...lights, car]);
    const layout = (): void => {
      back.clear().fillGradientStyle(0x0b1230, 0x0b1230, 0x05070f, 0x05070f, 1).fillRect(0, 0, W(), H()).fillStyle(0x05070f).fillRect(0, H() * 0.5, W(), H());
      const k = Math.min((W() * 0.72) / car.width, (H() * 0.5) / car.height); car.setScale(k).setPosition(W() / 2, H() * 0.36); lights.forEach((l, i) => l.setPosition(((i * 0.23) % 1.2) * W(), H() * (0.08 + (i % 3) * 0.07)).setScale(H() / 900));
    };
    layout(); this.scale.on('resize', layout);
    const move = (_: number, dt: number): void => { if (R.settings.reduceMotion) return; lights.forEach((l, i) => { l.x += dt * W() * 0.00055 * (1 + (i % 3) * 0.35); if (l.x > W() * 1.15) l.x = -W() * 0.15; }); car.y = H() * 0.36 + Math.sin(this.time.now / 90) * 1.6; };
    this.events.on('update', move);
    R.audio.play('engine'); void R.audio.music('romance', 3); void R.audio.ambience(0);
    await R.ui.fade(false, 700); await wait(700);
    await talk.play('car');
    await R.ui.fade(true, 700);
    this.events.off('update', move); this.scale.off('resize', layout); g.destroy();
    // the terrace
    this.sky = new SkylineBackdrop(this, 'terrace'); this.sky.pan = -0.8;
    await R.ui.fade(false, 1200); this.sky.pan = 0.5;
    const c = caption(R.t('intro.oppio'), 'place'); await wait(2600); c.gone(); await wait(500);
    await talk.play('terrace', { command: async (cmd, skip) => { if (cmd === 'beat' && !skip) await wait(900); } });
    const m = new MissionManager(ch01 as unknown as MissionDef, st, R.save, R.loc);
    st.step = 'done';
    const clean = m.secondary('clean') === true, res = m.finish();
    R.ach.unlock('city'); if (clean) R.ach.unlock('clean');
    await wait(1900);
    void R.audio.music(null, 1.2); void R.audio.sting('complete'); R.ui.letterbox(false);
    new CompleteScreen(m, res, (where) => { R.state = where === 'replay' ? MissionManager.fresh(ch01 as unknown as MissionDef) : null; if (R.state) R.save.store(R.state); void R.ui.fade(true, 600).then(() => this.scene.start(where === 'replay' ? 'Intro' : 'MainMenu', { gate: false })); }).open();
  }
  override update(t: number, dt: number): void { this.sky?.update(t, dt); }
}

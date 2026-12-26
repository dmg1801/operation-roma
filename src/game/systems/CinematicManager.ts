import Phaser from 'phaser';
import type { Vec } from '../types';

/** Owns the camera: follows the player softly, or takes over for pans, zooms and letterbox. */
export class CinematicManager {
  private readonly cam: Phaser.Cameras.Scene2D.Camera;
  private at: Vec;
  private zoomK = 1;
  private base = 1;
  private override: { to: Vec; z: number } | null = null;
  private from = { at: { x: 0, y: 0 }, z: 1, t: 1, d: 1 };
  target: () => Vec = () => ({ x: 0, y: 0 });

  constructor(private readonly scene: Phaser.Scene, private readonly rect: { x: number; y: number; w: number; h: number }, private readonly calm: () => boolean) {
    this.cam = scene.cameras.main;
    this.at = { x: 0, y: 0 };
    this.fit();
  }
  /** Chooses how much of the world is visible for this screen shape. */
  fit(): void {
    const { width: w, height: h } = this.scene.scale;
    this.base = w > h ? Math.max(h / 770, w / 2100) : Math.max(w / 600, h / 1350);
    this.base = Math.max(this.base, w / this.rect.w, h / this.rect.h);
  }
  private goal(): { p: Vec; z: number } {
    if (this.override) return { p: this.override.to, z: this.override.z };
    const t = this.target(), portrait = this.scene.scale.height > this.scene.scale.width;
    const vh = this.scene.scale.height / this.base;
    return { p: { x: t.x, y: t.y - 60 - vh * (portrait ? 0.06 : 0.1) }, z: 1 };
  }
  snap(): void { const g = this.goal(); this.at = { ...g.p }; this.zoomK = g.z; this.from.t = 1; this.apply(); }
  /** Moves to a point in game pixels. Resolves when it arrives. */
  focus(p: Vec, z = 1, ms = 1400): Promise<void> {
    this.override = { to: p, z };
    return this.start(ms);
  }
  release(ms = 900): Promise<void> { this.override = null; return this.start(ms); }
  private start(ms: number): Promise<void> {
    this.from = { at: { ...this.at }, z: this.zoomK, t: 0, d: this.calm() ? 1 : ms };
    return new Promise((r) => { this.scene.time.delayedCall(this.from.d + 16, r); });
  }
  shake(ms = 220, k = 0.004): void { if (!this.calm()) this.cam.shake(ms, k); }

  update(dtMs: number): void {
    const g = this.goal();
    if (this.from.t < 1) {
      this.from.t = Math.min(1, this.from.t + dtMs / this.from.d);
      const e = Phaser.Math.Easing.Sine.InOut(this.from.t);
      this.at.x = Phaser.Math.Linear(this.from.at.x, g.p.x, e); this.at.y = Phaser.Math.Linear(this.from.at.y, g.p.y, e);
      this.zoomK = Phaser.Math.Linear(this.from.z, g.z, e);
    } else {
      const k = 1 - Math.exp(-dtMs / 190);
      this.at.x += (g.p.x - this.at.x) * k; this.at.y += (g.p.y - this.at.y) * k; this.zoomK += (g.z - this.zoomK) * k;
    }
    this.apply();
  }
  private apply(): void {
    const z = this.base * this.zoomK, r = this.rect, hw = this.cam.width / z / 2, hh = this.cam.height / z / 2;
    const x = Phaser.Math.Clamp(this.at.x, r.x + hw, Math.max(r.x + hw, r.x + r.w - hw)), y = Phaser.Math.Clamp(this.at.y, r.y + hh, Math.max(r.y + hh, r.y + r.h - hh));
    this.cam.setZoom(z).centerOn(x, y);
  }
}

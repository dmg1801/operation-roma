import Phaser from 'phaser';
import type { Vec } from '../types';
import { clamp, dist, toScreen } from '../world/iso';
import type { NavGrid } from '../world/NavGrid';
import { Actor } from './Actor';

export type EnemyMode = 'patrol' | 'look' | 'chase' | 'search' | 'stunned' | 'lured';
export interface Waypoint { x: number; y: number; wait?: number; look?: Vec }
export interface Senses { range: number; half: number; near: number; fill: number }

/** An Ordo operative: walks a route, sees along a cone that is drawn on the ground, and can be lured or blinded. */
export class EnemyAgent extends Actor {
  mode: EnemyMode = 'patrol';
  /** 0..1 how sure this one is of having seen the player. */
  alarm = 0;
  chases = false;
  frozen = false;
  private ang = 0;
  private wait = 0;
  private i = 0;
  private timer = 0;
  private repath = 0;
  private sweep = Math.random() * 6;
  private readonly cone: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, nav: NavGrid, private way: Waypoint[], public senses: Senses, rest = 'idle') {
    super(scene, nav, { sheet: 'ordo', x: way[0].x, y: way[0].y, rest, speed: 0.92 });
    this.cone = scene.add.graphics().setDepth(-880).setBlendMode(Phaser.BlendModes.ADD);
    if (way.length > 1) this.lookAt(way[1]);
    this.ang = Math.atan2(this.heading.y, this.heading.x);
  }
  showCone(v: boolean): void { this.cone.setVisible(v); if (!v) this.cone.clear(); }
  setRoute(way: Waypoint[]): void { this.way = way; this.i = 0; this.wait = 0; this.stop(); this.mode = 'patrol'; }
  resetTo(k = 0): void { this.i = k; this.teleport(this.way[k].x, this.way[k].y); this.wait = this.way[k].wait ?? 0; this.mode = 'patrol'; this.alarm = 0; this.pose = null; const n = this.way[(k + 1) % this.way.length]; this.lookAt(n); this.ang = Math.atan2(this.heading.y, this.heading.x); }
  lure(at: Vec, seconds: number): void { this.stop(); this.mode = 'lured'; this.timer = seconds; this.pose = null; this.lookAt(at); }
  stun(seconds: number): void { this.stop(); this.mode = 'stunned'; this.timer = seconds; this.alarm = 0; this.pose = 'alert'; }

  sees(p: Vec, sneaking: boolean): number {
    if (this.mode === 'stunned') return 0;
    const d = dist(p, this.pos);
    if (d < this.senses.near * (sneaking ? 0.35 : 1)) return 1;
    if (d > this.senses.range) return 0;
    const a = Math.atan2(p.y - this.pos.y, p.x - this.pos.x);
    if (Math.abs(Phaser.Math.Angle.Wrap(a - this.ang)) > this.senses.half) return 0;
    if (this.nav.sight(this.pos, a, d) < d - 0.3) return 0;
    return clamp(1.25 - d / this.senses.range, 0.25, 1) * (sneaking ? 0.75 : 1);
  }

  /** Returns true when the player has just been caught. */
  think(dt: number, target: Vec, sneaking: boolean): boolean {
    if (this.frozen) { this.moving = false; this.sync(); return false; }
    const s = this.sees(target, sneaking);
    this.alarm = clamp(this.alarm + (s > 0 ? s * this.senses.fill * dt : -0.35 * dt), 0, 1);
    this.timer -= dt; this.sweep += dt;
    switch (this.mode) {
      case 'stunned': case 'lured':
        if (this.timer <= 0) { this.mode = 'patrol'; this.pose = null; this.go(); }
        break;
      case 'chase':
        this.gait = 'run'; this.repath -= dt;
        if (s > 0) this.timer = 2.4;
        if (this.repath <= 0 && this.timer > 0) { this.goTo(target); this.repath = 0.25; }
        if (this.timer <= 0) { this.mode = 'search'; this.timer = 2.2; this.stop(); this.pose = null; }
        break;
      case 'search':
        if (this.timer <= 0) { this.mode = 'patrol'; this.go(); }
        break;
      default:
        this.gait = 'walk';
        if (this.wait > 0) { this.wait -= dt; if (this.wait <= 0) { this.i = (this.i + 1) % this.way.length; this.go(); } }
        else if (!this.travelling) this.go();
    }
    if (this.chases && this.alarm >= 1 && this.mode !== 'chase' && this.mode !== 'stunned') { this.mode = 'chase'; this.timer = 2.4; this.repath = 0; }
    this.update(dt);
    const idleSweep = !this.moving && (this.mode === 'patrol' || this.mode === 'search') ? Math.sin(this.sweep * 1.5) * 0.45 : 0;
    const want = Math.atan2(this.heading.y, this.heading.x) + idleSweep;
    this.ang = Phaser.Math.Angle.RotateTo(this.ang, want, dt * 3.4);
    this.draw();
    return this.chases && this.mode === 'chase' && dist(this.pos, target) < 0.75;
  }
  private go(): void {
    const w = this.way[this.i];
    if (!this.goTo(w, () => { if (w.look) this.lookAt(w.look); if (w.wait) this.wait = w.wait; else { this.i = (this.i + 1) % this.way.length; this.go(); } })) this.wait = 1;
  }
  private draw(): void {
    const g = this.cone; g.clear();
    if (!g.visible || this.mode === 'stunned') return;
    const { half, range } = this.senses, hot = this.alarm;
    const col = Phaser.Display.Color.GetColor(255, Math.round(196 - 150 * hot), Math.round(110 - 80 * hot));
    for (const [k, a] of [[1, 0.17], [0.72, 0.13], [0.42, 0.14]]) {
      const pts: Phaser.Types.Math.Vector2Like[] = [toScreen(this.pos.x, this.pos.y)];
      for (let i = 0; i <= 14; i++) {
        const an = this.ang - half + (2 * half * i) / 14, d = this.nav.sight(this.pos, an, range) * k;
        pts.push(toScreen(this.pos.x + Math.cos(an) * d, this.pos.y + Math.sin(an) * d));
      }
      g.fillStyle(col, a + hot * 0.12).fillPoints(pts as Phaser.Math.Vector2[], true);
      if (k === 1) g.lineStyle(2, col, 0.4 + hot * 0.4).strokePoints(pts as Phaser.Math.Vector2[], true);
    }
  }
  override destroy(): void { this.cone.destroy(); super.destroy(); }
}

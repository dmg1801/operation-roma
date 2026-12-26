import Phaser from 'phaser';
import type { Dir, Vec } from '../types';
import { dirOf, dist, mirrored, toScreen } from '../world/iso';
import type { NavGrid } from '../world/NavGrid';

export type Gait = 'walk' | 'run' | 'sneak';
/** Where the feet are inside each rendered 232 x 244 frame. */
const ORIGIN = { x: 116 / 232, y: 204 / 244 };
const SPEED: Record<Gait, number> = { walk: 2.5, run: 4.5, sneak: 1.35 };
const RATE: Record<string, number> = { idle: 2.6, walk: 11, run: 14, sneak: 7, talk: 3.4, examine: 1.6, tech: 1.6, react: 1, celebrate: 3, read: 0.7, alert: 1 };

export interface ActorOptions { sheet: string; x: number; y: number; face?: Dir; rest?: string; speed?: number; step?: string }

/** Any person in the world: position in metres, facing, animation and path following. */
export class Actor {
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly shadow: Phaser.GameObjects.Image;
  readonly reflection: Phaser.GameObjects.Sprite;
  pos: Vec;
  heading = { x: 1, y: 1 };
  gait: Gait = 'walk';
  moving = false;
  /** Overrides the resting animation while set. */
  pose: string | null = null;
  onStep?: (a: Actor) => void;
  protected route: Vec[] = [];
  private arrive?: () => void;
  private lastFrame = -1;
  private stuck = 0;
  readonly speedK: number;
  readonly rest: string;

  constructor(readonly scene: Phaser.Scene, readonly nav: NavGrid, readonly opt: ActorOptions) {
    this.pos = { x: opt.x, y: opt.y };
    this.speedK = opt.speed ?? 1;
    this.rest = opt.rest ?? 'idle';
    this.shadow = scene.add.image(0, 0, 'fx-shadow').setAlpha(0.6);
    this.reflection = scene.add.sprite(0, 0, opt.sheet).setOrigin(ORIGIN.x, ORIGIN.y).setAlpha(0.09).setFlipY(true);
    this.sprite = scene.add.sprite(0, 0, opt.sheet).setOrigin(ORIGIN.x, ORIGIN.y);
    this.reflection.setOrigin(ORIGIN.x, 1 - ORIGIN.y);
    Actor.define(scene, opt.sheet);
    if (opt.face) this.face(opt.face);
    this.sync();
  }

  /** Builds the animations of a sheet once, from its frame names (anim_direction_index). */
  static define(scene: Phaser.Scene, sheet: string): void {
    if (scene.anims.exists(`${sheet}:idle_s`)) return;
    const groups = new Map<string, number>();
    for (const f of scene.textures.get(sheet).getFrameNames()) {
      const m = /^(\w+?_\w+)_(\d+)$/.exec(f);
      if (m) groups.set(m[1], Math.max(groups.get(m[1]) ?? 0, Number(m[2]) + 1));
    }
    for (const [key, n] of groups) {
      scene.anims.create({
        key: `${sheet}:${key}`, repeat: -1, frameRate: RATE[key.split('_')[0]] ?? 4,
        frames: Array.from({ length: n }, (_, i) => ({ key: sheet, frame: `${key}_${i}` })),
      });
    }
  }

  face(d: Dir): void {
    const a: Record<Dir, [number, number]> = { s: [1, 1], se: [0, 1], e: [-1, 1], ne: [-1, 0], n: [-1, -1], nw: [0, -1], w: [1, -1], sw: [1, 0] };
    this.heading = { x: a[d][0], y: a[d][1] };
  }
  lookAt(v: Vec): void { if (dist(v, this.pos) > 0.05) this.heading = { x: v.x - this.pos.x, y: v.y - this.pos.y }; }
  get dir(): Dir { return dirOf(this.heading.x, this.heading.y); }
  get speed(): number { return SPEED[this.gait] * this.speedK; }

  teleport(x: number, y: number): void { this.pos = { x, y }; this.stop(); this.sync(); }
  stop(): void { this.route = []; this.moving = false; this.arrive = undefined; }
  get travelling(): boolean { return this.route.length > 0; }

  goTo(v: Vec, done?: () => void): boolean {
    this.route = this.nav.path(this.pos, v);
    this.arrive = done;
    this.stuck = 0;
    return this.route.length > 0;
  }
  walkTo(v: Vec): Promise<void> { return new Promise((r) => { if (!this.goTo(v, r)) { this.teleport(v.x, v.y); r(); } }); }

  /** Direct control: a unit direction on the ground, strength 0..1. */
  drive(dx: number, dy: number, k: number, dt: number): void {
    this.route = []; this.arrive = undefined;
    if (k <= 0) { this.moving = false; return; }
    this.step(dx, dy, this.speed * k * dt);
  }
  private step(dx: number, dy: number, d: number): void {
    const before = this.pos;
    this.pos = this.nav.move(this.pos, dx * d, dy * d);
    this.moving = dist(before, this.pos) > d * 0.15;
    this.heading = { x: dx, y: dy };
  }

  update(dt: number): void {
    if (this.route.length) {
      const t = this.route[0], d = dist(this.pos, t), s = this.speed * dt;
      if (d <= Math.max(s, 0.05)) {
        this.pos = { x: t.x, y: t.y }; this.route.shift();
        if (!this.route.length) { this.moving = false; const f = this.arrive; this.arrive = undefined; f?.(); }
      } else {
        const p = this.pos;
        this.step((t.x - p.x) / d, (t.y - p.y) / d, s);
        this.stuck = dist(p, this.pos) < s * 0.3 ? this.stuck + dt : 0;
        if (this.stuck > 0.6) { const f = this.arrive; this.pos = { x: t.x, y: t.y }; this.route.shift(); this.stuck = 0; if (!this.route.length) { this.arrive = undefined; f?.(); } }
      }
    }
    this.sync();
  }

  protected sync(): void {
    const h = this.nav.map.height(this.pos.x, this.pos.y);
    const g = toScreen(this.pos.x, this.pos.y, h);
    const { d, flip } = mirrored(this.dir);
    const want = this.moving ? this.gait : (this.pose ?? this.rest);
    const mgr = this.scene.anims, sh = this.opt.sheet;
    let key = `${sh}:${want}_${d}`;
    if (!mgr.exists(key)) key = mgr.exists(`${sh}:${want}_se`) ? `${sh}:${want}_se` : mgr.exists(`${sh}:idle_${d}`) ? `${sh}:idle_${d}` : `${sh}:idle_se`;
    if (this.sprite.anims.getName() !== key) { this.sprite.play(key); this.lastFrame = -1; }
    this.sprite.setPosition(g.x, g.y).setFlipX(flip).setDepth((this.pos.x + this.pos.y) * 32);
    this.reflection.setPosition(g.x, g.y).setFlipX(flip).setDepth(-900).setFrame(this.sprite.frame.name);
    this.shadow.setPosition(g.x, g.y).setDepth(-890);
    if (this.moving) {
      const f = this.sprite.anims.currentFrame?.index ?? 0;
      if (f !== this.lastFrame && (f === 3 || f === 7)) this.onStep?.(this);
      this.lastFrame = f;
    }
  }
  setAlpha(a: number): void { this.sprite.setAlpha(a); this.shadow.setAlpha(a * 0.6); this.reflection.setAlpha(a * 0.09); }
  destroy(): void { this.sprite.destroy(); this.shadow.destroy(); this.reflection.destroy(); }
}

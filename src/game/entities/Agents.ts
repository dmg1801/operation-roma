import type Phaser from 'phaser';
import type { AgentId, Vec } from '../types';
import { dist } from '../world/iso';
import type { NavGrid } from '../world/NavGrid';
import { Actor } from './Actor';

/** Diego and Gözde. Whoever is not being played follows the other at a polite distance. */
export class Agent extends Actor {
  private repath = 0;
  constructor(scene: Phaser.Scene, nav: NavGrid, readonly id: AgentId, x: number, y: number) {
    super(scene, nav, { sheet: id === 'D' ? 'diego' : 'gozde', x, y, speed: id === 'D' ? 1 : 1.02 });
  }
  follow(leader: Agent, dt: number, gap = 1.35): void {
    const d = dist(this.pos, leader.pos);
    this.repath -= dt;
    if (d > gap + 0.5 && this.repath <= 0) {
      this.gait = leader.gait === 'sneak' && d < 3.5 ? 'sneak' : leader.gait === 'run' || d > 3.6 ? 'run' : 'walk';
      const k = gap / d;
      const goal: Vec = { x: leader.pos.x + (this.pos.x - leader.pos.x) * k, y: leader.pos.y + (this.pos.y - leader.pos.y) * k };
      this.goTo(goal);
      this.repath = 0.3;
    } else if (!this.travelling && !this.moving && d < gap + 0.6 && this.pose === null && leader.moving === false) this.lookAt(leader.pos);
  }
}

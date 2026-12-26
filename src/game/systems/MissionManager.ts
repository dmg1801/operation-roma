import type { MissionDef, MissionResult, SaveData } from '../types';
import type { SaveManager } from './SaveManager';
import type { LocalizationManager } from './LocalizationManager';

/** Runs one mission: ordered steps, side objectives, progress text and results. Missions themselves are JSON. */
export class MissionManager {
  onStep?: (step: string) => void;
  constructor(readonly def: MissionDef, readonly state: SaveData, private readonly save: SaveManager, private readonly loc: LocalizationManager) {}

  static fresh(def: MissionDef): SaveData {
    return { v: 1, mission: def.id, step: def.steps[0], agent: 'D', pos: { D: [...def.start.D], G: [...def.start.G] }, items: [], notes: [], symbols: [], observed: [], chats: [], flags: {}, rel: 0, time: 0, rings: [0, 0, 0], stats: { wrong: 0, spotted: 0, caught: 0 }, at: 0 };
  }
  get step(): string { return this.state.step; }
  at(...s: string[]): boolean { return s.includes(this.state.step); }
  reached(s: string): boolean { return this.def.steps.indexOf(this.state.step) >= this.def.steps.indexOf(s); }
  advance(step: string): void { this.state.step = step; this.store(); this.onStep?.(step); }
  store(): boolean { return this.save.store(this.state); }

  objective(step = this.state.step): string {
    const n = step === 'symbols' ? this.state.symbols.length : step === 'identify' ? this.state.observed.length : 0;
    return this.loc.t(`m01.o.${step}`, { n });
  }
  /** true done, false still possible, null failed */
  secondary(id: string): boolean | null {
    const s = this.state;
    switch (id) {
      case 'waiter': return !!s.flags.waiter;
      case 'coin': return !!s.flags.coin1 || !!s.flags.coin2;
      case 'notes': return s.notes.length >= this.def.notes.length;
      case 'ghost': return s.stats.spotted > 0 ? null : this.reached('escape');
      case 'clean': return s.stats.caught > 0 ? null : this.reached('done');
      default: return false;
    }
  }
  secondaryText(id: string): string { return this.loc.t(`m01.s.${id}`, { n: this.state.notes.length }); }

  finish(): MissionResult {
    const done = this.def.secondary.filter((id) => this.secondary(id) === true);
    const score = done.length - (this.state.stats.wrong > 1 ? 1 : 0);
    const res: MissionResult = { time: this.state.time, rank: score >= 4 ? 3 : score >= 2 ? 2 : 1, rel: this.state.rel, secondary: done, flags: { ...this.state.flags } };
    const p = this.save.profile(), old = p.completed[this.def.id];
    p.completed[this.def.id] = old && old.rank > res.rank ? old : res;
    this.save.storeProfile(p);
    this.save.clear();
    return res;
  }
}
/** 0 strictly professional .. 3 undeniable */
export const bondLevel = (rel: number): number => (rel >= 6 ? 3 : rel >= 4 ? 2 : rel >= 1 ? 1 : 0);

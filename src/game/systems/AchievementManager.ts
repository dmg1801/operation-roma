import type { SaveManager } from './SaveManager';

export const ACHIEVEMENTS = ['city', 'notes', 'sharp', 'ghost', 'clean', 'coin', 'talk'] as const;
export type AchievementId = (typeof ACHIEVEMENTS)[number];

export class AchievementManager {
  onUnlock?: (id: AchievementId) => void;
  constructor(private readonly save: SaveManager) {}
  has(id: AchievementId): boolean { return this.save.profile().achievements.includes(id); }
  unlock(id: AchievementId): void {
    const p = this.save.profile();
    if (p.achievements.includes(id)) return;
    p.achievements.push(id);
    this.save.storeProfile(p);
    this.onUnlock?.(id);
  }
}

import type { Lang, Profile, SaveData, Settings } from '../types';

const K = { save: 'operation-roma.save', profile: 'operation-roma.profile', settings: 'operation-roma.settings' };
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');
const pair = (v: unknown): v is [number, number] => Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === 'number' && Number.isFinite(n));

/** LocalStorage with validation: damaged or missing data never stops the game. */
export class SaveManager {
  /** Set when a stored game existed but could not be read. */
  damaged = false;

  private read(key: string): unknown {
    try { const s = localStorage.getItem(key); return s === null ? null : JSON.parse(s); }
    catch { if (key === K.save) this.damaged = true; return null; }
  }
  private write(key: string, v: unknown): boolean { try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch { return false; } }

  load(): SaveData | null {
    this.damaged = false;
    const d = this.read(K.save);
    if (d === null) return null;
    const ok = isObj(d) && d.v === 1 && typeof d.mission === 'string' && typeof d.step === 'string' && (d.agent === 'D' || d.agent === 'G')
      && isObj(d.pos) && pair(d.pos.D) && pair(d.pos.G) && [d.items, d.notes, d.symbols, d.observed, d.chats].every(strings)
      && isObj(d.flags) && typeof d.rel === 'number' && typeof d.time === 'number' && isObj(d.stats)
      && ['wrong', 'spotted', 'caught'].every((k) => typeof (d.stats as Record<string, unknown>)[k] === 'number')
      && Array.isArray(d.rings) && d.rings.length === 3 && d.rings.every((n) => Number.isInteger(n));
    if (!ok) { this.damaged = true; return null; }
    return d as unknown as SaveData;
  }
  store(d: SaveData): boolean { return this.write(K.save, { ...d, at: Date.now() }); }
  clear(): void { try { localStorage.removeItem(K.save); } catch { /* storage unavailable */ } this.damaged = false; }

  profile(): Profile {
    const p = this.read(K.profile);
    return isObj(p) && p.v === 1 && strings(p.achievements) && isObj(p.completed) ? (p as unknown as Profile) : { v: 1, achievements: [], completed: {} };
  }
  storeProfile(p: Profile): boolean { return this.write(K.profile, p); }

  settings(): Settings {
    const s = this.read(K.settings);
    const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const out: Settings = { v: 1, lang: 'en', master: 0.8, music: 0.7, sfx: 0.8, mute: false, textSpeed: 'normal', reduceMotion: calm };
    if (!isObj(s)) return out;
    if (['en', 'es', 'tr'].includes(s.lang as string)) out.lang = s.lang as Lang;
    for (const k of ['master', 'music', 'sfx'] as const) if (typeof s[k] === 'number' && s[k] >= 0 && s[k] <= 1) out[k] = s[k];
    if (typeof s.mute === 'boolean') out.mute = s.mute;
    if (typeof s.reduceMotion === 'boolean') out.reduceMotion = s.reduceMotion;
    if (['slow', 'normal', 'instant'].includes(s.textSpeed as string)) out.textSpeed = s.textSpeed as Settings['textSpeed'];
    return out;
  }
  storeSettings(s: Settings): boolean { return this.write(K.settings, s); }
}

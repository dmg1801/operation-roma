import en from '../data/localization/en.json';
import type { Lang } from '../types';

type Tree = { [k: string]: string | Tree };
export const LANGS: { id: Lang; label: string }[] = [{ id: 'en', label: 'English' }, { id: 'es', label: 'Español' }, { id: 'tr', label: 'Türkçe' }];

/** All visible text goes through t(). English ships with the game; Spanish and Turkish load on demand. */
export class LocalizationManager {
  lang: Lang = 'en';
  private readonly tables: Partial<Record<Lang, Tree>> = { en: en as Tree };
  private readonly listeners = new Set<() => void>();

  async set(lang: Lang): Promise<void> {
    if (!this.tables[lang]) {
      const mod = lang === 'es' ? await import('../data/localization/es.json') : await import('../data/localization/tr.json');
      this.tables[lang] = mod.default as Tree;
    }
    this.lang = lang;
    document.documentElement.lang = lang;
    this.listeners.forEach((f) => f());
  }
  onChange(f: () => void): () => void { this.listeners.add(f); return () => this.listeners.delete(f); }

  private find(lang: Lang, key: string): string | undefined {
    let o: string | Tree | undefined = this.tables[lang];
    for (const p of key.split('.')) { if (typeof o !== 'object') return undefined; o = o[p]; }
    return typeof o === 'string' ? o : undefined;
  }
  t(key: string, vars?: Record<string, string | number>): string {
    let s = this.find(this.lang, key) ?? this.find('en', key) ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
    return s;
  }
}

type Child = Node | string | null | undefined | false;
type Props = Record<string, unknown>;

/** Tiny element builder: h('button.big', { onclick }, 'Text') */
type Tag<S extends string> = S extends `${infer T}.${string}` ? T : S;
type El<S extends string> = Tag<S> extends keyof HTMLElementTagNameMap ? HTMLElementTagNameMap[Tag<S>] : HTMLElement;
export function h<S extends string>(sel: S, props?: Props | null, ...kids: (Child | Child[])[]): El<S> {
  const [tag, ...cls] = sel.split('.');
  const e = document.createElement(tag) as El<S>;
  if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'html') e.innerHTML = v as string;
    else if (k in e && k !== 'list' && typeof v !== 'string') (e as unknown as Props)[k] = v;
    else e.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of kids.flat()) if (c) e.append(c);
  return e;
}
const S = (body: string, vb = 24): string => `<svg viewBox="0 0 ${vb} ${vb}" fill="none" stroke="currentColor" stroke-width="${vb / 15}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
export const ICON: Record<string, string> = {
  pause: S('<path d="M8 5v14M16 5v14"/>'), bag: S('<path d="M4 9h16v10H4zM9 9V6h6v3M4 13h16"/>'), back: S('<path d="M15 5l-7 7 7 7"/>'), close: S('<path d="M6 6l12 12M18 6L6 18"/>'),
  left: S('<path d="M19 12a7 7 0 1 1-2.2-5.1M19 3.5V8h-4.5"/>').replace('<svg', '<svg style="transform:scaleX(-1)"'), right: S('<path d="M19 12a7 7 0 1 1-2.2-5.1M19 3.5V8h-4.5"/>'),
  run: S('<circle cx="15" cy="4.5" r="1.8"/><path d="M6 9l4-2 4 2-2 5 3 3v4M12 14l-3 3H5M14 9l2 3h3"/>'), sneak: S('<circle cx="14" cy="6" r="1.8"/><path d="M12 9l-4 5 4 2-2 5M12 10l3 3h3M8 14l-3 5"/>'),
  distract: S('<path d="M4 10v4h3l6 4V6L7 10zM17 9c1.4 1.8 1.4 4.200 0 6M19.500 6.500c2.600 3.200 2.600 7.800 0 11"/>'), check: S('<path d="M5 12.500l4.500 4.500L19 7.500"/>'), cross: S('<path d="M7 7l10 10M17 7L7 17"/>'), ring: S('<circle cx="12" cy="12" r="6"/>'),
  hand: S('<path d="M8 12V6a1.500 1.500 0 0 1 3 0v5m0-6.500a1.500 1.500 0 0 1 3 0V11m0-4.500a1.500 1.500 0 0 1 3 0V14c0 4-2 7-5.500 7S7 19 5 15l-.8-2.200c.8-1.200 2.300-.8 3 .2L8 14"/>'), eye: S('<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/>'), talk: S('<path d="M4 5h16v11h-8l-4 4v-4H4z"/>'), coin: S('<circle cx="12" cy="12" r="8"/><path d="M12 7.500v9M9.500 9.500c1-1.500 5-1.200 5 .6S9.500 11.800 9.500 14s4 2.100 5 .4"/>'),
  lock: S('<path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>'), full: S('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
};
/** The eight engraved symbols of Riva's disc, drawn on a 48-unit square. */
export const SYMBOL: Record<string, string> = {
  horn: '<path d="M8 38c14 4 25-4 27-19M8 38c2-9 8-12 13-20M21 18c4-4 11-3 14 1"/><circle cx="24" cy="12" r="3.600"/><circle cx="31" cy="9" r="3.600"/><circle cx="37" cy="14" r="3.600"/><path d="M15 31l5 5M20 25l7 6"/>',
  shell: '<path d="M24 40c-12 0-18-10-16-19 2-8 9-12 16-12s14 4 16 12c2 9-4 19-16 19z"/><path d="M24 40V9M24 40L14 12M24 40L34 12M24 40L8.500 21M24 40l15.500-19M18 40h12"/>',
  serpent: '<path d="M14 20h20c0 8-4 11-10 11s-10-3-10-11zM24 31v8M17 40h14"/><path d="M36 38c5-4 3-9-1-11s-4-7 0-9 2-9-4-9c-5 0-7 3-8 7"/><circle cx="30" cy="12.500" r=".8" fill="currentColor"/>',
  trident: '<path d="M24 42V10M13 9v9c0 6 5 8 11 8s11-2 11-8V9M10 12l3-4 3 4M21 11l3-5 3 5M32 12l3-4 3 4M19 34h10"/>',
  laurel: '<path d="M24 41C13 38 9 28 12 13M24 41c11-3 15-13 12-28"/><path d="M12 15c-4 0-5-4-4-6 3 0 5 3 4 6zM11 23c-4 1-6-2-6-5 3-1 6 2 6 5zM13 31c-4 2-7 0-7-3 3-1 6 0 7 3zM36 15c4 0 5-4 4-6-3 0-5 3-4 6zM37 23c4 1 6-2 6-5-3-1-6 2-6 5zM35 31c4 2 7 0 7-3-3-1-6 0-7 3z"/>',
  column: '<path d="M11 9h26M14 9c-1 4 2 5 4 5h12c2 0 5-1 4-5M17 14v22M31 14v22M24 14v22M13 40h22M15 36h18"/>',
  sun: '<circle cx="24" cy="24" r="8"/><path d="M24 6v6M24 36v6M6 24h6M36 24h6M11.300 11.300l4.200 4.200M32.500 32.500l4.200 4.200M11.300 36.700l4.200-4.200M32.500 15.500l4.200-4.200"/>',
  eye: '<path d="M5 25s7-12 19-12 19 12 19 12-7 11-19 11S5 25 5 25z"/><circle cx="24" cy="24.500" r="5.500"/><path d="M12 11l3 4M24 7v5M36 11l-3 4"/>',
};
export const symbolSvg = (id: string): string => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SYMBOL[id]}</svg>`;
export const clock = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const wait = (ms: number): Promise<void> => new Promise((r) => { setTimeout(r, ms); });

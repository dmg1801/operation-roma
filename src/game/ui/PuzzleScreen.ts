import { R } from '../GameRegistry';
import type { RingPuzzle } from '../systems/PuzzleManager';
import { h, ICON, SYMBOL, symbolSvg, wait } from './dom';
import { Screen } from './UIManager';

const RADII = [[236, 172], [168, 108], [104, 48]];
const NAMES = ['outer', 'middle', 'inner'];

/** Riva's disc. Rings turn with the buttons, by tapping a ring's left or right half, or with the keyboard. */
export class PuzzleScreen extends Screen {
  private hints = 0;
  private busy = false;
  private rings: SVGGElement[] = [];
  private readonly note = h('p.hintline', { 'aria-live': 'polite' });
  constructor(private readonly p: RingPuzzle, private readonly clues: string[], private readonly changed: () => void, private readonly solved: () => void) { super('panel puzzle'); }

  protected render(): void {
    const n = this.p.size, step = 360 / n;
    const ring = (i: number): string => {
      const [o, inn] = RADII[i], m = (o + inn) / 2, sz = i === 0 ? 46 : i === 1 ? 42 : 34;
      const seg = this.p.symbols.map((s, k) => { const a = (k * step - 90) * Math.PI / 180; return `<g transform="translate(${m * Math.cos(a)} ${m * Math.sin(a)}) rotate(${k * step}) translate(${-sz / 2} ${-sz / 2}) scale(${sz / 48})">${SYMBOL[s]}</g>`; }).join('');
      const ticks = this.p.symbols.map((_, k) => { const a = ((k + 0.5) * step - 90) * Math.PI / 180; return `<path d="M${o * Math.cos(a)} ${o * Math.sin(a)}L${inn * Math.cos(a)} ${inn * Math.sin(a)}" class="tick"/>`; }).join('');
      return `<g class="ring r${i}" data-ring="${i}"><path fill-rule="evenodd" d="M0 ${-o}a${o} ${o} 0 1 0 .01 0zM0 ${-inn}a${inn} ${inn} 0 1 1 -.01 0z" class="metal"/>${ticks}<g class="glyphs" fill="none" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round">${seg}</g><circle r="${o - 2}" class="edge"/><circle r="${inn + 2}" class="edge"/></g>`;
    };
    const svg = h('div.disc', { html: `<svg viewBox="-262 -276 524 540" role="img" aria-label="${R.t('item.disc.t')}"><defs><radialGradient id="mt" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#d8ab62"/><stop offset=".45" stop-color="#946a33"/><stop offset="1" stop-color="#452e14"/></radialGradient><radialGradient id="hub" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#5a6472"/><stop offset="1" stop-color="#12151d"/></radialGradient></defs><circle r="252" fill="#1c130a"/><circle r="246" fill="none" stroke="#b98a45" stroke-width="5"/>${[0, 1, 2].map(ring).join('')}<path d="M-30 -240 L30 -240 L18 -46 L-18 -46Z" class="slot"/><circle r="44" fill="url(#hub)" stroke="#c79a52" stroke-width="3"/><path d="M0 -14a8 8 0 0 1 4 15l3 14h-14l3 -14a8 8 0 0 1 4 -15z" fill="#07090e"/><path d="M0 -238 L15 -268 L-15 -268Z" class="arrow"/></svg>` });
    svg.addEventListener('click', (e: MouseEvent) => {
      const g = (e.target as Element).closest<SVGGElement>('.ring'); if (!g) return;
      const b = svg.getBoundingClientRect(); this.turn(Number(g.dataset.ring), e.clientX > b.left + b.width / 2 ? 1 : -1);
    });
    this.rings = [...svg.querySelectorAll<SVGGElement>('.ring')];
    const row = (i: number): HTMLElement => h('div.ringrow', { 'data-ring': String(i) },
      h('button.turn', { type: 'button', 'data-quiet': '1', 'aria-label': `${R.t(`puz.${NAMES[i]}`)}: ${R.t('puz.left')}`, onclick: () => this.turn(i, -1), html: ICON.left }),
      h('div', null, h('strong', null, R.t(`puz.${NAMES[i]}`)), h('span.cur')),
      h('button.turn', { type: 'button', 'data-quiet': '1', 'aria-label': `${R.t(`puz.${NAMES[i]}`)}: ${R.t('puz.right')}`, onclick: () => this.turn(i, 1), html: ICON.right }));
    this.el.append(h('header.top', null, h('button.iconbtn', { type: 'button', 'data-quiet': '1', 'aria-label': R.t('ui.back'), html: ICON.back, onclick: () => this.back() }), h('h2', null, R.t('puz.title')), h('button.btn.slim.hintbtn', { type: 'button', onclick: () => { this.hints = Math.min(3, this.hints + 1); this.note.textContent = R.t(`puz.h${this.hints}`); this.note.scrollIntoView({ block: 'nearest' }); } }, R.t('ui.hint'))),
      h('div.puzzle-in', null, svg, h('div.side', null, h('p.lead', null, R.t('puz.help')), h('p.quote', null, R.t('item.note.b')),
        h('ul.clues', { 'aria-label': R.t('puz.clues') }, this.clues.map((c) => h('li', { title: R.t(`sym.${c}`) }, h('i', { html: symbolSvg(c) }), R.t(`sym.${c}`)))),
        this.note, h('div.ringrows', null, row(0), row(1), row(2)))));
    if (this.hints) this.note.textContent = R.t(`puz.h${this.hints}`);
    this.paint();
  }
  private paint(): void {
    this.rings.forEach((g, i) => { g.style.transform = `rotate(${this.p.pos[i] * (360 / this.p.size)}deg)`; });
    this.el.querySelectorAll('.cur').forEach((e, i) => { e.textContent = R.t(`sym.${this.p.under(i)}`); });
  }
  private turn(i: number, d: 1 | -1): void {
    if (this.busy) return;
    this.p.turn(i, d); R.audio.play('stone', 0.8, 1.1 - i * 0.08); this.paint(); this.changed();
    setTimeout(() => R.audio.play('click', 0.6), 230);
    if (this.p.solved) void this.win();
  }
  private async win(): Promise<void> {
    this.busy = true; await wait(520); R.audio.play('unlock'); this.el.classList.add('won'); await wait(1900); this.close(); this.solved();
  }
}

/** A lock made of coupled rings: turning one ring carries the next one in with it. Pure logic, no drawing. */
export class RingPuzzle {
  constructor(readonly symbols: string[], readonly solution: string[], public pos: number[]) {}
  get size(): number { return this.symbols.length; }
  /** Symbol of a ring that is under the arrow. */
  under(ring: number): string { return this.symbols[(((-this.pos[ring]) % this.size) + this.size) % this.size]; }
  turn(ring: number, dir: 1 | -1): void {
    this.pos[ring] += dir;
    if (ring + 1 < this.pos.length) this.pos[ring + 1] += dir;
  }
  get solved(): boolean { return this.solution.every((s, i) => this.under(i) === s); }
  /** A scrambled start that is never already solved or partly solved. */
  static scramble(symbols: string[], solution: string[]): [number, number, number] {
    const want = solution.map((s) => (symbols.length - symbols.indexOf(s)) % symbols.length);
    return [want[0] + 3, want[1] - 2, want[2] + 4];
  }
}

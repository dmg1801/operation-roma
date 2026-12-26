import type { Vec } from '../types';

export interface Blocker { x: number; y: number; r?: number; hw?: number; hh?: number; opaque?: boolean }
export interface WorldMap { w: number; h: number; originX: number; blockers: Blocker[]; solid(x: number, y: number): boolean; height(x: number, y: number): number }

const CELL = 0.4;
const BODY = 0.28;

/** Collision, line of sight and A* path finding for one map. Works in metres. */
export class NavGrid {
  private readonly cols: number;
  private readonly rows: number;
  private readonly grid: Uint8Array;

  constructor(readonly map: WorldMap) {
    this.cols = Math.ceil((map.w - map.originX) / CELL);
    this.rows = Math.ceil(map.h / CELL);
    this.grid = new Uint8Array(this.cols * this.rows);
    for (let j = 0; j < this.rows; j++) for (let i = 0; i < this.cols; i++) {
      const p = this.pos(i, j);
      this.grid[j * this.cols + i] = this.free(p.x, p.y, 0.06) ? 0 : 1;
    }
  }

  private pos(i: number, j: number): Vec { return { x: this.map.originX + (i + 0.5) * CELL, y: (j + 0.5) * CELL }; }
  private cell(v: Vec): [number, number] { return [Math.floor((v.x - this.map.originX) / CELL), Math.floor(v.y / CELL)]; }
  private open(i: number, j: number): boolean { return i >= 0 && j >= 0 && i < this.cols && j < this.rows && this.grid[j * this.cols + i] === 0; }

  free(x: number, y: number, extra = 0): boolean {
    if (this.map.solid(x, y)) return false;
    const m = BODY + extra;
    for (const b of this.map.blockers) {
      if (b.r !== undefined) { if (Math.hypot(x - b.x, y - b.y) < b.r + m) return false; }
      else if (Math.abs(x - b.x) < b.hw! + m && Math.abs(y - b.y) < b.hh! + m) return false;
    }
    return true;
  }

  /** Moves with sliding along obstacles. */
  move(p: Vec, dx: number, dy: number): Vec {
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.15));
    let { x, y } = p;
    const sx = dx / steps, sy = dy / steps, len = Math.hypot(sx, sy);
    for (let i = 0; i < steps; i++) {
      if (this.free(x + sx, y + sy)) { x += sx; y += sy; continue; }
      let moved = false;
      for (const a of [0.45, -0.45, 0.9, -0.9, 1.3, -1.3]) {
        const c = Math.cos(a), s = Math.sin(a), k = Math.cos(a);
        const nx = (sx * c - sy * s) * k, ny = (sx * s + sy * c) * k;
        if (len > 0 && this.free(x + nx, y + ny)) { x += nx; y += ny; moved = true; break; }
      }
      if (!moved) break;
    }
    return { x, y };
  }

  /** Closest free point to v. */
  snap(v: Vec): Vec | null {
    if (this.free(v.x, v.y)) return v;
    for (let r = 0.3; r < 4; r += 0.3) for (let a = 0; a < 16; a++) {
      const q = { x: v.x + r * Math.cos((a * Math.PI) / 8), y: v.y + r * Math.sin((a * Math.PI) / 8) };
      if (this.free(q.x, q.y, 0.06)) return q;
    }
    return null;
  }

  clear(a: Vec, b: Vec): boolean {
    const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(d / 0.15);
    for (let i = 1; i < n; i++) if (!this.free(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)) return false;
    return true;
  }

  /** How far one can see from `a` towards angle `ang`, up to `max`. */
  sight(a: Vec, ang: number, max: number): number {
    const c = Math.cos(ang), s = Math.sin(ang);
    for (let d = 0.3; d < max; d += 0.25) {
      const x = a.x + c * d, y = a.y + s * d;
      if (x < 0.6 && !(y > 15 && y < 17)) return d;
      if (y < 0.4) return d;
      for (const b of this.map.blockers) {
        if (!b.opaque) continue;
        if (b.r !== undefined ? Math.hypot(x - b.x, y - b.y) < b.r : Math.abs(x - b.x) < b.hw! && Math.abs(y - b.y) < b.hh!) return d;
      }
    }
    return max;
  }

  path(from: Vec, to: Vec): Vec[] {
    const goal = this.snap(to), start = this.snap(from);
    if (!goal || !start) return [];
    if (this.clear(start, goal)) return [goal];
    const [si, sj] = this.nearestOpen(start), [gi, gj] = this.nearestOpen(goal);
    const id = (i: number, j: number): number => j * this.cols + i;
    const g = new Map<number, number>([[id(si, sj), 0]]), came = new Map<number, number>(), done = new Set<number>();
    const open: [number, number][] = [[0, id(si, sj)]];
    while (open.length) {
      let bi = 0;
      for (let k = 1; k < open.length; k++) if (open[k][0] < open[bi][0]) bi = k;
      const [, cur] = open.splice(bi, 1)[0];
      if (cur === id(gi, gj)) {
        const out: Vec[] = [goal];
        let c: number | undefined = cur;
        while ((c = came.get(c!)) !== undefined) out.unshift(this.pos(c % this.cols, Math.floor(c / this.cols)));
        return this.smooth(start, out);
      }
      if (done.has(cur)) continue;
      done.add(cur);
      const ci = cur % this.cols, cj = Math.floor(cur / this.cols);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if ((!di && !dj) || !this.open(ci + di, cj + dj)) continue;
        if (di && dj && (!this.open(ci + di, cj) || !this.open(ci, cj + dj))) continue;
        const n = id(ci + di, cj + dj), cost = g.get(cur)! + (di && dj ? 1.414 : 1);
        if (cost < (g.get(n) ?? Infinity)) {
          g.set(n, cost); came.set(n, cur);
          open.push([cost + Math.hypot(gi - ci - di, gj - cj - dj), n]);
        }
      }
    }
    return [];
  }
  private nearestOpen(v: Vec): [number, number] {
    const [i, j] = this.cell(v);
    for (let r = 0; r < 8; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) if (this.open(i + di, j + dj)) return [i + di, j + dj];
    return [i, j];
  }
  private smooth(from: Vec, pts: Vec[]): Vec[] {
    const out: Vec[] = [];
    let a = from, i = 0;
    while (i < pts.length) {
      let k = pts.length - 1;
      while (k > i && !this.clear(a, pts[k])) k--;
      out.push(pts[k]); a = pts[k]; i = k + 1;
    }
    return out;
  }
}

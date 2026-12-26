import type { Vec } from '../types';
import { NavGrid, type Blocker, type WorldMap } from '../world/NavGrid';

export interface PropDef { id: string; x: number; y: number; r?: number; box?: [number, number]; opaque?: boolean; fade?: boolean }

/** Same coordinates as PROPS in tools/art/trevi.py. */
export const TREVI_PROPS: PropDef[] = [
  { id: 'lamp1', x: 16.2, y: 11.2, r: 0.35 }, { id: 'lamp2', x: 5.6, y: 12.6, r: 0.35 }, { id: 'lamp3', x: 22.6, y: 17.8, r: 0.35 }, { id: 'lamp4', x: 9.6, y: 21.6, r: 0.35 },
  { id: 'cafe1', x: 2.2, y: 9.4, r: 1.0 }, { id: 'cafe2', x: 2.3, y: 6.4, r: 1.0 }, { id: 'umb1', x: 1.95, y: 6.05, r: 0.3, fade: true },
  { id: 'edicola', x: 4.0, y: 18.9, box: [1.25, 1.0], opaque: true, fade: true }, { id: 'easel', x: 12.4, y: 19.6, r: 0.5 },
  { id: 'plant1', x: 0.8, y: 4.2, r: 0.45 }, { id: 'plant2', x: 0.8, y: 11.9, r: 0.45 }, { id: 'plant3', x: 1.0, y: 18.3, r: 0.45 }, { id: 'plant4', x: 23.6, y: 9.6, r: 0.45 },
  { id: 'bench1', x: 20.2, y: 12.6, box: [0.95, 0.3] }, { id: 'bench2', x: 9.0, y: 14.6, box: [0.3, 0.95] }, { id: 'vespa', x: 2.0, y: 13.4, r: 0.75 },
];
export const TREVI_LAMPS: [number, number, number][] = [[16.2, 11.2, 3.3], [5.6, 12.6, 3.3], [22.6, 17.8, 3.3], [9.6, 21.6, 3.3]];
/** Backdrop rectangle in game pixels, and the size of the tiles it is cut into. */
export const TREVI_RECT = { x: -1728, y: -1220, w: 3456, h: 2944, tile: 864 };
/** Where water.webp sits on the backdrop. Written by tools/art/assemble.py. */
export const TREVI_WATER = { x: -1452, y: 136, w: 1382, h: 668 };
/** Way out: the vaulted passage between the red and the cream house. */
export const TREVI_EXIT: Vec = { x: -1.2, y: 16 };

const N = 2.7;
/** < 1 inside the great basin grown by `o` metres. */
export function basin(x: number, y: number, o: number): number {
  const u = Math.abs(14 - x) / (9 + o);
  const d = Math.max(0, y - 1) / (6.4 + o);
  return Math.pow(u, N) + Math.pow(d, N);
}
/** Height of the ground: the two broad steps around the fountain. */
export function treviHeight(x: number, y: number): number {
  const ramp = (o: number): number => { const v = basin(x, y, o); return v >= 1 ? 0 : Math.min(1, (1 - v) * 14); };
  return 0.14 * ramp(2.0) + 0.16 * ramp(1.35);
}

const blockers: Blocker[] = [
  ...TREVI_PROPS.map((p) => (p.box ? { x: p.x, y: p.y, hw: p.box[0], hh: p.box[1], opaque: p.opaque } : { x: p.x, y: p.y, r: p.r ?? 0.4, opaque: p.opaque })),
  { x: 4.9, y: 3.4, r: 0.95, opaque: true },
  // people who stay where they are all night: Nando, Mr Whitlock and Livia
  { x: 3.3, y: 7.9, r: 0.18 }, { x: 19.0, y: 10.4, r: 0.18 }, { x: 13.25, y: 20.35, r: 0.18 },
];

export const TREVI: WorldMap = {
  w: 26, h: 26, originX: -3, blockers, height: treviHeight,
  solid(x, y) {
    if (x < 0.75) return !(x > -2.6 && y > 15.0 && y < 17.0);
    if (y < 0.6 || x > 24.6 || y > 24.6 || x + y > 45.2) return true;
    if (x > 23.4 && y < 2) return true;
    return basin(x, y, 0.55) < 1;
  },
};
export const createTreviNav = (): NavGrid => new NavGrid(TREVI);

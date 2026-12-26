import type { Dir, Vec } from '../types';

/** One metre is 64 px across and 32 px down on screen; one metre of height is 78.4 px. Matches tools/art/geo.py. */
export const AX = 64;
export const AY = 32;
export const AZ = 78.4;

export const toScreen = (x: number, y: number, z = 0): Vec => ({ x: (y - x) * AX, y: (x + y) * AY - z * AZ });
export const toWorld = (sx: number, sy: number): Vec => ({ x: sy / (2 * AY) - sx / (2 * AX), y: sy / (2 * AY) + sx / (2 * AX) });

/** Turns a direction on the screen (joystick, keys) into a unit direction on the ground. */
export function screenDirToWorld(dx: number, dy: number): Vec {
  const w = toWorld(dx * AX, dy * AX);
  const n = Math.hypot(w.x, w.y) || 1;
  return { x: w.x / n, y: w.y / n };
}

const DIRS: Dir[] = ['e', 'se', 's', 'sw', 'w', 'nw', 'n', 'ne'];
export function dirOf(wx: number, wy: number): Dir {
  // 45° steps on the ground plane; screen south is world (+x,+y)
  const a = Math.atan2(wx + wy, wy - wx);
  return DIRS[(Math.round(a / (Math.PI / 4)) + 8) % 8];
}
/** Only five directions are rendered; the western ones are mirrored. */
export const mirrored = (d: Dir): { d: Dir; flip: boolean } =>
  d === 'sw' ? { d: 'se', flip: true } : d === 'w' ? { d: 'e', flip: true } : d === 'nw' ? { d: 'ne', flip: true } : { d, flip: false };

export const dist = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y);
export const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

import type { Vec } from '../types';

export type Action = 'act' | 'switch' | 'inventory' | 'pause' | 'distract';
const KEYS: Record<string, Action> = { KeyE: 'act', Enter: 'act', Space: 'act', Tab: 'switch', KeyQ: 'switch', KeyI: 'inventory', Escape: 'pause', KeyP: 'pause', KeyF: 'distract' };
const RADIUS = 56;
const DEAD = 0.18;

/** Keyboard, mouse and touch in one place. The joystick appears under the left thumb and only while the player has control. */
export class InputManager {
  enabled = false;
  runToggle = false;
  /** Screen direction, length 0..1. */
  private readonly stick: Vec = { x: 0, y: 0 };
  private readonly keys = new Set<string>();
  private id: number | null = null;
  private origin: Vec = { x: 0, y: 0 };
  private downAt = 0;
  private dragged = false;
  private readonly base: HTMLElement;
  private readonly knob: HTMLElement;
  onAction?: (a: Action) => void;
  onTap?: (clientX: number, clientY: number) => void;
  usesTouch = matchMedia('(pointer: coarse)').matches;

  constructor(surface: HTMLElement, layer: HTMLElement) {
    this.base = document.createElement('div'); this.base.className = 'stick'; this.base.setAttribute('aria-hidden', 'true');
    this.knob = document.createElement('i'); this.base.append(this.knob); layer.append(this.base);
    surface.addEventListener('pointerdown', (e) => this.down(e));
    window.addEventListener('pointermove', (e) => this.moveTo(e), { passive: true });
    window.addEventListener('pointerup', (e) => this.up(e));
    window.addEventListener('pointercancel', (e) => this.up(e, true));
    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.code === 'Tab' && !this.enabled) return;
      if (/^(Arrow|Key[WASD]$|Shift)/.test(e.code)) { this.keys.add(e.code); if (this.enabled) e.preventDefault(); this.touch(false); }
      const a = KEYS[e.code];
      if (a && !e.repeat && (this.enabled || a === 'pause')) { if (this.enabled) e.preventDefault(); this.onAction?.(a); }
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => { this.keys.clear(); this.release(); });
    this.touch(this.usesTouch);
  }
  private touch(v: boolean): void { this.usesTouch = v; document.body.classList.toggle('touch', v); }
  setEnabled(v: boolean): void { this.enabled = v; this.base.classList.toggle('ready', v); if (!v) { this.release(); this.keys.clear(); } }

  private down(e: PointerEvent): void {
    this.touch(e.pointerType !== 'mouse');
    if (!this.enabled || this.id !== null) return;
    this.id = e.pointerId; this.origin = { x: e.clientX, y: e.clientY }; this.downAt = performance.now(); this.dragged = false;
  }
  private moveTo(e: PointerEvent): void {
    if (e.pointerId !== this.id || !this.enabled || e.pointerType === 'mouse') return;
    const dx = e.clientX - this.origin.x, dy = e.clientY - this.origin.y, d = Math.hypot(dx, dy);
    if (!this.dragged) {
      if (d < 9 || this.origin.x > innerWidth * 0.55) return;
      this.dragged = true;
      this.base.classList.add('live');
      this.base.style.left = `${this.origin.x}px`; this.base.style.top = `${this.origin.y}px`;
    }
    const k = Math.min(1, d / RADIUS), m = k < DEAD ? 0 : (k - DEAD) / (1 - DEAD);
    this.stick.x = d ? (dx / d) * m : 0; this.stick.y = d ? (dy / d) * m : 0;
    this.knob.style.transform = `translate(${(dx / (d || 1)) * k * RADIUS}px, ${(dy / (d || 1)) * k * RADIUS}px)`;
  }
  private up(e: PointerEvent, cancelled = false): void {
    if (e.pointerId !== this.id) return;
    const tap = !this.dragged && !cancelled && performance.now() - this.downAt < 450 && Math.hypot(e.clientX - this.origin.x, e.clientY - this.origin.y) < 14;
    this.release();
    if (tap && this.enabled) this.onTap?.(e.clientX, e.clientY);
  }
  private release(): void {
    this.id = null; this.dragged = false; this.stick.x = this.stick.y = 0;
    this.base.classList.remove('live'); this.base.style.left = this.base.style.top = ''; this.knob.style.transform = '';
  }
  /** Current direction on screen and whether the player wants to run. */
  read(): { x: number; y: number; k: number; run: boolean } {
    if (!this.enabled) return { x: 0, y: 0, k: 0, run: false };
    const h = (...c: string[]): number => (c.some((q) => this.keys.has(q)) ? 1 : 0);
    let x = h('ArrowRight', 'KeyD') - h('ArrowLeft', 'KeyA'), y = h('ArrowDown', 'KeyS') - h('ArrowUp', 'KeyW');
    let k = Math.hypot(x, y);
    if (k) { x /= k; y /= k; k = 1; } else { k = Math.hypot(this.stick.x, this.stick.y); if (k) { x = this.stick.x / k; y = this.stick.y / k; } }
    return { x, y, k: k ? Math.max(0.35, k) : 0, run: this.runToggle || h('ShiftLeft', 'ShiftRight') === 1 };
  }
}

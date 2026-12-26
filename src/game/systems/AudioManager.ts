import type { Settings } from '../types';

interface Manifest { loops: Record<string, { start: number; len: number }>; sfx: Record<string, [number, number]> }
export type Track = 'menu' | 'explore' | 'suspense' | 'action' | 'romance';
const DIR = 'assets/audio/';
const LEVEL: Record<string, number> = { menu: 0.75, explore: 0.5, suspense: 0.6, action: 0.6, romance: 0.7, fountain: 0.5, complete: 0.8 };

/** Web Audio mixer. Nothing is created until the first tap, as phones require; tracks load only when they are needed. */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private musicBus!: GainNode;
  private sfxBus!: GainNode;
  private manifest: Manifest | null = null;
  private readonly buffers = new Map<string, Promise<AudioBuffer | null>>();
  private sprite: AudioBuffer | null = null;
  private now: { name: string; src: AudioBufferSourceNode; gain: GainNode } | null = null;
  private amb: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
  private wanted: Track | null = null;
  private ambLevel = 0;

  constructor(private readonly settings: Settings) {
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) void this.ctx.suspend(); else void this.ctx.resume();
    });
  }

  /** Call from a tap, click or key press. Safe to call many times. */
  unlock(): void {
    if (this.ctx) { if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => undefined); return; }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    try { this.ctx = new AC(); } catch { return; }
    const c = this.ctx;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3;
    this.master = c.createGain(); this.musicBus = c.createGain(); this.sfxBus = c.createGain();
    this.musicBus.connect(this.master); this.sfxBus.connect(this.master); this.master.connect(comp); comp.connect(c.destination);
    this.apply();
    void c.resume().catch(() => undefined);
    void this.boot();
  }
  private async boot(): Promise<void> {
    try { this.manifest = (await (await fetch(DIR + 'audio.json')).json()) as Manifest; } catch { return; }
    this.sprite = await this.buffer('sfx');
    if (this.wanted) void this.music(this.wanted);
    if (this.ambLevel) void this.ambience(this.ambLevel);
  }
  private buffer(name: string): Promise<AudioBuffer | null> {
    let p = this.buffers.get(name);
    if (!p) {
      p = fetch(`${DIR}${name}.mp3`).then((r) => { if (!r.ok) throw new Error(name); return r.arrayBuffer(); })
        .then((b) => new Promise<AudioBuffer>((ok, no) => { void this.ctx!.decodeAudioData(b, ok, no); })).catch(() => { this.buffers.delete(name); return null; });
      this.buffers.set(name, p);
    }
    return p;
  }
  apply(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, s = this.settings;
    this.master.gain.setTargetAtTime(s.mute ? 0 : s.master, t, 0.03);
    this.musicBus.gain.setTargetAtTime(s.music, t, 0.03);
    this.sfxBus.gain.setTargetAtTime(s.sfx, t, 0.03);
  }

  async music(name: Track | null, fade = 1.6): Promise<void> {
    this.wanted = name;
    if (!this.ctx || !this.manifest || this.now?.name === name) return;
    const buf = name ? await this.buffer(name) : null;
    if (this.wanted !== name || this.now?.name === name) return;
    const c = this.ctx, old = this.now;
    if (old) {
      old.gain.gain.cancelScheduledValues(c.currentTime); old.gain.gain.setTargetAtTime(0, c.currentTime, fade / 3); old.src.stop(c.currentTime + fade * 1.6);
      // decoded music is large: keep only the calm loop that comes back between scenes
      if (old.name !== 'explore') this.buffers.delete(old.name);
    }
    this.now = null;
    if (!name || !buf) return;
    this.now = { name, ...this.loop(buf, name, this.musicBus, fade) };
  }
  async ambience(level: number): Promise<void> {
    this.ambLevel = level;
    if (!this.ctx || !this.manifest) return;
    if (!this.amb) {
      if (!level) return;
      const b = await this.buffer('fountain');
      if (!b || this.amb || !this.ambLevel) return;
      this.amb = this.loop(b, 'fountain', this.sfxBus, 1);
    }
    this.amb.gain.gain.setTargetAtTime(this.ambLevel * LEVEL.fountain, this.ctx.currentTime, 0.25);
  }
  private loop(buf: AudioBuffer, name: string, bus: GainNode, fade: number): { src: AudioBufferSourceNode; gain: GainNode } {
    const c = this.ctx!, src = c.createBufferSource(), gain = c.createGain(), l = this.manifest!.loops[name];
    src.buffer = buf; src.loop = true;
    if (l) { src.loopStart = l.start; src.loopEnd = Math.min(buf.duration, l.start + l.len); }
    gain.gain.value = 0; gain.gain.setTargetAtTime(LEVEL[name] ?? 0.6, c.currentTime, fade / 3);
    src.connect(gain); gain.connect(bus); src.start(0, l?.start ?? 0);
    return { src, gain };
  }
  async sting(name: 'complete'): Promise<void> {
    if (!this.ctx) return;
    const b = await this.buffer(name);
    if (!b) return;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; g.gain.value = LEVEL[name]; s.connect(g); g.connect(this.musicBus); s.start();
  }
  play(name: string, vol = 1, rate = 1): void {
    if (!this.ctx || !this.sprite || !this.manifest || this.ctx.state !== 'running') return;
    const r = this.manifest.sfx[name];
    if (!r) return;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
    s.buffer = this.sprite; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(this.sfxBus);
    s.start(0, r[0], r[1]);
  }
}

import Phaser from 'phaser';
import { R } from '../GameRegistry';
import dialogue from '../data/dialogue/ch01.json';
import missionData from '../data/missions/ch01.json';
import { Actor } from '../entities/Actor';
import { Agent } from '../entities/Agents';
import { EnemyAgent, type Waypoint } from '../entities/EnemyAgent';
import { createTreviNav, TREVI_EXIT, TREVI_LAMPS, TREVI_PROPS, TREVI_RECT, TREVI_WATER as WATER } from '../maps/TreviMap';
import { trackLoad } from '../systems/AssetLoader';
import { CinematicManager } from '../systems/CinematicManager';
import { DialogueManager } from '../systems/DialogueManager';
import { InventoryManager } from '../systems/InventoryManager';
import { MissionManager } from '../systems/MissionManager';
import { RingPuzzle } from '../systems/PuzzleManager';
import { Skippable } from '../systems/Skippable';
import type { AgentId, DialogueFile, Dir, HotspotDef, MissionDef, SpeakerId, Vec } from '../types';
import { h, wait } from '../ui/dom';
import { HUD } from '../ui/HUD';
import { PuzzleScreen } from '../ui/PuzzleScreen';
import { agentCard, caption, InventoryScreen, LetterScreen, PauseScreen, SuspectScreen } from '../ui/screens';
import { addWater } from '../world/effects';
import { dist, screenDirToWorld, toScreen, toWorld } from '../world/iso';
import type { NavGrid } from '../world/NavGrid';

const DEF = missionData as unknown as MissionDef;
const PEOPLE = ['photographer', 'painter', 'waiter', 'ordo'];
const NOTES = new Set(DEF.notes);
const EXPLORE = ['search', 'symbols', 'disc', 'identify', 'accuse'];
const WATCHER_ROUTE: Waypoint[] = [
  { x: 6.9, y: 16.2, wait: 1.4 }, { x: 11.6, y: 14.0, wait: 2.6, look: { x: 13, y: 9 } }, { x: 17.2, y: 14.2, wait: 2.6, look: { x: 19, y: 9 } },
  { x: 19.6, y: 18.2, wait: 2.8, look: { x: 23, y: 20 } }, { x: 14.6, y: 17.4, wait: 2.4, look: { x: 12, y: 12 } }, { x: 9.8, y: 18.8, wait: 2.6, look: { x: 9, y: 23 } },
];
const HUNTERS: Waypoint[][] = [
  [{ x: 12.6, y: 13.4, wait: 1.3 }, { x: 13.0, y: 18.6, wait: 1.3 }],
  [{ x: 7.4, y: 19.6, wait: 1.5 }, { x: 7.2, y: 12.4, wait: 1.1 }],
  [{ x: 3.2, y: 16.6, wait: 1.8, look: { x: 9, y: 17 } }, { x: 3.7, y: 11.6, wait: 1.6, look: { x: 9, y: 11 } }],
];
const ENTRY: Vec[] = [{ x: 21.5, y: 22.8 }, { x: 11.2, y: 23.8 }, { x: 3.0, y: 22.6 }];
const WHO: Record<SpeakerId, string> = { D: 'D', G: 'G', C: 'phone', N: 'waiter', W: 'whitlock', L: 'livia', R: 'reader' };

interface Offer { id: string; label: string; icon: string; at: Vec; look?: [number, number, number] }

/** Chapter 1 on the map of the Trevi square. The mission data is JSON; this class stages it. */
export class MissionScene extends Phaser.Scene {
  private nav!: NavGrid;
  private cine!: CinematicManager;
  private hud!: HUD;
  private mission!: MissionManager;
  private talk!: DialogueManager;
  private bag!: InventoryManager;
  private agents!: Record<AgentId, Agent>;
  private npc: Partial<Record<string, Actor>> = {};
  private watcher: EnemyAgent | null = null;
  private hunters: EnemyAgent[] = [];
  private marks = new Map<string, Phaser.GameObjects.Image>();
  private fading: { o: Phaser.GameObjects.Image; d: number; x: number; y: number }[] = [];
  private lamps: Phaser.GameObjects.Image[] = [];
  private fog!: Phaser.GameObjects.TileSprite;
  private halo!: Phaser.GameObjects.Image;
  private exitGlow!: Phaser.GameObjects.Image;
  private prints: Phaser.GameObjects.Image[] = [];
  private busy = true;
  private offer: Offer | null = null;
  private goalId: string | null = null;
  private still = 0;
  private distract = 2;
  private saveIn = 20;
  private barks: { el: HTMLElement; a: Actor }[] = [];
  private track!: { ok(): boolean };
  private alive = false;

  constructor() { super('Mission'); }

  preload(): void {
    this.track = trackLoad(this);
    const T = TREVI_RECT;
    for (let r = 0; r < Math.ceil(T.h / T.tile); r++) for (let c = 0; c < T.w / T.tile; c++) this.load.image(`trevi_${c}_${r}`, `environments/trevi_${c}_${r}.webp`);
    this.load.atlas('trevi-props', 'environments/props.webp', 'environments/props.json');
    this.load.image('trevi-water', 'environments/water.webp');
    for (const s of ['diego', 'gozde', ...PEOPLE, 'touristA', 'touristB']) if (!this.textures.exists(s)) this.load.atlas(s, `characters/${s}.webp`, `characters/${s}.json`);
  }

  create(): void {
    if (!this.track.ok()) return;
    this.reset();
    const st = R.state ?? (R.state = MissionManager.fresh(DEF));
    this.nav = createTreviNav();
    this.mission = new MissionManager(DEF, st, R.save, R.loc);
    this.bag = new InventoryManager(st);
    this.talk = new DialogueManager(dialogue as unknown as DialogueFile, st);
    this.buildWorld();
    const mk = (id: AgentId): Agent => { const p = this.nav.snap({ x: st.pos[id][0], y: st.pos[id][1] }) ?? { x: DEF.start[id][0], y: DEF.start[id][1] }; const a = new Agent(this, this.nav, id, p.x, p.y); a.onStep = (q) => this.footstep(q, id); return a; };
    this.agents = { D: mk('D'), G: mk('G') };
    this.buildPeople();
    this.cine = new CinematicManager(this, TREVI_RECT, () => R.settings.reduceMotion);
    this.cine.target = () => toScreen(this.lead.pos.x, this.lead.pos.y);
    this.hud = new HUD();
    this.hud.on = {
      act: () => void this.act(), switch: () => this.swap(), run: () => { R.input.runToggle = !R.input.runToggle; this.drawHud(); }, distract: () => void this.useDistraction(),
      bag: () => this.openBag(), pause: () => this.openPause(), objective: () => this.openPause('objectives'),
    };
    this.mission.onStep = () => { this.drawHud(); this.refreshMarks(); };
    R.input.runToggle = false;
    R.input.onAction = (a) => { if (a === 'pause') this.escape(); else if (!R.ui.blocked && !this.busy) { if (a === 'act') void this.act(); if (a === 'switch') this.swap(); if (a === 'inventory') this.openBag(); if (a === 'distract') void this.useDistraction(); } };
    R.input.onTap = (x, y) => this.tapped(x, y);
    const onResize = (): void => { this.cine.fit(); };
    this.scale.on('resize', onResize);
    this.events.once('shutdown', () => { this.alive = false; this.scale.off('resize', onResize); this.hud.destroy(); R.input.setEnabled(false); R.input.onAction = undefined; R.input.onTap = undefined; this.barks.forEach((b) => b.el.remove()); });
    this.alive = true;
    this.refreshMarks(); this.drawHud(); this.cine.snap();
    void this.begin();
  }
  private reset(): void {
    this.npc = {}; this.watcher = null; this.hunters = []; this.marks = new Map(); this.fading = []; this.lamps = []; this.prints = []; this.busy = true; this.offer = null; this.goalId = null; this.distract = 2; this.barks = []; this.saveIn = 20;
  }
  private get lead(): Agent { return this.agents[this.mission.state.agent]; }
  private get mate(): Agent { return this.agents[this.mission.state.agent === 'D' ? 'G' : 'D']; }

  // ---------------------------------------------------------------- world
  private buildWorld(): void {
    const T = TREVI_RECT;
    this.cameras.main.setBackgroundColor(0x05070f);
    for (let r = 0; r < Math.ceil(T.h / T.tile); r++) for (let c = 0; c < T.w / T.tile; c++) this.add.image(T.x + c * T.tile, T.y + r * T.tile, `trevi_${c}_${r}`).setOrigin(0).setDepth(-1000);
    const frames = this.textures.get('trevi-props');
    addWater(this, 'trevi-water', WATER.x, WATER.y, WATER.w, WATER.h);
    for (const p of TREVI_PROPS) {
      const g = toScreen(p.x, p.y), o = this.add.image(g.x, g.y - 130, 'trevi-props', frames.has(p.id) ? p.id : undefined).setDepth((p.x + p.y) * 32);
      if (p.fade) this.fading.push({ o, d: (p.x + p.y) * 32, x: p.x, y: p.y });
    }
    for (const [x, y, z] of TREVI_LAMPS) { const g = toScreen(x, y, z + 0.1); this.lamps.push(this.add.image(g.x, g.y, 'fx-glow').setScale(1.5).setAlpha(0.6).setBlendMode('ADD').setDepth((x + y) * 32 + 1)); }
    // a soft pool of light under whoever is being played, and lamplight at the end of the passage
    this.halo = this.add.image(0, 0, 'fx-glow').setScale(1.15, 0.58).setAlpha(0.42).setBlendMode('ADD').setDepth(-892);
    const ex = toScreen(-1.4, 16, 1.2); this.exitGlow = this.add.image(ex.x, ex.y, 'fx-glow').setScale(1.0, 1.5).setAlpha(0.35).setBlendMode('ADD').setDepth(-891);
    const c = toScreen(14, 5.5);
    if (!R.settings.reduceMotion) {
      this.add.particles(0, 0, 'fx-dot', { x: { min: c.x - 640, max: c.x + 520 }, y: { min: c.y - 260, max: c.y + 200 }, lifespan: 4200, frequency: 260, quantity: 1, scale: { start: 0.3, end: 1.8 }, alpha: { start: 0.09, end: 0 }, speedY: { min: -26, max: -10 }, speedX: { min: -8, max: 14 }, tint: 0xbfeeee, blendMode: 'ADD', maxAliveParticles: 24 }).setDepth(330);
      this.add.particles(0, 0, 'fx-leaf', { x: { min: -900, max: 1200 }, y: { min: -300, max: 700 }, lifespan: 7000, frequency: 900, quantity: 1, scale: { min: 0.7, max: 1.2 }, alpha: { values: [0, 0.8, 0.8, 0] }, speedY: { min: 22, max: 46 }, speedX: { min: -46, max: -12 }, rotate: { start: 0, end: 540 }, maxAliveParticles: 12 }).setDepth(3000);
      this.add.particles(0, 0, 'fx-dot', { x: { min: -900, max: 1200 }, y: { min: -200, max: 900 }, lifespan: 5000, frequency: 400, quantity: 1, scale: { min: 0.12, max: 0.3 }, alpha: { values: [0, 0.6, 0] }, speed: { min: 4, max: 16 }, tint: 0xffd9a0, blendMode: 'ADD', maxAliveParticles: 16 }).setDepth(2990);
    }
    this.fog = this.add.tileSprite(0, T.y + T.h - 170, T.w, 256, 'fx-fog').setScale(1, 2.6).setAlpha(0.32).setDepth(3100).setTileScale(3, 1);
    // footprints that lead from the old drain to the man with the newspaper
    for (let i = 0; i < 9; i++) { const t = i / 8, x = 10.2 - 3.5 * t, y = 17.5 + 0.12 * Math.sin(i * 1.7) + (i % 2 ? 0.14 : -0.14), g = toScreen(x, y); this.prints.push(this.add.image(g.x, g.y, 'fx-print').setRotation(-0.46).setFlipX(true).setDepth(-895).setAlpha(0.35 + 0.4 * t).setVisible(false)); }
  }
  private person(id: string, sheet: string, x: number, y: number, face: Dir, rest = 'idle'): Actor { const a = new Actor(this, this.nav, { sheet, x, y, face, rest }); this.npc[id] = a; return a; }
  private buildPeople(): void {
    this.person('waiter', 'waiter', 3.3, 7.9, 'se'); this.person('whitlock', 'photographer', 19.0, 10.4, 'nw'); this.person('livia', 'painter', 13.25, 20.35, 'n');
    if (!this.mission.reached('lift')) this.person('reader', 'ordo', 6.5, 17.35, 'se', 'read');
  }
  private refreshMarks(): void {
    this.marks.forEach((m) => m.destroy()); this.marks.clear();
    for (const d of DEF.hotspots) {
      if (!this.offerFor(d)) continue;
      const tall = d.id === 'whitlock' || d.id === 'livia' || d.id === 'reader' || d.id === 'waiter', n = this.npc[d.id];
      const g = tall && n ? toScreen(n.pos.x, n.pos.y, 2.35) : d.look ? toScreen(d.look[0], d.look[1], d.look[2] + 0.4) : toScreen(d.at[0], d.at[1], 0.6);
      const m = this.add.image(g.x, g.y, 'fx-mark').setDepth(3200).setScale(NOTES.has(d.id) || d.id === 'coin' ? 0.62 : 0.95);
      if (NOTES.has(d.id) || d.id === 'coin') m.setTint(0xbfd8ff);
      if (!R.settings.reduceMotion) this.tweens.add({ targets: m, y: g.y - 9, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      this.marks.set(d.id, m);
    }
    const on = this.mission.at('identify', 'accuse'); this.prints.forEach((p) => p.setVisible(on));
  }

  // ---------------------------------------------------------------- flow
  private async begin(): Promise<void> {
    const m = this.mission, s = m.step;
    void R.audio.ambience(0.6); void R.audio.music(s === 'lift' ? 'suspense' : s === 'escape' ? 'action' : 'explore', 3);
    if (!m.state.flags.intro) { await this.opening(); m.state.flags.intro = true; m.store(); }
    else if (s === 'lift') { await this.startLift(); void R.ui.fade(false); }
    else if (s === 'escape') { this.startEscape(); void R.ui.fade(false); }
    else { void R.ui.fade(false, 900); }
    this.control(true);
    if (s === 'arrive') this.hud.hint(R.t(R.input.usesTouch ? 'hud.move' : 'hud.moveKeys'), 9000);
    if (matchMedia('(pointer: coarse) and (orientation: portrait)').matches && !m.state.flags.rot) { m.state.flags.rot = true; R.ui.toast(R.t('ui.rotateHint'), 'plain', 5000); }
    if (s === 'disc') this.openPuzzle();
  }
  private async opening(): Promise<void> {
    const c = new Skippable(), top = toScreen(14, 0, 9), square = toScreen(15, 9);
    R.ui.letterbox(true); this.hud.show(false);
    const D = this.agents.D, G = this.agents.G; D.setAlpha(0); G.lookAt({ x: 14, y: 4 });
    const crowd = [[16.8, 9.6, 'touristA', 'n'], [17.5, 9.9, 'touristB', 'nw'], [11.0, 11.8, 'touristB', 'ne'], [10.3, 11.2, 'touristA', 'e'], [15.2, 13.0, 'touristB', 's'], [20.4, 10.8, 'touristA', 'nw'], [8.0, 11.0, 'touristB', 'n']]
      .map(([x, y, t, f]) => new Actor(this, this.nav, { sheet: t as string, x: x as number, y: y as number, face: f as Dir, speed: 0.8 }));
    void this.cine.focus(top, 1.25, 1); await wait(60); this.cine.snap();
    await R.ui.fade(false, 1200);
    const t = caption(R.t('intro.trevi'), 'place');
    void this.cine.focus(square, 0.98, 6200);
    await c.wait(2600); t.gone();
    crowd.forEach((a, i) => { const e = [[24, 12], [23, 21], [9, 23.5], [6, 23], [20, 23], [24, 14], [3, 15.8]][i]; a.goTo({ x: e[0], y: e[1] }); this.tweens.add({ targets: { v: 1 }, v: 0, delay: 1600 + i * 330, duration: 1300, onUpdate: (tw) => a.setAlpha(tw.getValue() ?? 0) }); });
    this.crowd = crowd;
    await c.wait(4200);
    if (!c.skipped) { void this.cine.focus(this.above(G.pos), 1.45, 1500); await c.wait(1300); await c.until(agentCard('G', 4300)); }
    D.setAlpha(1); D.lookAt(G.pos);
    if (!c.skipped) { void this.cine.focus(this.above(D.pos), 1.45, 1700); D.walkTo({ x: 20.4, y: 21.2 }); await c.wait(1500); await c.until(agentCard('D', 4300)); }
    document.querySelectorAll('.intro-card').forEach((e) => e.remove());
    c.end(); this.crowd.forEach((a) => a.destroy()); this.crowd = [];
    D.stop(); D.setAlpha(1); G.lookAt(D.pos);
    R.ui.letterbox(false); await this.cine.release(c.skipped ? 1 : 1300);
  }
  private crowd: Actor[] = [];

  /** Hands control to the player, or takes it away for a scene. */
  private control(on: boolean): void {
    this.busy = !on; R.input.setEnabled(on); this.hud.show(on);
    if (!on) { this.agents.D.stop(); this.agents.G.stop(); this.offer = null; }
    this.drawHud();
  }
  /** Runs a story beat with the player's control suspended, then saves. */
  private async scene_(f: () => Promise<void>): Promise<void> {
    if (this.busy) return;
    this.control(false);
    try { await f(); } finally { if (this.alive) { this.control(true); this.store(); this.refreshMarks(); } }
  }
  private store(): boolean {
    const p = this.mission.state.pos, D = this.agents.D.pos, G = this.agents.G.pos;
    if (!this.mission.at('lift', 'escape')) { p.D = [+D.x.toFixed(2), +D.y.toFixed(2)]; p.G = [+G.x.toFixed(2), +G.y.toFixed(2)]; }
    return this.mission.store();
  }
  private above(v: Vec): Vec { const g = toScreen(v.x, v.y); const port = this.scale.height > this.scale.width; return { x: g.x, y: g.y - 70 + (port ? 90 : 70) }; }

  private actorOf(s: SpeakerId): Actor | undefined { return s === 'D' || s === 'G' ? this.agents[s] : this.npc[WHO[s]]; }
  private async converse(name: string, o: { focus?: Vec; zoom?: number; keep?: boolean } = {}): Promise<void> {
    const mid = { x: (this.agents.D.pos.x + this.agents.G.pos.x) / 2, y: (this.agents.D.pos.y + this.agents.G.pos.y) / 2 };
    const f = o.focus ?? mid;
    void this.cine.focus(o.keep ? { x: f.x, y: f.y } : this.above(f), o.zoom ?? 1.3, 900);
    let call = false;
    await this.talk.play(name, {
      speaker: (s) => { for (const a of [this.agents.D, this.agents.G, ...Object.values(this.npc)]) if (a && a.pose === 'talk') a.pose = null; if (s) { const a = this.actorOf(s); if (a && (a.pose === null || a.pose === 'talk')) a.pose = 'talk'; } },
      command: async (cmd, skipping) => {
        if (cmd === 'phone') { call = true; this.agents.G.pose = 'tech'; }
        else if (cmd === 'hangup') { call = false; this.agents.G.pose = null; }
        else if (cmd.startsWith('item ')) this.give(cmd.slice(5));
        else if (cmd === 'letter') await new Promise<void>((r) => { new LetterScreen(r).open(); });
        else if (cmd === 'ambush') await this.ambush(skipping);
      },
    });
    if (call) this.agents.G.pose = null;
    if (this.alive) await this.cine.release(500);
  }
  private give(id: string): void {
    if (!this.bag.add(id)) return;
    R.audio.play(id === 'note' || id === 'letter' ? 'paper' : 'pickup'); R.ui.toast(R.t('hud.newItem', { name: R.t(`item.${id}.t`) }), 'gold');
  }

  // ---------------------------------------------------------------- interactions
  private offerFor(d: HotspotDef): Offer | null {
    const m = this.mission, st = m.state, at = { x: d.at[0], y: d.at[1] };
    const mk = (act: string, icon: string): Offer => ({ id: d.id, label: R.t(`act.${act}`), icon, at, look: d.look });
    const exploring = m.at(...EXPLORE);
    if (d.id === 'waiter') return m.at('escape') ? (st.flags.trayUsed ? null : mk('drinks', 'talk')) : exploring ? mk('talk', 'talk') : null;
    if (d.id === 'ace') return m.at('search') ? mk('examine', 'eye') : null;
    if (d.id in DEF.symbols) return m.at('symbols') && !st.symbols.includes(d.id) ? mk('examine', 'eye') : null;
    if (NOTES.has(d.id)) return exploring && !st.notes.includes(d.id) ? mk('read', 'eye') : null;
    if (d.id === 'coin') return exploring && !st.flags.coin1 && !st.flags.coin2 ? mk('coin', 'coin') : null;
    if (d.id === 'whitlock' && m.at('escape')) return this.flashUsed ? null : mk('photo', 'eye');
    if (d.id in DEF.suspects) return m.at('identify') && !st.observed.includes(d.id) ? mk('observe', 'eye') : m.at('accuse') ? mk('accuse', 'eye') : null;
    return null;
  }
  private flashUsed = false;
  /** One private chat becomes available with each stage of the evening. */
  private nextChat(): string | null {
    const n = this.mission.state.chats.length, stage = EXPLORE.indexOf(this.mission.step);
    const allowed = stage < 0 ? 0 : [1, 2, 3, 4, 4][stage];
    return n < Math.min(allowed, DEF.chats.length) ? DEF.chats[n] : null;
  }
  private findOffer(): Offer | null {
    const p = this.lead.pos, m = this.mission;
    if (m.at('lift')) {
      const w = this.watcher;
      return w && dist(p, w.pos) < 1.3 && w.sees(p, this.lead.gait === 'sneak') === 0 ? { id: 'take', label: R.t('act.take'), icon: 'hand', at: w.pos } : null;
    }
    let best: Offer | null = null, bd = 99;
    for (const d of DEF.hotspots) { const q = dist(p, { x: d.at[0], y: d.at[1] }); if (q < d.r && q < bd) { const o = this.offerFor(d); if (o) { best = o; bd = q; } } }
    if (best) return best;
    if (m.at('disc')) return { id: 'disc', label: R.t('act.open'), icon: 'hand', at: p };
    if (this.still > 0.9 && this.nextChat() && dist(p, this.mate.pos) < 2.2) return { id: 'chat', label: R.t('act.chat'), icon: 'talk', at: this.mate.pos };
    return null;
  }
  private async act(): Promise<void> {
    if (this.busy || R.ui.blocked || !this.offer) return;
    const o = this.offer; this.goalId = null;
    if (o.id === 'take') return this.scene_(() => this.takeKey());
    if (o.id === 'disc') { this.openPuzzle(); return; }
    if (o.id === 'chat') return this.scene_(() => this.chat());
    if (o.id === 'waiter') return this.mission.at('escape') ? this.useTray() : this.scene_(() => this.askWaiter());
    if (o.id === 'whitlock' && this.mission.at('escape')) return this.useFlash();
    if (o.id === 'ace') return this.scene_(() => this.findDisc());
    if (o.id in DEF.symbols) return this.scene_(() => this.readStatue(o));
    if (NOTES.has(o.id)) return this.scene_(() => this.readNote(o));
    if (o.id === 'coin') return this.scene_(() => this.tossCoin());
    if (o.id in DEF.suspects) { if (this.mission.at('accuse')) this.openSuspects(); else return this.scene_(() => this.observe(o.id)); }
  }
  private async gather(at: Vec, near?: Vec): Promise<void> {
    const L = this.lead, M = this.mate, a = Math.atan2(L.pos.y - at.y, L.pos.x - at.x) + 0.75, r = near ? 1.15 : 1.2;
    const spot = near ? { x: at.x + Math.cos(a) * r, y: at.y + Math.sin(a) * r } : { x: L.pos.x + 0.9, y: L.pos.y + 0.75 };
    L.lookAt(at); M.gait = 'walk';
    await Promise.race([M.walkTo(this.nav.snap(spot) ?? M.pos), wait(1500)]);
    M.stop(); M.lookAt(at);
  }
  private async withPerson(id: string, name: string): Promise<void> {
    const n = this.npc[id]!, was = n.heading;
    await this.gather(n.pos, n.pos);
    const read = n.pose; n.lookAt(this.lead.pos);
    if (id === 'reader') n.heading = was;
    await this.converse(name, { focus: { x: (n.pos.x + this.lead.pos.x) / 2, y: (n.pos.y + this.lead.pos.y) / 2 } });
    n.heading = was; n.pose = read;
  }
  private async askWaiter(): Promise<void> {
    const st = this.mission.state;
    if (!st.flags.waiter) { await this.withPerson('waiter', 'waiter'); st.flags.waiter = true; } else await this.withPerson('waiter', this.mission.at('search') ? 'waiter2' : 'waiter3');
  }
  private async findDisc(): Promise<void> {
    const at = { x: 4.9, y: 3.4 };
    await this.gather(at); this.agents.G.pose = 'examine';
    await this.converse('ace', { focus: { x: 4.5, y: 4.2 } }); this.agents.G.pose = null;
    this.mission.advance('symbols'); this.mission.state.flags.canSwitch = true;
    R.audio.play('unlock', 0.5); this.hud.hint(R.t('hud.switchTip'), 8000);
  }
  private async lookUp(o: Offer): Promise<Vec> {
    const [x, y, z] = o.look!, g = toScreen(x, y, z), port = this.scale.height > this.scale.width;
    this.lead.lookAt({ x, y }); this.mate.lookAt({ x, y });
    return { x: g.x, y: g.y + (port ? 170 : 120) };
  }
  private async readStatue(o: Offer): Promise<void> {
    const st = this.mission.state, f = await this.lookUp(o);
    if (st.agent === 'G') { await this.converse(`${o.id}G`, { focus: f, zoom: 1.4, keep: true }); this.hud.hint(R.t('hud.needDiego'), 6000); return; }
    await this.converse(o.id, { focus: f, zoom: 1.4, keep: true });
    if (!st.symbols.includes(o.id)) st.symbols.push(o.id);
    R.audio.play('pickup'); R.ui.toast(R.t('hud.symbol', { name: R.t(`sym.${DEF.symbols[o.id]}`) }), 'gold'); this.drawHud();
    if (st.symbols.length === 3) { await this.converse('three'); this.mission.advance('disc'); st.rings = RingPuzzle.scramble(DEF.ring, DEF.solution); setTimeout(() => this.openPuzzle(), 60); }
  }
  private async readNote(o: Offer): Promise<void> {
    const st = this.mission.state, f = await this.lookUp(o), low = o.look![2] < 1;
    if (low) this.lead.pose = 'examine';
    await this.converse(`n_${o.id}`, low ? { focus: this.lead.pos } : { focus: f, zoom: 1.3, keep: true });
    this.lead.pose = null;
    if (!st.notes.includes(o.id)) st.notes.push(o.id);
    R.audio.play('paper'); R.ui.toast(R.t('hud.newNote', { n: st.notes.length, t: DEF.notes.length, name: R.t(`note.${o.id}.t`) }), 'gold');
    if (st.notes.length === DEF.notes.length) R.ach.unlock('notes');
  }
  private async tossCoin(): Promise<void> {
    const st = this.mission.state; await this.gather({ x: 18.6, y: 6.4 });
    this.mate.lookAt(this.lead.pos);
    await this.converse('coin');
    const n = st.flags.coin2 ? 2 : 1, from = toScreen(this.agents.D.pos.x, this.agents.D.pos.y, 1.6);
    this.agents.D.lookAt({ x: 22, y: 12 }); this.agents.D.pose = 'celebrate';
    for (let i = 0; i < n; i++) {
      const to = toScreen(18.2 - i * 0.7, 5.2, 0.4), c = this.add.image(from.x, from.y, 'fx-coin').setDepth(3300);
      this.tweens.add({ targets: c, x: to.x, duration: 950, onUpdate: (tw) => { const k = tw.progress; c.y = from.y + (to.y - from.y) * k - 260 * k * (1 - k); c.scaleX = Math.cos(k * 22); }, onComplete: () => { c.destroy(); R.audio.play('plip'); const r = this.add.ellipse(to.x, to.y, 12, 6).setStrokeStyle(2, 0xd8ffff, 0.9).setDepth(-980); this.tweens.add({ targets: r, scale: 5, alpha: 0, duration: 1100, onComplete: () => r.destroy() }); } });
      R.audio.play('coin'); await wait(420);
    }
    await wait(1100); this.agents.D.pose = null; R.ach.unlock('coin');
  }
  private async chat(): Promise<void> {
    const id = this.nextChat(); if (!id) return;
    this.lead.lookAt(this.mate.pos); this.mate.lookAt(this.lead.pos);
    await this.converse(id); const st = this.mission.state; st.chats.push(id); st.rel += 1;
    if (st.chats.length === DEF.chats.length) R.ach.unlock('talk');
  }
  private openPuzzle(): void {
    if (this.busy || !this.mission.at('disc') || R.ui.blocked) return;
    this.control(false); this.lead.pose = 'tech';
    const st = this.mission.state, p = new RingPuzzle(DEF.ring, DEF.solution, st.rings);
    const s = new PuzzleScreen(p, Object.values(DEF.symbols), () => this.mission.store(), () => void this.discOpened());
    s.onBack = () => { s.close(); this.lead.pose = null; this.control(true); };
    s.open();
  }
  private async discOpened(): Promise<void> {
    this.lead.pose = null; void R.audio.music('suspense', 3);
    await this.converse('opened');
    const st = this.mission.state; st.agent = 'G'; this.mission.advance('identify'); void R.audio.music('explore', 4);
    this.control(true); this.store(); this.refreshMarks();
  }
  private async observe(id: string): Promise<void> {
    const st = this.mission.state;
    if (st.agent !== 'G') { this.hud.hint(R.t('hud.needGozde'), 5000); return; }
    await this.withPerson(id, id);
    if (!st.observed.includes(id)) st.observed.push(id);
    R.audio.play('paper'); this.drawHud();
    if (st.observed.length === 3) { this.mission.advance('accuse'); setTimeout(() => this.openSuspects(), 80); }
  }
  private openSuspects(): void {
    if (this.busy || R.ui.blocked) return;
    this.control(false);
    const s = new SuspectScreen(DEF, (id) => void this.accuse(id));
    s.onBack = () => { s.close(); this.control(true); };
    s.open();
  }
  private async accuse(id: string): Promise<void> {
    const st = this.mission.state;
    if (id !== DEF.watcher) {
      st.stats.wrong++; const n = this.npc[id]!; await R.ui.fade(true, 350);
      const q = this.nav.snap({ x: n.pos.x + 0.9, y: n.pos.y + 0.9 })!; this.agents.G.teleport(q.x, q.y); const r = this.nav.snap({ x: q.x + 1.1, y: q.y - 0.2 })!; this.agents.D.teleport(r.x, r.y); this.cine.snap(); void R.ui.fade(false, 350);
      await this.withPerson(id, id === 'whitlock' ? 'wrongW' : 'wrongL'); this.control(true); this.store(); return;
    }
    if (st.stats.wrong === 0) R.ach.unlock('sharp');
    await this.converse('right');
    await R.ui.fade(true, 500); this.mission.advance('lift'); await this.startLift(); await R.ui.fade(false, 600);
    this.control(true); this.mission.store();
  }

  // ---------------------------------------------------------------- the lift
  private async startLift(): Promise<void> {
    this.mission.state.agent = 'G'; this.npc.reader?.destroy(); delete this.npc.reader; this.watcher?.destroy();
    this.watcher = new EnemyAgent(this, this.nav, WATCHER_ROUTE, { range: 6.2, half: 0.55, near: 1.75, fill: 1.15 });
    (this.watcher as { speedK: number }).speedK = 0.66;
    this.placeLift(); void R.audio.music('suspense', 2); this.refreshMarks();
    this.hud.hint(R.t('hud.tailTip'), 9000);
  }
  private placeLift(): void {
    this.watcher!.resetTo(0); this.agents.G.teleport(4.0, 14.6); this.agents.G.lookAt(this.watcher!.pos); this.agents.D.teleport(15.6, 20.9); this.agents.D.face('nw');
    this.distract = 2; R.input.runToggle = false; this.cine.snap(); this.drawHud();
  }
  private async useDistraction(): Promise<void> {
    if (this.busy || !this.mission.at('lift') || this.distract <= 0 || !this.watcher) return;
    this.distract--; const D = this.agents.D; D.lookAt(this.watcher.pos); D.pose = 'celebrate';
    this.watcher.lure(D.pos, 5.2); this.watcher.alarm = 0;
    this.bark(D, R.t(`dlg.distract${2 - this.distract}.01`)); this.drawHud();
    await wait(3600); if (this.alive) D.pose = null;
  }
  private async spotted(): Promise<void> {
    const st = this.mission.state; this.control(false); this.watcher!.frozen = true; this.watcher!.pose = 'alert'; this.watcher!.lookAt(this.agents.G.pos);
    R.audio.play('alert'); this.cine.shake(); R.ui.toast(R.t('hud.spotted')); this.agents.G.pose = 'react'; st.stats.spotted++;
    await wait(1100); await this.converse(st.stats.spotted % 2 ? 'spotted1' : 'spotted2');
    await R.ui.fade(true, 400); this.agents.G.pose = null; this.watcher!.frozen = false; this.watcher!.pose = null; this.placeLift(); await R.ui.fade(false, 400);
    this.control(true); this.mission.store();
  }
  private async takeKey(): Promise<void> {
    const w = this.watcher!; w.frozen = true; w.showCone(false); R.audio.play('pickup');
    this.agents.G.lookAt(w.pos); this.agents.G.pose = 'examine'; await wait(500); this.agents.G.pose = null;
    if (this.mission.state.stats.spotted === 0) R.ach.unlock('ghost');
    // she walks away as if nothing had happened
    const D = this.agents.D, G = this.agents.G, meet = this.nav.snap({ x: 17.6, y: 19.8 })!;
    await R.ui.fade(true, 450); w.destroy(); this.watcher = null; G.teleport(meet.x, meet.y); const q = this.nav.snap({ x: meet.x - 1.1, y: meet.y + 0.8 })!; D.teleport(q.x, q.y); D.lookAt(G.pos); G.lookAt(D.pos); this.cine.snap(); await R.ui.fade(false, 450);
    await this.converse('lifted');
    this.mission.advance('escape'); this.startEscape(false);
  }
  private async ambush(skipping: boolean): Promise<void> {
    R.audio.play('alert'); void R.audio.music('action', 1); this.spawnHunters();
    this.hunters.forEach((e, i) => { e.frozen = true; e.showCone(false); e.teleport(ENTRY[i].x, ENTRY[i].y); });
    if (skipping) return;
    this.agents.D.pose = 'react'; this.hunters.forEach((e) => { e.frozen = false; e.gait = 'walk'; });
    this.cameoWalk = true; this.hunters.forEach((e, i) => e.goTo({ x: [18, 11.4, 4.2][i], y: [22.2, 20.8, 21][i] }));
    void this.cine.focus(this.above({ x: 9.5, y: 21.5 }), 0.95, 900); await wait(2400); this.agents.D.pose = null; this.cameoWalk = false;
    void this.cine.focus(this.above(this.agents.G.pos), 1.3, 700); await wait(650);
  }
  private cameoWalk = false;

  // ---------------------------------------------------------------- the escape
  private spawnHunters(): void {
    this.hunters.forEach((e) => e.destroy());
    this.hunters = HUNTERS.map((r) => { const e = new EnemyAgent(this, this.nav, r, { range: 5.0, half: 0.5, near: 1.0, fill: 1.5 }); e.chases = true; return e; });
  }
  private startEscape(place = true): void {
    this.mission.state.agent = 'D'; this.flashUsed = false; this.mission.state.flags.trayUsed = false;
    this.spawnHunters(); this.hunters.forEach((e) => e.resetTo(0));
    if (place) { const a = this.nav.snap({ x: 18.6, y: 20.4 })!; this.agents.D.teleport(a.x, a.y); this.agents.G.teleport(a.x + 0.7, a.y + 0.8); this.agents.D.lookAt({ x: 5, y: 16 }); this.cine.snap(); }
    R.input.runToggle = false; void R.audio.music('action', 1); this.refreshMarks(); this.drawHud(); this.hud.hint(R.t('hud.escapeTip'), 9000);
  }
  private async caught(): Promise<void> {
    const st = this.mission.state; this.control(false); st.stats.caught++;
    this.hunters.forEach((e) => { e.frozen = true; }); R.audio.play('alert'); this.cine.shake(300, 0.006); R.ui.toast(R.t('hud.caught')); this.agents.D.pose = 'react';
    await wait(900); await this.converse(st.stats.caught % 2 ? 'caught1' : 'caught2'); await R.ui.fade(true, 400); this.agents.D.pose = null; this.startEscape(); await R.ui.fade(false, 400); this.control(true); this.mission.store();
  }
  private useFlash(): void {
    this.flashUsed = true; const n = this.npc.whitlock!; this.bark(this.agents.D, R.t('dlg.flash.01'));
    setTimeout(() => { if (!this.alive) return; this.bark(n, R.t('dlg.flash.02')); R.audio.play('shutter'); if (!R.settings.reduceMotion) this.cameras.main.flash(420, 255, 250, 235); const e = this.nearestHunter(n.pos); if (e) n.lookAt(e.pos); this.hunters.forEach((q) => q.stun(7)); }, 900);
    this.refreshMarks();
  }
  private useTray(): void {
    this.mission.state.flags.trayUsed = true; const n = this.npc.waiter!; this.bark(this.agents.D, R.t('dlg.tray.01'));
    setTimeout(() => { if (!this.alive) return; this.bark(n, R.t('dlg.tray.02'), 5200); R.audio.play('coin', 1, 0.7); R.audio.play('click', 1, 0.6); this.cine.shake(160, 0.002); this.hunters.forEach((q, i) => { q.lure(n.pos, 7.5); q.goTo({ x: 5.3 + i * 0.7, y: 8.4 + i * 0.6 }); }); }, 900);
    this.refreshMarks();
  }
  private nearestHunter(p: Vec): EnemyAgent | undefined { return [...this.hunters].sort((a, b) => dist(a.pos, p) - dist(b.pos, p))[0]; }
  private async escaped(): Promise<void> {
    this.control(false); this.hunters.forEach((e) => { e.frozen = true; }); R.audio.play('engine');
    this.mission.store(); await R.ui.fade(true, 700); this.scene.start('Epilogue');
  }

  // ---------------------------------------------------------------- input and interface
  private swap(): void {
    if (this.busy || !this.canSwitch()) return;
    const st = this.mission.state; st.agent = st.agent === 'D' ? 'G' : 'D'; this.lead.stop(); this.mate.stop(); this.still = 0; R.audio.play('whoosh', 0.35); this.drawHud();
  }
  private canSwitch(): boolean { return !!this.mission.state.flags.canSwitch && this.mission.at(...EXPLORE); }
  private tapped(cx: number, cy: number): void {
    if (this.busy || R.ui.blocked) return;
    const dpr = this.scale.width / innerWidth, w = this.cameras.main.getWorldPoint(cx * dpr, cy * dpr);
    let hit: Offer | null = null, bd = 74 / Math.min(1, this.cameras.main.zoom / dpr);
    for (const d of DEF.hotspots) { const o = this.offerFor(d), m = this.marks.get(d.id), n = this.npc[d.id]; if (!o) continue; const pts: Vec[] = [toScreen(d.at[0], d.at[1])]; if (m) pts.push(m); if (n) pts.push(toScreen(n.pos.x, n.pos.y, 1)); for (const p of pts) { const q = Math.hypot(p.x - w.x, p.y - w.y); if (q < bd) { bd = q; hit = o; } } }
    if (hit) {
      if (this.offer?.id === hit.id) { void this.act(); return; }
      this.goalId = hit.id; const n = this.npc[hit.id], t = n && !(hit.id === 'waiter') ? { x: n.pos.x + 0.8, y: n.pos.y + 0.8 } : hit.at; this.travel(t); return;
    }
    const mate = toScreen(this.mate.pos.x, this.mate.pos.y, 1);
    if (this.offer?.id === 'chat' && Math.hypot(mate.x - w.x, mate.y - w.y) < bd) { void this.act(); return; }
    this.goalId = null; const g = toWorld(w.x, w.y), s = this.nav.snap(g); if (!s) return;
    this.travel(s); const p = toScreen(s.x, s.y), r = this.add.ellipse(p.x, p.y, 26, 13).setStrokeStyle(2.5, 0xffd98a, 0.9).setDepth(-870); this.tweens.add({ targets: r, scale: 1.7, alpha: 0, duration: 520, onComplete: () => r.destroy() });
  }
  private travel(t: Vec): void { const L = this.lead; L.goTo(t, () => { if (this.goalId) { const id = this.goalId; this.goalId = null; this.offer = this.findOffer(); if (this.offer?.id === id) void this.act(); } }); }
  private drawHud(): void {
    if (!this.hud) return; const m = this.mission, lift = m.at('lift');
    this.hud.set({ objective: m.objective(), agent: m.state.agent, canSwitch: this.canSwitch(), sneak: lift, distract: lift ? this.distract : null, suspicion: lift && this.watcher ? this.watcher.alarm : null, prompt: this.offer ? { label: this.offer.label, icon: this.offer.icon } : null });
  }
  private freeze(open: () => void): void { if (this.busy || R.ui.blocked) return; this.control(false); open(); }
  private openBag(): void { this.freeze(() => { const s = new InventoryScreen(this.mission); s.onBack = () => { s.close(); this.control(true); }; s.open(); }); }
  private openPause(tab: 'objectives' | null = null): void { this.freeze(() => { this.store(); const s = new PauseScreen(this.mission, () => void R.ui.fade(true, 500).then(() => { this.scene.start('MainMenu', { gate: false }); }), tab); s.onBack = () => { s.close(); this.control(true); }; s.open(); }); }
  private escape(): void { const t = R.ui.top; if (t) { if (t.onBack) t.onBack(); else t.close(); } else this.openPause(); }
  private footstep(a: Actor, id: AgentId): void {
    const near = dist(a.pos, this.lead.pos), v = (a === this.lead ? 0.42 : 0.2 * Math.max(0, 1 - near / 6)) * (a.gait === 'sneak' ? 0.35 : 1);
    if (v > 0.03) R.audio.play(`${id === 'D' ? 'step' : 'heel'}${Math.floor(Math.random() * 4)}`, v, 0.94 + Math.random() * 0.12);
  }
  /** A line spoken without stopping the action. */
  private bark(a: Actor, text: string, ms = 3400): void {
    this.barks.forEach((b) => b.el.remove()); this.barks = []; this.hud.hint(null);
    const el = h('div.bark', null, text); R.ui.layer.append(el); const b = { el, a }; this.barks.push(b);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); this.barks = this.barks.filter((q) => q !== b); }, 300); }, ms);
  }
  private toClient(p: Vec): Vec { const c = this.cameras.main, k = innerWidth / this.scale.width; return { x: (p.x - c.worldView.x) * c.zoom * k, y: (p.y - c.worldView.y) * c.zoom * k }; }

  override update(time: number, delta: number): void {
    if (!this.alive) return;
    const dt = Math.min(0.05, delta / 1000), L = this.lead, M = this.mate, m = this.mission;
    if (!R.ui.blocked) m.state.time += Math.min(1, delta / 1000);
    if (!this.busy) {
      this.saveIn -= dt; if (this.saveIn <= 0) { this.saveIn = 20; this.store(); }
      const i = R.input.read(), sneakable = m.at('lift');
      L.gait = i.run ? (sneakable ? 'sneak' : 'run') : 'walk';
      if (i.k > 0) { const w = screenDirToWorld(i.x, i.y); L.drive(w.x, w.y, i.k, dt); this.goalId = null; } else if (!L.travelling) L.drive(0, 0, 0, dt);
      this.still = L.moving ? 0 : this.still + dt;
      if (!sneakable) M.follow(L, dt);
      if (m.at('arrive') && dist(this.agents.D.pos, this.agents.G.pos) < 2.3) { void this.scene_(async () => { this.agents.G.lookAt(L.pos); L.lookAt(this.agents.G.pos); await this.converse('meet'); m.advance('search'); }); }
      if (sneakable && this.watcher) { if (!this.watcher.frozen) { this.watcher.think(dt, L.pos, L.gait === 'sneak' || !L.moving); if (this.watcher.alarm >= 1) void this.spotted(); } }
      if (m.at('escape')) { let got = false; for (const e of this.hunters) got = e.think(dt, L.pos, false) || got; if (L.pos.x < 0.2 && L.pos.y > 14.8 && L.pos.y < 17.2) void this.escaped(); else if (got) void this.caught(); }
      this.offer = this.busy ? null : this.findOffer(); this.drawHud();
    } else if (this.cameoWalk) this.hunters.forEach((e) => e.update(dt));
    if (this.mission.at('arrive') && !this.busy) this.agents.G.stop();
    if (!(m.at('arrive'))) M.update(dt); else { this.agents.G.stop(); this.agents.G.update(dt); }
    L.update(dt);
    if (m.at('arrive') && L !== this.agents.D) this.agents.D.update(dt);
    Object.values(this.npc).forEach((n) => n?.update(dt)); this.crowd.forEach((n) => n.update(dt));
    // scenery
    const hp = toScreen(L.pos.x, L.pos.y); this.halo.setPosition(hp.x, hp.y); this.exitGlow.setAlpha(m.at('escape') ? 0.75 + 0.25 * Math.sin(time / 260) : 0.35);
    for (const f of this.fading) { const hide = [L, M].some((a) => { const g = toScreen(a.pos.x, a.pos.y); return (a.pos.x + a.pos.y) * 32 < f.d && Math.abs(g.x - f.o.x) < 105 && g.y > f.o.y - 110; }); f.o.alpha += ((hide ? 0.4 : 1) - f.o.alpha) * Math.min(1, dt * 7); }
    if (!R.settings.reduceMotion) { this.lamps.forEach((l, i) => l.setAlpha(0.56 + 0.05 * Math.sin(time / 170 + i * 2) + 0.03 * Math.sin(time / 61 + i))); this.fog.tilePositionX = time * 0.006; }
    this.fountainIn -= dt; if (this.fountainIn < 0) { this.fountainIn = 0.4; const d = dist(L.pos, { x: 14, y: 6 }); void R.audio.ambience(Math.max(0.12, 1 - d / 19) * (this.talk.active ? 0.5 : 1)); }
    this.cine.update(delta);
    if (this.offer) { const o = this.offer, n = this.npc[o.id], g = o.id === 'chat' ? toScreen(M.pos.x, M.pos.y, 2.15) : n ? toScreen(n.pos.x, n.pos.y, 2.7) : toScreen(L.pos.x, L.pos.y, 2.2); this.hud.moveTag(this.toClient(g)); }
    for (const b of this.barks) { const p = this.toClient(toScreen(b.a.pos.x, b.a.pos.y, 2.2)); b.el.style.transform = `translate(${Math.round(Math.max(130, Math.min(innerWidth - 130, p.x)))}px,${Math.round(Math.max(90, p.y))}px) translate(-50%,-100%)`; }
  }
  private fountainIn = 0;
  /** Read-only view for the automated playthrough in scripts/. */
  inspect(): unknown {
    const c = this.cameras.main, w = (x: number, y: number, z = 0): Vec => this.toClient(toScreen(x, y, z));
    return { step: this.mission.step, busy: this.busy, agent: this.mission.state.agent, D: this.agents.D.pos, G: this.agents.G.pos, offer: this.offer?.id ?? null, watcher: this.watcher && { pos: this.watcher.pos, mode: this.watcher.mode, alarm: this.watcher.alarm, moving: this.watcher.moving, h: this.watcher.heading }, hunters: this.hunters.map((e) => ({ pos: e.pos, mode: e.mode, alarm: e.alarm, h: e.heading })), zoom: c.zoom, exit: TREVI_EXIT, flash: this.flashUsed, state: this.mission.state, lead: w(this.lead.pos.x, this.lead.pos.y) };
  }
}

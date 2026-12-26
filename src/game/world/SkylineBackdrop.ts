import Phaser from 'phaser';
import { R } from '../GameRegistry';

export type Foreground = 'menu' | 'none' | 'terrace' | 'car';
export const SKYLINE_ASSETS = (s: Phaser.Scene): void => {
  for (const k of ['city', 'duo', 'lean', 'car', 'rail']) if (!s.textures.exists(k)) s.load.image(k, `backgrounds/${k}.webp`);
};
interface Layer { o: Phaser.GameObjects.Image | Phaser.GameObjects.TileSprite; x: number; y: number; p: number }

/** Rome at night in parallax layers: sky, stars, moon, clouds, city, haze and the terrace. Recomposes itself for any screen. */
export class SkylineBackdrop {
  private layers: Layer[] = [];
  private objs: Phaser.GameObjects.GameObject[] = [];
  private clouds: Phaser.GameObjects.TileSprite[] = [];
  private haze: Phaser.GameObjects.TileSprite[] = [];
  private stars: Phaser.GameObjects.Image[] = [];
  /** -1..1, eased towards the pointer or set by a cinematic. */
  pan = 0;
  lift = 0;
  private cur = { x: 0, y: 0 };
  private readonly relayout = (): void => this.build();

  constructor(private readonly s: Phaser.Scene, private fg: Foreground) {
    this.build();
    s.scale.on('resize', this.relayout);
    s.events.once('shutdown', () => s.scale.off('resize', this.relayout));
  }
  setForeground(f: Foreground): void { this.fg = f; this.build(); }

  private build(): void {
    this.objs.forEach((o) => o.destroy()); this.objs = []; this.layers = []; this.clouds = []; this.haze = []; this.stars = [];
    const s = this.s, W = s.scale.width, H = s.scale.height, wide = W > H;
    const keep = <T extends Phaser.GameObjects.GameObject>(o: T): T => { this.objs.push(o); return o; };
    const sky = keep(s.add.graphics());
    sky.fillGradientStyle(0x060a1c, 0x060a1c, 0x14204a, 0x14204a, 1).fillRect(0, 0, W, H * 0.38);
    sky.fillGradientStyle(0x14204a, 0x14204a, 0x6b3f52, 0x7a4a48, 1).fillRect(0, H * 0.38, W, H * 0.4);
    sky.fillStyle(0x090d1c).fillRect(0, H * 0.77, W, H * 0.3);
    const rnd = new Phaser.Math.RandomDataGenerator(['roma']), u = Math.min(W, H) / 780;
    for (let i = 0; i < 90; i++) { const st = keep(s.add.image(rnd.frac() * W, rnd.frac() * H * 0.5, 'fx-dot').setScale(rnd.realInRange(0.10, 0.34) * u).setAlpha(rnd.realInRange(0.2, 0.9))); this.stars.push(st); }
    const mx = W * (wide ? 0.9 : 0.8), my = H * (wide ? 0.17 : 0.33);
    const add = (o: Layer['o'], p: number): void => { this.layers.push({ o, x: o.x, y: o.y, p }); };
    add(keep(s.add.image(mx, my, 'fx-glow').setScale(1.8 * u).setAlpha(0.5).setTint(0xcfdcff).setBlendMode('ADD')), 6 * u);
    const moon = keep(s.add.graphics({ x: mx, y: my })); moon.fillStyle(0xf4ecd8).fillCircle(0, 0, 25 * u); moon.fillStyle(0xd8cdb6, 0.55).fillCircle(-7 * u, -5 * u, 5 * u).fillCircle(8 * u, 4 * u, 7 * u).fillCircle(1 * u, 13 * u, 4 * u);
    for (const [y, k, a] of [[0.16, 1.5, 0.45], [0.34, 1.1, 0.5]] as const) { const c = keep(s.add.tileSprite(W / 2, H * y, W, 256, 'fx-fog').setScale(1, k * u).setAlpha(a)); c.setTileScale(1.7 * u + 0.4, 1); this.clouds.push(c); }
    // the city: big enough to dominate, always covering the full width
    const img = s.textures.get('city').getSourceImage(), k = wide ? Math.max((W * 1.14) / img.width, (H * 0.6) / img.height) : (H * 0.5) / img.height;
    const cx = W * (wide && this.fg === 'menu' ? 0.63 : 0.5);
    let x = cx; const half = (img.width * k) / 2, slack = W * 0.03;
    if (x - half > -slack) x = half - slack; if (x + half < W + slack) x = W + slack - half;
    const groundY = H * (wide ? 0.78 : 0.63);
    add(keep(s.add.image(x, groundY, 'city').setOrigin(0.5, 0.80).setScale(k)), 16 * u);
    for (const [y, a] of [[0.72, 0.4], [0.86, 0.5]] as const) { const f = keep(s.add.tileSprite(W / 2, H * y * (wide ? 1 : 0.86), W, 256, 'fx-fog').setScale(1, 1.1 * u).setAlpha(a).setTint(0xc9b6c8)); f.setTileScale(2 * u + 0.3, 1); this.haze.push(f); }
    if (this.fg === 'none') return;
    const floorY = H * (wide ? 0.90 : 0.76);
    const dusk = keep(s.add.graphics()); dusk.fillGradientStyle(0x05070f, 0x05070f, 0x05070f, 0x05070f, 0, 0, 0.94, 0.94).fillRect(0, floorY - H * 0.17, W, H * 0.17); dusk.fillStyle(0x05070f, 0.94).fillRect(0, floorY - 1, W, H - floorY + 2);
    const put = (key: string, px: number, ph: number, fy: number, p: number, ox = 0.5): void => { const t = s.textures.get(key).getSourceImage(); add(keep(s.add.image(px, fy, key).setOrigin(ox, 1).setScale(ph / t.height)), p); };
    const railH = H * (wide ? 0.20 : 0.105), rail = s.textures.get('rail').getSourceImage();
    const r = keep(s.add.tileSprite(W / 2, floorY + railH * 0.12, W * 1.1, rail.height, 'rail').setOrigin(0.5, 1)); r.setScale(1, railH / rail.height); r.setTileScale(railH / rail.height, 1); add(r, 26 * u);
    if (this.fg === 'menu') {
      if (wide) { put('car', W * 0.86, H * 0.40, H * 1.0, 44 * u); put('duo', W * 0.585, H * 0.64, H * 0.985, 38 * u); }
      else { put('car', W * 0.70, H * 0.135, floorY + H * 0.012, 40 * u); put('duo', W * 0.27, H * 0.27, floorY + H * 0.016, 36 * u); }
    }
    if (this.fg === 'terrace') { if (wide) { put('car', W * 0.93, H * 0.42, H * 1.03, 44 * u); put('lean', W * 0.5, H * 0.80, H * 1.03, 36 * u); } else { put('car', W * 0.93, H * 0.16, H * 0.70, 40 * u); put('lean', W * 0.44, H * 0.42, H * 0.80, 36 * u); } }
  }
  update(t: number, dt: number): void {
    const calm = R.settings.reduceMotion, k = 1 - Math.exp(-dt / 700);
    this.cur.x += ((calm ? 0 : this.pan) - this.cur.x) * k; this.cur.y += ((calm ? 0 : this.lift) - this.cur.y) * k;
    for (const l of this.layers) l.o.setPosition(l.x - this.cur.x * l.p, l.y - this.cur.y * l.p);
    if (calm) return;
    this.clouds.forEach((c, i) => { c.tilePositionX = t * (0.004 + i * 0.003); });
    this.haze.forEach((c, i) => { c.tilePositionX = -t * (0.006 + i * 0.004); });
    const st = this.stars[Math.floor(t / 60) % this.stars.length]; if (st) st.setAlpha(0.25 + 0.65 * Math.abs(Math.sin(t / 900 + st.x)));
  }
}

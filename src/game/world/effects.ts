import Phaser from 'phaser';
import { R } from '../GameRegistry';

/** Small helper textures, painted once at start-up. */
export function createEffectTextures(scene: Phaser.Scene): void {
  const make = (key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): void => {
    if (scene.textures.exists(key)) return;
    const t = scene.textures.createCanvas(key, w, h); if (!t) return;
    draw(t.getContext()); t.refresh();
  };
  const radial = (c: CanvasRenderingContext2D, w: number, h: number, stops: [number, string][]): void => {
    c.save(); c.scale(1, h / w);
    const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    stops.forEach(([o, s]) => g.addColorStop(o, s)); c.fillStyle = g; c.fillRect(0, 0, w, w); c.restore();
  };
  make('fx-shadow', 84, 42, (c) => radial(c, 84, 42, [[0, 'rgba(0,0,0,.85)'], [0.45, 'rgba(0,0,0,.55)'], [1, 'rgba(0,0,0,0)']]));
  make('fx-glow', 256, 256, (c) => radial(c, 256, 256, [[0, 'rgba(255,214,150,.75)'], [0.18, 'rgba(255,190,110,.30)'], [0.5, 'rgba(255,170,90,.08)'], [1, 'rgba(255,160,80,0)']]));
  make('fx-dot', 16, 16, (c) => radial(c, 16, 16, [[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,.5)'], [1, 'rgba(255,255,255,0)']]));
  make('fx-leaf', 14, 10, (c) => { c.fillStyle = '#b9813a'; c.beginPath(); c.ellipse(7, 5, 6.5, 3.4, 0.2, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#7a4c20'; c.beginPath(); c.moveTo(1, 5); c.lineTo(13, 5); c.stroke(); });
  make('fx-print', 14, 8, (c) => { c.fillStyle = 'rgba(8,10,20,.8)'; c.beginPath(); c.ellipse(8.5, 4, 5, 2.6, 0, 0, Math.PI * 2); c.ellipse(2.4, 4, 2, 1.8, 0, 0, Math.PI * 2); c.fill(); });
  make('fx-coin', 16, 16, (c) => { c.fillStyle = '#f0c15c'; c.beginPath(); c.arc(8, 8, 6.5, 0, 7); c.fill(); c.strokeStyle = '#fff0c0'; c.lineWidth = 1.5; c.stroke(); });
  make('fx-mark', 44, 44, (c) => {
    c.translate(22, 22); c.rotate(Math.PI / 4); c.shadowColor = 'rgba(255,190,90,.9)'; c.shadowBlur = 9; c.fillStyle = '#ffd98a'; c.fillRect(-7, -7, 14, 14); c.shadowBlur = 0; c.fillStyle = '#8a5a1c'; c.fillRect(-3.2, -3.2, 6.4, 6.4);
  });
  make('fx-fog', 512, 256, (c) => {
    // soft blobs drawn with wrap-around so the texture tiles sideways
    let s = 7; const rnd = (): number => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 46; i++) {
      const r = 40 + rnd() * 75, x = rnd() * 512, y = 128 + (rnd() - 0.5) * 100;
      for (const dx of [-512, 0, 512]) { const g = c.createRadialGradient(x + dx, y, 0, x + dx, y, r); g.addColorStop(0, 'rgba(190,205,240,.13)'); g.addColorStop(1, 'rgba(190,205,240,0)'); c.fillStyle = g; c.fillRect(x + dx - r, y - r, r * 2, r * 2); }
    }
  });
}

const FRAG = `
#define SHADER_NAME WATER_FS
precision mediump float;
uniform sampler2D uMainSampler;
uniform float uTime;
uniform vec4 uRect;
varying vec2 outTexCoord;
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec4 m=texture2D(uMainSampler,outTexCoord);
  if(m.a<.02){gl_FragColor=vec4(0.);return;}
  vec2 px=uRect.xy+vec2(outTexCoord.x,1.-outTexCoord.y)*uRect.zw;
  vec2 w=vec2(px.y/64.-px.x/128.,px.y/64.+px.x/128.);
  float t=uTime;
  float a=n(w*3.2+vec2(t*.55,-t*.35)),b=n(w*3.6+vec2(-t*.45,t*.5)+7.);
  float c=pow(1.-abs(a-b),14.);
  float g=pow(1.-abs(n(w*7.+vec2(t*.7,t*.2))-n(w*6.4-vec2(t*.5,t*.6))),18.);
  float surf=min(m.g,m.r);
  float fall=clamp(m.r-m.g,0.,1.);
  float s=n(vec2(px.x*.16,px.y*.020-t*3.2))*n(vec2(px.x*.31+9.,px.y*.045-t*4.6));
  vec3 col=surf*(c*vec3(.10,.22,.21)+g*vec3(.17,.21,.18))+fall*pow(s,1.3)*vec3(.42,.56,.60);
  gl_FragColor=vec4(col*m.a,0.);
}`;

/** Moving light on the basin and running cascades, drawn only where the water mask is painted. */
export class WaterPipeline extends Phaser.Renderer.WebGL.Pipelines.SinglePipeline {
  rect: [number, number, number, number] = [0, 0, 1, 1];
  private t = 0;
  constructor(game: Phaser.Game) { super({ game, fragShader: FRAG }); }
  onPreRender(): void { this.t = R.settings.reduceMotion ? this.t + 0.003 : this.game.loop.time / 1000; this.set1f('uTime', this.t % 600); this.set4f('uRect', ...this.rect); }
}
export function addWater(scene: Phaser.Scene, key: string, x: number, y: number, w: number, h: number): void {
  const r = scene.renderer;
  if (!(r instanceof Phaser.Renderer.WebGL.WebGLRenderer)) return;
  const p = r.pipelines.has('Water') ? r.pipelines.get('Water') : r.pipelines.add('Water', new WaterPipeline(scene.game));
  (p as WaterPipeline).rect = [x, y, w, h];
  scene.add.image(x, y, key).setOrigin(0).setDisplaySize(w, h).setDepth(-990).setPipeline('Water');
}

import type { Beat, DialogueFile, SaveData, SpeakerId } from '../types';
import { DialogueBox, faceUrl } from '../ui/DialogueBox';
import { R } from '../GameRegistry';

export interface DialogueHooks { command?: (cmd: string, skipping: boolean, box: DialogueBox) => Promise<void> | void; speaker?: (s: SpeakerId | null) => void; right?: SpeakerId; left?: SpeakerId }

/** Plays conversations described in JSON: lines, choices with consequences, and stage directions. */
export class DialogueManager {
  active = false;
  constructor(private readonly file: DialogueFile, private readonly state: SaveData | null) {}

  async play(name: string, hooks: DialogueHooks = {}): Promise<void> {
    const beats = this.file[name];
    if (!beats) throw new Error(`Unknown dialogue: ${name}`);
    this.active = true;
    this.preload(beats);
    const cast = beats.flatMap((b) => ('s' in b ? [b.s] : 'choice' in b ? b.choice.flatMap((c) => c.then.map((l) => l.s)) : []));
    const npc = cast.find((s) => s !== 'D' && s !== 'G' && s !== 'C');
    const first = cast.find((s) => s === 'D' || s === 'G') ?? null;
    const left = hooks.left ?? (npc ? first : 'D'), right = hooks.right ?? npc ?? 'G';
    const box = new DialogueBox({ left, right });
    box.onSpeaker = hooks.speaker;
    let skipping = false;
    box.onSkip = () => { skipping = true; box.flush(); };
    try {
      for (const b of beats) {
        if ('do' in b) {
          if (b.do === 'phone') box.setSides('D', 'C');
          else if (b.do === 'hangup') box.setSides('D', 'G');
          if (b.do === 'phone' && !skipping) R.audio.play('phone');
          await hooks.command?.(b.do, skipping, box);
        } else if ('choice' in b) {
          skipping = false;
          const c = b.choice[await box.choose(b.choice)];
          if (this.state) { this.state.rel += c.rel; if (c.flag) this.state.flags[c.flag] = true; }
          for (const l of c.then) if (!skipping) await box.say(l);
        } else if (!skipping) await box.say(b);
      }
    } finally { box.destroy(); hooks.speaker?.(null); this.active = false; }
  }
  private preload(beats: Beat[]): void {
    const urls = new Set<string>();
    for (const b of beats) { if ('s' in b) urls.add(faceUrl(b.s, b.m)); else if ('choice' in b) for (const c of b.choice) for (const l of c.then) urls.add(faceUrl(l.s, l.m)); }
    urls.forEach((u) => { new Image().src = u; });
  }
}

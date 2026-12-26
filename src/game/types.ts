export type Lang = 'en' | 'es' | 'tr';
export type AgentId = 'D' | 'G';
export type Dir = 's' | 'se' | 'e' | 'ne' | 'n' | 'nw' | 'w' | 'sw';
export interface Vec { x: number; y: number }
export type Mood = 'neutral' | 'smile' | 'laugh' | 'smirk' | 'serious' | 'alarm' | 'soft';
export type SpeakerId = 'D' | 'G' | 'C' | 'N' | 'W' | 'L' | 'R';

export interface Line { s: SpeakerId; m: Mood; k: string }
export interface Choice { k: string; rel: number; flag?: string; then: Line[] }
export interface ChoiceBeat { choice: Choice[] }
export interface CommandBeat { do: string }
export type Beat = Line | ChoiceBeat | CommandBeat;
export type DialogueFile = Record<string, Beat[]>;

export interface HotspotDef { id: string; at: [number, number]; r: number; look?: [number, number, number] }
export interface MissionDef {
  id: string; chapter: number; start: { D: [number, number]; G: [number, number] };
  steps: string[]; secondary: string[]; notes: string[]; chats: string[];
  symbols: Record<string, string>; solution: string[]; ring: string[];
  suspects: Record<string, SpeakerId>; watcher: string; hotspots: HotspotDef[];
}

export interface SaveData {
  v: 1; mission: string; step: string; agent: AgentId;
  pos: { D: [number, number]; G: [number, number] };
  items: string[]; notes: string[]; symbols: string[]; observed: string[]; chats: string[];
  flags: Record<string, boolean>; rel: number; time: number; rings: [number, number, number];
  stats: { wrong: number; spotted: number; caught: number }; at: number;
}
export interface MissionResult { time: number; rank: number; rel: number; secondary: string[]; flags: Record<string, boolean> }
export interface Profile { v: 1; achievements: string[]; completed: Record<string, MissionResult> }
export interface Settings {
  v: 1; lang: Lang; master: number; music: number; sfx: number; mute: boolean;
  textSpeed: 'slow' | 'normal' | 'instant'; reduceMotion: boolean;
}

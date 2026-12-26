import type { SaveData } from '../types';

export interface ItemDef { id: string; icon: string }
/** Every item the prologue can give. Names and descriptions live in the language files under item.<id>. */
export const ITEMS: ItemDef[] = [{ id: 'disc', icon: 'disc' }, { id: 'note', icon: 'note' }, { id: 'letter', icon: 'letter' }, { id: 'key', icon: 'key' }, { id: 'phone', icon: 'phone' }];

export class InventoryManager {
  constructor(private readonly state: SaveData) {}
  has(id: string): boolean { return this.state.items.includes(id); }
  add(id: string): boolean { if (this.has(id)) return false; this.state.items.push(id); return true; }
  list(): ItemDef[] { return ITEMS.filter((i) => this.has(i.id)); }
}

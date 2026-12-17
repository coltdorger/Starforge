import { NODE_LIST } from '../data/map';
import { SAVE_VERSION } from './engine';
import type { GameState } from './types';

const KEY = 'starforge.save.v1';

export function saveGame(s: GameState): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}

export function loadGame(): GameState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as GameState;
    if (s.version !== SAVE_VERSION || NODE_LIST.some(n=>!s.nodes[n.id])) return null;
    return s;
  } catch {
    return null;
  }
}

export function incompatibleSave(){
  try { return !!localStorage.getItem(KEY) && !loadGame(); } catch { return false; }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}

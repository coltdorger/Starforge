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
    if (s.version !== SAVE_VERSION) return null;
    // Existing campaigns keep their armies, orders in transit and manual queues.
    for (const n of NODE_LIST) s.nodes[n.id] ??= {
      owner: n.kind === 'sea' ? 'none' : 'human', fort: 0, fortHours: 0, capture: 0, queue: [], strike: 0
    };
    return s;
  } catch {
    return null;
  }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}

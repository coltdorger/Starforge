// Small helpers shared by the rules modules.

import type { GameState, LogEntry } from '../../src/game/types';

/** Deterministic random number in [0, 1), driven by the seed stored in the game state. */
export function rand(s: GameState): number {
  s.rng = (s.rng + 0x6d2b79f5) | 0;
  let t = s.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function pick<T>(s: GameState, list: T[]): T {
  return list[Math.floor(rand(s) * list.length)];
}

export function addLog(s: GameState, msg: string, kind: LogEntry['kind'] = 'info'): void {
  s.log.push({ hour: s.hour, msg, kind });
  if (s.log.length > 80) s.log.splice(0, s.log.length - 80);
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/** "A", "A and B", "A, B and C". */
export function listNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

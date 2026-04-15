import type { Game } from './types';

const STORAGE_KEY = 'rami-tunisien.game.v1';
const CURRENT_VERSION = 1;

interface Envelope {
  version: number;
  savedAt: string;
  game: Game;
}

export function saveGame(game: Game): void {
  if (typeof window === 'undefined') return;
  try {
    const envelope: Envelope = {
      version: CURRENT_VERSION,
      savedAt: new Date().toISOString(),
      game,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
  } catch {
    /* ignore quota / serialization errors */
  }
}

export function loadGame(): Game | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Envelope;
    if (parsed.version !== CURRENT_VERSION) return null;
    return parsed.game;
  } catch {
    return null;
  }
}

export function clearGame(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(STORAGE_KEY);
}

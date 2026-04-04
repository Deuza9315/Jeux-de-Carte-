import type { GameTarget } from './types';
import type { BotDifficulty } from './ai';

export interface Opponent {
  name: string;
  isBot: boolean;
}

export interface GameConfig {
  playerName: string;
  opponents: Opponent[];
  maxScore: GameTarget;
  ramiModeEnabled: boolean;
  botDifficulty: BotDifficulty;
}

export const DEFAULT_BOT_NAMES = ['Sami', 'Leïla', 'Hamid'];

export const DEFAULT_CONFIG: GameConfig = {
  playerName: 'Toi',
  opponents: [{ name: 'Sami', isBot: true }],
  maxScore: 701,
  ramiModeEnabled: true,
  botDifficulty: 'medium',
};

const STORAGE_KEY = 'rami-tunisien.config.v1';

export function loadConfig(): GameConfig {
  if (typeof window === 'undefined') return DEFAULT_CONFIG;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<GameConfig> & {
      botName?: string;
      botNames?: unknown;
    };

    let opponents: Opponent[] = [];
    if (Array.isArray(parsed.opponents)) {
      opponents = parsed.opponents
        .filter(
          (o): o is Opponent =>
            !!o && typeof o === 'object' && typeof o.name === 'string',
        )
        .map((o) => ({ name: o.name, isBot: !!o.isBot }));
    } else if (Array.isArray(parsed.botNames)) {
      opponents = (parsed.botNames as unknown[])
        .filter((n): n is string => typeof n === 'string' && n.trim().length > 0)
        .map((name) => ({ name, isBot: true }));
    } else if (parsed.botName) {
      opponents = [{ name: parsed.botName, isBot: true }];
    }
    const clamped = opponents.slice(0, 3);

    const difficulty: BotDifficulty =
      parsed.botDifficulty === 'easy' ||
      parsed.botDifficulty === 'medium' ||
      parsed.botDifficulty === 'hard'
        ? parsed.botDifficulty
        : DEFAULT_CONFIG.botDifficulty;

    return {
      playerName: parsed.playerName ?? DEFAULT_CONFIG.playerName,
      opponents: clamped.length > 0 ? clamped : DEFAULT_CONFIG.opponents,
      maxScore:
        parsed.maxScore === 701 || parsed.maxScore === 1001
          ? parsed.maxScore
          : DEFAULT_CONFIG.maxScore,
      ramiModeEnabled: parsed.ramiModeEnabled ?? DEFAULT_CONFIG.ramiModeEnabled,
      botDifficulty: difficulty,
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function saveConfig(cfg: GameConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    /* ignore */
  }
}

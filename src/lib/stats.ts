export interface Stats {
  roundsPlayed: number;
  roundsWon: number;
  roundsLost: number;
  totalPenalty: number;
  bestRoundPenalty: number | null;
  worstRoundPenalty: number | null;
  ramiSecWins: number;
  ramiSecLosses: number;
  gamesPlayed: number;
  gamesLost: number;
  lastPlayedAt: string | null;
}

export const EMPTY_STATS: Stats = {
  roundsPlayed: 0,
  roundsWon: 0,
  roundsLost: 0,
  totalPenalty: 0,
  bestRoundPenalty: null,
  worstRoundPenalty: null,
  ramiSecWins: 0,
  ramiSecLosses: 0,
  gamesPlayed: 0,
  gamesLost: 0,
  lastPlayedAt: null,
};

const STORAGE_KEY = 'rami-tunisien.stats.v1';

export function loadStats(): Stats {
  if (typeof window === 'undefined') return EMPTY_STATS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_STATS;
    const parsed = JSON.parse(raw) as Partial<Stats>;
    return { ...EMPTY_STATS, ...parsed };
  } catch {
    return EMPTY_STATS;
  }
}

export function saveStats(stats: Stats): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    /* ignore */
  }
}

export function resetStats(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(STORAGE_KEY);
}

export interface RoundOutcome {
  playerWon: boolean;
  penalty: number;
  ramiSec: boolean;
  gameOver: boolean;
  playerLostGame: boolean;
}

export function recordRoundOutcome(
  stats: Stats,
  outcome: RoundOutcome,
): Stats {
  const next: Stats = {
    ...stats,
    roundsPlayed: stats.roundsPlayed + 1,
    roundsWon: stats.roundsWon + (outcome.playerWon ? 1 : 0),
    roundsLost: stats.roundsLost + (outcome.playerWon ? 0 : 1),
    totalPenalty: stats.totalPenalty + outcome.penalty,
    bestRoundPenalty:
      stats.bestRoundPenalty === null ||
      outcome.penalty < stats.bestRoundPenalty
        ? outcome.penalty
        : stats.bestRoundPenalty,
    worstRoundPenalty:
      stats.worstRoundPenalty === null ||
      outcome.penalty > stats.worstRoundPenalty
        ? outcome.penalty
        : stats.worstRoundPenalty,
    ramiSecWins:
      stats.ramiSecWins + (outcome.ramiSec && outcome.playerWon ? 1 : 0),
    ramiSecLosses:
      stats.ramiSecLosses + (outcome.ramiSec && !outcome.playerWon ? 1 : 0),
    gamesPlayed: stats.gamesPlayed + (outcome.gameOver ? 1 : 0),
    gamesLost: stats.gamesLost + (outcome.playerLostGame ? 1 : 0),
    lastPlayedAt: new Date().toISOString(),
  };
  return next;
}

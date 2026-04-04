/**
 * Rami Tunisien — Modèles de données
 */

export type Suit = 'Cœur' | 'Pique' | 'Carreau' | 'Trèfle';

export const SUITS: readonly Suit[] = [
  'Cœur',
  'Pique',
  'Carreau',
  'Trèfle',
] as const;

export interface Card {
  id: string;
  suit: Suit | null;
  value: number;
  points: number;
  isJoker: boolean;
  representedValue?: number;
  representedSuit?: Suit;
}

export type CombinationType = 'set' | 'run';

export interface Combination {
  type: CombinationType;
  cards: Card[];
}

export interface Player {
  id: string;
  name: string;
  hand: Card[];
  scoreInHand: number;
  hasOpened: boolean;
  currentPoseScore: number;
  totalScore: number;
  isBot: boolean;
}

export type GameTarget = 701 | 1001;

export interface Game {
  id: string;
  deck: Card[];
  discardPile: Card[];
  board: Combination[];
  players: Player[];
  currentPlayerIndex: number;
  currentThreshold: number;
  maxScore: GameTarget;
  round: number;
  hasDrawn: boolean;
  drewFromDiscard: boolean;
  ramiModeEnabled: boolean;
  turnStartOpened: Record<string, boolean>;
}

export const DEFAULT_THRESHOLD = 71;
export const DEFAULT_MAX_SCORE: GameTarget = 701;

export function basePoints(value: number, isJoker: boolean): number {
  if (isJoker) return 10;
  if (value === 1) return 10;
  if (value >= 10) return 10;
  return value;
}

let cardIdCounter = 0;
export function createCard(
  suit: Suit | null,
  value: number,
  isJoker = false,
): Card {
  cardIdCounter += 1;
  return {
    id: `c${cardIdCounter}`,
    suit,
    value,
    points: basePoints(value, isJoker),
    isJoker,
  };
}

export function createJoker(): Card {
  return createCard(null, 0, true);
}

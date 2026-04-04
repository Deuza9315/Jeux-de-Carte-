/**
 * Rami Tunisien — Cycle de vie d'une partie.
 * Partie en 701 ou 1001 points : le premier à atteindre le seuil PERD.
 */

import type { Card, Game, GameTarget, Player, Suit } from './types';
import {
  createCard,
  createJoker,
  SUITS,
  DEFAULT_THRESHOLD,
  DEFAULT_MAX_SCORE,
} from './types';
import { handPenalty } from './points';

const DECK_COPIES = 2;
const JOKERS_TOTAL = 4;
const HAND_SIZE = 14;

export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (let d = 0; d < DECK_COPIES; d += 1) {
    for (const suit of SUITS) {
      for (let v = 1; v <= 13; v += 1) {
        deck.push(createCard(suit as Suit, v));
      }
    }
  }
  for (let j = 0; j < JOKERS_TOTAL; j += 1) {
    deck.push(createJoker());
  }
  return deck;
}

export function shuffle<T>(arr: T[], rand: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export interface CreateGameOptions {
  playerNames: string[];
  bots?: boolean[];
  maxScore?: GameTarget;
  currentThreshold?: number;
  ramiModeEnabled?: boolean;
  rand?: () => number;
}

export function createGame(opts: CreateGameOptions): Game {
  if (opts.playerNames.length < 2 || opts.playerNames.length > 4) {
    throw new Error('Le Rami Tunisien se joue à 2, 3 ou 4 joueurs.');
  }
  const players: Player[] = opts.playerNames.map((name, i) => ({
    id: `p${i + 1}`,
    name,
    hand: [],
    scoreInHand: 0,
    hasOpened: false,
    currentPoseScore: 0,
    totalScore: 0,
    isBot: opts.bots?.[i] ?? false,
  }));

  const game: Game = {
    id: `g${Date.now()}`,
    deck: [],
    discardPile: [],
    board: [],
    players,
    currentPlayerIndex: 0,
    currentThreshold: opts.currentThreshold ?? DEFAULT_THRESHOLD,
    maxScore: opts.maxScore ?? DEFAULT_MAX_SCORE,
    round: 0,
    hasDrawn: false,
    drewFromDiscard: false,
    ramiModeEnabled: opts.ramiModeEnabled ?? true,
    turnStartOpened: {},
  };

  startRound(game, opts.rand);
  return game;
}

export function startRound(game: Game, rand: () => number = Math.random): void {
  game.round += 1;
  game.deck = shuffle(createDeck(), rand);
  game.discardPile = [];
  game.board = [];
  game.currentPlayerIndex = (game.round - 1) % game.players.length;
  game.hasDrawn = false;
  game.drewFromDiscard = false;
  game.currentThreshold = DEFAULT_THRESHOLD;

  for (const p of game.players) {
    p.hand = [];
    p.scoreInHand = 0;
    p.hasOpened = false;
    p.currentPoseScore = 0;
  }

  for (let i = 0; i < HAND_SIZE; i += 1) {
    for (const p of game.players) {
      p.hand.push(game.deck.pop()!);
    }
  }

  game.discardPile.push(game.deck.pop()!);

  game.turnStartOpened = {};
  for (const p of game.players) {
    game.turnStartOpened[p.id] = false;
  }
}

export interface EndRoundOptions {
  ramiSec?: boolean;
}

export interface PlayerRoundResult {
  id: string;
  name: string;
  scoreInHand: number;
  totalScore: number;
  isWinner: boolean;
}

export interface RoundRecap {
  round: number;
  winnerId: string;
  ramiSec: boolean;
  multiplier: number;
  players: PlayerRoundResult[];
}

export function endRound(
  game: Game,
  winner: Player,
  opts: EndRoundOptions = {},
): RoundRecap {
  const ramiSec = !!opts.ramiSec && game.ramiModeEnabled;
  const multiplier = ramiSec ? 2 : 1;

  for (const p of game.players) {
    if (p.id === winner.id) {
      p.scoreInHand = 0;
      continue;
    }
    const penalty = handPenalty(p.hand) * multiplier;
    p.scoreInHand = penalty;
    p.totalScore += penalty;
  }

  return {
    round: game.round,
    winnerId: winner.id,
    ramiSec,
    multiplier,
    players: game.players.map((p) => ({
      id: p.id,
      name: p.name,
      scoreInHand: p.scoreInHand,
      totalScore: p.totalScore,
      isWinner: p.id === winner.id,
    })),
  };
}

export function isGameOver(game: Game): boolean {
  return game.players.some((p) => p.totalScore >= game.maxScore);
}

export function getLoser(game: Game): Player | null {
  const over = game.players.filter((p) => p.totalScore >= game.maxScore);
  if (over.length === 0) return null;
  return [...over].sort((a, b) => b.totalScore - a.totalScore)[0];
}

export function getRankings(game: Game): Player[] {
  return [...game.players].sort((a, b) => a.totalScore - b.totalScore);
}

export function raiseThreshold(game: Game, openerTotalPoints: number): void {
  game.currentThreshold = openerTotalPoints + 1;
}

export function nextTurn(game: Game): void {
  game.currentPlayerIndex =
    (game.currentPlayerIndex + 1) % game.players.length;
  game.hasDrawn = false;
}

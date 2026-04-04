/**
 * Rami Tunisien — Moteur de règles "vicieuses"
 *
 *  - validateFirstPose : tierce franche obligatoire + seuil de points.
 *  - canDiscard        : interdit de jeter une carte qui extend le board.
 *  - canTakeJoker      : seul un joueur ouvert peut reprendre un joker.
 *  - winningCondition  : poser tout et jeter la 15ᵉ carte.
 */

import type { Card, Combination, Game, Player } from './types';
import { isValidCombination, canExtendCombo } from './combinations';
import { calculatePoints } from './points';

export function isTierceFranche(combo: Combination): boolean {
  if (combo.type !== 'run') return false;
  if (combo.cards.length < 3) return false;
  return combo.cards.every((c) => !c.isJoker);
}

export interface FirstPoseResult {
  valid: boolean;
  reasons: string[];
  totalPoints: number;
  needed: number;
  hasTierceFranche: boolean;
}

export function validateFirstPose(
  playerHand: Card[],
  combinations: Combination[],
  game: Game,
): FirstPoseResult {
  const reasons: string[] = [];

  const handIds = new Set(playerHand.map((c) => c.id));
  const seen = new Set<string>();
  for (const combo of combinations) {
    for (const c of combo.cards) {
      if (!handIds.has(c.id)) {
        reasons.push(`Carte ${c.id} absente de la main.`);
      }
      if (seen.has(c.id)) {
        reasons.push(`Carte ${c.id} utilisée dans plusieurs combinaisons.`);
      }
      seen.add(c.id);
    }
  }

  for (const combo of combinations) {
    if (!isValidCombination(combo.cards)) {
      reasons.push(`Combinaison invalide (${combo.type}).`);
    }
  }

  const hasTierce = combinations.some(isTierceFranche);
  if (!hasTierce) {
    reasons.push('Aucune tierce franche (suite de 3+ sans joker).');
  }

  const totalPoints = combinations.reduce(
    (sum, c) => sum + calculatePoints(c),
    0,
  );
  const needed = Math.max(71, game.currentThreshold);
  if (totalPoints < needed) {
    // Exception Rami : si le joueur a une tierce franche et qu'il y a
    // des combos sur le tapis (possibilité d'étendre/placer), on le laisse
    // ouvrir. C'est à lui de placer ses cartes et finir son tour.
    const canAttemptRami = hasTierce && game.board.length > 0;
    if (!canAttemptRami) {
      reasons.push(`Score insuffisant : ${totalPoints} (requis ${needed}).`);
    }
  }

  return {
    valid: reasons.length === 0,
    reasons,
    totalPoints,
    needed,
    hasTierceFranche: hasTierce,
  };
}

export function canDiscard(card: Card, board: Combination[]): boolean {
  if (board.length === 0) return true;
  for (const combo of board) {
    if (canExtendCombo(card, combo)) return false;
  }
  return true;
}

export interface TakeJokerResult {
  valid: boolean;
  reason?: string;
}

export function canTakeJoker(
  player: Player,
  jokerCard: Card,
  replacementCard: Card,
): TakeJokerResult {
  if (!jokerCard.isJoker) {
    return { valid: false, reason: "La carte cible n'est pas un joker." };
  }
  if (!player.hasOpened) {
    return {
      valid: false,
      reason: 'Le joueur doit être ouvert pour reprendre un joker.',
    };
  }
  if (replacementCard.isJoker) {
    return {
      valid: false,
      reason: 'Impossible de remplacer un joker par un autre joker.',
    };
  }

  const targetValue = jokerCard.representedValue;
  if (targetValue === undefined) {
    return {
      valid: false,
      reason: "Le joker n'a pas de valeur représentée (pas encore posé).",
    };
  }
  if (replacementCard.value !== targetValue) {
    return {
      valid: false,
      reason: `Valeur incorrecte : ${replacementCard.value} ≠ ${targetValue}.`,
    };
  }

  const targetSuit = jokerCard.representedSuit;
  if (targetSuit && replacementCard.suit !== targetSuit) {
    return {
      valid: false,
      reason: `Couleur incorrecte : ${replacementCard.suit} ≠ ${targetSuit}.`,
    };
  }

  return { valid: true };
}

export function winningCondition(player: Player): boolean {
  return player.hasOpened && player.hand.length === 1;
}

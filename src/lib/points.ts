/**
 * Rami Tunisien — Calcul des points d'une combinaison
 * Étape 2 : fonction calculatePoints.
 *
 * Règles appliquées (système décimal tunisien) :
 *  - As : 10 points si (As-R-D) ou Brelan d'As, 1 point si (As-2-3).
 *  - Figures (V, D, R) et 10 : 10 points.
 *  - Cartes 2 à 9 : valeur nominale.
 *  - Joker : prend la valeur de la carte qu'il remplace.
 *  - Fin de partie (cartes restantes en main) : As ou Joker = 10 points chacun.
 */

import type { Card, Combination, CombinationType } from './types';

const FACE_POINTS = 10;
const ACE_LOW_POINTS = 1;

const ACE = 1;
const KING = 13;

export function calculatePoints(input: Combination | Card[]): number {
  const cards = Array.isArray(input) ? input : input.cards;
  if (cards.length < 3) return 0;

  const type: CombinationType = Array.isArray(input)
    ? detectType(cards)
    : input.type;

  return type === 'set'
    ? calculateSetPoints(cards)
    : calculateRunPoints(cards);
}

function detectType(cards: Card[]): CombinationType {
  const nonJokers = cards.filter((c) => !c.isJoker);
  if (nonJokers.length <= 1) return 'set';
  const firstValue = nonJokers[0].value;
  const allSameValue = nonJokers.every((c) => c.value === firstValue);
  return allSameValue ? 'set' : 'run';
}

function calculateSetPoints(cards: Card[]): number {
  const nonJokers = cards.filter((c) => !c.isJoker);
  if (nonJokers.length === 0) return cards.length * FACE_POINTS;

  const setValue = nonJokers[0].value;
  const perCard = setValue === ACE || setValue >= 10 ? FACE_POINTS : setValue;
  return perCard * cards.length;
}

function calculateRunPoints(cards: Card[]): number {
  const nonJokers = cards.filter((c) => !c.isJoker);
  const jokerCount = cards.length - nonJokers.length;

  if (nonJokers.length === 0) return cards.length * FACE_POINTS;

  const hasAce = nonJokers.some((c) => c.value === ACE);
  const hasTwo = nonJokers.some((c) => c.value === 2);
  const hasKing = nonJokers.some((c) => c.value === KING);

  let aceIsHigh = false;
  if (hasAce) {
    if (hasKing && !hasTwo) aceIsHigh = true;
  }

  const effective = nonJokers
    .map((c) => (c.value === ACE && aceIsHigh ? 14 : c.value))
    .sort((a, b) => a - b);

  const minVal = effective[0];
  const maxVal = effective[effective.length - 1];
  const span = maxVal - minVal + 1;
  const gaps = span - effective.length;
  const remainingJokers = Math.max(0, jokerCount - gaps);

  const minAllowed = aceIsHigh ? 2 : 1;
  const maxAllowed = aceIsHigh ? 14 : 13;
  const upCapacity = Math.max(0, maxAllowed - maxVal);
  const extendUp = Math.min(remainingJokers, upCapacity);
  const extendDown = remainingJokers - extendUp;

  const startValue = Math.max(minAllowed, minVal - extendDown);
  const endValue = Math.min(maxAllowed, maxVal + extendUp);

  let total = 0;
  for (let v = startValue; v <= endValue; v += 1) {
    total += runSlotPoints(v);
  }
  return total;
}

function runSlotPoints(effectiveValue: number): number {
  if (effectiveValue === ACE) return ACE_LOW_POINTS;
  if (effectiveValue === 14) return FACE_POINTS;
  if (effectiveValue >= 10) return FACE_POINTS;
  return effectiveValue;
}

export function handPenalty(hand: Card[]): number {
  return hand.reduce((sum, c) => {
    if (c.isJoker) return sum + FACE_POINTS;
    if (c.value === ACE) return sum + FACE_POINTS;
    if (c.value >= 10) return sum + FACE_POINTS;
    return sum + c.value;
  }, 0);
}

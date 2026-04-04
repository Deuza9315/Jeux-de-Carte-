/**
 * Rami Tunisien — Helpers de combinaisons
 * Validation et extension de sets (brelans/carrés) et runs (suites).
 */

import type { Card, Combination, Suit } from './types';
import { SUITS } from './types';

const ACE = 1;

export function isValidSet(cards: Card[]): boolean {
  if (cards.length < 3 || cards.length > 4) return false;
  const nonJokers = cards.filter((c) => !c.isJoker);
  if (nonJokers.length === 0) return false;

  const firstValue = nonJokers[0].value;
  if (!nonJokers.every((c) => c.value === firstValue)) return false;

  const suits = nonJokers.map((c) => c.suit).filter((s): s is Suit => !!s);
  return new Set(suits).size === suits.length;
}

export function isValidRun(cards: Card[]): boolean {
  if (cards.length < 3) return false;
  const nonJokers = cards.filter((c) => !c.isJoker);
  const jokerCount = cards.length - nonJokers.length;

  if (nonJokers.length === 0) return false;

  const suit = nonJokers[0].suit;
  if (!suit) return false;
  if (!nonJokers.every((c) => c.suit === suit)) return false;

  const tryWith = (mapAce: boolean): boolean => {
    const values = nonJokers
      .map((c) => (mapAce && c.value === ACE ? 14 : c.value))
      .sort((a, b) => a - b);

    if (new Set(values).size !== values.length) return false;

    const min = values[0];
    const max = values[values.length - 1];

    if (min < 1 || max > 14) return false;

    const span = max - min + 1;
    if (span > cards.length) return false;

    const gaps = span - values.length;
    if (gaps > jokerCount) return false;

    const remainingJokers = jokerCount - gaps;
    const minAllowed = mapAce ? 2 : 1;
    const maxAllowed = mapAce ? 14 : 13;
    const downCapacity = min - minAllowed;
    const upCapacity = maxAllowed - max;
    if (remainingJokers > downCapacity + upCapacity) return false;

    return true;
  };

  if (tryWith(false)) return true;
  const hasAce = nonJokers.some((c) => c.value === ACE);
  if (hasAce && tryWith(true)) return true;
  return false;
}

export function isValidCombination(cards: Card[]): boolean {
  return isValidSet(cards) || isValidRun(cards);
}

export function canExtendCombo(card: Card, combo: Combination): boolean {
  if (combo.type === 'set') {
    if (combo.cards.length >= 4) return false;
    return isValidSet([...combo.cards, card]);
  }
  return isValidRun([...combo.cards, card]);
}

export interface FindMeldsResult {
  melds: Combination[];
  leftover: Card[];
}

/**
 * Greedy meld finder: trouve des combinaisons valides dans la main.
 * Priorise les runs (tierces), puis les sets, pour maximiser les chances
 * de trouver une tierce franche nécessaire à l'ouverture.
 *
 * Phases :
 *  1. Suites naturelles (dont As-haut : D-R-As)
 *  2. Brelans/carrés naturels
 *  3. Extension des melds existants avec jokers disponibles
 *  4. Nouveaux melds assistés par joker (near-runs / near-sets)
 */
export function findMelds(hand: Card[]): FindMeldsResult {
  const melds: Combination[] = [];
  const available = [...hand];

  const takeCards = (toRemove: Card[]) => {
    for (const c of toRemove) {
      const idx = available.findIndex((a) => a.id === c.id);
      if (idx >= 0) available.splice(idx, 1);
    }
  };

  // --- Phase 1: Natural runs (ace-low AND ace-high) ---
  for (const suit of SUITS) {
    const cardsOfSuit = available.filter(
      (c) => !c.isJoker && c.suit === suit,
    );
    if (cardsOfSuit.length < 3) {
      // Still check ace-high with just 3 cards below
    }
    const sorted = [...cardsOfSuit].sort((a, b) => a.value - b.value);
    const seen = new Set<number>();
    const unique = sorted.filter((c) => {
      if (seen.has(c.value)) return false;
      seen.add(c.value);
      return true;
    });

    // Standard consecutive scan (Ace = 1)
    let run: Card[] = [];
    for (const c of unique) {
      if (run.length === 0) {
        run = [c];
        continue;
      }
      const last = run[run.length - 1];
      if (c.value === last.value + 1) {
        run.push(c);
      } else {
        if (run.length >= 3) {
          melds.push({ type: 'run', cards: run });
          takeCards(run);
        }
        run = [c];
      }
    }
    if (run.length >= 3) {
      melds.push({ type: 'run', cards: run });
      takeCards(run);
    } else if (
      run.length >= 2 &&
      run[run.length - 1].value === 13
    ) {
      // Leftover pair ending with King — check if Ace completes it
      const ace = available.find(
        (c) => c.value === 1 && c.suit === suit && !c.isJoker,
      );
      if (ace) {
        run.push(ace);
        melds.push({ type: 'run', cards: run });
        takeCards(run);
      }
    } else {
      // Check for standalone ace-high run (Q-K-A) from remaining cards
      const ace = available.find(
        (c) => c.value === 1 && c.suit === suit && !c.isJoker,
      );
      if (ace) {
        const highRun: Card[] = [];
        for (let v = 13; v >= 2; v -= 1) {
          const card = available.find(
            (c) => c.value === v && c.suit === suit && !c.isJoker,
          );
          if (card) highRun.unshift(card);
          else break;
        }
        if (highRun.length >= 2 && highRun[highRun.length - 1].value === 13) {
          highRun.push(ace);
          melds.push({ type: 'run', cards: highRun });
          takeCards(highRun);
        }
      }
    }
  }

  // --- Phase 2: Natural sets ---
  const byValue = new Map<number, Card[]>();
  for (const c of available) {
    if (c.isJoker) continue;
    if (!byValue.has(c.value)) byValue.set(c.value, []);
    byValue.get(c.value)!.push(c);
  }

  for (const [, group] of byValue) {
    const seenSuits = new Set<Suit>();
    const unique: Card[] = [];
    for (const c of group) {
      if (!c.suit || seenSuits.has(c.suit)) continue;
      seenSuits.add(c.suit);
      unique.push(c);
    }
    if (unique.length >= 3) {
      const set = unique.slice(0, Math.min(4, unique.length));
      if (isValidSet(set)) {
        melds.push({ type: 'set', cards: set });
        takeCards(set);
      }
    }
  }

  // --- Phase 3: New joker-assisted melds (near-runs / near-sets) ---
  // These create NEW melds and usually give more points than extending.
  let jokersAvailable = available.filter((c) => c.isJoker);
  if (jokersAvailable.length > 0) {
    type NearMeld = { cards: Card[]; type: 'run' | 'set'; score: number };
    const candidates: NearMeld[] = [];

    // Near-runs: pairs of same-suit cards with gap <= 2
    const rBySuit = new Map<Suit, Card[]>();
    for (const c of available) {
      if (c.isJoker || !c.suit) continue;
      if (!rBySuit.has(c.suit)) rBySuit.set(c.suit, []);
      rBySuit.get(c.suit)!.push(c);
    }
    for (const [, group] of rBySuit) {
      const sorted = [...group].sort((a, b) => a.value - b.value);
      for (let i = 0; i < sorted.length - 1; i += 1) {
        const gap = sorted[i + 1].value - sorted[i].value;
        if (gap >= 1 && gap <= 2) {
          const pair = [sorted[i], sorted[i + 1]];
          if (isValidRun([...pair, jokersAvailable[0]])) {
            const pairScore = pair.reduce(
              (s, c) => s + (c.value >= 10 ? 10 : c.value),
              0,
            );
            candidates.push({ cards: pair, type: 'run', score: pairScore });
          }
        }
      }
      // Near ace-high runs: K + A with joker as Q
      const king = sorted.find((c) => c.value === 13);
      const ace = sorted.find((c) => c.value === 1);
      if (king && ace) {
        const pair = [king, ace];
        if (isValidRun([...pair, jokersAvailable[0]])) {
          candidates.push({ cards: pair, type: 'run', score: 30 });
        }
      }
    }

    // Near-sets: 2 cards of same value, different suits
    const rByVal = new Map<number, Card[]>();
    for (const c of available) {
      if (c.isJoker) continue;
      if (!rByVal.has(c.value)) rByVal.set(c.value, []);
      rByVal.get(c.value)!.push(c);
    }
    for (const [, group] of rByVal) {
      const seenSuits = new Set<Suit>();
      const unique: Card[] = [];
      for (const c of group) {
        if (!c.suit || seenSuits.has(c.suit)) continue;
        seenSuits.add(c.suit);
        unique.push(c);
      }
      if (unique.length >= 2) {
        const pair = unique.slice(0, 2);
        if (isValidSet([...pair, jokersAvailable[0]])) {
          candidates.push({
            cards: pair,
            type: 'set',
            score: (pair[0].value >= 10 ? 10 : pair[0].value) * 3,
          });
        }
      }
    }

    // Greedily pick best candidates by score
    candidates.sort((a, b) => b.score - a.score);
    const usedInPhase3 = new Set<string>();
    let jokerIdx = 0;
    for (const cand of candidates) {
      if (jokerIdx >= jokersAvailable.length) break;
      if (cand.cards.some((c) => usedInPhase3.has(c.id))) continue;
      const joker = jokersAvailable[jokerIdx];
      melds.push({ type: cand.type, cards: [...cand.cards, joker] });
      for (const c of cand.cards) usedInPhase3.add(c.id);
      usedInPhase3.add(joker.id);
      takeCards([...cand.cards, joker]);
      jokerIdx += 1;
    }
  }

  // --- Phase 4: Extend existing melds with leftover jokers ---
  // Preserve at least one tierce franche (don't add jokers to it).
  const tierceIdx = melds.findIndex(
    (m) => m.type === 'run' && m.cards.every((c) => !c.isJoker),
  );
  jokersAvailable = available.filter((c) => c.isJoker);

  for (const joker of jokersAvailable) {
    if (!available.some((c) => c.id === joker.id)) continue;

    let bestIdx = -1;
    let bestGain = 0;

    for (let mi = 0; mi < melds.length; mi += 1) {
      if (mi === tierceIdx) continue;
      const m = melds[mi];
      const extended = [...m.cards, joker];
      if (m.type === 'set') {
        if (extended.length > 4 || !isValidSet(extended)) continue;
      } else {
        if (!isValidRun(extended)) continue;
      }
      const gain =
        m.type === 'set'
          ? m.cards[0]?.value >= 10 ? 10 : m.cards[0]?.value ?? 5
          : 8;
      if (gain > bestGain) {
        bestGain = gain;
        bestIdx = mi;
      }
    }

    if (bestIdx >= 0) {
      melds[bestIdx] = {
        ...melds[bestIdx],
        cards: [...melds[bestIdx].cards, joker],
      };
      takeCards([joker]);
    }
  }

  return { melds, leftover: available };
}

/**
 * Détermine le rôle de chaque joker dans une combinaison (valeur et couleur
 * représentées) et retourne une nouvelle combinaison avec les jokers annotés.
 * Utilisé au moment de la pose pour que les adversaires puissent ensuite
 * reprendre le joker via `canTakeJoker`.
 */
export function assignJokerRoles(combo: Combination): Combination {
  const jokers = combo.cards.filter((c) => c.isJoker);
  const nonJokers = combo.cards.filter((c) => !c.isJoker);

  if (combo.type === 'run' && jokers.length === 0 && nonJokers.length >= 2) {
    const hasAce0 = nonJokers.some((c) => c.value === ACE);
    const hasTwo0 = nonJokers.some((c) => c.value === 2);
    const hasKing0 = nonJokers.some((c) => c.value === 13);
    const aceHigh0 = hasAce0 && hasKing0 && !hasTwo0;
    const sorted = [...combo.cards].sort((a, b) => {
      const va = a.value === ACE && aceHigh0 ? 14 : a.value;
      const vb = b.value === ACE && aceHigh0 ? 14 : b.value;
      return va - vb;
    });
    return { ...combo, cards: sorted };
  }

  if (jokers.length === 0) return combo;
  if (nonJokers.length === 0) return combo;

  if (combo.type === 'set') {
    const setValue = nonJokers[0].value;
    const usedSuits = new Set(
      nonJokers.map((c) => c.suit).filter((s): s is Suit => s !== null),
    );
    const availableSuits = SUITS.filter((s) => !usedSuits.has(s));

    const annotatedJokers = jokers.map((j, i) => ({
      ...j,
      representedValue: setValue,
      representedSuit: availableSuits[i],
    }));

    let jokerIdx = 0;
    return {
      ...combo,
      cards: combo.cards.map((c) => {
        if (!c.isJoker) return c;
        const annotated = annotatedJokers[jokerIdx];
        jokerIdx += 1;
        return annotated;
      }),
    };
  }

  const suit = nonJokers[0].suit;
  if (!suit) return combo;

  const hasAce = nonJokers.some((c) => c.value === ACE);
  const hasTwo = nonJokers.some((c) => c.value === 2);
  const hasKing = nonJokers.some((c) => c.value === 13);
  const aceIsHigh = hasAce && hasKing && !hasTwo;

  const effective = nonJokers
    .map((c) => (c.value === ACE && aceIsHigh ? 14 : c.value))
    .sort((a, b) => a - b);

  const minVal = effective[0];
  const maxVal = effective[effective.length - 1];
  const span = maxVal - minVal + 1;
  const gaps = span - effective.length;
  const remainingJokers = Math.max(0, jokers.length - gaps);

  const minAllowed = aceIsHigh ? 2 : 1;
  const maxAllowed = aceIsHigh ? 14 : 13;
  const upCapacity = Math.max(0, maxAllowed - maxVal);
  const extendUp = Math.min(remainingJokers, upCapacity);
  const extendDown = remainingJokers - extendUp;

  const startValue = Math.max(minAllowed, minVal - extendDown);
  const endValue = Math.min(maxAllowed, maxVal + extendUp);

  const occupied = new Set(effective);
  const jokerSlots: number[] = [];
  for (let v = startValue; v <= endValue; v += 1) {
    if (!occupied.has(v)) jokerSlots.push(v);
  }

  const annotatedJokers = jokers.map((j, i) => {
    const slot = jokerSlots[i];
    if (slot === undefined) return j;
    const actualValue = slot === 14 ? ACE : slot;
    return {
      ...j,
      representedValue: actualValue,
      representedSuit: suit,
    };
  });

  let jokerIdx = 0;
  const annotated = combo.cards.map((c) => {
    if (!c.isJoker) return c;
    const a = annotatedJokers[jokerIdx];
    jokerIdx += 1;
    return a;
  });

  const sorted = [...annotated].sort((a, b) => {
    const va = a.isJoker ? (a.representedValue ?? 0) : a.value;
    const vb = b.isJoker ? (b.representedValue ?? 0) : b.value;
    const ea = va === ACE && aceIsHigh ? 14 : va;
    const eb = vb === ACE && aceIsHigh ? 14 : vb;
    return ea - eb;
  });

  return { ...combo, cards: sorted };
}

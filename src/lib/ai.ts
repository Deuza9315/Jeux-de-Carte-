/**
 * Rami Tunisien — IA adversaire
 *
 * Stratégie (Suprématie) :
 *  1. Priorité absolue à la formation d'une tierce franche.
 *  2. Examine la défausse : si la carte du haut améliore les melds, la prend.
 *  3. N'ouvre pas tant que le score potentiel n'est pas élevé ou que la main
 *     pèse trop lourd en cas de défaite (minimise la casse).
 *  4. Une fois ouvert, pose tout ce qui est valide et jette la carte la moins
 *     utile qui n'étend pas le board.
 */

import type { Card, Combination, Game, Player } from './types';
import { calculatePoints, handPenalty } from './points';
import { findMelds, isValidRun, canExtendCombo } from './combinations';
import { canDiscard, isTierceFranche } from './validators';

export type BotDifficulty = 'easy' | 'medium' | 'hard';

export interface DifficultyProfile {
  supremacyPointBar: number;
  supremacyHandRisk: number;
  openAsap: boolean;
}

export const DIFFICULTY_PROFILES: Record<BotDifficulty, DifficultyProfile> = {
  easy: {
    supremacyPointBar: 60,
    supremacyHandRisk: 30,
    openAsap: true,
  },
  medium: {
    supremacyPointBar: 100,
    supremacyHandRisk: 60,
    openAsap: false,
  },
  hard: {
    supremacyPointBar: 100,
    supremacyHandRisk: 65,
    openAsap: false,
  },
};

export type DrawSource = 'deck' | 'discard';

export interface BotExtension {
  cardId: string;
  comboIndex: number;
}

export interface BotDecision {
  draw: DrawSource;
  open: boolean;
  melds: Combination[];
  extensions: BotExtension[];
  discardCardId: string | null;
  explain: string[];
}

function findExtensions(
  hand: Card[],
  board: Combination[],
  skipIds: Set<string>,
): BotExtension[] {
  const extensions: BotExtension[] = [];
  const used = new Set<string>();
  const workingBoard = board.map((c) => ({ ...c, cards: [...c.cards] }));

  for (const card of hand) {
    if (skipIds.has(card.id) || used.has(card.id)) continue;
    for (let i = 0; i < workingBoard.length; i += 1) {
      const combo = workingBoard[i];
      if (canExtendCombo(card, combo)) {
        extensions.push({ cardId: card.id, comboIndex: i });
        used.add(card.id);
        combo.cards = [...combo.cards, card];
        break;
      }
    }
  }
  return extensions;
}

export function hasTierceFrancheInMelds(melds: Combination[]): boolean {
  return melds.some(isTierceFranche);
}

export function evaluateHand(hand: Card[]): {
  melds: Combination[];
  points: number;
  hasTierce: boolean;
} {
  const { melds } = findMelds(hand);
  const points = melds.reduce((s, c) => s + calculatePoints(c), 0);
  return { melds, points, hasTierce: hasTierceFrancheInMelds(melds) };
}

function pickDrawSource(
  bot: Player,
  game: Game,
): { source: DrawSource; reason: string } {
  const top = game.discardPile[game.discardPile.length - 1];
  if (!top) return { source: 'deck', reason: 'Défausse vide.' };

  const base = evaluateHand(bot.hand);
  const boosted = evaluateHand([...bot.hand, top]);

  const gainedMeldPoints = boosted.points - base.points;
  const gainedTierce = !base.hasTierce && boosted.hasTierce;

  const needed = Math.max(71, game.currentThreshold);
  const reachesThresholdNow =
    !bot.hasOpened && base.points < needed && boosted.points >= needed;

  if (gainedTierce) {
    return { source: 'discard', reason: 'Complète une tierce franche.' };
  }
  if (reachesThresholdNow) {
    return { source: 'discard', reason: "Atteint le seuil d'ouverture." };
  }
  if (gainedMeldPoints > 0) {
    return { source: 'discard', reason: `Gain meld +${gainedMeldPoints}.` };
  }
  return { source: 'deck', reason: 'Pioche standard.' };
}

function shouldOpenNow(
  bot: Player,
  game: Game,
  melds: Combination[],
  totalPoints: number,
  profile: DifficultyProfile,
): { open: boolean; reason: string } {
  if (bot.hasOpened) return { open: false, reason: 'Déjà ouvert.' };

  const needed = Math.max(71, game.currentThreshold);
  if (!hasTierceFrancheInMelds(melds)) {
    return { open: false, reason: 'Pas de tierce franche.' };
  }
  if (totalPoints < needed) {
    // Exception Rami : si le bot peut vider sa main d'un coup
    // (poser melds + étendre le reste + défausser), le seuil est annulé.
    const posedIds = new Set<string>();
    for (const m of melds) for (const c of m.cards) posedIds.add(c.id);
    const remaining = bot.hand.filter((c) => !posedIds.has(c.id));
    if (remaining.length === 0 || game.board.length === 0) {
      return {
        open: false,
        reason: `Score ${totalPoints} < seuil ${needed}.`,
      };
    }
    const boardAfterPose = [...game.board, ...melds];
    const workingBoard = boardAfterPose.map((c) => ({
      ...c,
      cards: [...c.cards],
    }));
    const placed = new Set<string>();
    let progress = true;
    while (progress) {
      progress = false;
      for (const card of remaining) {
        if (placed.has(card.id)) continue;
        for (const combo of workingBoard) {
          if (canExtendCombo(card, combo)) {
            combo.cards.push(card);
            placed.add(card.id);
            progress = true;
            break;
          }
        }
      }
      // Remplacement de jokers
      for (const card of remaining) {
        if (card.isJoker || placed.has(card.id)) continue;
        let didReplace = false;
        for (const combo of workingBoard) {
          for (let ji = 0; ji < combo.cards.length; ji += 1) {
            const j = combo.cards[ji];
            if (!j.isJoker || j.representedValue === undefined) continue;
            if (j.representedValue === card.value && j.representedSuit === card.suit) {
              combo.cards[ji] = card;
              placed.add(card.id);
              progress = true;
              didReplace = true;
              for (const c2 of workingBoard) {
                if (canExtendCombo(j, c2)) { c2.cards.push(j); break; }
              }
              break;
            }
          }
          if (didReplace) break;
        }
      }
    }
    const leftover = remaining.filter((c) => !placed.has(c.id));
    if (leftover.length > 1) {
      return {
        open: false,
        reason: `Score ${totalPoints} < seuil ${needed}.`,
      };
    }
    return { open: true, reason: `Rami ! Pose tout d'un coup (${totalPoints} pts).` };
  }

  if (profile.openAsap) {
    return { open: true, reason: `Ouverture au seuil (${totalPoints} pts).` };
  }

  const handPen = handPenalty(bot.hand);
  const opponentsClose = game.players.some(
    (p) => p.id !== bot.id && p.totalScore >= game.maxScore - 100,
  );

  if (totalPoints >= profile.supremacyPointBar) {
    return { open: true, reason: `Pose massive (${totalPoints} pts).` };
  }
  if (handPen >= profile.supremacyHandRisk) {
    return { open: true, reason: `Main trop risquée (${handPen} pts).` };
  }
  if (opponentsClose) {
    return { open: true, reason: 'Adversaire proche de perdre.' };
  }
  return { open: false, reason: 'Suprématie : on attend mieux.' };
}

function pickDiscard(hand: Card[], board: Combination[]): Card | null {
  if (hand.length === 0) return null;

  const sorted = [...hand].sort((a, b) => {
    if (a.isJoker !== b.isJoker) return a.isJoker ? 1 : -1;
    return b.points - a.points;
  });

  for (const c of sorted) {
    if (canDiscard(c, board)) return c;
  }

  return sorted[sorted.length - 1] ?? null;
}

export function decideTurn(
  game: Game,
  difficulty: BotDifficulty = 'medium',
): BotDecision {
  const bot = game.players[game.currentPlayerIndex];
  const profile = DIFFICULTY_PROFILES[difficulty];
  const explain: string[] = [];

  const draw = pickDrawSource(bot, game);
  explain.push(`Pioche: ${draw.source} — ${draw.reason}`);

  const topDiscard = game.discardPile[game.discardPile.length - 1];
  const drawnCard = draw.source === 'discard' ? topDiscard : null;
  const simulatedHand = drawnCard ? [...bot.hand, drawnCard] : [...bot.hand];

  const { melds, points } = evaluateHand(simulatedHand);
  const openDecision = shouldOpenNow(bot, game, melds, points, profile);
  explain.push(
    `Ouverture: ${openDecision.open ? 'oui' : 'non'} — ${openDecision.reason}`,
  );

  const willPose = openDecision.open || bot.hasOpened;
  const usedIds = new Set<string>();
  // Always protect meld cards from discard — even when not opening yet,
  // the bot must keep cards that build towards a future opening.
  for (const m of melds) for (const c of m.cards) usedIds.add(c.id);

  const canExtend = bot.hasOpened || openDecision.open;
  const extensions = canExtend
    ? findExtensions(simulatedHand, game.board, usedIds)
    : [];
  for (const e of extensions) usedIds.add(e.cardId);
  if (extensions.length > 0) {
    explain.push(`Extensions: ${extensions.length} carte(s) ajoutée(s)`);
  }

  const remaining = simulatedHand.filter((c) => !usedIds.has(c.id));

  const postExtensionBoard = [...game.board];
  for (const e of extensions) {
    const card = simulatedHand.find((c) => c.id === e.cardId);
    if (!card) continue;
    postExtensionBoard[e.comboIndex] = {
      ...postExtensionBoard[e.comboIndex],
      cards: [...postExtensionBoard[e.comboIndex].cards, card],
    };
  }

  const discard = pickDiscard(remaining, postExtensionBoard);
  explain.push(
    discard
      ? `Défausse: ${discard.id} (${discard.points} pts)`
      : 'Défausse: aucune carte disponible',
  );

  return {
    draw: draw.source,
    open: openDecision.open,
    melds: willPose ? melds : [],
    extensions,
    discardCardId: discard?.id ?? null,
    explain,
  };
}

export function findTierceFranche(hand: Card[]): Combination | null {
  const { melds } = findMelds(hand);
  const tierce = melds.find(isTierceFranche);
  if (tierce) return tierce;

  const bySuit = new Map<string, Card[]>();
  for (const c of hand) {
    if (c.isJoker || !c.suit) continue;
    if (!bySuit.has(c.suit)) bySuit.set(c.suit, []);
    bySuit.get(c.suit)!.push(c);
  }
  for (const [, group] of bySuit) {
    const sorted = [...group].sort((a, b) => a.value - b.value);
    for (let i = 0; i + 2 < sorted.length; i += 1) {
      const slice = sorted.slice(i, i + 3);
      if (isValidRun(slice) && slice.every((c) => !c.isJoker)) {
        return { type: 'run', cards: slice };
      }
    }
  }
  return null;
}

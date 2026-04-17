'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createGame, endRound, raiseThreshold, shuffle } from '@/lib/game';
import type { RoundRecap } from '@/lib/game';
import type { Card as CardModel, Combination, Game } from '@/lib/types';
import { loadConfig, type GameConfig } from '@/lib/config';
import { loadStats, saveStats, recordRoundOutcome } from '@/lib/stats';
import { saveGame, loadGame, clearGame } from '@/lib/persistence';
import {
  canDiscard,
  canTakeJoker,
  validateFirstPose,
} from '@/lib/validators';
import {
  findMelds,
  isValidCombination,
  isValidSet,
  canExtendCombo,
  assignJokerRoles,
} from '@/lib/combinations';
import { calculatePoints, handPenalty } from '@/lib/points';
import { decideTurn, type BotDifficulty } from '@/lib/ai';
import { Hand } from '@/components/Hand';
import { PlayingCard } from '@/components/Card';
import { Board } from '@/components/Board';
import { BotArea } from '@/components/BotArea';
import {
  SoundProvider,
  SoundToggles,
  useSound,
} from '@/components/SoundProvider';
import { ChichaButton } from '@/components/ChichaButton';
import { RoundRecapModal } from '@/components/RoundRecapModal';

const BOT_STEP_DELAY = 800;

function newGame(cfg: GameConfig): Game {
  const names = [cfg.playerName, ...cfg.opponents.map((o) => o.name)];
  const bots = [false, ...cfg.opponents.map((o) => o.isBot)];
  return createGame({
    playerNames: names,
    bots,
    maxScore: cfg.maxScore,
    ramiModeEnabled: cfg.ramiModeEnabled,
  });
}

function cloneGame(g: Game): Game {
  return {
    ...g,
    deck: [...g.deck],
    discardPile: [...g.discardPile],
    board: g.board.map((c) => ({ ...c, cards: [...c.cards] })),
    players: g.players.map((p) => ({ ...p, hand: [...p.hand] })),
    turnStartOpened: { ...g.turnStartOpened },
  };
}

function recycleDeckIfNeeded(g: Game): {
  deck: Game['deck'];
  discardPile: Game['discardPile'];
  recycled: boolean;
} {
  if (g.deck.length > 0)
    return { deck: g.deck, discardPile: g.discardPile, recycled: false };
  if (g.discardPile.length <= 1)
    return { deck: g.deck, discardPile: g.discardPile, recycled: false };
  const top = g.discardPile[g.discardPile.length - 1];
  const toShuffle = g.discardPile.slice(0, -1);
  return {
    deck: shuffle(toShuffle),
    discardPile: [top],
    recycled: true,
  };
}

function GameInner() {
  const sound = useSound();
  const [game, setGame] = useState<Game | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [forbiddenId, setForbiddenId] = useState<string | null>(null);
  const [recap, setRecap] = useState<RoundRecap | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [botStatus, setBotStatus] = useState<string | null>(null);
  const [viewerIdx, setViewerIdx] = useState<number>(0);
  const [passModal, setPassModal] = useState<boolean>(false);
  const [pendingMelds, setPendingMelds] = useState<Combination[]>([]);
  const [lastDrawnFromDiscardId, setLastDrawnFromDiscardId] = useState<
    string | null
  >(null);
  const gameRef = useRef<Game | null>(null);

  useEffect(() => {
    gameRef.current = game;
  }, [game]);

  useEffect(() => {
    const saved = loadGame();
    if (saved) {
      setGame(saved);
    } else {
      setGame(newGame(loadConfig()));
    }
  }, []);

  useEffect(() => {
    setPendingMelds([]);
    setLastDrawnFromDiscardId(null);
  }, [game?.currentPlayerIndex, game?.round]);

  useEffect(() => {
    if (!game || recap) return;
    const current = game.players[game.currentPlayerIndex];
    if (current.isBot) return;
    saveGame(game);
  }, [game, recap]);

  useEffect(() => {
    if (!game || recap) return;
    const idx = game.currentPlayerIndex;
    const current = game.players[idx];
    if (current.isBot) return;
    if (idx === viewerIdx) return;
    const humanCount = game.players.filter((p) => !p.isBot).length;
    if (humanCount <= 1) {
      setViewerIdx(idx);
      return;
    }
    setPassModal(true);
  }, [game, recap, viewerIdx]);

  const flashMessage = useCallback((msg: string) => {
    setMessage(msg);
    setTimeout(() => setMessage(null), 2500);
  }, []);

  const toggleSelect = useCallback((card: CardModel) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(card.id)) next.delete(card.id);
      else next.add(card.id);
      return next;
    });
  }, []);

  const onReorder = useCallback(
    (cards: CardModel[]) => {
      setGame((g) => {
        if (!g) return g;
        const players = [...g.players];
        players[viewerIdx] = { ...players[viewerIdx], hand: cards };
        return { ...g, players };
      });
    },
    [viewerIdx],
  );

  const sortByValue = () => {
    setGame((g) => {
      if (!g) return g;
      const players = [...g.players];
      const hand = [...players[viewerIdx].hand].sort((a, b) => {
        if (a.isJoker !== b.isJoker) return a.isJoker ? 1 : -1;
        if (a.value !== b.value) return a.value - b.value;
        return (a.suit ?? '').localeCompare(b.suit ?? '');
      });
      players[viewerIdx] = { ...players[viewerIdx], hand };
      return { ...g, players };
    });
  };

  const sortBySuit = () => {
    setGame((g) => {
      if (!g) return g;
      const players = [...g.players];
      const hand = [...players[viewerIdx].hand].sort((a, b) => {
        if (a.isJoker !== b.isJoker) return a.isJoker ? 1 : -1;
        const suitCompare = (a.suit ?? '').localeCompare(b.suit ?? '');
        if (suitCompare !== 0) return suitCompare;
        return a.value - b.value;
      });
      players[viewerIdx] = { ...players[viewerIdx], hand };
      return { ...g, players };
    });
  };

  const handPoints = useMemo(
    () => (game ? handPenalty(game.players[viewerIdx].hand) : 0),
    [game, viewerIdx],
  );
  const forbiddenIds = useMemo(
    () => (forbiddenId ? new Set([forbiddenId]) : new Set<string>()),
    [forbiddenId],
  );
  const stagedCardIds = useMemo(() => {
    const s = new Set<string>();
    for (const m of pendingMelds) for (const c of m.cards) s.add(c.id);
    return s;
  }, [pendingMelds]);
  const visibleHand = useMemo(
    () =>
      game
        ? game.players[viewerIdx].hand.filter((c) => !stagedCardIds.has(c.id))
        : [],
    [game, viewerIdx, stagedCardIds],
  );
  const pendingTotal = useMemo(
    () => pendingMelds.reduce((s, m) => s + calculatePoints(m), 0),
    [pendingMelds],
  );

  // --- Detect win and trigger end of round
  useEffect(() => {
    if (!game || recap) return;
    const winner = game.players.find(
      (p) => p.hand.length === 0 && p.hasOpened,
    );
    if (!winner) return;
    const wasOpenedAtTurnStart = game.turnStartOpened[winner.id] ?? false;
    const ramiSec = !wasOpenedAtTurnStart;
    const workingGame = cloneGame(game);
    const result = endRound(workingGame, winner, { ramiSec });

    const viewer = workingGame.players[viewerIdx];
    const playerWon = winner.id === viewer.id;
    const gameOver = workingGame.players.some(
      (p) => p.totalScore >= workingGame.maxScore,
    );
    const playerLostGame =
      gameOver && viewer.totalScore >= workingGame.maxScore;
    saveStats(
      recordRoundOutcome(loadStats(), {
        playerWon,
        penalty: viewer.scoreInHand,
        ramiSec,
        gameOver,
        playerLostGame,
      }),
    );

    sound.play(winner.isBot ? 'lose' : 'win');
    clearGame();
    setGame(workingGame);
    setRecap(result);
  }, [game, recap, sound, viewerIdx]);

  // --- Bot turn automation
  useEffect(() => {
    const current = gameRef.current;
    if (!current || recap) return;
    const player = current.players[current.currentPlayerIndex];
    if (!player.isBot) return;

    const snapshot = cloneGame(current);
    const difficulty: BotDifficulty = loadConfig().botDifficulty;
    const decision = decideTurn(snapshot, difficulty);
    let cancelled = false;
    const sleep = (ms: number) =>
      new Promise<void>((r) => setTimeout(r, ms));

    const run = async () => {
      try {
        setBotStatus('Réfléchit...');
        // 1. Draw
        await sleep(BOT_STEP_DELAY);
        if (cancelled) return;
        setBotStatus(
          decision.draw === 'discard'
            ? 'Prend la défausse'
            : 'Pioche une carte',
        );
        setGame((g) => {
          if (!g) return g;
          const botIdx = g.currentPlayerIndex;
          const players = [...g.players];
          let deck = g.deck;
          let discardPile = g.discardPile;
          let drawnCard: CardModel | undefined;
          if (decision.draw === 'discard' && discardPile.length > 0) {
            discardPile = [...discardPile];
            drawnCard = discardPile.pop();
          } else {
            if (deck.length === 0) {
              const rec = recycleDeckIfNeeded(g);
              deck = rec.deck;
              discardPile = rec.discardPile;
            }
            if (deck.length > 0) {
              deck = [...deck];
              drawnCard = deck.pop();
            }
          }
          if (drawnCard) {
            players[botIdx] = {
              ...players[botIdx],
              hand: [...players[botIdx].hand, drawnCard],
            };
          }
          return { ...g, deck, discardPile, players, hasDrawn: true };
        });

        // 2. Pose (if any) — validate before posing
        if (decision.melds.length > 0) {
          await sleep(BOT_STEP_DELAY);
          if (cancelled) return;
          const totalPts = decision.melds.reduce(
            (s, m) => s + calculatePoints(m),
            0,
          );
          // Validate the bot opening against current threshold
          const currentGame = gameRef.current;
          const botPlayer = currentGame?.players[currentGame.currentPlayerIndex];
          const isFirstPose = botPlayer && !botPlayer.hasOpened;
          let poseValid = true;
          if (isFirstPose && currentGame) {
            const validation = validateFirstPose(
              botPlayer.hand,
              decision.melds,
              currentGame,
            );
            poseValid = validation.valid;
          }

          if (poseValid) {
            setBotStatus(
              `Pose ${decision.melds.length} combinaison(s) • ${totalPts} pts`,
            );
            const annotatedBotMelds = decision.melds.map(assignJokerRoles);
            setGame((g) => {
              if (!g) return g;
              const botIdx = g.currentPlayerIndex;
              const players = [...g.players];
              const posedIds = new Set<string>();
              for (const m of decision.melds)
                for (const c of m.cards) posedIds.add(c.id);
              players[botIdx] = {
                ...players[botIdx],
                hand: players[botIdx].hand.filter((c) => !posedIds.has(c.id)),
                hasOpened: true,
              };
              const updated = {
                ...g,
                players,
                board: [...g.board, ...annotatedBotMelds],
              };
              if (isFirstPose) raiseThreshold(updated, totalPts);
              return updated;
            });
          }
        }

        // 2b. Extensions (if any)
        if (decision.extensions.length > 0) {
          await sleep(BOT_STEP_DELAY);
          if (cancelled) return;
          setBotStatus(
            `Étend le tapis (${decision.extensions.length} carte(s))`,
          );
          setGame((g) => {
            if (!g) return g;
            const botIdx = g.currentPlayerIndex;
            const players = [...g.players];
            let hand = [...players[botIdx].hand];
            const board = g.board.map((c) => ({ ...c, cards: [...c.cards] }));

            for (const ext of decision.extensions) {
              const card = hand.find((c) => c.id === ext.cardId);
              if (!card) continue;
              if (ext.comboIndex >= board.length) continue;
              if (!canExtendCombo(card, board[ext.comboIndex])) continue;
              hand = hand.filter((c) => c.id !== ext.cardId);
              board[ext.comboIndex] = {
                ...board[ext.comboIndex],
                cards: [...board[ext.comboIndex].cards, card],
              };
            }

            players[botIdx] = { ...players[botIdx], hand };
            return { ...g, players, board };
          });
        }

        // 3. Discard + end turn
        await sleep(BOT_STEP_DELAY);
        if (cancelled) return;
        setBotStatus('Défausse');
        setGame((g) => {
          if (!g) return g;
          const botIdx = g.currentPlayerIndex;
          const players = [...g.players];
          const hand = players[botIdx].hand;

          let discardCard: CardModel | undefined = decision.discardCardId
            ? hand.find((c) => c.id === decision.discardCardId)
            : undefined;
          if (!discardCard || !canDiscard(discardCard, g.board)) {
            discardCard = hand.find((c) => canDiscard(c, g.board)) ?? hand[0];
          }
          if (!discardCard) return g;

          players[botIdx] = {
            ...players[botIdx],
            hand: hand.filter((c) => c.id !== discardCard!.id),
          };
          const nextIdx = (botIdx + 1) % g.players.length;
          const nextPlayer = players[nextIdx];
          return {
            ...g,
            players,
            discardPile: [...g.discardPile, discardCard],
            hasDrawn: false,
            drewFromDiscard: false,
            currentPlayerIndex: nextIdx,
            turnStartOpened: {
              ...g.turnStartOpened,
              [nextPlayer.id]: nextPlayer.hasOpened,
            },
          };
        });
      } finally {
        if (!cancelled) {
          setTimeout(() => setBotStatus(null), 400);
        }
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [game?.currentPlayerIndex, game?.round, game?.id, recap]);

  if (!game) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="text-cafe-brass font-display text-2xl animate-pulse">
          Préparation de la table...
        </div>
      </main>
    );
  }

  const currentIdx = game.currentPlayerIndex;
  const current = game.players[currentIdx];
  const me = game.players[viewerIdx];
  const topDiscard = game.discardPile[game.discardPile.length - 1];
  const myTurn = !current.isBot && currentIdx === viewerIdx && !passModal;

  const drawFromDeck = () => {
    if (!myTurn || game.hasDrawn) return;
    if (game.deck.length === 0 && game.discardPile.length <= 1) {
      flashMessage('Plus aucune carte à piocher — manche nulle');
      return;
    }
    sound.play('cardDraw');
    setGame((g) => {
      if (!g) return g;
      const idx = g.currentPlayerIndex;
      const recycled = recycleDeckIfNeeded(g);
      if (recycled.recycled) {
        flashMessage('Pioche épuisée — défausse remélangée ♻');
      }
      const deck = [...recycled.deck];
      if (deck.length === 0) return g;
      const card = deck.pop()!;
      const players = [...g.players];
      players[idx] = { ...players[idx], hand: [...players[idx].hand, card] };
      return {
        ...g,
        deck,
        discardPile: recycled.discardPile,
        players,
        hasDrawn: true,
        drewFromDiscard: false,
      };
    });
  };

  const drawFromDiscard = () => {
    if (!myTurn || game.hasDrawn || game.discardPile.length === 0) return;
    sound.play('cardDraw');
    const card = game.discardPile[game.discardPile.length - 1];
    setGame((g) => {
      if (!g) return g;
      const idx = g.currentPlayerIndex;
      const discardPile = [...g.discardPile];
      discardPile.pop();
      const players = [...g.players];
      players[idx] = { ...players[idx], hand: [...players[idx].hand, card] };
      return {
        ...g,
        discardPile,
        players,
        hasDrawn: true,
        drewFromDiscard: true,
      };
    });
    setLastDrawnFromDiscardId(card.id);
  };

  const undoDrawFromDiscard = () => {
    if (!lastDrawnFromDiscardId) return;
    if (pendingMelds.length > 0) {
      flashMessage(
        'Annule les combinaisons en attente avant de remettre la carte.',
      );
      return;
    }
    setGame((g) => {
      if (!g) return g;
      const idx = g.currentPlayerIndex;
      const players = [...g.players];
      const card = players[idx].hand.find(
        (c) => c.id === lastDrawnFromDiscardId,
      );
      if (!card) return g;
      players[idx] = {
        ...players[idx],
        hand: players[idx].hand.filter(
          (c) => c.id !== lastDrawnFromDiscardId,
        ),
      };
      return {
        ...g,
        players,
        discardPile: [...g.discardPile, card],
        hasDrawn: false,
        drewFromDiscard: false,
      };
    });
    setLastDrawnFromDiscardId(null);
    flashMessage('Carte remise sur la défausse — tu peux repiocher');
  };

  const triggerForbidden = (id: string) => {
    sound.play('forbidden');
    setForbiddenId(id);
    setTimeout(() => setForbiddenId(null), 600);
  };

  const poseSelected = () => {
    if (!myTurn || !game.hasDrawn) return;
    const selectedCards = me.hand.filter((c) => selectedIds.has(c.id));
    if (selectedCards.length < 3) {
      flashMessage('Sélectionne au moins 3 cartes.');
      return;
    }

    if (!isValidCombination(selectedCards)) {
      flashMessage(
        'Pas une combinaison valide (brelan/carré ou suite de même couleur).',
      );
      return;
    }

    const type = isValidSet(selectedCards) ? 'set' : 'run';
    const combo: Combination = assignJokerRoles({
      type,
      cards: selectedCards,
    });

    if (me.hasOpened) {
      sound.play('cardDiscard');
      setGame((g) => {
        if (!g) return g;
        const idx = g.currentPlayerIndex;
        const posedIds = new Set(selectedCards.map((c) => c.id));
        const players = [...g.players];
        players[idx] = {
          ...players[idx],
          hand: players[idx].hand.filter((c) => !posedIds.has(c.id)),
        };
        return { ...g, players, board: [...g.board, combo] };
      });
      flashMessage(`Posé ${calculatePoints(combo)} pts`);
    } else {
      sound.play('cardFlip');
      setPendingMelds((prev) => [...prev, combo]);
      flashMessage(
        `Combinaison stagée (${calculatePoints(combo)} pts) — clic Valider quand prêt`,
      );
    }
    setSelectedIds(new Set());
    setLastDrawnFromDiscardId(null);
  };

  const commitOpening = () => {
    if (!myTurn || !game.hasDrawn) return;
    if (me.hasOpened) return;
    if (pendingMelds.length === 0) {
      flashMessage('Aucune combinaison stagée.');
      return;
    }

    const validation = validateFirstPose(me.hand, pendingMelds, game);
    if (!validation.valid) {
      flashMessage(`Ouverture refusée : ${validation.reasons[0]}`);
      return;
    }

    sound.play('cardDiscard');
    const posedIds = new Set<string>();
    for (const m of pendingMelds)
      for (const c of m.cards) posedIds.add(c.id);

    setGame((g) => {
      if (!g) return g;
      const idx = g.currentPlayerIndex;
      const players = [...g.players];
      players[idx] = {
        ...players[idx],
        hand: players[idx].hand.filter((c) => !posedIds.has(c.id)),
        hasOpened: true,
      };
      const updated = { ...g, players, board: [...g.board, ...pendingMelds] };
      raiseThreshold(updated, validation.totalPoints);
      return updated;
    });
    flashMessage(
      `Ouverture ${validation.totalPoints} pts — Seuil monte à ${validation.totalPoints + 1}`,
    );
    setPendingMelds([]);
    setSelectedIds(new Set());
  };

  const cancelPending = () => {
    if (pendingMelds.length === 0) return;
    setPendingMelds([]);
    flashMessage('Combinaisons annulées');
  };

  const takeJoker = (comboIndex: number, jokerCardId: string) => {
    if (!myTurn || !game.hasDrawn) return;
    if (selectedIds.size !== 1) return;
    const cardId = [...selectedIds][0];
    const card = me.hand.find((c) => c.id === cardId);
    if (!card) return;
    const combo = game.board[comboIndex];
    if (!combo) return;
    const joker = combo.cards.find((c) => c.id === jokerCardId && c.isJoker);
    if (!joker) return;

    const result = canTakeJoker(me, joker, card);
    if (!result.valid) {
      flashMessage(`Reprise refusée : ${result.reason}`);
      return;
    }

    sound.play('cardFlip');
    setGame((g) => {
      if (!g) return g;
      const idx = g.currentPlayerIndex;
      const players = [...g.players];
      const freedJoker: CardModel = {
        ...joker,
        representedValue: undefined,
        representedSuit: undefined,
      };
      players[idx] = {
        ...players[idx],
        hand: [
          ...players[idx].hand.filter((c) => c.id !== cardId),
          freedJoker,
        ],
      };
      const board = g.board.map((c, i) => {
        if (i !== comboIndex) return c;
        return {
          ...c,
          cards: c.cards.map((k) => (k.id === jokerCardId ? card : k)),
        };
      });
      return { ...g, players, board };
    });
    setSelectedIds(new Set());
    flashMessage('Joker récupéré ↻');
  };

  const extendCombo = (comboIndex: number) => {
    if (!myTurn || !game.hasDrawn) return;
    if (!me.hasOpened) {
      flashMessage('Tu dois ouvrir avant de pouvoir étendre le tapis.');
      return;
    }
    if (selectedIds.size !== 1) return;
    const cardId = [...selectedIds][0];
    const card = me.hand.find((c) => c.id === cardId);
    if (!card) return;
    const combo = game.board[comboIndex];
    if (!combo) return;

    const matchingJoker = combo.cards.find(
      (c) =>
        c.isJoker &&
        c.representedValue === card.value &&
        (c.representedSuit === undefined || c.representedSuit === card.suit),
    );
    if (matchingJoker) {
      takeJoker(comboIndex, matchingJoker.id);
      return;
    }

    if (!canExtendCombo(card, combo)) {
      flashMessage("Cette carte n'étend pas cette combinaison.");
      return;
    }
    sound.play('cardFlip');
    setGame((g) => {
      if (!g) return g;
      const idx = g.currentPlayerIndex;
      const players = [...g.players];
      players[idx] = {
        ...players[idx],
        hand: players[idx].hand.filter((c) => c.id !== cardId),
      };
      const board = g.board.map((c, i) => {
        if (i !== comboIndex) return c;
        const extended = { ...c, cards: [...c.cards, card] };
        return c.type === 'run' ? assignJokerRoles(extended) : extended;
      });
      return { ...g, players, board };
    });
    setSelectedIds(new Set());
    flashMessage('Carte ajoutée au tapis ✓');
  };

  const discardSelected = () => {
    if (!myTurn || !game.hasDrawn) return;
    if (selectedIds.size !== 1) return;
    const cardId = [...selectedIds][0];
    const card = me.hand.find((c) => c.id === cardId);
    if (!card) return;
    if (!canDiscard(card, game.board)) {
      triggerForbidden(card.id);
      flashMessage('Cette carte étend le tapis — interdite à la défausse.');
      return;
    }
    if (!me.hasOpened && game.drewFromDiscard) {
      triggerForbidden(card.id);
      flashMessage(
        "Tu as pris la défausse — tu dois t'ouvrir (71 pts). Pénalité : +1 carte piochée.",
      );
      setGame((g) => {
        if (!g) return g;
        const idx = g.currentPlayerIndex;
        const rec = recycleDeckIfNeeded(g);
        const deck = [...rec.deck];
        if (deck.length === 0) {
          return { ...g, deck, discardPile: rec.discardPile };
        }
        const newCard = deck.pop()!;
        const players = [...g.players];
        players[idx] = {
          ...players[idx],
          hand: [...players[idx].hand, newCard],
        };
        return {
          ...g,
          deck,
          discardPile: rec.discardPile,
          players,
        };
      });
      setSelectedIds(new Set());
      return;
    }
    sound.play('cardDiscard');
    setGame((g) => {
      if (!g) return g;
      const idx = g.currentPlayerIndex;
      const players = [...g.players];
      players[idx] = {
        ...players[idx],
        hand: players[idx].hand.filter((c) => c.id !== cardId),
      };
      const nextIdx = (idx + 1) % g.players.length;
      const nextPlayer = players[nextIdx];
      return {
        ...g,
        players,
        discardPile: [...g.discardPile, card],
        hasDrawn: false,
        drewFromDiscard: false,
        currentPlayerIndex: nextIdx,
        turnStartOpened: {
          ...g.turnStartOpened,
          [nextPlayer.id]: nextPlayer.hasOpened,
        },
      };
    });
    setSelectedIds(new Set());
  };

  const selectionSummary = (() => {
    const cards = me.hand.filter((c) => selectedIds.has(c.id));
    if (cards.length === 0) return null;
    const { melds, leftover } = findMelds(cards);
    if (leftover.length > 0 || melds.length === 0) {
      return { ok: false, pts: 0, count: cards.length };
    }
    const pts = melds.reduce((s, m) => s + calculatePoints(m), 0);
    return { ok: true, pts, count: cards.length, melds };
  })();

  return (
    <main className="min-h-screen flex flex-col">
      <header className="flex items-center justify-between px-3 md:px-6 py-3 md:py-4 border-b border-cafe-brass/20 gap-2">
        <button
          onClick={() => {
            if (confirm('Abandonner la partie en cours ?')) {
              clearGame();
              window.location.href = '/';
            }
          }}
          className="font-display text-xl md:text-2xl text-cafe-brass hover:text-cafe-ivory transition shrink-0"
        >
          <span className="md:hidden">←</span>
          <span className="hidden md:inline">← Rami Tunisien</span>
        </button>
        <div className="flex items-center gap-2 md:gap-4 flex-wrap justify-end">
          <div className="text-xs md:text-sm text-cafe-ivory/70">
            <span className="hidden md:inline">Tour :</span>{' '}
            <span
              className={[
                'font-semibold',
                myTurn ? 'text-cafe-brass' : 'text-cafe-ember animate-pulse',
              ].join(' ')}
            >
              {game.players[game.currentPlayerIndex].name}
            </span>
          </div>
          <SoundToggles />
          <ChichaButton />
        </div>
      </header>

      {message && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-40 bg-cafe-wood/95 border border-cafe-brass/60 text-cafe-ivory px-5 py-2 rounded-lg shadow-lg text-sm">
          {message}
        </div>
      )}

      <section className="flex-1 flex flex-col gap-3 md:gap-4 p-3 md:p-6">
        {game.players.map((p, i) =>
          i === viewerIdx ? null : (
            <BotArea
              key={p.id}
              bot={p}
              isActive={game.currentPlayerIndex === i}
              status={
                game.currentPlayerIndex === i && p.isBot ? botStatus : null
              }
            />
          ),
        )}
        <div className="felt-surface rounded-xl md:rounded-2xl p-3 md:p-6 flex flex-col gap-3 md:gap-4 min-h-[260px] md:min-h-[340px]">
          <div className="flex items-center justify-between">
            <div className="text-cafe-ivory/70 text-sm flex gap-4">
              <span>
                Seuil :{' '}
                <span className="text-cafe-brass font-semibold">
                  {Math.max(71, game.currentThreshold)}
                </span>
              </span>
              <span>
                Partie en{' '}
                <span className="text-cafe-brass">{game.maxScore}</span>
              </span>
            </div>
            <div className="text-sm">
              {game.players.map((p, i) => (
                <span
                  key={p.id}
                  className={[
                    'ml-4',
                    i === game.currentPlayerIndex ? 'text-cafe-brass' : 'text-cafe-ivory/60',
                  ].join(' ')}
                >
                  {p.name} {p.totalScore}
                  {p.hasOpened ? ' ✓' : ''}
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-start justify-center gap-6 md:gap-10">
            <div className="flex flex-col items-center gap-2">
              <button
                onClick={drawFromDeck}
                disabled={!myTurn || game.hasDrawn}
                className="relative group disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="w-14 h-20 md:w-24 md:h-36 rounded-lg md:rounded-xl bg-gradient-to-br from-cafe-brass via-cafe-brassDark to-[#5a4418] border-2 border-cafe-brass/80 shadow-[0_6px_18px_rgba(0,0,0,0.7)] md:shadow-[0_10px_30px_rgba(0,0,0,0.7)] flex items-center justify-center">
                  <div className="font-display text-3xl md:text-5xl text-cafe-bg/80">
                    ♠
                  </div>
                </div>
              </button>
              <div className="text-[10px] md:text-xs text-cafe-ivory/70">
                Pioche ({game.deck.length})
              </div>
            </div>

            <div className="flex flex-col items-center gap-2">
              <button
                onClick={drawFromDiscard}
                disabled={!myTurn || game.hasDrawn || !topDiscard}
                className="relative disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {topDiscard ? (
                  <div
                    key={topDiscard.id}
                    className="animate-discard-drop"
                  >
                    <PlayingCard
                      card={topDiscard}
                      index={0}
                      total={1}
                      fan={false}
                      draggable={false}
                    />
                  </div>
                ) : (
                  <div className="w-14 h-20 md:w-24 md:h-36 rounded-lg md:rounded-xl border-2 border-dashed border-cafe-ivory/20 flex items-center justify-center text-cafe-ivory/40 text-xs">
                    Vide
                  </div>
                )}
              </button>
              <div className="text-[10px] md:text-xs text-cafe-ivory/70">
                Défausse
              </div>
              {lastDrawnFromDiscardId && (
                <button
                  onClick={undoDrawFromDiscard}
                  className="px-2 py-1 rounded-md text-[10px] border border-cafe-ember/50 text-cafe-ember hover:bg-cafe-ember/10 transition"
                  title="Remettre la carte sur la défausse"
                >
                  ↩ Annuler
                </button>
              )}
            </div>
          </div>

          <Board
            combinations={game.board}
            candidateCard={
              selectedIds.size === 1
                ? (me.hand.find((c) => selectedIds.has(c.id)) ?? null)
                : null
            }
            canExtend={myTurn && game.hasDrawn && me.hasOpened}
            onExtend={extendCombo}
            onTakeJoker={takeJoker}
          />
        </div>

        <div className="flex items-center justify-between px-2 flex-wrap gap-2">
          <div className="text-sm text-cafe-ivory/70">
            Main : {me.hand.length} cartes • {handPoints} pts{' '}
            {selectionSummary && (
              <span className="ml-3">
                • Sélection : {selectionSummary.count} cartes
                {selectionSummary.ok
                  ? ` = ${selectionSummary.pts} pts ✓`
                  : ' ✗'}
              </span>
            )}
            {!me.hasOpened && (
              <span className="ml-3 text-cafe-ember">
                Non ouvert — seuil {Math.max(71, game.currentThreshold)}
              </span>
            )}
          </div>
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={sortByValue}
              className="px-3 py-1.5 rounded-md text-xs border border-cafe-ivory/30 text-cafe-ivory/70 hover:border-cafe-brass/60 hover:text-cafe-ivory transition"
              title="Trier par valeur"
            >
              🔢 Valeur
            </button>
            <button
              onClick={sortBySuit}
              className="px-3 py-1.5 rounded-md text-xs border border-cafe-ivory/30 text-cafe-ivory/70 hover:border-cafe-brass/60 hover:text-cafe-ivory transition"
              title="Trier par couleur"
            >
              ♠ Couleur
            </button>
            <button
              className="btn-brass text-sm"
              onClick={poseSelected}
              disabled={!myTurn || !game.hasDrawn || selectedIds.size < 3}
            >
              {me.hasOpened ? 'Poser' : 'Stager'}
            </button>
            <button
              className="btn-brass text-sm"
              onClick={discardSelected}
              disabled={
                !myTurn ||
                !game.hasDrawn ||
                selectedIds.size !== 1 ||
                pendingMelds.length > 0
              }
              title={
                pendingMelds.length > 0
                  ? 'Valide ou annule les combinaisons en attente'
                  : undefined
              }
            >
              Jeter
            </button>
          </div>
        </div>

        {pendingMelds.length > 0 && (
          <div className="bg-black/30 border border-dashed border-cafe-brass/50 rounded-xl p-3 md:p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="text-xs md:text-sm text-cafe-ivory/80">
                Ouverture en attente :{' '}
                <span className="text-cafe-brass font-semibold">
                  {pendingMelds.length} combinaison
                  {pendingMelds.length > 1 ? 's' : ''} • {pendingTotal} pts
                </span>
                <span className="ml-2 text-cafe-ivory/50 text-[11px]">
                  (seuil {Math.max(71, game.currentThreshold)})
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={commitOpening}
                  className="btn-brass text-sm"
                  disabled={!myTurn || !game.hasDrawn}
                >
                  Valider
                </button>
                <button
                  onClick={cancelPending}
                  className="px-3 py-1.5 rounded-md text-xs border border-cafe-ember/40 text-cafe-ember hover:bg-cafe-ember/10 transition"
                >
                  Annuler
                </button>
              </div>
            </div>
            <Board combinations={pendingMelds} />
          </div>
        )}

        <Hand
          cards={visibleHand}
          onReorder={onReorder}
          selectedIds={selectedIds}
          forbiddenIds={forbiddenIds}
          onToggleSelect={toggleSelect}
        />
      </section>

      {passModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md">
          <div className="felt-surface rounded-2xl p-10 max-w-md text-center space-y-6">
            <div className="text-6xl">👉</div>
            <div>
              <div className="text-cafe-ivory/60 text-sm uppercase tracking-wider mb-1">
                Passe le téléphone à
              </div>
              <div className="font-display text-4xl text-cafe-brass">
                {current.name}
              </div>
            </div>
            <div className="text-cafe-ivory/70 text-sm">
              Les mains des autres joueurs sont masquées.
            </div>
            <button
              onClick={() => {
                setViewerIdx(currentIdx);
                setPassModal(false);
                setSelectedIds(new Set());
              }}
              className="btn-brass text-lg"
            >
              Je suis prêt(e)
            </button>
          </div>
        </div>
      )}

      <RoundRecapModal
        recap={recap}
        maxScore={game.maxScore}
        onNextRound={() => {
          setRecap(null);
          setViewerIdx(0);
          setGame(newGame(loadConfig()));
        }}
        onClose={() => setRecap(null)}
      />
    </main>
  );
}

export default function GamePage() {
  return (
    <SoundProvider>
      <GameInner />
    </SoundProvider>
  );
}

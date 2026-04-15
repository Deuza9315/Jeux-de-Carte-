import {
  createCard,
  createJoker,
  type Combination,
  type Game,
  type Player,
} from '../src/lib/types';
import { calculatePoints, handPenalty } from '../src/lib/points';
import {
  isValidSet,
  isValidRun,
  canExtendCombo,
  assignJokerRoles,
} from '../src/lib/combinations';
import {
  validateFirstPose,
  canDiscard,
  canTakeJoker,
  winningCondition,
  isTierceFranche,
} from '../src/lib/validators';
import {
  createGame,
  endRound,
  isGameOver,
  getLoser,
} from '../src/lib/game';
import { decideTurn, findTierceFranche } from '../src/lib/ai';

type Case = { label: string; actual: unknown; expected: unknown };
const cases: Case[] = [];
const eq = (label: string, actual: unknown, expected: unknown) =>
  cases.push({ label, actual, expected });

// --- Points ---
eq(
  'points: Brelan de 7',
  calculatePoints([
    createCard('Cœur', 7),
    createCard('Trèfle', 7),
    createCard('Pique', 7),
  ]),
  21,
);
eq(
  "points: Brelan d'As",
  calculatePoints([
    createCard('Cœur', 1),
    createCard('Trèfle', 1),
    createCard('Pique', 1),
  ]),
  30,
);
eq(
  'points: Suite A-2-3 ♦',
  calculatePoints([
    createCard('Carreau', 1),
    createCard('Carreau', 2),
    createCard('Carreau', 3),
  ]),
  6,
);
eq(
  'points: Suite D-R-A ♠',
  calculatePoints([
    createCard('Pique', 12),
    createCard('Pique', 13),
    createCard('Pique', 1),
  ]),
  30,
);
eq(
  'points: Suite 5-[J]-7 ♥',
  calculatePoints([
    createCard('Cœur', 5),
    createJoker(),
    createCard('Cœur', 7),
  ]),
  18,
);
eq(
  'hand penalty: As + Joker + 3',
  handPenalty([
    createCard('Cœur', 1),
    createJoker(),
    createCard('Pique', 3),
  ]),
  23,
);

// --- Combinations ---
eq(
  'isValidSet: 3 cartes',
  isValidSet([
    createCard('Cœur', 9),
    createCard('Pique', 9),
    createCard('Trèfle', 9),
  ]),
  true,
);
eq(
  'isValidSet: doublon de suite',
  isValidSet([
    createCard('Cœur', 9),
    createCard('Cœur', 9),
    createCard('Pique', 9),
  ]),
  false,
);
eq(
  'isValidRun: 4-5-6 ♥',
  isValidRun([
    createCard('Cœur', 4),
    createCard('Cœur', 5),
    createCard('Cœur', 6),
  ]),
  true,
);
eq(
  'isValidRun: K-A-[J] ♠ (joker doit être Q, pas au-dessus de A)',
  isValidRun([
    createCard('Pique', 13),
    createCard('Pique', 1),
    createJoker(),
  ]),
  true,
);
eq(
  'isValidRun: A-2-[J] ♠ (joker doit être 3, pas avant A)',
  isValidRun([
    createCard('Pique', 1),
    createCard('Pique', 2),
    createJoker(),
  ]),
  true,
);
const kaJokerRun = assignJokerRoles({
  type: 'run',
  cards: [
    createCard('Pique', 13),
    createCard('Pique', 1),
    createJoker(),
  ],
});
const jokerInKA = kaJokerRun.cards.find((c) => c.isJoker)!;
eq(
  'assignJokerRoles K-A-[J]: joker = Q (12)',
  jokerInKA.representedValue,
  12,
);
eq(
  'isValidRun: couleurs mixtes',
  isValidRun([
    createCard('Cœur', 4),
    createCard('Pique', 5),
    createCard('Cœur', 6),
  ]),
  false,
);
eq(
  'canExtendCombo: 7♥ sur run 4-5-6♥',
  canExtendCombo(createCard('Cœur', 7), {
    type: 'run',
    cards: [
      createCard('Cœur', 4),
      createCard('Cœur', 5),
      createCard('Cœur', 6),
    ],
  }),
  true,
);

// --- assignJokerRoles ---
const runWithJoker = assignJokerRoles({
  type: 'run',
  cards: [
    createCard('Cœur', 5),
    createJoker(),
    createCard('Cœur', 7),
  ],
});
const jokerInRun = runWithJoker.cards.find((c) => c.isJoker)!;
eq('assignJokerRoles run: value 6', jokerInRun.representedValue, 6);
eq('assignJokerRoles run: suit Cœur', jokerInRun.representedSuit, 'Cœur');

const setWithJoker = assignJokerRoles({
  type: 'set',
  cards: [
    createCard('Cœur', 9),
    createCard('Pique', 9),
    createJoker(),
  ],
});
const jokerInSet = setWithJoker.cards.find((c) => c.isJoker)!;
eq('assignJokerRoles set: value 9', jokerInSet.representedValue, 9);
eq(
  'assignJokerRoles set: suit libre',
  jokerInSet.representedSuit === 'Carreau' || jokerInSet.representedSuit === 'Trèfle',
  true,
);

// --- Validators ---
const fakeGame: Game = {
  id: 'test',
  deck: [],
  discardPile: [],
  board: [],
  players: [],
  currentPlayerIndex: 0,
  currentThreshold: 71,
  maxScore: 701,
  round: 1,
  hasDrawn: false,
  drewFromDiscard: false,
  ramiModeEnabled: true,
  turnStartOpened: {},
};

const tierce: Combination = {
  type: 'run',
  cards: [
    createCard('Cœur', 10),
    createCard('Cœur', 11),
    createCard('Cœur', 12),
  ],
};
const brelanK: Combination = {
  type: 'set',
  cards: [
    createCard('Pique', 13),
    createCard('Trèfle', 13),
    createCard('Carreau', 13),
  ],
};

eq('isTierceFranche: true', isTierceFranche(tierce), true);
eq(
  'isTierceFranche: avec joker',
  isTierceFranche({
    type: 'run',
    cards: [
      createCard('Cœur', 10),
      createJoker(),
      createCard('Cœur', 12),
    ],
  }),
  false,
);

const handForPose = [...tierce.cards, ...brelanK.cards];
const poseOK = validateFirstPose(handForPose, [tierce, brelanK], fakeGame);
eq('validateFirstPose 60pts → invalid', poseOK.valid, false);
eq('validateFirstPose points', poseOK.totalPoints, 60);
eq('validateFirstPose reason count', poseOK.reasons.length, 1);

const strongBrelanA: Combination = {
  type: 'set',
  cards: [
    createCard('Cœur', 1),
    createCard('Pique', 1),
    createCard('Trèfle', 1),
  ],
};
const strongTierce: Combination = {
  type: 'run',
  cards: [
    createCard('Carreau', 10),
    createCard('Carreau', 11),
    createCard('Carreau', 12),
    createCard('Carreau', 13),
  ],
};
const strongHand = [...strongBrelanA.cards, ...strongTierce.cards];
const strongPose = validateFirstPose(
  strongHand,
  [strongBrelanA, strongTierce],
  fakeGame,
);
eq('validateFirstPose 70 pts', strongPose.totalPoints, 70);
eq('validateFirstPose >71 fail', strongPose.valid, false);

const perfectTierce: Combination = {
  type: 'run',
  cards: [
    createCard('Carreau', 9),
    createCard('Carreau', 10),
    createCard('Carreau', 11),
    createCard('Carreau', 12),
    createCard('Carreau', 13),
  ],
};
const perfectHand = [...perfectTierce.cards, ...strongBrelanA.cards];
const perfectPose = validateFirstPose(
  perfectHand,
  [perfectTierce, strongBrelanA],
  fakeGame,
);
eq('validateFirstPose 79 pts valid', perfectPose.valid, true);

const boardWithRun: Combination[] = [
  {
    type: 'run',
    cards: [
      createCard('Pique', 4),
      createCard('Pique', 5),
      createCard('Pique', 6),
    ],
  },
];
eq(
  'canDiscard: 7♠ extend → false',
  canDiscard(createCard('Pique', 7), boardWithRun),
  false,
);
eq(
  'canDiscard: 8♥ neutre → true',
  canDiscard(createCard('Cœur', 8), boardWithRun),
  true,
);

const openedPlayer: Player = {
  id: 'p1',
  name: 'Test',
  hand: [],
  scoreInHand: 0,
  hasOpened: true,
  currentPoseScore: 0,
  totalScore: 0,
  isBot: false,
};
const closedPlayer: Player = { ...openedPlayer, hasOpened: false };

const posedJoker = createJoker();
posedJoker.representedValue = 6;
posedJoker.representedSuit = 'Pique';

eq(
  'canTakeJoker: fermé → invalid',
  canTakeJoker(closedPlayer, posedJoker, createCard('Pique', 6)).valid,
  false,
);
eq(
  'canTakeJoker: ouvert + bonne carte → valid',
  canTakeJoker(openedPlayer, posedJoker, createCard('Pique', 6)).valid,
  true,
);
eq(
  'canTakeJoker: mauvaise valeur → invalid',
  canTakeJoker(openedPlayer, posedJoker, createCard('Pique', 7)).valid,
  false,
);
eq(
  'canTakeJoker: mauvaise couleur → invalid',
  canTakeJoker(openedPlayer, posedJoker, createCard('Cœur', 6)).valid,
  false,
);

eq(
  'winningCondition: 1 carte + ouvert → true',
  winningCondition({ ...openedPlayer, hand: [createCard('Cœur', 5)] }),
  true,
);
eq(
  'winningCondition: 2 cartes → false',
  winningCondition({
    ...openedPlayer,
    hand: [createCard('Cœur', 5), createCard('Pique', 8)],
  }),
  false,
);
eq(
  'winningCondition: fermé → false',
  winningCondition({ ...closedPlayer, hand: [createCard('Cœur', 5)] }),
  false,
);

// --- Game lifecycle ---
let seed = 42;
const rand = () => {
  seed = (seed * 9301 + 49297) % 233280;
  return seed / 233280;
};

const game = createGame({
  playerNames: ['Alice', 'Bot'],
  bots: [false, true],
  maxScore: 701,
  rand,
});

eq('createGame: 2 players', game.players.length, 2);
eq('createGame: round 1', game.round, 1);
eq('createGame: hand 14', game.players[0].hand.length, 14);
eq('createGame: discard 1', game.discardPile.length, 1);
eq(
  'createGame: deck size',
  game.deck.length,
  2 * 54 - 2 * 14 - 1,
);

game.players[1].totalScore = 680;
game.players[1].hand = [createCard('Cœur', 10), createCard('Pique', 5)];
const recap = endRound(game, game.players[0]);
eq('endRound: multiplier normal', recap.multiplier, 1);
eq('endRound: bot penalty 15', recap.players[1].scoreInHand, 15);
eq('isGameOver: bot >= 701', isGameOver(game), false);
eq('getLoser: null avant seuil', getLoser(game), null);

const gameRamiSec = createGame({
  playerNames: ['Alice', 'Bob'],
  bots: [false, false],
  maxScore: 701,
  rand,
});
gameRamiSec.players[1].hand = [
  createCard('Cœur', 10),
  createCard('Pique', 5),
];
const recapSec = endRound(gameRamiSec, gameRamiSec.players[0], {
  ramiSec: true,
});
eq('endRound: Rami sec multiplier ×2', recapSec.multiplier, 2);
eq('endRound: Rami sec penalty ×2 = 30', recapSec.players[1].scoreInHand, 30);
eq('endRound: Rami sec flag', recapSec.ramiSec, true);
eq('endRound: winner scoreInHand 0', recapSec.players[0].scoreInHand, 0);

const gameNoRami = createGame({
  playerNames: ['Alice', 'Bob'],
  bots: [false, false],
  maxScore: 701,
  ramiModeEnabled: false,
  rand,
});
gameNoRami.players[1].hand = [createCard('Cœur', 10)];
const recapNoRami = endRound(gameNoRami, gameNoRami.players[0], {
  ramiSec: true,
});
eq('endRound: Rami off → multiplier 1', recapNoRami.multiplier, 1);
eq('endRound: Rami off → flag false', recapNoRami.ramiSec, false);

// --- AI decision ---
const bot = game.players[1];
bot.hasOpened = false;
bot.hand = [
  createCard('Cœur', 5),
  createCard('Cœur', 6),
  createCard('Cœur', 7),
  createCard('Pique', 10),
  createCard('Pique', 11),
  createCard('Pique', 12),
  createCard('Pique', 13),
  createCard('Trèfle', 2),
];
game.currentPlayerIndex = 1;
game.discardPile = [createCard('Cœur', 8)];

const decision = decideTurn(game);
eq('AI: décision produite', !!decision, true);
eq(
  'AI: prend la défausse (extend run)',
  decision.draw,
  'discard',
);

const tfHand = [
  createCard('Cœur', 4),
  createCard('Cœur', 5),
  createCard('Cœur', 6),
  createCard('Pique', 8),
];
eq('findTierceFranche trouvée', !!findTierceFranche(tfHand), true);

// --- Run ---
let failed = 0;
for (const c of cases) {
  const ok = JSON.stringify(c.actual) === JSON.stringify(c.expected);
  if (!ok) failed += 1;
  const tag = ok ? 'OK  ' : 'FAIL';
  console.log(`${tag} ${c.label} → ${JSON.stringify(c.actual)} (attendu ${JSON.stringify(c.expected)})`);
}
declare const process: { exit(code: number): never };

if (failed > 0) {
  console.error(`\n${failed}/${cases.length} tests en échec.`);
  process.exit(1);
} else {
  console.log(`\n${cases.length}/${cases.length} tests passent.`);
}

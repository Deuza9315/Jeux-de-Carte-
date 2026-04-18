/**
 * Rami Tunisien - Logic
 */

// --- Constants & Config ---
const SUITS = ['♥', '♦', '♣', '♠']; // Hearts, Diamonds, Clubs, Spades
const VALUES = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const JOKER_COUNT = 4; // 2 decks usually have 4 jokers total
const DECK_COUNT = 2; // Rami Tunisien uses 2 decks

// Game State
let deck = [];
let discardPile = [];
let players = [
    { id: 1, name: "Joueur 1", hand: [], score: 0 },
    { id: 2, name: "Joueur 2", hand: [], score: 0 }
];
let currentPlayerIndex = 0; // 0 or 1
let tableCombos = []; // Array of arrays of cards
let hasDrawn = false; // Has the current player drawn a card?
let hasMeld = false; // has the current player melded this turn?

// DOM Elements
const handContainer = document.getElementById('hand-container');
const drawPileBtn = document.getElementById('draw-pile');
const discardPileBtn = document.getElementById('discard-pile');
const tableArea = document.getElementById('played-combinations');
const turnModal = document.getElementById('turn-modal');
const nextPlayerNameSpan = document.getElementById('next-player-name');
const startTurnBtn = document.getElementById('start-turn-btn');
const currentPlayerNameSpan = document.getElementById('current-player-name');
const finishTurnBtn = document.getElementById('finish-turn-btn');
const sortRankBtn = document.getElementById('sort-rank-btn');
const sortSuitBtn = document.getElementById('sort-suit-btn');
const meldBtn = document.getElementById('meld-btn');
const rulesBtn = document.getElementById('rules-btn');
const rulesModal = document.getElementById('rules-modal');
const closeRulesBtn = document.querySelector('.close-btn');

// --- Initialization ---

function initGame() {
    createDeck();
    shuffleDeck();
    dealCards();
    updateUI();
    showTurnModal();
}

function createDeck() {
    deck = [];
    for (let d = 0; d < DECK_COUNT; d++) {
        for (let s of SUITS) {
            for (let v of VALUES) {
                deck.push({
                    suit: s,
                    value: v,
                    id: Math.random().toString(36).substr(2, 9), // Unique ID for finding cards
                    isJoker: false
                });
            }
        }
        // Add Jokers
        for (let j = 0; j < 2; j++) { // 2 jokers per deck
            deck.push({
                suit: '★',
                value: 'Joker',
                id: Math.random().toString(36).substr(2, 9),
                isJoker: true
            });
        }
    }
}

function shuffleDeck() {
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
}

function dealCards() {
    // Player 1 gets 15, Player 2 gets 14 (Player 1 discards first)
    // Actually, in our logic, P1 draws first or P1 is dealt 15 and discards to start?
    // Let's stick to standard: P1 dealt 15, P2 dealt 14. P1 starts by discarding.
    // Wait, simpler flow: Both 14. P1 draws.
    // Let's do: Both 14 cards. P1 starts turn.

    for (let i = 0; i < 14; i++) {
        players[0].hand.push(deck.pop());
        players[1].hand.push(deck.pop());
    }

    // Start with one card in discard pile
    discardPile.push(deck.pop());
}

// --- Game Logic ---

function getCurrentPlayer() {
    return players[currentPlayerIndex];
}

function switchTurn() {
    currentPlayerIndex = (currentPlayerIndex + 1) % 2;
    hasDrawn = false;
    hasMeld = false;
    showTurnModal();
}

// Draw Card
drawPileBtn.addEventListener('click', () => {
    if (hasDrawn) return; // Can only draw once
    if (deck.length === 0) {
        alert("Plus de cartes dans la pioche ! Mélange de la défausse...");
        // Reshuffle discard into deck (keep top card)
        const topDiscard = discardPile.pop();
        deck = discardPile;
        discardPile = [topDiscard];
        shuffleDeck();
        if (deck.length === 0) { alert("Vraiment plus de cartes ! Match nul ?"); return; }
    }

    const card = deck.pop();
    getCurrentPlayer().hand.push(card);
    hasDrawn = true;
    renderHand();
    updateUI();
});

discardPileBtn.addEventListener('click', () => {
    if (hasDrawn) return;
    if (discardPile.length === 0) return;

    // Can only take from discard if you can meld? In strict rules yes.
    // In friendly rules, you can just take it. Let's allow taking for now.
    const card = discardPile.pop();
    getCurrentPlayer().hand.push(card);
    hasDrawn = true;
    renderHand();
    updateUI();
});

// Finish Turn (Discard)
finishTurnBtn.addEventListener('click', () => {
    // Check if a card is selected to be discarded
    const selectedCards = getSelectedCards();
    if (selectedCards.length !== 1) {
        alert("Sélectionne exactement une carte pour te défausser.");
        return;
    }

    // Check if player has drawn
    if (!hasDrawn) {
        alert("Tu dois piocher avant de finir ton tour.");
        return;
    }

    const cardToDiscard = selectedCards[0];
    removeCardFromHand(getCurrentPlayer(), cardToDiscard.id);
    discardPile.push(cardToDiscard);

    // Check Win Condition (0 cards left)
    if (getCurrentPlayer().hand.length === 0) {
        alert(`VICTOIRE ! ${getCurrentPlayer().name} a gagné !`);
        initGame(); // Restart
        return;
    }

    switchTurn();
});

// Melding (Combinaisons)
meldBtn.addEventListener('click', () => {
    const selectedCards = getSelectedCards();
    if (selectedCards.length < 3) {
        alert("Une combinaison doit avoir au moins 3 cartes.");
        return;
    }

    if (isValidMeld(selectedCards)) {
        // Remove from hand
        selectedCards.forEach(c => removeCardFromHand(getCurrentPlayer(), c.id));
        // Add to table
        tableCombos.push(selectedCards);
        renderTable();
        renderHand();
    } else {
        alert("Combinaison invalide ! (Cherche Brelan, Carré ou Suite)");
    }
});

function isValidMeld(cards) {
    // Sort cards for easier checking
    // Note: Jokers make this complex. 
    // Simplified validation with basic Joker support.

    const jokers = cards.filter(c => c.isJoker);
    const nonJokers = cards.filter(c => !c.isJoker);

    if (nonJokers.length === 0) return false; // Only jokers? allowed in some rules but let's say no for now or treat as distinct.

    // 1. Check Identical Values (Group/Set - Brelan/Carré)
    const firstVal = nonJokers[0].value;
    const isSet = nonJokers.every(c => c.value === firstVal);
    if (isSet && cards.length <= 4) return true; // Valid Set

    // Check Sequence (Suite)
    // Needs to be same suit
    const firstSuit = nonJokers[0].suit;
    if (!nonJokers.every(c => c.suit === firstSuit)) return false; // Mixed suits in sequence not allowed

    // Map values to numbers
    const valueMap = {
        '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7,
        '8': 8, '9': 9, '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 1
    };

    // Helper to check sequence validity given a mapping
    const checkSequence = (map) => {
        const sorted = [...nonJokers].sort((a, b) => map[a.value] - map[b.value]);
        let localJokerBudget = jokers.length;

        for (let i = 0; i < sorted.length - 1; i++) {
            let currentVal = map[sorted[i].value];
            let nextVal = map[sorted[i + 1].value];
            let gap = nextVal - currentVal - 1;

            if (gap < 0) return false; // Should not happen
            if (gap > 0) {
                if (localJokerBudget >= gap) {
                    localJokerBudget -= gap;
                } else {
                    return false;
                }
            }
        }
        return true;
    };

    // Try with Ace = 1 (A-2-3...)
    if (checkSequence(valueMap)) return true;

    // Try with Ace = 14 (Q-K-A)
    const valueMapHighAce = { ...valueMap, 'A': 14 };
    if (checkSequence(valueMapHighAce)) return true;

    return false;
}

// --- Helpers ---

function removeCardFromHand(player, cardId) {
    player.hand = player.hand.filter(c => c.id !== cardId);
}

function getSelectedCards() {
    const selectedEls = document.querySelectorAll('.card.selected');
    const selectedIds = Array.from(selectedEls).map(el => el.dataset.id);
    return getCurrentPlayer().hand.filter(c => selectedIds.includes(c.id));
}

// --- UI Rendering ---

function updateUI() {
    currentPlayerNameSpan.innerText = getCurrentPlayer().name;

    // Update Draw Pile
    drawPileBtn.classList.toggle('disabled', hasDrawn);

    // Update Discard Pile Visualization
    const discardEl = document.getElementById('discard-pile');
    discardEl.innerHTML = '';
    if (discardPile.length > 0) {
        const topCard = discardPile[discardPile.length - 1];
        discardEl.appendChild(createCardElement(topCard, false));
        const label = document.createElement('span');
        label.className = 'label';
        label.innerText = 'Défausse';
        discardEl.appendChild(label);
    } else {
        discardEl.innerHTML = '<div class="placeholder">Vide</div><span class="label">Défausse</span>';
    }

    renderTable();
    // Hand rendered nicely only within turn
}

function renderHand() {
    handContainer.innerHTML = '';
    const hand = getCurrentPlayer().hand;
    const total = hand.length;
    const maxAngle = 30; // Angle max de l'éventail (degrés)
    const maxLift = 15;  // Hauteur max sur les bords

    hand.forEach((card, index) => {
        const cardEl = createCardElement(card, true);

        // Calcul de la rotation en éventail
        const centerIndex = (total - 1) / 2;
        const offset = index - centerIndex;
        const normalizedOffset = total > 1 ? offset / centerIndex : 0;
        const rotation = normalizedOffset * maxAngle;
        const lift = Math.abs(normalizedOffset) * maxLift;

        cardEl.style.transform = `translateY(${lift}px) rotate(${rotation}deg)`;
        cardEl.style.zIndex = index;

        // Drag & Drop pour réorganiser
        cardEl.draggable = true;
        cardEl.dataset.index = index;

        cardEl.addEventListener('dragstart', (e) => {
            cardEl.classList.add('dragging');
            e.dataTransfer.setData('text/plain', index.toString());
            e.dataTransfer.effectAllowed = 'move';
        });

        cardEl.addEventListener('dragend', () => {
            cardEl.classList.remove('dragging');
            document.querySelectorAll('.card').forEach(c => {
                c.classList.remove('drag-over-left', 'drag-over-right');
            });
        });

        cardEl.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            const draggingIndex = parseInt(e.dataTransfer.getData('text/plain') || handContainer.querySelector('.dragging')?.dataset.index);
            const targetIndex = parseInt(cardEl.dataset.index);
            document.querySelectorAll('.card').forEach(c => {
                c.classList.remove('drag-over-left', 'drag-over-right');
            });
            if (targetIndex < draggingIndex) {
                cardEl.classList.add('drag-over-left');
            } else if (targetIndex > draggingIndex) {
                cardEl.classList.add('drag-over-right');
            }
        });

        cardEl.addEventListener('dragleave', () => {
            cardEl.classList.remove('drag-over-left', 'drag-over-right');
        });

        cardEl.addEventListener('drop', (e) => {
            e.preventDefault();
            const fromIndex = parseInt(e.dataTransfer.getData('text/plain'));
            const toIndex = parseInt(cardEl.dataset.index);
            if (fromIndex !== toIndex) {
                const player = getCurrentPlayer();
                const [movedCard] = player.hand.splice(fromIndex, 1);
                player.hand.splice(toIndex, 0, movedCard);
                renderHand();
            }
        });

        handContainer.appendChild(cardEl);
    });

    finishTurnBtn.disabled = !hasDrawn;
}

function renderTable() {
    tableArea.innerHTML = '';
    if (tableCombos.length === 0) {
        tableArea.innerHTML = '<div class="combination-placeholder">Zone de dépôt</div>';
        return;
    }

    tableCombos.forEach(combo => {
        const group = document.createElement('div');
        group.className = 'combination-group';
        combo.forEach(card => {
            group.appendChild(createCardElement(card, false));
        });
        tableArea.appendChild(group);
    });
}

function createCardElement(card, isClickable) {
    const el = document.createElement('div');
    el.className = `card ${getCardColor(card.suit)}`;
    if (card.isJoker) el.classList.add('joker');
    el.dataset.id = card.id;

    // Content
    if (card.isJoker) {
        el.innerHTML = `
            <div class="card-corner top-left">J<br>★</div>
            <div class="card-center">🤡</div>
            <div class="card-corner bottom-right">J<br>★</div>
        `;
    } else {
        el.innerHTML = `
            <div class="card-corner top-left">${card.value}<br>${card.suit}</div>
            <div class="card-center">${card.suit}</div>
            <div class="card-corner bottom-right">${card.value}<br>${card.suit}</div>
        `;
    }

    if (isClickable) {
        el.addEventListener('click', () => {
            el.classList.toggle('selected');
        });
    }

    return el;
}

function getCardColor(suit) {
    return (suit === '♥' || suit === '♦') ? 'red' : 'black';
}

// Sorting
sortRankBtn.addEventListener('click', () => {
    const valueMap = { '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14, 'Joker': 15 };
    getCurrentPlayer().hand.sort((a, b) => valueMap[a.value] - valueMap[b.value]);
    renderHand();
});

sortSuitBtn.addEventListener('click', () => {
    getCurrentPlayer().hand.sort((a, b) => {
        if (a.suit < b.suit) return -1;
        if (a.suit > b.suit) return 1;
        return 0; // Secondary sort by value could be nice
    });
    renderHand();
});

// Modals
function showTurnModal() {
    turnModal.classList.add('active');
    nextPlayerNameSpan.innerText = players[currentPlayerIndex].name;
    // Hide hand while modal is up? automatically done by overlay
}

startTurnBtn.addEventListener('click', () => {
    turnModal.classList.remove('active');
    renderHand();
    updateUI();
});

rulesBtn.addEventListener('click', () => rulesModal.classList.remove('hidden'));
closeRulesBtn.addEventListener('click', () => rulesModal.classList.add('hidden'));

// Start
initGame();

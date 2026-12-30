/*
 * Battles: the deck, morale, the computer's choices and who wins.
 *
 * Each faction has a `side`: { morale, hand, deck, discard }, where cards are
 * plain numbers from 1 to 5. The rules know nothing about the map or the page.
 */
(() => {
  const RULES = {
    // How many of each card are in a deck of 50: value -> copies
    deck: { 1: 15, 2: 13, 3: 10, 4: 7, 5: 5 },
    morale: 15,
    hand: 5,
    rebelMorale: 5,
    rebelHand: 3,       // refilled before every battle
    winnerLoses: 3,     // the winner loses 1D3 legions, but always keeps one
    menPerStrength: 1000,
    meet: 25            // how close opposing armies come before they fight (about 70 km)
  };

  const CARD_NAMES = { 1: 'Skirmish', 2: 'Shield Wall', 3: 'Volley', 4: 'Flank Attack', 5: 'Cavalry Charge' };
  const AVERAGE_CARD = Object.entries(RULES.deck).reduce((sum, [value, n]) => sum + value * n, 0) / 50;

  const sum = (cards) => cards.reduce((total, c) => total + c, 0);

  function shuffle(cards) {
    const out = cards.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  const fullDeck = () => Object.entries(RULES.deck).flatMap(([value, n]) => Array(n).fill(Number(value)));

  /** Draw a card into the hand. When the deck runs out, played cards are shuffled back in. */
  function draw(side) {
    if (!side.deck.length) {
      side.deck = shuffle(side.discard);
      side.discard = [];
    }
    if (!side.deck.length) return null;
    const card = side.deck.pop();
    side.hand.push(card);
    side.hand.sort((a, b) => a - b);
    return card;
  }

  function refill(side, size) {
    while (side.hand.length < size && draw(side) !== null);
  }

  function newSide(rebels = false) {
    const side = {
      morale: rebels ? RULES.rebelMorale : RULES.morale,
      hand: [],
      deck: shuffle(fullDeck()),
      discard: []
    };
    refill(side, rebels ? RULES.rebelHand : RULES.hand);
    return side;
  }

  /**
   * How many more cards a side can play: one for each in hand, for each point of
   * Morale, and for each point of its commander's Command, less those `played`.
   */
  const cardsLeft = (side, command = Infinity, played = 0) =>
    Math.max(0, Math.min(side.hand.length, side.morale, command - played));

  function play(side, index) {
    const [card] = side.hand.splice(index, 1);
    side.morale -= 1;
    side.discard.push(card);
    return card;
  }

  /** 5,000 men are worth 5. */
  const strengthOf = (army) => Math.max(1, Math.round(army.men / RULES.menPerStrength));

  /**
   * The computer's move: which card to play, or -1 to pass. It is told how many
   * cards its enemy has played and could still play, but not what they are.
   */
  function choose({ side, command, strength, played, foeStrength, foeCards, foeCanPlay, winsTies }) {
    const left = cardsLeft(side, command, played.length);
    if (!left) return -1;
    const mine = strength + sum(played);
    const theirs = foeStrength + foeCards * AVERAGE_CARD;
    const best = sum(side.hand.slice(-left));
    if (mine + best + (winsTies ? 0.5 : 0) < theirs) return -1; // hopeless: save the cards
    // Aim to be ahead by enough to survive most of what may still come.
    const lead = mine - theirs;
    const wanted = (winsTies ? 0 : 1) + foeCards * 0.5 + foeCanPlay * AVERAGE_CARD * 0.8;
    if (lead >= wanted) return -1;
    const enough = side.hand.findIndex((c) => lead + c >= wanted);
    return enough === -1 ? side.hand.length - 1 : enough;
  }

  const winnersLoss = (legions) =>
    Math.min(legions - 1, 1 + Math.floor(Math.random() * RULES.winnerLoses));

  window.EMPIRE_BATTLE = {
    RULES, CARD_NAMES, sum, fullDeck, draw, refill, newSide, cardsLeft, play, strengthOf, choose, winnersLoss
  };
})();

/*
 * Battle cards. Everyone who can command an army has a hand and a deck of their own,
 * and may never hold more than twice their Command. Morale is shared by an empire.
 */
(() => {
  const { BATTLE, game, characterWith } = window.PHALANX;

  const { RULES } = BATTLE;
  const cardLimit = (c) => c.command * RULES.cardsPerCommand;

  /** Someone's cards, dealt the first time they are needed. */
  function cardsOf(c) {
    c.cards ??= BATTLE.newCards(Math.min(cardLimit(c), c.office === 'rebel' ? RULES.rebelHand : RULES.hand));
    return c.cards;
  }

  const roomFor = (c) => Math.max(0, cardLimit(c) - cardsOf(c).hand.length);

  /**
   * Draw a card, unless their hand is full. Cards brought by peoples settled in the
   * empire are shuffled in with the deck. One drawn is that commander's from then on.
   */
  function drawFor(c) {
    if (!roomFor(c)) return null;
    const cards = cardsOf(c);
    const settlers = game.sides[c.power.id]?.settlers || [];
    const own = cards.deck.length || cards.discard.length;
    if (Math.random() * (settlers.length + own) >= settlers.length) return BATTLE.draw(cards);
    const [card] = settlers.splice(Math.floor(Math.random() * settlers.length), 1);
    cards.hand = [...cards.hand, card].sort((a, b) => a - b);
    return card;
  }

  /** What an army fights with: its commander's cards, and its empire's Morale or its own. */
  function sideOf(a) {
    const leader = characterWith(a);
    const cards = leader ? cardsOf(leader) : { hand: [], deck: [], discard: [] };
    if (a.rising) a.side ??= { morale: RULES.rebelMorale };
    const spirit = a.rising ? a.side : game.sides[a.power.id];
    return {
      get morale() { return spirit.morale; },
      set morale(n) { spirit.morale = n; },
      hand: cards.hand
    };
  }

  Object.assign(window.PHALANX, { cardLimit, cardsOf, roomFor, drawFor, sideOf });
})();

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

  /** Draw a card, unless their hand is full. */
  const drawFor = (c) => (roomFor(c) ? BATTLE.draw(cardsOf(c)) : null);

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

/*
 * The rules of war. There are no dice: in a battle the strength of each side, with a battle card
 * that each plays in secret, decides. Armies do not retreat.
 */
window.CONTENT.war = {
  /*
   * The battle cards, by number, and what they add to strength. `cancels` is the card of the enemy that
   * then adds nothing, `breaks` how many more units the enemy loses if this side wins, `costs` how
   * many more this side loses whatever happens, and `still` whether the army may not have moved.
   */
  cards: {
    1: { name: 'Charge', adds: 1, breaks: 1, about: 'If you win, the enemy loses 1 more.' },
    2: { name: 'Dig In', adds: 2, cancels: 5, about: 'Cancels an enemy Artillery Barrage. If both sides dig in, nobody loses a unit.' },
    3: { name: 'Flanking March', adds: 3, cancels: 2, about: 'Cancels an enemy Dig In.' },
    4: { name: 'Storm Assault', adds: 4, costs: 1, about: 'You lose 1 more, win or lose.' },
    5: { name: 'Artillery Barrage', adds: 5, still: true, about: 'Only if the army has not moved this season.' }
  },
  odds: [5, 4, 3, 2, 1], // how often a 1, 2, 3, 4 and 5 is drawn, by generals and admirals
  cardMorale: 1, // what it costs in morale to play a card, whatever comes of it. Those of admirals cost nothing
  spare: 3, // at this morale or less, generals who decide for themselves play no card
  trench: 2, // the card that, played by both sides, means no losses
  won: 2, // morale for the winner of a battle
  lost: -1, // and for the loser
  reach: 100, // km: how close to a provincial capital an army must end the season to take the province
  destroyed: 1, // stability that a nation loses for each of its armies that is destroyed in battle
  // By how much stronger the winner is, the largest gap first: what each side loses in units. Nobody wins a deadlock
  results: [
    { from: 3, name: 'A clear win', loser: 2, winner: 1 },
    { from: 1, name: 'A stalemate', loser: 1, winner: 1 },
    { from: 0, name: 'A deadlock', loser: 0, winner: 0 }
  ],
  unready: 0.5, // what an army that is not mobilized is worth in the season its war begins
  landing: 1.5, // how much stronger than the enemy there an army of the game must be to land
  plan: 1, // strength that a war plan against the enemy adds
  command: 2, // of the generals of nations that are not great powers
  morale: { province: -1, capital: -3, winter: -1, victory: 2 },
  levy: 1, // conscripts that a nation that is no great power calls up each season of war, for 1 manpower each
  weariness: [0, 1, 2, 3], // morale that each season of a war costs: in its first year, its second, and so on. The last is for all after
  /*
   * Peace. What gives a side the upper hand is in `hand`, and `costs` is what demands take of it. An enemy signs if what is
   * demanded costs no more. Each side can send a petition after `wait` seasons of war, and then as long after the last one.
   */
  peace: {
    hand: { province: 2, capital: 3, blockade: 1, tired: { below: 5, adds: 1 }, beaten: 10 },
    costs: { held: 3, land: 6, capital: 4, reparations: 3, battleship: 2, alliance: 2, humiliate: 2 }, // `capital` comes on top
    reparations: { loses: 2, gains: 1 }, // industrial production
    humiliation: { stability: 1, prestige: 2 },
    wait: 4,
    directives: 1, // political ones, for putting terms together
    prestige: 3, // what the head of state pays when a peace that they asked for is signed
    shame: 1, // and what it costs more to lose
    patience: 2, // how much less than the upper hand a head of state of the game still approves
    tired: { morale: 6, seasons: 8 } // the game asks for peace at this morale or less, or after so many seasons
  },
  prestige: 3, // what the head of state pays to begin a war
  /*
   * A war without a casus belli costs stability. A failed ambition against a nation is one for so many seasons. So is land of
   * ours that it holds, or a war of it with an ally of ours.
   */
  casus: { stability: 2, seasons: 8 },
  calm: 4 // stability that the head of state of the game wants before they agree to a war
};

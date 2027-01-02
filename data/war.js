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
  trench: 2, // the card that, played by both sides, means no losses
  // By how much stronger the winner is, the largest gap first: what each side loses in units and gains in morale
  results: [
    { from: 3, name: 'A clear win', loser: 2, winner: 1, morale: 1 },
    { from: 1, name: 'A stalemate', loser: 1, winner: 1, morale: 1 },
    { from: 0, name: 'A deadlock', loser: 0, winner: 0, morale: 0 }
  ],
  unready: 0.5, // what an army that is not mobilized is worth in the season its war begins
  landing: 1.5, // how much stronger than the enemy there an army of the game must be to land
  plan: 1, // strength that a war plan against the enemy adds
  command: 2, // of the generals of nations that are not great powers
  morale: { province: -1, capital: -3, winter: -1, victory: 2 },
  levy: 1, // conscripts that a nation that is no great power calls up each season of war, for 1 manpower each
  talks: { morale: 5, seasons: 4 }, // an enemy makes peace at this morale or less, or after so many seasons
  prestige: 3, // what the head of state pays to begin or to end a war
  calm: 4 // stability that the head of state of the game wants before they agree to a war
};

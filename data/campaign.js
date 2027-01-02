/*
 * Who can be played in a campaign: the great powers, in the order they are shown, and the offices
 * open to players in each. A power without an entry in `playable` is shown, but cannot be chosen.
 */
window.CONTENT.campaign = {
  powers: ['austria', 'britain', 'france', 'germany', 'italy', 'ottoman', 'russia', 'spain'],
  playable: {
    austria: ['Armaments Minister']
  }
};

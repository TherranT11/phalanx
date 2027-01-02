/*
 * World events: what happens in the world of its own accord. Each is shown to the player in a window.
 *   nation      whom it happens to. It does not happen if that nation has no land any more
 *   year, season   when, with the season from 0 (spring) to 3 (winter)
 *   about       what happens, in a sentence
 *   told        the same for the list of events, after 'The nation of ...'
 *   effects     what it changes for the nation: statistics, or its `government`
 */
window.CONTENT.worldEvents = [
  {
    id: 'mayCoup', name: 'The May Coup', nation: 'serbia', year: 1903, season: 1,
    about: 'Officers storm the palace in Belgrade and murder King Alexander and Queen Draga. Peter Karađorđević is called to the throne.',
    told: 'has a new king. Officers have murdered King Alexander and Queen Draga.',
    effects: { stability: -1, government: 'Parliamentary Monarchy' }
  }
];

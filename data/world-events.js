/*
 * World events: what happens in the world of its own accord. Each is shown to the player in a window.
 *   nation      whom it happens to. It does not happen if that nation has no land any more
 *   year, season   when, with the season from 0 (spring) to 3 (winter)
 *   about       what happens, in a sentence
 *   told        the same for the list of events, after 'The nation of ...'
 *   effects     what it changes for the nation: statistics, or its `government`
 *   responses   by nation: the `office` that answers, and its `choices`. Each has a `cost`, `effects` like those of bills,
 *               `target` with statistics of the nation of the event, `early` with what the Young Turks gain or lose before their
 *               revolution begins, `notes` for what else it changes, and `told` for the list of events.
 *               The last is free, and is what happens without an answer by the end of the season. The game takes the first that it can pay,
 *               in the order of `game`
 *   others      what other powers do: what is `told`, and statistics that it changes, by nation, in `changes`
 */
window.CONTENT.worldEvents = [
  {
    id: 'mayCoup', name: 'The May Coup', nation: 'serbia', year: 1903, season: 1,
    about: 'Officers storm the palace in Belgrade and murder King Alexander and Queen Draga. Peter Karađorđević is called to the throne.',
    told: 'has a new king. Officers have murdered King Alexander and Queen Draga.',
    effects: { stability: -1, government: 'Parliamentary Monarchy' },
    responses: {
      austria: {
        office: 'Foreign Minister',
        game: ['recognize', 'silence'],
        choices: [
          { id: 'recognize', name: 'Recognize King Peter', cost: { political: 1 }, effects: { moods: { southSlavs: 1 } }, notes: 'For good: +1 to Bring Serbia into our Orbit.', told: 'has recognized King Peter of Serbia.' },
          { id: 'punish', name: 'Demand the Murderers be Punished', cost: { political: 2 }, effects: { prestige: 1, moods: { southSlavs: -1 } }, target: { stability: -1 }, told: 'demands that Serbia punish the murderers of its king.' },
          { id: 'silence', name: 'Say Nothing', effects: {}, notes: 'Russia befriends Serbia. For good: −1 to Bring Serbia into our Orbit.', told: 'has said nothing about the murders in Belgrade.' }
        ]
      },
      ottoman: {
        office: 'Head of State',
        game: ['guard', 'ban'],
        choices: [
          { id: 'purge', name: 'Purge the Officer Corps', cost: { prestige: 2 }, effects: { favor: -2 }, early: -2, notes: 'One of your generals: −2 Favor. The first 2 points that the Revolution gains do not count.', told: 'has purged its officer corps.' },
          { id: 'guard', name: 'Double the Palace Guard', cost: { gold: 1 }, effects: { suspicion: -1 }, told: 'has doubled the guard of the palace.' },
          { id: 'ban', name: 'Ban the News', effects: { suspicion: 1 }, early: 1, notes: 'The Revolution begins 1 point higher in 1904.', told: 'has forbidden its newspapers to say how the King of Serbia died.' }
        ]
      }
    },
    others: [
      { nation: 'russia', told: 'has recognized King Peter of Serbia.', changes: { russia: { morale: 1 } } },
      { nation: 'britain', told: 'has recalled its ambassador from Belgrade.', changes: { serbia: { morale: -1 } } }
    ]
  }
];

/*
 * Provinces change hands by siege. An army beside the capital of an enemy's province can
 * besiege it, and after enough seasons the province falls. The siege is lifted if no army of
 * its side besieges for a season, or if an enemy army is near when the season ends.
 * History hands some over too: see `owners` in data/timeline.js.
 */
(() => {
  const {
    game, provinces, nations, nationNamed, cities, far, note, gainLegacy, eventsSoFar, crownOf, diedOn, onSeasonEnd, standing, yourArmy, leaderOf, atWar, BATTLES, ZONE, lately, tell
  } = window.GAME;
  const { siege: RULES } = BATTLES;

  /** How many seasons of siege a province takes: more for more townspeople. */
  const siegeLength = (v) => RULES.seasons[RULES.sizes.filter((n) => v.population >= n).length];
  /** { by, done }: who besieges a province, and for how many seasons so far. Null if nobody. */
  const siegeOf = (v) => game.life?.sieges[v.name] || null;
  const mayBesiege = (army, v) => atWar(army.nation, v.nation) && far(army, v.capital) < ZONE;
  /** The province an army could besiege from where it is, or null. */
  const siegeFor = (army) => provinces.filter((v) => mayBesiege(army, v)).sort((a, b) => far(army, a.capital) - far(army, b.capital))[0] || null;

  /** Where a nation is governed from: its capital, or its largest city left, or null if it has none. */
  function seatOf(nation) {
    if (nation.capital.province.nation === nation) return nation.capital;
    return cities.filter((c) => c.province.nation === nation).sort((a, b) => b.population - a.population)[0] || null;
  }

  function hand(v, nation) {
    const { owners } = game.life;
    const loser = v.nation;
    if (nation === v.home) delete owners[v.name];
    else owners[v.name] = nation.id;
    delete game.life.sieges[v.name];
    if (!provinces.some((o) => o.nation === loser)) note(loser.short + ' has lost its last province.', loser.id);
  }

  onSeasonEnd(() => {
    const { life } = game;
    const armies = standing();
    const pressed = new Set();
    for (const [army, v] of lately.sieges) {
      if (!army.men || !mayBesiege(army, v) || pressed.has(v)) continue;
      if (armies.some((a) => atWar(a.nation, army.nation) && far(a, v.capital) < ZONE)) continue;
      pressed.add(v);
      const now = siegeOf(v);
      const done = now && now.by === army.nation.id ? now.done + 1 : 1;
      const yours = army === yourArmy();
      if (done < siegeLength(v)) {
        life.sieges[v.name] = { by: army.nation.id, done };
        if (yours) note('You besiege ' + v.capital.name + ': ' + done + ' of ' + siegeLength(v) + ' seasons.');
        continue;
      }
      const from = v.nation;
      hand(v, army.nation);
      const words = v.capital.name + ' falls' + (!yours && leaderOf(army) ? ' to ' + leaderOf(army).name : '') + ' after ' + (siegeLength(v) === 1 ? 'a season' : siegeLength(v) + ' seasons') + ' of siege. ' + v.name + ' passes from ' + from.short + ' to ' + army.nation.short + '.';
      if (yours) {
        const legacy = gainLegacy(RULES.legacy);
        note(words + legacy);
        tell(v.name + ' is taken', words + legacy);
      } else note(words, army.nation.id);
    }
    for (const v of provinces) {
      const s = siegeOf(v);
      if (!s || pressed.has(v)) continue;
      delete life.sieges[v.name];
      note('The siege of ' + v.capital.name + ' is lifted.', v.nation.id);
    }
    // What history hands over, if it is still there to be given
    for (const e of eventsSoFar().filter((o) => o.turn === game.turn && o.owners)) {
      for (const [name, from, to] of e.owners) {
        const v = provinces.find((o) => o.name === name);
        if (v.nation === nationNamed(from)) hand(v, nationNamed(to));
      }
    }
  });

  Object.assign(window.GAME, { siegeLength, siegeOf, siegeFor, mayBesiege, seatOf, provincesOf: (n) => provinces.filter((v) => v.nation === n), ruledNations: (p) => nations.filter((n) => crownOf(n) === p && diedOn(p) === null) });
})();

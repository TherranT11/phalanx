/*
 * Provinces change hands by siege. An army beside the capital of an enemy's province can
 * besiege it, and after enough seasons the province falls. The siege is lifted if no army of
 * its side besieges for a season, or if an enemy army is near when the season ends.
 * Treaties hand some over too: see rulers.js.
 */
(() => {
  const {
    game, provinces, far, note, gainLegacy, onSeasonEnd, standing, yourArmy, leaderOf, atWar, scored, BATTLES, ZONE, lately, tell, mayTake
  } = window.GAME;
  const { siege: RULES } = BATTLES;

  /** How many seasons longer a province holds out because of what generals have built there. */
  const fortsOf = (v) => game.life?.forts[v.name] || 0;
  const mayFortify = (v) => fortsOf(v) < RULES.forts && !siegeOf(v);
  const fortify = (v) => { game.life.forts[v.name] = fortsOf(v) + 1; };
  /** How many seasons of siege a province takes: more for more townspeople, and for stronger walls. */
  const siegeLength = (v) => RULES.seasons[RULES.sizes.filter((n) => v.population >= n).length] + fortsOf(v);
  /** { by, done }: who besieges a province, and for how many seasons so far. Null if nobody. */
  const siegeOf = (v) => game.life?.sieges[v.name] || null;
  const isBefore = (army, v) => atWar(army.nation, v.nation) && far(army, v.capital) < ZONE;
  const mayBesiege = (army, v) => isBefore(army, v) && mayTake(army.nation, v);
  /** The province an army could besiege from where it is, or null. */
  const siegeFor = (army) => provinces.filter((v) => mayBesiege(army, v)).sort((a, b) => far(army, a.capital) - far(army, b.capital))[0] || null;

  /** Whether an army stands before a capital that its nation could not keep. */
  const isTooFar = (army) => provinces.some((v) => isBefore(army, v) && !mayTake(army.nation, v));

  /** Give a province to a nation. */
  function hand(v, nation) {
    const owners = { ...game.life.owners }; // a new one each time, by which world.js knows
    const loser = v.nation;
    if (nation === v.home) delete owners[v.name];
    else owners[v.name] = nation.id;
    game.life.owners = owners;
    delete game.life.sieges[v.name];
    if (loser !== nation && !provinces.some((o) => o.nation === loser)) note(loser.short + ' has lost its last province.', loser.id);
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
      const length = siegeLength(v);
      if (done < length) {
        life.sieges[v.name] = { by: army.nation.id, done };
        if (yours) note('You besiege ' + v.capital.name + ': ' + done + ' of ' + length + ' seasons.');
        continue;
      }
      const from = v.nation;
      hand(v, army.nation);
      delete life.forts[v.name]; // its walls are breached
      scored(army.nation, from, v);
      const words = v.capital.name + ' falls' + (!yours && leaderOf(army) ? ' to ' + leaderOf(army).name : '') + ' after ' + (length === 1 ? 'a season' : length + ' seasons') + ' of siege. ' + v.name + ' passes from ' + from.short + ' to ' + army.nation.short + '.';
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
  });

  Object.assign(window.GAME, { siegeLength, siegeOf, siegeFor, mayBesiege, isTooFar, fortsOf, mayFortify, fortify, hand });
})();

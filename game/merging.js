/*
 * Joining two armies into one. The greater commander leads it; the lesser is left
 * standing beside it, free to travel or to join another.
 */
(() => {
  const {
    SUPPLY, PEOPLE, game, picked, changed, ground, charactersWith, characterWith, hasCommand, setJourney,
    pending, obeysYou, remember
  } = window.PHALANX;

  const REACH = 25; // how near two armies must stand; 40 is about 111 km

  /** Armies of the same side close enough to merge with one that takes orders. */
  const armiesToMerge = (a) => (hasCommand(a) ? game.armies.filter((o) =>
    o !== a && o.power === a.power && obeysYou(o) === obeysYou(a) && Math.hypot(o.x - a.x, o.y - a.y) <= REACH) : []);

  /** The nearest open ground a little way from an army. */
  function besides(a) {
    for (let r = 22; r < 60; r += 8) { // clear of the army's sprite
      for (let k = 0; k < 12; k++) {
        const p = { x: a.x + Math.cos(k * 0.55) * r, y: a.y + Math.sin(k * 0.55) * r };
        if (!ground.problemAt(p)) return p;
      }
    }
    return { x: a.x, y: a.y };
  }

  function mergeArmies(a, b) {
    if (game.battle || !armiesToMerge(a).includes(b)) return;
    game.marching = null;
    const [first, second] = [characterWith(a), characterWith(b)];
    const greater = first && second
      ? [first, second].sort((c, d) => PEOPLE.rankOf(c) - PEOPLE.rankOf(d) || d.command - c.command)[0]
      : first || second;
    const kept = greater.army;
    const gone = kept === a ? b : a;
    const lesser = greater === first ? second : first;

    remember(greater, 'Took the ' + gone.name + ' into the ' + kept.name + '.');
    if (lesser) remember(lesser, 'Gave up command of the ' + gone.name + '.');
    kept.legions += gone.legions;
    kept.men += gone.men;
    kept.food = Math.min(SUPPLY.capacity(kept), kept.food + gone.food);
    kept.hungry = Math.max(kept.hungry, gone.hungry);
    Object.assign(kept, { route: [], stops: [], target: null });
    for (const c of charactersWith(gone)) Object.assign(c, { army: kept, x: kept.x, y: kept.y });
    if (lesser) Object.assign(lesser, { army: null, city: null, trail: null, ...besides(kept) });

    // Whatever was bound for the army that is gone now makes for this one.
    for (const c of game.characters) if (c.joining === gone) setJourney(c, c.route, { army: kept });
    for (const c of game.characters) if (c.enlisted === gone.id) c.enlisted = kept.id;
    for (const o of game.armies) if (o.target === gone) o.target = kept;
    for (const o of pending()) if (o.army === gone.id) o.army = kept.id;
    game.armies = game.armies.filter((o) => o !== gone);
    picked.army = kept;
    changed({ notice: ['The ' + gone.name + ' has merged into the ' + kept.name + ', under ' + greater.name + '.' +
      (lesser ? ' ' + lesser.name + ' is free to move.' : '')] });
  }

  Object.assign(window.PHALANX, { armiesToMerge, mergeArmies });
})();

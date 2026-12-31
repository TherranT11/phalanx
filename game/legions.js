/*
 * Making armies, and raising new legions for them.
 */
(() => {
  const {
    COURT, SUPPLY, CAMPAIGN, game, person, pending, provinceAt, provinceNamed, ground, isBeside, join, travelTo
  } = window.PHALANX;

  /** The player's armies in a province, then any new one already being raised there. */
  const armiesIn = (v) => [
    ...game.armies.filter((a) => a.power === v.power && provinceAt(a) === v),
    ...pending().filter((o) => o.kind === 'raise' && o.name && o.province === v.name)
      .map((o) => ({ id: o.army, name: o.name, raising: true }))
  ];

  function makeArmy({ id, number, name, power, legions, x, y }) {
    const a = {
      id, number, name, legions, power, x, y,
      post: { x, y },
      men: legions * CAMPAIGN.menPerLegion,
      hungry: 0, // seasons in a row without enough food
      route: [],
      stops: []
    };
    a.food = SUPPLY.need(a) * SUPPLY.RULES.startSeasons;
    return a;
  }

  /** An id for a new army that no other has, such as 'east-VII'. */
  function newArmyId(power) {
    const taken = [...game.armies.map((a) => a.id), ...pending().map((o) => o.army)];
    for (let n = CAMPAIGN.armies.filter(([owner]) => owner === power.id).length + 1; ; n++) {
      const id = power.id + '-' + COURT.roman(n);
      if (!taken.includes(id)) return id;
    }
  }

  function standingRoomNear(p) {
    for (let r = 0; r < 60; r += 4) {
      for (let k = 0; k < 16; k++) {
        const q = { x: p.x + Math.cos(k * 0.4) * r, y: p.y + Math.sin(k * 0.4) * r };
        if (!ground.problemAt(q)) return q;
      }
    }
    return p;
  }

  /** Legions whose time has come take the field. Returns lines of news. */
  function musterLegions() {
    const ready = game.musters.filter((m) => m.due <= game.turn);
    game.musters = game.musters.filter((m) => m.due > game.turn);
    return ready.map((m) => {
      const line = muster(m);
      return provinceNamed(m.province).power === game.player ? line : null;
    }).filter(Boolean);
  }

  /** One new legion takes the field. Returns a line of news. */
  function muster(m) {
    const v = provinceNamed(m.province);
    const here = game.armies.filter((a) => a.power === v.power && provinceAt(a) === v);
    // If the army it was meant for has gone, it joins another, or stands alone.
    const army = m.name ? null : here.find((a) => a.id === m.army) || here[0];
    if (army) {
      army.legions += 1;
      army.men += CAMPAIGN.menPerLegion;
      return 'A new legion has joined the ' + army.name + ' in ' + v.name + '.';
    }
    const id = m.name ? m.army : newArmyId(v.power);
    const made = makeArmy({
      id, number: id.split('-')[1], name: m.name || 'Levy of ' + v.name, power: v.power, legions: 1,
      ...standingRoomNear(v.capital)
    });
    game.armies.push(made);
    const legate = m.legate && person(m.legate);
    if (['legate', 'proconsul'].includes(legate?.office) && !legate.army) {
      if (isBeside(legate, made)) join(legate, made);
      else travelTo(legate, { army: made });
    }
    return 'The ' + made.name + ' has been raised in ' + v.name + '.' +
      (legate && !legate.army ? ' ' + legate.name + ' is on the way to lead it.' : '');
  }

  Object.assign(window.PHALANX, {
    armiesIn, makeArmy, newArmyId, standingRoomNear, musterLegions
  });
})();

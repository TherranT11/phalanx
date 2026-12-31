/*
 * Peoples who ask to settle inside an empire, and what comes of it when they do.
 *
 *   game.petitions   [{ tribe, province }], waiting for a governor of the player's
 */
(() => {
  const {
    CAMPAIGN, DIPLOMACY, PEOPLE, TRIBES, game, changed, isOwn, stewardOf, provinceNamed, EMPIRES, relation, levelOf, levelName,
    setLevel, rulerOfTribe, settledIn, hostOf, payFor, record, obeysYou, remember
  } = window.PHALANX;

  const { RULES, CONCILIATORY, ALLIED } = DIPLOMACY;

  /** Peoples whose time has come ask to settle. The computer's governors answer at once. Returns news. */
  function hearPetitions() {
    const news = [];
    if (!CAMPAIGN.settling) return news;
    for (const tribe of TRIBES.filter((t) => rulerOfTribe(t) && !t.breakaway)) {
      for (const power of EMPIRES) {
        const r = relation(tribe, power);
        if (r.level !== CONCILIATORY || settledIn(tribe) || r.ask > game.turn) continue;
        const near = tribe.relations[power.id].near.map(provinceNamed).filter(stewardOf);
        r.ask = game.turn + DIPLOMACY.turnsToAsk(); // if this comes to nothing
        if (!near.length) continue;
        const petition = { tribe: tribe.id, province: DIPLOMACY.pick(near).name };
        if (isOwn(parties(petition).steward)) game.petitions.push(petition);
        else if (Math.random() < RULES.welcome) {
          if (power === game.player) news.push(...welcomeIn(petition));
          else settle(petition);
        }
      }
    }
    return news;
  }

  const parties = ({ tribe, province }) => {
    const people = TRIBES.find((t) => t.id === tribe);
    const v = provinceNamed(province);
    return { people, v, ruler: rulerOfTribe(people), steward: stewardOf(v) };
  };

  /** The next petition the player must answer, or null. */
  function nextPetition() {
    game.petitions = game.petitions.filter((p) => {
      const { ruler, steward, people } = parties(p);
      return ruler && steward && isOwn(steward) && levelOf(people, game.player) === CONCILIATORY;
    });
    return game.petitions[0] || null;
  }

  /** A people settles in a province and becomes an ally. Returns the characters who come of it. */
  function settle(petition) {
    const { people, v } = parties(petition);
    const { power, capital } = v;
    setLevel(people, power, ALLIED);
    Object.assign(relation(people, power), { home: v.name, due: game.turn + RULES.payEvery });
    game.sides[power.id].settlers.push(...RULES.cards);
    const young = DIPLOMACY.settlers({ people: people.kin, families: power.families, taken: game.characters.map((c) => c.name) })
      .map((person, i) => ({
        ...person,
        id: ['settler', people.id, game.turn, i].join('-'),
        years: RULES.settlerAge - game.turn / 4, // age when the campaign opened
        heritage: 'Half ' + power.kind + ', half ' + people.name.replace(/s$/, ''),
        home: capital.name, relationships: [], power, x: capital.x, y: capital.y, city: capital,
        bound: null, army: null, joining: null, route: [], stops: [], title: '', province: null, orders: [], cards: null
      }));
    for (const c of young) PEOPLE.appoint(c, null);
    game.characters.push(...young);
    return young;
  }

  function answerPetition(petition, welcome) {
    const { people, v } = parties(petition);
    remember(stewardOf(v), (welcome ? 'Let the ' + people.name + ' settle in ' : 'Turned the ' + people.name + ' away from ') + v.name + '.');
    game.petitions = game.petitions.filter((p) => p !== petition);
    if (!welcome) {
      record('The ' + people.name + ' were turned away from ' + v.name + '.');
      changed({ notice: ['The ' + people.name + ' are turned away from ' + v.name + '. They may ask again.'] });
      return;
    }
    changed({ notice: welcomeIn(petition) });
  }

  /** Settle a people and return what the player is told of it. */
  function welcomeIn(petition) {
    const { people, v } = parties(petition);
    const young = settle(petition);
    const line = 'The ' + people.name + ' settle in ' + v.name + '. Relations are now ' + levelName(people, v.power) + '.';
    record(line, 'good');
    return [
      line,
      RULES.cards.length + ' new battle cards, worth 5 to 7, are shuffled among those your commanders draw.',
      'Each year they will be paid ' + payFor(people) + ' Wealth from the treasury.',
      ...(hostOf(people) ? ['Their host now fights for you.' + (obeysYou(hostOf(people)) ? ' Select it on the map to command it.' : '')] : []),
      'New in ' + v.capital.name + ': ' + young.map((c) => c.name).join(', ') + '.'
    ];
  }

  Object.assign(window.PHALANX, {
    hearPetitions, nextPetition, answerPetition, petitioners: parties, welcomeIn
  });
})();

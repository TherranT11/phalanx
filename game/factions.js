/*
 * Factions: who leads them, how much Support they have, and which is yours. What they do is
 * in marches.js, and the factions themselves are in data/factions.js.
 *
 * game.life.faction is the one you are in: { id, leads, tried }, with the turn you last tried to
 * take it over, or null. game.life.ownFaction is the one you founded: { name, cause }.
 */
(() => {
  const { CONTENT, game, nations, personByKey, diedOn, careerOf, statsOf, addCareer } = window.GAME;
  const RULES = CONTENT.factions;
  const OWN = 'own';

  const all = nations.flatMap((nation) => (RULES.factions[nation.id] || []).map((f) => {
    const person = (name) => {
      const p = personByKey(nation.id + '/' + name);
      if (!p) throw new Error('No such person: ' + name);
      return p;
    };
    const leads = f.leads.split(';').map((s) => s.trim().match(/^(?:(\d+) )?(.+)$/)).filter(Boolean).map(([, turn, name]) => [Number(turn || 0), person(name)]);
    return { ...f, nation, leads, members: f.members.map(person) };
  }));

  const mine = () => game.life?.faction || null;
  const owned = () => {
    const own = game.life?.ownFaction;
    return own ? { id: OWN, name: own.name, cause: own.cause, nation: game.nation, from: 0, leads: [], members: [], support: RULES.found.support, about: 'You founded it.' } : null;
  };
  const exists = (f) => mine()?.id === f.id || (f.from <= game.turn && game.turn < (f.until ?? Infinity));
  /** The factions a nation has now. */
  const factionsOf = (nation) => [...(nation === game.nation && owned() ? [owned()] : []), ...all.filter((f) => f.nation === nation && exists(f))];
  const factionNamed = (id) => (id === OWN ? owned() : all.find((f) => f.id === id) || null);
  const yourFaction = () => (mine() ? factionNamed(mine().id) : null);
  const causeOf = (f) => RULES.causes[f.cause];
  const withThe = (f) => (/^(The|Friends) /i.test(f.name) ? f.name : 'the ' + f.name);

  const able = (p) => p !== game.you && diedOn(p) === null && !/^Prisoner/.test(careerOf(p));
  /** Who leads a faction, or null if nobody known does. You never do without having earned it. */
  function leaderOfFaction(f) {
    if (mine()?.id === f.id && mine().leads) return game.you;
    const byHistory = f.leads.filter(([turn, p]) => turn <= game.turn && able(p)).at(-1);
    return byHistory ? byHistory[1] : f.members.filter(able).sort((a, b) => statsOf(b).influence - statsOf(a).influence)[0] || null;
  }

  const supportOf = (f) => game.life?.support[f.id] ?? f.support;
  /** Add to its Support, or take from it. Returns words for it. */
  function addSupport(f, n) {
    const was = supportOf(f);
    game.life.support[f.id] = Math.max(0, Math.min(RULES.most, was + n));
    const change = supportOf(f) - was;
    return change ? ' ' + (change > 0 ? '+' : '−') + Math.abs(change) + ' Support.' : '';
  }

  /** What your faction adds when you petition the ruler, for a law or for anything else. */
  function backing(law) {
    const f = yourFaction();
    return f ? Math.floor(supportOf(f) / RULES.perHelp) + (law && causeOf(f).laws.includes(law) ? RULES.cause : 0) : 0;
  }
  /** The votes your faction adds in the Revolution to an option, which it will not do for one it is against. */
  function factionVotes(lean) {
    const f = yourFaction();
    return f && lean * causeOf(f).lean >= 0 ? supportOf(f) * (mine().leads ? RULES.votes.leader : RULES.votes.member) : 0;
  }

  // Whoever leads one in 1789 begins with it. Everybody else can choose
  const begin = (p) => {
    const f = all.find((o) => o.from === 0 && o.leads[0]?.[1] === p);
    return { faction: f ? { id: f.id, leads: true, tried: null } : null };
  };
  addCareer('notables', { begin });
  addCareer('ministers', { begin });

  Object.assign(window.GAME, { FACTIONS: RULES, allFactions: all, factionsOf, factionNamed, yourFaction, causeOf, withThe, leaderOfFaction, supportOf, addSupport, backing, factionVotes });
})();

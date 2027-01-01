/*
 * The French Revolution: every season France may have something to decide. Whoever plays
 * somebody French is asked, in a window, if they have a say in it, and sees what came of it.
 * For everybody else it is news. Events are in data/revolution.js, and what is decided
 * becomes history: see history.js.
 *
 * game.life.revolution is { past }, all that has been decided:
 *   [event, option, turn, which of its outcomes, who wore the crown before]
 */
(() => {
  const {
    CONTENT, game, nationNamed, provinces, provincesOf, personByKey, keyOf, yearsOf, diedOn, crownOf, statsOf, learnCommand, chance, note, tell, gainLegacy, pay, outcomeOf, questionNamed,
    onSeason, onLeaving, onLife, raiseUnrest, easeUnrest, fillTreasury, addReserve, warBetween, atWar, coalitions, coalitionOf, breakOut, quits, comesIn, settleWith, isYours,
    addAnswer, armies, armyById, yourArmy, leaderOf, appoint, appointGenerals, nearestCity, many, recount, sway, OFFICERS, titleAt, aGeneral, plain, yourFaction, withThe, factionVotes
  } = window.GAME;
  const RULES = CONTENT.revolution;
  const france = nationNamed('france');
  const NAPOLEON = personByKey('france/' + RULES.napoleon);
  const turnOf = (date) => { const [season, year] = [date.split(' ')[1], date.split(' ')[0]]; return (year - 1789) * 4 + ['Spring', 'Summer', 'Autumn', 'Winter'].indexOf(season); };
  const times = new Map(RULES.events.map((e) => [e, [turnOf(e.when), turnOf(e.until)]]));
  const LAST = turnOf(RULES.last);
  const person = (name) => personByKey('france/' + name);
  const past = () => game.life?.revolution?.past || [];
  const isFrench = () => game.nation === france && !game.life.dead;
  const clamp = (n, most) => Math.max(-most, Math.min(most, n));

  // --- How things stand ------------------------------------------------------

  /** Everything the conditions in data/revolution.js may ask. */
  function standing() {
    let [mood, glory, regime, triumph] = [0, 0, 'kingdom', false];
    for (const done of past()) {
      const o = outcomeOf(done);
      mood = clamp(mood + (o.mood || 0), RULES.most);
      glory = Math.max(0, glory + (o.glory || 0));
      if (o.regime) regime = o.regime;
      triumph = triumph || Boolean(o.triumph);
    }
    const did = (event, option) => past().some(([id, chosen]) => id === event && (!option || chosen === option));
    return {
      regime, mood, glory, triumph, did,
      command: statsOf(NAPOLEON).command,
      wins: game.life?.victories[keyOf(NAPOLEON)] || 0,
      king: crownOf(france)?.name || '',
      assembly: !(did('oath', 'close') && did('bastille', 'fire')) || regime !== 'kingdom',
      war: (id) => atWar(france, nationNamed(id)),
      lives: (name) => diedOn(person(name)) === null && !(person(name) === game.you && game.life.dead)
    };
  }
  const MOODS = [[-4, 'Royalist to the core'], [-2, 'Leaning to the King'], [1, 'Undecided'], [3, 'Leaning to the radicals'], [5, 'Radical to the core']];
  const moodInWords = (mood) => MOODS.find(([most]) => mood <= most)[1];

  const worth = (n, is) => (typeof n === 'function' ? n(is) : n);
  const isAsked = (e) => e.asks && person(e.asks) === game.you;
  /** The options there are, or those put to the vote. Without votes, only whoever is asked can choose one. */
  const open = (e, is, voted) => e.options.filter((o) => (!o.needs || o.needs(is)) && (isAsked(e) && !voted ? o.his : o.votes !== undefined || e.by === 'you'));
  const concerns = (e) => e.by !== 'you' || (isFrench() && e.paths.includes(game.you.standing?.path) && (!e.standing || window.GAME.standingOf(game.you) === e.standing) && yearsOf(game.you) >= RULES.votes.age);
  function nextEvent() {
    if (!provincesOf(france).length) return null;
    const is = standing();
    return RULES.events.find((e) => times.get(e)[0] <= game.turn && game.turn <= times.get(e)[1] && !is.did(e.id) && concerns(e) && (!e.needs || e.needs(is))) || null;
  }

  // --- Your say --------------------------------------------------------------

  /** How you can take part: { how: 'decide' | 'try' | 'vote' | 'buy' | 'you', votes, words }, or null if nobody asks you. */
  function sayIn(e) {
    if (!isFrench() || e.by === 'fate' || yearsOf(game.you) < RULES.votes.age) return null;
    const { perPoint, wealth, bought } = RULES.votes;
    if (e.by === 'you') return { how: 'you', votes: 0, words: 'This one is yours alone to decide.' };
    if (isAsked(e)) return { how: 'try', votes: 0, words: 'They are all looking at you.' };
    if (e.by === 'crown' && crownOf(france) === game.you) return { how: 'decide', votes: 0, words: 'You wear the crown, and you decide.' };
    const { influence, command } = statsOf(game.you);
    const verb = e.by === 'crown' ? 'You can press the King' : e.by === 'streets' ? 'You can take a side' : 'You can take part in the vote';
    const path = game.you.standing?.path;
    if (path === 'military') return { how: 'vote', votes: command * perPoint, words: verb + '. Your men stand behind you: Command ' + command + ' is worth ' + command * perPoint + ' votes.' };
    if (path === 'economics') return game.life.wealth < wealth ? null : { how: 'buy', votes: bought, words: verb + '. ' + wealth + ' Wealth in the right pockets is worth ' + bought + ' votes.' };
    return { how: 'vote', votes: influence * perPoint, words: verb + '. Influence ' + influence + ' is worth ' + influence * perPoint + ' votes.' };
  }

  /** What your faction adds to a vote, in words. */
  function backers() {
    const name = withThe(yourFaction());
    return name[0].toUpperCase() + name.slice(1) + ' add ' + factionVotes(0) + ' more, unless you ask for what they are against.';
  }

  // --- Deciding --------------------------------------------------------------

  const ABSTAIN = 'abstain';
  const pickBy = (rand, list, is) => {
    const odds = list.map((o) => Math.max(0, worth(o.odds, is)));
    let n = rand() * odds.reduce((a, b) => a + b, 0);
    return Math.max(0, odds.findIndex((w) => (n -= w) < 0));
  };

  /** What becomes of France, and of you, now that something is decided. Returns what else there is to say. */
  function follow(o, e) {
    const { life } = game;
    const provinceNamed = (name) => provinces.find((v) => v.name === name);
    const ours = (names) => (names || []).map(provinceNamed).filter((v) => v.nation === france);
    ours(o.unrest).forEach((v, i) => raiseUnrest(v, e.id + i));
    ours(o.calm).forEach(easeUnrest);
    if (o.treasury) fillTreasury(france, o.treasury);
    if (o.men) addReserve(france, o.men);
    // Napoleon
    if (o.general) {
      for (let i = 0; i < o.general; i++) learnCommand(NAPOLEON);
      promote();
    }
    const given = o.army ? giveArmy(o.army) : '';
    if (o.title) life.posts[keyOf(NAPOLEON)] = ['rulers', o.title, game.turn];
    else if (o.title === '') delete life.posts[keyOf(NAPOLEON)];
    if (o.title !== undefined && NAPOLEON === game.you) life.career = o.title;
    recount();
    // The world
    for (const id of o.quit || []) {
      const c = coalitionOf(nationNamed(id));
      if (c?.head === france && !isYours(nationNamed(id))) quits(c, nationNamed(id));
    }
    if (o.war) breakOut(OFFICERS.fronts.find((f) => f.name === o.war), true);
    for (const id of o.join || []) {
      const british = coalitions.find((c) => c.id === 'british');
      if (coalitionOf(nationNamed(id)) !== british) comesIn(british, nationNamed(id));
    }
    for (const id of o.peace || []) if (warBetween(france, nationNamed(id))) settleWith(france, nationNamed(id));
    return given;
  }

  /** Whoever history means to be a general is one from now on. */
  function promote() {
    const { life } = game;
    if (NAPOLEON === game.you) {
      const top = OFFICERS.ladders[life.ladder].length - 1;
      if (life.rank < top) {
        life.career = titleAt(top);
        life.rank = top;
      }
    } else if (!aGeneral(NAPOLEON)) life.raised[keyOf(NAPOLEON)] = 'General';
  }
  const ledByHim = () => armies.find((a) => leaderOf(a) === NAPOLEON) || null;
  /** The army he would get: the one in Provence, or else the nearest to it that is not yours. */
  function armyForHim() {
    const nice = armyById('france/Army of Provence');
    const free = (a) => a.nation === france && a.men > 0 && (a !== yourArmy() || NAPOLEON === game.you);
    return free(nice) ? nice : armies.filter(free).sort((a, b) => Math.hypot(a.x - nice.x, a.y - nice.y) - Math.hypot(b.x - nice.x, b.y - nice.y))[0] || null;
  }
  /** He gets it, under a new name, and leaves the army he had to somebody else. Returns what there is to say about it. */
  function giveArmy(name) {
    const { life } = game;
    const [old, army] = [ledByHim(), armyForHim()];
    if (!army) return '';
    const was = army.name;
    life.renamed[army.id] = name;
    if (old !== army) {
      if (old && life.generals[old.id]?.[0] === keyOf(NAPOLEON)) delete life.generals[old.id];
      if (NAPOLEON === game.you) life.army = army.id;
      appoint(NAPOLEON, army);
      appointGenerals(); // somebody for the one he leaves
    }
    const [he, his] = NAPOLEON === game.you ? ['You', 'are'] : [RULES.napoleon, 'is'];
    const words = he + ' ' + his + ' given command of the ' + name + (was === name ? '' : ', until now the ' + was) + ', ' + many(army.men) + ' men at ' + nearestCity(army).name + '.' +
      (old && old !== army ? ' ' + (leaderOf(old) ? leaderOf(old).name + ' takes over the ' + old.name + '.' : 'The ' + old.name + ' waits for a new general.') : '');
    note(words, NAPOLEON === game.you ? undefined : 'france');
    return words;
  }
  /** What an option means for the army you lead, if you are him. */
  function moves(o) {
    const [old, army] = [ledByHim(), armyForHim()];
    return o.army && NAPOLEON === game.you && old && army && old !== army ? ' You would leave the ' + old.name + ' and go to ' + nearestCity(army).name + '.' : '';
  }

  /** What it does to you: words for it. */
  function touch(o, e, done) {
    const { life } = game;
    const words = [];
    const names = (o.dies || []).map(person);
    if (names.includes(game.you)) {
      const roll = 1 + Math.floor(chance(life.luck + 'list' + e.id)() * 6);
      if (e.about === keyOf(game.you).slice('france/'.length)) life.dead = o.end;
      else if (roll <= RULES.list) {
        life.dead = 'Guillotined in Paris, at the age of ' + yearsOf(game.you) + '.';
        words.push('Your name is on the list. Rolled ' + roll + ': nobody speaks for you.');
      } else {
        life.arrested = true;
        words.push('Your name is on the list. Rolled ' + roll + ': somebody loses the paper. You spend a season in prison, and have one action next season.');
      }
    }
    for (const [what, n] of Object.entries(o.you || {})) {
      const was = life[what];
      if (what === 'influence') sway(game.you, n);
      else life[what] = Math.max(0, Math.min(what === 'command' ? CONTENT.stats.most : Infinity, was + n));
      if (life[what] !== was) words.push(plain(life[what] - was) + ' ' + what[0].toUpperCase() + what.slice(1) + '.');
    }
    return words.concat(done || []).join(' ');
  }

  /**
   * Settle an event. `choice` is the option the player wants, if they have a say.
   * Returns what there is to tell about it: { title, text, rows }.
   */
  function settle(e, choice) {
    const { life } = game;
    const is = standing();
    const rand = chance(life.luck + 'revolution' + e.id);
    const say = sayIn(e);
    const offered = e.options ? open(e, is) : [];
    const wanted = say && offered.find((o) => o.id === choice);
    const rows = [];
    const words = [];
    let chosen = null;
    if (e.options) {
      const { perMood, luck } = RULES.votes;
      const counted = open(e, is, true).map((o) => ({ o, votes: Math.max(1, Math.round(worth(o.votes, is) + o.lean * is.mood * perMood + rand() * luck)) }));
      if (say?.how === 'decide' || say?.how === 'you') chosen = wanted || offered.at(-1);
      else if (say?.how === 'try' && !wanted?.tries) chosen = wanted || offered.at(-1);
      else {
        if (wanted && (say.how !== 'buy' || pay(RULES.votes.wealth))) counted.find((c) => c.o === wanted).votes += say.votes + factionVotes(wanted.lean);
        counted.sort((a, b) => b.votes - a.votes);
        chosen = counted[0].o;
        rows.push(...counted.map(({ o, votes }) => [o.label, votes + (o === wanted ? ' (yours)' : '')]));
        if (wanted === chosen) words.push('Your side has its way.' + gainLegacy(RULES.legacy));
        else if (wanted) words.push('Your side loses.');
      }
      if (chosen.cost) life.wealth -= chosen.cost;
    }
    const list = (chosen || e).outcomes;
    const which = list ? pickBy(rand, list, is) : undefined;
    const king = crownOf(france);
    const done = [e.id, chosen?.id || '', game.turn, which ?? null, king ? keyOf(king) : null];
    const o = outcomeOf(done);
    life.revolution.past.push(done);
    const yours = game.nation === france ? touch(o, e, words) : '';
    const after = standing();
    if (o.regime && after.regime !== is.regime) rows.push(['France is now', RULES.regimes[after.regime].title]);
    if (o.mood && e.by !== 'you') rows.push(['The mood', moodInWords(after.mood)]);
    return { o, news: { title: e.title, text: o.text + (yours ? ' ' + yours : ''), rows } };
  }

  /** How it has ended, in the last season of the century. */
  function conclude() {
    const is = standing();
    const { title, end } = RULES.regimes[is.regime];
    game.life.revolution.ended = true;
    if (isFrench()) tell('How the Revolution Ended', end, { large: true, rows: [['France in 1800', title], ['The mood', moodInWords(is.mood)], ['Ruler', window.GAME.rulerOf(france)]] });
    else note('The Revolution has ended, and France is this: ' + title + '.', 'france');
  }

  /** Go on until somebody has to be asked, or there is nothing more this season. */
  function unfold() {
    const { life } = game;
    if (life.news.some((o) => o.ask?.kind === 'revolution')) return;
    for (let e = nextEvent(); e; e = nextEvent()) {
      const say = sayIn(e);
      if (say) {
        const is = standing();
        const affordable = (o) => !o.cost || life.wealth >= o.cost;
        life.news.push({
          title: e.title, text: e.text, large: true, turn: game.turn, ask: { kind: 'revolution', event: e.id }, say: say.words + (['vote', 'buy'].includes(say.how) && yourFaction() ? ' ' + backers() : ''),
          options: [...open(e, is).map((o) => ({ id: o.id, label: (isAsked(e) && o.his[0]) || o.label, about: (isAsked(e) && o.his[1]) || o.about + moves(o), off: !affordable(o) })), ...(say.how === 'vote' || say.how === 'buy' ? [{ id: ABSTAIN, label: 'Stay out of it', about: '' }] : [])]
        });
        return;
      }
      tellOf(e, null);
      if (life.dead) return;
    }
    if (game.turn === LAST && !life.revolution.ended) conclude();
  }
  /** Settle it, and tell whoever plays somebody French, before the wars that may come of it. */
  function tellOf(e, choice) {
    const { news } = game.life;
    const before = news.length;
    const unasked = !e.options || !sayIn(e);
    const { o, news: result } = settle(e, choice);
    const more = follow(o, e);
    if (game.nation === france) news.splice(before, 0, { ...result, text: (unasked && choice === null ? e.text + ' ' : '') + result.text + (more ? ' ' + more : ''), large: true });
  }

  addAnswer('revolution', (q, choice) => {
    tellOf(questionNamed[q.event], choice || ABSTAIN);
    unfold();
  });
  onSeason(unfold);
  // Nothing is left open when a season ends
  onLeaving(() => {
    for (let i; (i = game.life.news.findIndex((o) => o.ask?.kind === 'revolution')) >= 0;) {
      const [asked] = game.life.news.splice(i, 1);
      tellOf(questionNamed[asked.ask.event], ABSTAIN);
      unfold();
    }
  });

  // In a campaign from before he left his old army for the new one, he does so now, if that was lately
  onLife(() => {
    const given = NAPOLEON === game.you && !game.life?.dead && past().find((done) => outcomeOf(done).army && game.turn - done[2] <= 4);
    const { army } = given ? outcomeOf(given) : {};
    if (army && !Object.values(game.life.renamed).includes(army)) giveArmy(army);
  });

  // A campaign from before this was decided by anybody has had the history it had
  onLife(() => {
    const { life } = game;
    if (!life || life.revolution) return;
    life.revolution = { past: [] };
    for (const e of RULES.events) {
      if (times.get(e)[0] > game.turn || e.by === 'you') continue;
      if (e.needs && !e.needs(standing())) continue;
      const king = crownOf(france);
      // Whoever plays the King kept the crown then, and still has it
      const way = king === game.you ? { tuileries: 'holds', varennes: 'stay' }[e.id] : null;
      const option = e.options?.find((o) => (way ? o.id === way : o.past));
      const list = (option || e).outcomes;
      life.revolution.past.push([e.id, option?.id || '', times.get(e)[0], list ? 0 : null, king ? keyOf(king) : null]);
    }
  });

  // Every name in the events is somebody's, and every province and war is there
  for (const e of RULES.events) {
    for (const o of [e, ...(e.options || []), ...(e.options || []).flatMap((p) => p.outcomes || []), ...(e.outcomes || [])]) {
      for (const name of [...(o.dies || []), ...Object.keys(o.becomes || {}).filter((n) => n !== 'KING'), ...(o.crown ? [o.crown] : [])]) if (!person(name)) throw new Error('No such person: ' + name);
      for (const name of [...(o.unrest || []), ...(o.calm || [])]) if (!provinces.some((v) => v.name === name)) throw new Error('No such province: ' + name);
      if (o.war && !OFFICERS.fronts.some((f) => f.name === o.war)) throw new Error('No such war: ' + o.war);
    }
  }

  Object.assign(window.GAME, { REVOLUTION: RULES, revolution: standing, moodInWords, decisionsSoFar: past });
})();

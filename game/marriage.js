/*
 * Marriage. A grown man with no wife can ask for the hand of a woman of his own side.
 * It takes an action, and her family answers as the next turn begins:
 *   { kind: 'marry', cost, to }     cost is the dowry, from his own Wealth, or 0
 * It is handed back if they refuse. The computer's single men of 18 to 40 look for a wife of
 * their own accord, on the same odds, and their wives live where they do.
 */
(() => {
  const { COURT, PEOPLE, DATA, game, person, canAct, isOwn, yourself, travelTo, remember } = window.PHALANX;
  const RULES = COURT.RULES.marriage;

  /** Living relatives of one kind: 'Spouse', 'Parent', 'Sibling' or 'Child'. */
  const kinOf = (c, relation) => c.relationships.filter(([, r]) => r === relation).map(([id]) => person(id)).filter(Boolean);
  const isMarried = (c) => kinOf(c, 'Spouse').length > 0;

  /** Parents and siblings, through either parent as well. */
  function familyOf(c) {
    const parents = kinOf(c, 'Parent');
    const all = new Set([...parents, ...kinOf(c, 'Sibling'), ...parents.flatMap((p) => kinOf(p, 'Child'))]);
    all.delete(c);
    return [...all];
  }

  const areKin = (a, b) => familyOf(a).includes(b) || kinOf(a, 'Child').includes(b) || familyOf(b).includes(a);

  /** The mean Influence of a woman, her parents and her siblings. */
  function standingOf(c) {
    const all = [c, ...familyOf(c)];
    return all.reduce((n, o) => n + o.influence, 0) / all.length;
  }

  const maySeek = (c) => canAct(c) && c.sex === 'm' && Boolean(c.power.playable) && !isMarried(c);

  /** Every woman he could ask for, of the most influential families first. */
  const brides = (c) => game.characters.filter((o) => o.power === c.power && o.sex === 'f' && !isMarried(o) && !areKin(c, o) &&
    PEOPLE.ageOf(o, game.turn).years >= RULES.brideAge).sort((a, b) => standingOf(b) - standingOf(a));

  /** What is added to the die. */
  const bonusFor = (c, bride, dowry) => (dowry ? 1 : 0) + (c.influence > standingOf(bride) ? 1 : 0);
  /** The lowest roll of the die that wins her hand. */
  const rollNeeded = (c, bride, dowry) => RULES.accept - bonusFor(c, bride, dowry);

  /** Why he cannot ask for her, or null. */
  function proposalProblem(c, { to, cost }) {
    if (c.orders.some((o) => o.kind === 'marry')) return c.name + ' is waiting for an answer already.';
    if (!brides(c).some((o) => o.id === to)) return 'She is not free to marry him.';
    return cost > c.wealth ? c.name + ' does not have enough Wealth for a dowry.' : null;
  }

  function wed(a, b) {
    for (const [c, other] of [[a, b], [b, a]]) {
      // New lists, as the ones they began with belong to the era's data
      c.relationships = [[other.id, 'Spouse'], ...c.relationships.map(([id, r]) => [id, r === 'Spouse' ? 'Late spouse' : r])];
    }
  }

  /** Her family answers. Returns a line of news. */
  function carryOutProposal(c, { to, cost }) {
    const bride = person(to);
    if (!bride || !canAct(c) || isMarried(c) || !brides(c).includes(bride)) {
      c.wealth += cost;
      return c.name + '’s proposal came to nothing: ' + (bride ? bride.name + ' is no longer free to marry.' : 'she has died.');
    }
    const roll = 1 + Math.floor(Math.random() * RULES.dice);
    const bonus = bonusFor(c, bride, cost > 0);
    const score = 'They rolled ' + roll + (bonus ? ' + ' + bonus + ' = ' + (roll + bonus) : '') + ', and ' + RULES.accept + ' was needed.';
    if (roll + bonus < RULES.accept) {
      c.wealth += cost;
      remember(c, 'Asked to marry ' + bride.name + ', and was refused.');
      return bride.name + '’s family refuses ' + c.name + '. ' + score + (cost ? ' The dowry is returned.' : '');
    }
    const [head = bride] = [...kinOf(bride, 'Parent'), ...familyOf(bride)];
    head.wealth += cost;
    wed(c, bride);
    remember(c, 'Married ' + bride.name + '.');
    remember(bride, 'Married ' + c.name + '.');
    return c.name + ' and ' + bride.name + ' are married! ' + score + (cost ? ' ' + head.name + ' keeps the dowry of ' + cost + ' Wealth.' : '');
  }

  /** Whether an army is where someone belongs: he serves in it, leads it, or rules. */
  const hasPlaceInArmy = (c) => Boolean(c.enlisted) || PEOPLE.leads(c) || c.office === 'emperor';

  /**
   * The computer's people live at home: a man whose service or command is over leaves the army
   * and goes back to his own city, and a wife lives wherever her husband does.
   */
  function keepHouse() {
    for (const c of game.characters) {
      if (isOwn(c) || c.power.tribal || c.office === 'rebel') continue;
      if (c.army && !hasPlaceInArmy(c)) {
        remember(c, 'Left the ' + c.army.name + '.');
        c.army = null;
      }
      const home = !c.army && !c.city && !c.stops.length && !c.joining && DATA.cities.find((o) => o.name === c.home);
      if (home) travelTo(c, { city: home });
    }
    for (const c of game.characters) {
      if (c.sex !== 'f' || c.army || c.stops.length || isOwn(c) || c.power.tribal) continue;
      const [husband] = kinOf(c, 'Spouse');
      if (husband?.city && husband.city !== c.city) travelTo(c, { city: husband.city });
    }
  }

  /**
   * As a turn ends: the computer's single men ask for a wife, one young enough for children.
   * The player's daughters may be asked for, but not the player. Returns news of the player's family.
   */
  function courtship() {
    const news = [];
    const suitors = game.characters.filter((c) => c.sex === 'm' && !c.power.tribal && c.office !== 'rebel' && !isOwn(c) && canAct(c) &&
      PEOPLE.ageOf(c, game.turn).years <= RULES.oldestSuitor && !isMarried(c));
    for (const c of suitors) {
      if (Math.random() >= RULES.seeks) continue;
      const choices = brides(c).filter((o) => o !== yourself() && PEOPLE.ageOf(o, game.turn).years <= COURT.RULES.births.oldestMother);
      if (!choices.length) continue;
      const bride = choices[Math.floor(Math.random() * choices.length)];
      const family = isOwn(bride); // before she has a husband
      const cost = c.wealth >= RULES.dowry ? RULES.dowry : 0;
      c.wealth -= cost;
      const line = carryOutProposal(c, { to: bride.id, cost });
      if (family) news.push(line);
    }
    keepHouse();
    return news;
  }

  Object.assign(window.PHALANX, {
    courtship, kinOf, isMarried, familyOf, standingOf, maySeek, brides, bonusFor, rollNeeded, proposalProblem, carryOutProposal
  });
})();

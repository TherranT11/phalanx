/*
 * Marriage. A grown man with no wife can ask for the hand of a woman of his own side.
 * It takes an action, and her family answers as the next turn begins:
 *   { kind: 'marry', cost, to }     cost is the dowry, from his own Wealth, or 0
 * It is handed back if they refuse. The computer's characters do not seek to marry.
 */
(() => {
  const { COURT, PEOPLE, game, person, canAct } = window.PHALANX;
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
    if (!bride || !maySeek(c) || !brides(c).includes(bride)) {
      c.wealth += cost;
      return c.name + '’s proposal came to nothing: ' + (bride ? bride.name + ' is no longer free to marry.' : 'she has died.');
    }
    const roll = 1 + Math.floor(Math.random() * RULES.dice);
    const bonus = bonusFor(c, bride, cost > 0);
    const score = 'They rolled ' + roll + (bonus ? ' + ' + bonus + ' = ' + (roll + bonus) : '') + ', and ' + RULES.accept + ' was needed.';
    if (roll + bonus < RULES.accept) {
      c.wealth += cost;
      return bride.name + '’s family refuses ' + c.name + '. ' + score + (cost ? ' The dowry is returned.' : '');
    }
    const [head = bride] = [...kinOf(bride, 'Parent'), ...familyOf(bride)];
    head.wealth += cost;
    wed(c, bride);
    return c.name + ' and ' + bride.name + ' are married! ' + score + (cost ? ' ' + head.name + ' keeps the dowry of ' + cost + ' Wealth.' : '');
  }

  Object.assign(window.PHALANX, {
    kinOf, isMarried, familyOf, standingOf, maySeek, brides, bonusFor, rollNeeded, proposalProblem, carryOutProposal
  });
})();

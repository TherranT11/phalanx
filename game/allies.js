/*
 * Allied peoples: whom their hosts fight, calling them to war, and each season's
 * reckoning, when they are paid and bribes wear off.
 */
(() => {
  const {
    DIPLOMACY, TRIBES, game, provinceNamed, provinceAt, rebelsIn, EMPIRES, tribeNamed, relation,
    levelOf, levelName, shift, rulerOfTribe, hostOf, payFor, isAtWar, record
  } = window.PHALANX;

  const { RULES, ALLIED } = DIPLOMACY;

  /** A host at war with an empire, in one of its provinces. */
  const invaderIn = (v) => game.armies.find((o) =>
    o.power.tribal && isAtWar(o.power, v.power) && provinceAt(o) === v) || null;

  /** Whom allies could be called to fight: hosts at war with the empire, and its rebels. */
  const enemiesOf = (power) => game.armies.filter((a) =>
    (a.power.tribal && isAtWar(a.power, power)) || a.rising?.power === power);
  const alliesOf = (power) => TRIBES.filter((t) => levelOf(t, power) === ALLIED && hostOf(t));

  function carryOutCall(c, { tribe, foe }) {
    const people = tribeNamed(tribe);
    const enemy = game.armies.find((a) => a.id === foe);
    if (levelOf(people, c.power) !== ALLIED || !enemy) return 'The call to the ' + people.name + ' came to nothing.';
    relation(people, c.power).call = foe;
    const line = 'The ' + people.name + ' march against ' + enemy.name + '.';
    if (c.power === game.player) record(line, 'good');
    return line;
  }

  /** The army an allied host should fight: one it was called against, then any near its land. */
  function alliedFoe(host) {
    for (const power of EMPIRES.filter((p) => levelOf(host.power, p) === ALLIED)) {
      const called = game.armies.find((a) => a.id === relation(host.power, power).call);
      if (called) return called;
      for (const v of host.power.relations[power.id].near.map(provinceNamed)) {
        const foe = invaderIn(v) || rebelsIn(v);
        if (foe) return foe;
      }
    }
    return null;
  }

  /** As a season ends: bribes wear off, and allies are paid or take offence. Returns news. */
  function keepAgreements() {
    const news = [];
    for (const tribe of TRIBES) {
      for (const power of EMPIRES) {
        const r = relation(tribe, power);
        const tell = (tone, ...lines) => {
          if (power !== game.player) return;
          news.push(...lines);
          for (const line of lines) record(line, tone);
        };
        if (r.call && !game.armies.some((a) => a.id === r.call)) r.call = null; // the work is done
        if (r.bribe && r.bribe.until <= game.turn) {
          const { falls } = r.bribe;
          r.bribe = null;
          if (falls && rulerOfTribe(tribe)) {
            const lines = shift(tribe, power, r.level - 1);
            tell('bad', 'The bribe paid to the ' + tribe.name + ' is spent. Relations fall to ' + levelName(tribe, power) + '.', ...lines);
          }
        }
        if (!r.home || r.due > game.turn) continue;
        r.due = game.turn + RULES.payEvery;
        const owed = payFor(tribe);
        if (!owed) continue; // no host is left to pay
        if (game.treasury[power.id] >= owed) {
          game.treasury[power.id] -= owed;
          const before = r.level;
          if (before < ALLIED) shift(tribe, power, before + 1);
          tell('good', 'The ' + tribe.name + ' are paid their ' + owed + ' Wealth for the year.' +
            (r.level > before ? ' Relations rise to ' + levelName(tribe, power) + '.' : ''));
        } else {
          const lines = shift(tribe, power, r.level - 1);
          tell('bad', 'The treasury cannot pay the ' + tribe.name + ' their ' + owed + ' Wealth. Relations fall to ' +
            levelName(tribe, power) + '.', ...lines);
        }
      }
    }
    return news;
  }

  Object.assign(window.PHALANX, {
    invaderIn, enemiesOf, alliesOf, carryOutCall, alliedFoe, keepAgreements
  });
})();

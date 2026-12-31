/*
 * Allied peoples: whom the hosts of the computer's allies fight (the player commands
 * their own), and each season's reckoning, when they are paid and bribes wear off.
 */
(() => {
  const {
    DIPLOMACY, TRIBES, game, provinceNamed, provinceAt, rebelsIn, EMPIRES, relation,
    levelOf, levelName, shift, rulerOfTribe, payFor, isAtWar, record, isRaiding
  } = window.PHALANX;

  const { RULES, ALLIED } = DIPLOMACY;

  /** A host at war with an empire, or out raiding, in one of its provinces. */
  const invaderIn = (v) => game.armies.find((o) =>
    o.power.tribal && (isAtWar(o.power, v.power) || isRaiding(o)) && provinceAt(o) === v) || null;

  /** The army an allied host should fight: any in the provinces near its land. */
  function alliedFoe(host) {
    for (const power of EMPIRES.filter((p) => levelOf(host.power, p) === ALLIED)) {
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
    invaderIn, alliedFoe, keepAgreements
  });
})();

/*
 * Old age. After 65 everyone rolls 1D6 on each birthday, and on a 6 they die. An emperor's
 * Heir follows him, another consul is chosen, and a people beyond the frontier finds a new
 * ruler. What the dead owned passes on in game/assets.js. Rebel leaders are spared: their revolts are short.
 */
(() => {
  const {
    COURT, PEOPLE, DIPLOMACY, CAMPAIGN, game, picked, hovered, isOwn, yourself, inherit, succeed, lineageOf
  } = window.PHALANX;
  const RULES = COURT.RULES.oldAge;
  const d = (sides) => 1 + Math.floor(Math.random() * sides);

  const isBirthday = (c) => Math.round(c.years * 4 + game.turn) % 4 === 0;
  const yearsOf = (c) => PEOPLE.ageOf(c, game.turn).years;

  /** Whoever next rules a people, at the head of the same army. */
  function enthroneHeir(dead) {
    const { power, army, x, y, city, sex } = dead;
    const taken = game.characters.map((c) => c.name);
    const heir = {
      id: 'heir-' + power.id + '-' + game.turn,
      name: power.breakaway ? DIPLOMACY.pick(CAMPAIGN.rebelLeaders[power.breakaway.from]) : DIPLOMACY.rulerName({ people: power.kin, sex, taken }),
      sex, years: 20 + d(20) - game.turn / 4, // age when the campaign opened
      command: d(6) + 1, influence: d(4) + 3, wealth: d(3),
      lineage: lineageOf(dead), born: true, // so that a save keeps all of this
      home: power.seat[0], relationships: [], power, army, x, y, city,
      bound: null, joining: null, route: [], stops: [], title: '', province: null, orders: [], cards: null
    };
    PEOPLE.appoint(heir, 'ruler');
    game.characters.push(heir);
    return heir;
  }

  /** Everyone past their time rolls, if it is their birthday. Returns news. */
  function dieOfAge() {
    const news = [];
    const dead = game.characters.filter((c) => c.office !== 'rebel' && yearsOf(c) > RULES.after && isBirthday(c) && d(RULES.dice) >= RULES.diesOn);
    if (!dead.length) return news;
    const you = yourself();
    const family = dead.filter(isOwn); // while there is still a `you` to be kin to
    game.characters = game.characters.filter((c) => !dead.includes(c));
    for (const held of [picked, hovered]) if (dead.includes(held.character)) held.character = null;
    for (const c of dead) {
      const { power } = c;
      const died = PEOPLE.styled(c) + ' has died of old age at ' + yearsOf(c) + '.';
      if (c.office === 'ruler') news.push(died + ' ' + enthroneHeir(c).name + ' now rules the ' + power.name + '.');
      else if (c.office === 'emperor') {
        const next = succeed(power);
        news.push(died + ' ' + (next ? next.name + ' is now ' + next.title + '.'
          : 'With no ' + CAMPAIGN.words.heir + ', the ' + power.name + ' is in a Succession Crisis.'));
      } else if (power === game.player || family.includes(c)) news.push(died);
    }
    const heritage = you && dead.includes(you) ? inherit(you) : null;
    if (heritage) news.push(heritage);
    return news;
  }

  Object.assign(window.PHALANX, { dieOfAge, enthroneHeir });
})();

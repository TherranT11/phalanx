/*
 * Growing old. Everybody is a year older every four seasons, on their own birthday. After 65
 * each birthday is a throw of 1D6, and on a 6 they die. Whoever rules is followed by their
 * family, or by whoever is chosen. Numbers are in data/marriage.js.
 */
(() => {
  const {
    CONTENT, game, nations, standings, standingOf, people, everyone, keyOf, yearsOf, diedOn, careerOf, crownOf, relationsOf, statsOf, chance, note, tell, here, onSeason, recount, appointGenerals
  } = window.GAME;
  const { after, fatal, elective } = CONTENT.aging;
  const playable = new Set(people);

  const isBirthday = (p) => yearsOf(p) > yearsOf(p, game.turn - 1);
  const roll = (p) => 1 + Math.floor(chance(game.life.luck + 'age' + keyOf(p) + game.turn)() * 6);
  const living = (p) => p && diedOn(p) === null && !(p === game.you && game.life.dead);

  /** Whoever comes after a ruler: { heir, chosen }, or null if there is nobody. */
  function heirOf(nation, crown) {
    const family = relationsOf(crown);
    const kin = ['Son', 'Daughter', 'Brother'].flatMap((what) => family.filter((r) => r.what === what).map((r) => r.person)).find(living);
    if (kin && !elective.includes(nation.id)) return { heir: kin, chosen: false };
    const able = nation.people.filter((p) => living(p) && p.sex === 'm' && p.standing.path === 'politics' && yearsOf(p) >= 25);
    const place = (p) => standings.findIndex((s) => s.id === standingOf(p)); // rulers, then ministers, then the rest
    const heir = able.sort((a, b) => place(a) - place(b) || statsOf(b).influence - statsOf(a).influence)[0];
    return heir ? { heir, chosen: true } : null;
  }

  const TITLES = [['King', 'Queen'], ['Emperor', 'Empress'], ['Prince', 'Princess'], ['Grand Duke', 'Grand Duchess'], ['Duke', 'Duchess'], ['Elector', 'Electress']];
  /** A title as its next holder has it. */
  function titleFor(title, heir) {
    const [was, is] = heir.sex === 'f' ? [0, 1] : [1, 0];
    const pair = TITLES.find((t) => new RegExp('\\b' + t[was] + '\\b').test(title));
    return pair ? title.replace(new RegExp('\\b' + pair[was] + '\\b'), pair[is]) : title;
  }

  function succeed(nation, crown) {
    const next = heirOf(nation, crown);
    if (!next) return;
    const { heir, chosen } = next;
    const { life } = game;
    life.crowned = { ...life.crowned, [nation.id]: [keyOf(heir), game.turn] };
    if (crown.nation === nation) life.posts[keyOf(heir)] = ['rulers', titleFor(careerOf(crown), heir), game.turn];
    const words = (heir === game.you ? 'You are' : heir.name + ' is') + (chosen ? ' chosen to rule ' : ' the new ruler of ') + nation.short + '.';
    note(words, heir === game.you ? undefined : nation.id);
    if (nation === game.nation) tell(heir === game.you ? 'Power is yours' : 'A new ruler', crown.name + ' is dead. ' + words);
  }

  function growOld() {
    const { life } = game;
    for (const p of everyone()) {
      if (yearsOf(p) <= after || !isBirthday(p) || !living(p)) continue;
      const n = roll(p);
      if (p === game.you) {
        if (n >= fatal) life.dead = 'Died in ' + here().name + ' at the age of ' + yearsOf(p) + '.';
        note('You turn ' + yearsOf(p) + '. Rolled ' + n + (n >= fatal ? ': your time has come.' : ': you are in good health.'));
        continue;
      }
      if (n < fatal) continue;
      const ruled = nations.filter((nation) => crownOf(nation) === p);
      life.died = { ...life.died, [keyOf(p)]: game.turn }; // a new one each time, by which history.js knows
      const tie = relationsOf(game.you).find((r) => r.person === p);
      if (playable.has(p)) note(p.name + ', ' + careerOf(p) + ', dies at the age of ' + yearsOf(p) + '.', p.nation.id);
      if (tie && /^(Husband|Wife|Father|Mother|Brother|Sister)$/.test(tie.what)) {
        const words = 'Your ' + tie.what.toLowerCase() + ', ' + p.name + ', dies at the age of ' + yearsOf(p) + '.';
        note(words);
        tell('A death in the family', words);
      }
      for (const nation of ruled) succeed(nation, p);
    }
    recount();
    appointGenerals(); // for armies that have lost theirs
  }
  onSeason(growOld);

  Object.assign(window.GAME, { growOld });
})();

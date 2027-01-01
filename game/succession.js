/*
 * Who sits on each throne, and who is next. If an emperor dies without an Heir,
 * the empire is in a Succession Crisis for as long as it has no emperor.
 */
(() => {
  const { CAMPAIGN, PEOPLE, game, isOwn, canAct, remember } = window.PHALANX;

  /** Who has a title: the player's own, if several do. */
  const holderOf = (office, power) =>
    game.characters.filter((c) => c.office === office && c.power === power).sort((a, b) => isOwn(b) - isOwn(a))[0] || null;
  const inCrisis = (power) => power.playable && !CAMPAIGN.mapOnly && !holderOf('emperor', power);

  /**
   * Who acts for an emperor too young to: the regent named for that empire in
   * the era's world.js, in data/, or failing him the Magister Militum, then the prefect.
   */
  function regentOf(power) {
    const emperor = holderOf('emperor', power);
    if (!emperor || canAct(emperor)) return null;
    const named = game.characters.find((c) => c.id === power.regent && c.power === power);
    return [named, holderOf('magister', power), holderOf('prefect', power)].find((c) => c && canAct(c)) || null;
  }

  /** Everyone who can give a power's orders: its emperor or a regent, or both consuls. */
  function rulersOf(power) {
    const able = game.characters.filter((c) => c.office === 'emperor' && c.power === power && canAct(c));
    const regent = able.length ? null : regentOf(power);
    return regent ? [regent] : able;
  }

  /** The one of them who acts for it: the player's own, if there is one. Null if nobody can. */
  const rulerOf = (power) => rulersOf(power).find(isOwn) || rulersOf(power)[0] || null;

  /** Who sends orders to armies. With nobody on the throne, its chief officers do. */
  function sendersFor(power) {
    if (!inCrisis(power)) return rulersOf(power);
    return [holderOf('magister', power) || holderOf('prefect', power)].filter(Boolean);
  }

  /** What someone is, for show: 'Magister Militum, Regent', or 'Senator'. */
  const roleOf = (c) => [c.title || (PEOPLE.isSenator(c) && 'Senator'),
    c.enlisted && !c.office && (c.rank || 'Soldier'), regentOf(c.power) === c && 'Regent'].filter(Boolean).join(', ');

  /** What someone can do, in words. */
  const dutiesOf = (c) => PEOPLE.dutiesOf(c) +
    (regentOf(c.power) === c ? ' As Regent, gives every order ' + holderOf('emperor', c.power).name + ' is too young to give.' : '');

  const governorOf = (v) => game.characters.find((c) => c.office === 'governor' && c.province === v) || null;

  /** Whoever answers for a province: its governor, or in the Republic the Praetor, or a consul. */
  const stewardOf = (v) => (PEOPLE.HAS_GOVERNORS ? governorOf(v) : holderOf('prefect', v.power) || rulerOf(v.power));

  /**
   * The Senate chooses consuls until there are two: the most influential senators who
   * are not away with an army, those ready for it first, or failing them anyone
   * who has not just been one. Returns those chosen.
   */
  function electConsuls(power) {
    const away = (c) => PEOPLE.leads(c) || Boolean(c.enlisted);
    const ready = (c) => PEOPLE.readyToRule(c);
    const sits = (c) => c.career === 'senator';
    const chosen = [];
    const seated = () => game.characters.filter((c) => c.office === 'emperor' && c.power === power).length;
    while (PEOPLE.IS_REPUBLIC && seated() < PEOPLE.CONSULS) {
      const [next] = game.characters
        .filter((c) => c.power === power && c.office !== 'emperor' && !c.termEnds && PEOPLE.suits(c, PEOPLE.officeNamed('emperor'), game.turn))
        .sort((a, b) => away(a) - away(b) || sits(b) - sits(a) || ready(b) - ready(a) || b.influence - a.influence);
      if (!next) break;
      PEOPLE.appoint(next, 'emperor');
      remember(next, 'Chosen by the Senate as ' + next.title + '.');
      chosen.push(next);
    }
    return chosen;
  }

  /**
   * An emperor is dead: crown the Heir. In the Republic, elect another consul. Returns
   * whoever takes over, or null in a crisis.
   */
  function succeed(power) {
    if (PEOPLE.IS_REPUBLIC) return electConsuls(power)[0] || null;
    const heir = holderOf('heir', power);
    if (heir) {
      PEOPLE.appoint(heir, 'emperor');
      remember(heir, 'Became ' + heir.title + '.');
    }
    return heir;
  }

  Object.assign(window.PHALANX, { holderOf, regentOf, rulersOf, rulerOf, sendersFor, roleOf, dutiesOf, inCrisis, governorOf, stewardOf, electConsuls, succeed });
})();

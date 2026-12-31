/*
 * Who sits on each throne, and who is next. If an emperor dies without an Heir,
 * the empire is in a Succession Crisis for as long as it has no emperor.
 */
(() => {
  const { PEOPLE, game, canAct } = window.PHALANX;

  const holderOf = (office, power) =>
    game.characters.find((c) => c.office === office && c.power === power) || null;
  const inCrisis = (power) => power.playable && !holderOf('emperor', power);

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

  /** Whoever gives an empire's orders: its emperor, or a regent. Null if nobody can. */
  function rulerOf(power) {
    const emperor = holderOf('emperor', power);
    return emperor && canAct(emperor) ? emperor : regentOf(power);
  }

  /** What someone is, for show: 'Magister Militum, Regent'. */
  const roleOf = (c) => [c.title, regentOf(c.power) === c && 'Regent'].filter(Boolean).join(', ');

  const governorOf = (v) => game.characters.find((c) => c.office === 'governor' && c.province === v) || null;

  /** The emperor is dead: crown the Heir. Returns the new emperor, or null in a crisis. */
  function succeed(power) {
    const heir = holderOf('heir', power);
    if (heir) PEOPLE.appoint(heir, 'emperor');
    return heir;
  }

  Object.assign(window.PHALANX, { holderOf, regentOf, rulerOf, roleOf, inCrisis, governorOf, succeed });
})();

/*
 * What officers can do: study, recruit, go where there is fighting, and rise.
 * Ranks, wars and all the numbers are in data/officers.js.
 */
(() => {
  const {
    CONTENT, game, provinces, nationNamed, keyOf, peopleOf, people, diedOn, crownOf, frontsNow,
    addCareer, here, far, lucky, chance, pay, gainLegacy, inRevolt, beatRevolt
  } = window.GAME;
  const { ladders, arms, alike, recruit, promotion, vacancies, danger } = CONTENT.officers;

  /** The ladder someone is on, and where: { ladder, rank }. */
  function placeOf(p) {
    const east = CONTENT.ways[p.nation.id].posts === 'east';
    for (const name of east ? ['eastNavy', 'eastArmy'] : ['navy', 'army']) {
      const known = { ...Object.fromEntries(ladders[name].map(([title], i) => [title, i])), ...alike[name] };
      const title = Object.keys(known).filter((k) => p.position.startsWith(k)).sort((a, b) => b.length - a.length)[0];
      if (title) return { ladder: name, rank: known[title] };
    }
    return { ladder: east ? 'eastArmy' : 'army', rank: 2 };
  }

  /*
   * What marching.js knows better: the army you serve in, as { army, city, leader, near }, or null, with
   * the city it is at and whether you are with it; and the city where somebody begins.
   */
  let serviceNow = () => null;
  let startOf = (p) => p.home;
  const setService = (now, start) => {
    serviceNow = now;
    startOf = start;
  };
  const yourService = () => (inNavy() ? null : serviceNow());

  function begin(p) {
    const { ladder, rank } = placeOf(p);
    return {
      at: startOf(p).id, // with their army, if they have one
      ladder,
      rank,
      men: Math.round(ladders[ladder][rank][1] * 0.8),
      studies: 0, // and deeds: since the last promotion
      deeds: 0
    };
  }

  const inNavy = () => game.life.ladder.endsWith('avy');
  const rung = () => ladders[game.life.ladder][game.life.rank];
  const fullStrength = () => rung()[1];
  const salary = () => rung()[2];
  const nextRung = () => ladders[game.life.ladder][game.life.rank + 1] || null;
  const isGeneral = () => game.you.standing.id === 'officers' && Boolean(game.life?.ladder) && !nextRung();
  const garrison = () => yourService()?.city || game.you.home;
  const between = (least, n, most) => Math.round(Math.max(least, Math.min(most, n)));
  const done = (what) => game.life.ran.includes(what);

  function whyNotAtPost() {
    const service = yourService();
    if (service ? service.near : here() === garrison()) return '';
    return service ? 'Your army is at ' + garrison().name + '. Go back to it first.' : 'Your post is in ' + garrison().name + '.';
  }
  function whyNoDrill() {
    return done('drill') ? 'Done for this season.' : whyNotAtPost();
  }
  function whyNoStudy() {
    if (game.life.studies >= promotion.mostStudies) return 'You know all you need for your next promotion.';
    return done('study') ? 'Done for this season.' : whyNotAtPost();
  }

  const recruits = () => Math.min(fullStrength() - game.life.men, Math.ceil(fullStrength() * recruit.share));
  function whyNoRecruits() {
    if (!recruits()) return 'You are at full strength.';
    if (here().province.nation !== game.nation) return 'You can only recruit in your own nation.';
    if (inNavy() && !here().port) return 'Sailors are found in ports.';
    return game.life.wealth < recruit.cost ? 'You need ' + recruit.cost + ' Wealth.' : '';
  }

  // --- Promotion -------------------------------------------------------------

  const canPromote = (p) => p !== game.you && p.nation === game.nation && (p.standing.id === 'commanders' || game.life.raised[keyOf(p)] || p === crownOf(p.nation)) && diedOn(p) === null;
  const superiors = () => people.filter(canPromote).sort((a, b) => far(a.home, here()) - far(b.home, here()));
  /** The general of your army, while you are with it, or whoever else can promote you where you are. */
  const superiorHere = () => (yourService()?.near && yourService().leader) || peopleOf(here()).find(canPromote) || null;
  const vacancy = () => vacancies.find(([nation, from]) => nation === game.nation.id && game.turn >= from) || null;

  function promotionChance() {
    const { command, studies, deeds, rank } = game.life;
    return between(promotion.least, promotion.chance + promotion.perCommand * command + promotion.perStudy * studies + promotion.perDeed * deeds +
      promotion.perRank * rank + (vacancy()?.[2] || 0), promotion.most);
  }
  function whyNoPromotion() {
    if (!nextRung()) return 'You have risen as high as an officer can.';
    if (nextRung()[1] >= promotion.proven && !game.life.deeds) return 'Nobody rises to ' + titleAt(game.life.rank + 1) + ' without a victory. Win a fight first.';
    if (done('promotion')) return 'You have asked this season.';
    if (!superiorHere()) return 'Go to your army, or to a city with one of your generals or admirals, or your ruler.';
    return game.life.men < fullStrength() / 2 ? 'Bring your ' + (inNavy() ? 'crew' : 'unit') + ' up to half strength first.' : '';
  }
  /** Your position if you held a rank. */
  function titleAt(rank) {
    const title = ladders[game.life.ladder][rank][0];
    const arm = arms.find((a) => (game.life.career || game.you.position).endsWith(' of ' + a));
    const isTop = rank === ladders[game.life.ladder].length - 1;
    return title + (arm && !isTop && !title.includes(' of ') && title !== 'Fortress commander' ? ' of ' + arm : '');
  }

  // --- Fighting --------------------------------------------------------------

  const revolts = () => inRevolt().map((v) => ({ name: 'the revolt in ' + v.name, sides: [v.nation.id], in: [v.name], rising: true, revolt: v }));
  /** Every war, rising or revolt going on that you could fight in. */
  function fighting() {
    return [...revolts(), ...frontsNow()].filter((f) => !f.rising || f.sides.includes(game.nation.id));
  }
  const frontHere = () => fighting().find((f) => f.in.includes(here().province.name)) || null;
  /** The nearest city to you where a war is fought. Sailors need a port, and may have none. */
  const nearestIn = (front) => front.in.flatMap((name) => provinces.find((v) => v.name === name).cities)
    .filter((c) => !inNavy() || c.port).sort((a, b) => far(a, here()) - far(b, here()))[0] || null;
  /** Whom you fight for: your own nation, or as a volunteer for whoever holds the land. */
  function sideIn(front) {
    const own = [game.nation, here().province.nation].find((n) => front.sides.includes(n.id));
    return own || nationNamed(front.sides[0]);
  }

  const victoryChance = () => between(danger.least, danger.chance + danger.perCommand * game.life.command +
    danger.fullStrength * game.life.men / fullStrength(), danger.most);
  function whyNoDanger() {
    if (!frontHere()) return 'There is no fighting in ' + here().province.name + '.';
    if (done('danger')) return 'Once a season is enough.';
    if (inNavy() && !here().port) return 'Go to a port: your ship cannot fight inland.';
    return game.life.men < fullStrength() / 4 ? 'You have too few left to lead.' : '';
  }

  // --- Doing it --------------------------------------------------------------

  const doing = {
    study() {
      if (whyNoStudy()) return '';
      game.life.ran.push('study');
      game.life.studies++;
      return 'You study ' + (inNavy() ? 'charts and signals' : 'maps and old campaigns') + ' late into the night. Your chance of promotion improves.';
    },
    recruit() {
      const joining = recruits();
      if (whyNoRecruits() || !pay(recruit.cost)) return '';
      game.life.men += joining;
      return joining + (joining === 1 ? ' recruit joins' : ' recruits join') + ' you in ' + here().name + ' for ' + recruit.cost + ' Wealth.';
    },
    promotion() {
      if (whyNoPromotion()) return '';
      game.life.ran.push('promotion');
      const from = superiorHere().name;
      if (!lucky('promotion' + game.turn, promotionChance())) return from + ' hears you out, and promotes somebody else.';
      const { life } = game;
      life.career = titleAt(life.rank + 1);
      life.rank++;
      life.studies = 0;
      life.deeds = 0;
      return from + ' promotes you to ' + life.career + '.' + gainLegacy(nextRung() ? promotion.legacy : promotion.legacyAtTop);
    },
    danger() {
      if (whyNoDanger()) return '';
      const { life } = game;
      const front = frontHere();
      const side = sideIn(front);
      const cause = (front.rising ? 'the government' : side.short) + ' in ' + front.name;
      const start = 'You fight for ' + cause;
      const near = front.rising ? '' : ' near ' + here().name;
      life.ran.push('danger');
      if (lucky('death' + game.turn, danger.death)) {
        life.dead = 'Killed' + near + ', fighting for ' + cause + '.';
        return start + ', and are killed' + near + '.';
      }
      const won = lucky('danger' + game.turn, victoryChance());
      const [least, most] = danger.losses;
      const lost = Math.round(life.men * (least + (most - least) * chance(life.luck + 'losses' + game.turn)()) * (won ? 1 : 1.5));
      life.men -= lost;
      life.wounded = lucky('wound' + game.turn, danger.wound);
      if (won) {
        life.command++;
        life.deeds++;
        life.victories[keyOf(game.you)] = (life.victories[keyOf(game.you)] || 0) + 1;
        if (front.revolt) beatRevolt(front.revolt);
      }
      return start + (won ? ', and win notice for your courage. +1 Command.' : ', and are driven back.') + gainLegacy(won ? danger.legacy : danger.setback) +
        ' You lose ' + lost + ' of your ' + (inNavy() ? 'crew' : 'men') + '.' + (life.wounded ? ' You are wounded, and will have one action next season.' : '');
    }
  };

  function season() {
    game.life.wealth += salary();
  }

  addCareer('officers', { begin, doing, season });
  Object.assign(window.GAME, {
    setService, OFFICERS: CONTENT.officers, placeOf, inNavy, fullStrength, salary, nextRung, isGeneral, titleAt, garrison, whyNoDrill, whyNoStudy, recruits, whyNoRecruits,
    superiors, superiorHere, vacancy, promotionChance, whyNoPromotion, fighting, frontHere, nearestIn, victoryChance, whyNoDanger
  });
})();

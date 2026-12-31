/*
 * Assets: quarries, farms and estates in the provinces, owned by characters.
 *   game.assets   [{ id, name, kind, province, about, price, owner, since }]
 * `owner` is a character's id, or null for the many that nobody notable owns; those pay
 * nobody. An era without any has none, and nothing here runs.
 */
(() => {
  const { COURT, game, changed, provinces, provinceNamed, person, isOwn, lineageOf, remember } = window.PHALANX;
  const { content } = window.EMPIRE_ASSETS;
  const RULES = COURT.RULES.assets;
  const between = ([least, most]) => least + Math.floor(Math.random() * (most - least + 1));
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  const kindOf = (a) => ({ ...content.kinds[a.kind], ...RULES.kinds[a.kind] });
  const hasAssets = (power) => power.id === content?.power;
  const assetsOf = (c) => game.assets.filter((a) => a.owner === c.id);
  const assetsIn = (v) => game.assets.filter((a) => a.province === v.name);

  /** A new game's, a third of each kind, with one for every Patrician. */
  function dealAssets() {
    const kinds = Object.keys(content.kinds);
    game.assets = provinces.filter((v) => hasAssets(v.power)).flatMap((v) => {
      const spare = Object.fromEntries(kinds.map((k) => [k, content.families.slice()]));
      return Array.from({ length: RULES.perProvince }, (_, i) => {
        const kind = kinds[i % kinds.length];
        const { word, ending, about } = content.kinds[kind];
        const [family] = spare[kind].splice(Math.floor(Math.random() * spare[kind].length), 1);
        return {
          id: v.name + '-' + i, name: word + ' ' + family + ending, kind, province: v.name, about: pick(about),
          price: between(RULES.kinds[kind].price), owner: null, since: game.turn
        };
      });
    });
    for (const c of game.characters.filter((o) => hasAssets(o.power) && lineageOf(o) === 'Patrician')) {
      pick(game.assets.filter((a) => !a.owner)).owner = c.id;
    }
  }

  function loadAssets(saved) {
    if (saved) game.assets = saved;
    else if (content) dealAssets();
    else game.assets = [];
  }

  /** Sell for its price. It stays where it is, but belongs to nobody notable. */
  function sellAsset(a) {
    const c = person(a.owner);
    if (game.battle) return 'Not during a battle.';
    if (!c || !isOwn(c)) return 'That is not yours to sell.';
    c.wealth += a.price;
    a.owner = null;
    remember(c, 'Sold the ' + a.name + ' for ' + a.price + ' Wealth.');
    changed({ notice: [c.name + ' sells the ' + a.name + ' for ' + a.price + ' Wealth.'] });
    return null;
  }

  // --- As a turn ends --------------------------------------------------------------

  /** What the dead owned goes to their eldest child, or else to a spouse, or is lost to the family. */
  function passOn(news) {
    const heirs = new Map();
    for (const a of game.assets.filter((o) => o.owner && !person(o.owner))) {
      if (!heirs.has(a.owner)) {
        const tied = (relation) => game.characters.filter((c) => c.relationships.some(([id, r]) => id === a.owner && relation.includes(r)));
        const [child] = tied(['Parent']).sort((c, d) => d.years - c.years);
        heirs.set(a.owner, child || tied(['Spouse', 'Late spouse'])[0] || null);
      }
      const heir = heirs.get(a.owner);
      a.owner = heir ? heir.id : null;
      if (heir && isOwn(heir)) news.push(heir.name + ' inherits the ' + a.name + ' in ' + a.province + '.');
    }
  }

  /** Raiders may destroy whatever anyone owns in a province. */
  function raidAssets(raids, news) {
    for (const { tribe, province } of raids) {
      const lost = assetsIn(province).filter((a) => a.owner && 1 + Math.floor(Math.random() * RULES.raidDice) >= RULES.lostOn);
      game.assets = game.assets.filter((a) => !lost.includes(a));
      for (const a of lost) {
        if (isOwn(person(a.owner))) news.push('The ' + tribe.name + ' destroy the ' + a.name + ' in ' + a.province + ', which was ' + person(a.owner).name + '’s.');
      }
    }
  }

  function collectRents(news) {
    const paid = new Map();
    for (const a of game.assets.filter((o) => o.owner && hasAssets(provinceNamed(o.province).power))) { // none from land that is lost
      const { every, wealth, grain = 0 } = RULES.kinds[a.kind];
      const held = game.turn - a.since;
      if (held <= 0 || held % every) continue;
      const c = person(a.owner);
      const sum = between(wealth);
      c.wealth += sum;
      provinceNamed(a.province).store += grain;
      if (isOwn(c)) paid.set(c, [...(paid.get(c) || []), sum + ' from the ' + a.name + (grain ? ', with ' + grain + ' grain for ' + a.province : '')]);
    }
    for (const [c, list] of paid) news.push(c.name + ' gains Wealth: ' + list.join('; ') + '.');
  }

  /** `raids` are those that succeeded this turn. Returns news for the player. */
  function tendAssets(raids) {
    const news = [];
    passOn(news);
    raidAssets(raids, news);
    collectRents(news);
    return news;
  }

  /** What one brings in, in words. */
  function yieldOf(a) {
    const { every, wealth: [least, most], grain } = RULES.kinds[a.kind];
    return (least === most ? least : least + '–' + most) + ' Wealth' + (grain ? ' and ' + grain + ' grain' : '') + ' every ' + every + ' turns';
  }

  Object.assign(window.PHALANX, { hasAssets, kindOf, assetsOf, assetsIn, loadAssets, sellAsset, tendAssets, yieldOf });
})();

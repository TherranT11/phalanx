/*
 * Every building, farm and port in the world, put together from data/assets.js:
 *   { kind, name, city, makes, owner }   `makes` is what comes out of a farm or manufactory
 *   and once you have built it: built, ready    `ready` is the turn it opens
 *
 * `owner` is a person, or words such as 'The Navy' or 'The Crown'.
 */
(() => {
  const { CONTENT, game, nations, people, cityNamed, personByKey, diedOn, crownOf } = window.GAME;
  const { farms, works, land, sites, seats, owners } = CONTENT.assets;

  const assetKinds = CONTENT.assets.kinds.map((k) => ({ ...k, path: new Path2D(k.icon) }));
  const kindNamed = (id) => assetKinds.find((k) => k.id === id);
  const assets = [];

  function need(found, what) {
    if (!found) throw new Error('data/assets.js: ' + what + '?');
    return found;
  }
  function add(kind, name, city, makes, owner) {
    assets.push({ kind: kindNamed(kind), name, city, makes: makes || '', owner });
  }

  for (const nation of nations) {
    const here = sites[nation.id] || {};
    for (const [kind, list] of Object.entries(here)) {
      for (const text of list) {
        const [name, where, ...rest] = text.split(' | ');
        const makes = kind === 'manufactory' ? rest.shift() : '';
        const [owner = { capitol: 'The State', palace: 'The Crown' }[kind] || 'Private owners'] = rest;
        const person = personByKey(owner.includes('/') ? owner : nation.id + '/' + owner);
        if (!person && !/^(The|Private) /.test(owner)) need(null, 'who is ' + owner);
        add(kind, name, need(nation.cities.find((c) => c.name === where), 'where is ' + where), makes, person || owner);
      }
    }

    for (const province of nation.provinces) {
      const { capital } = province;
      if (!assets.some((a) => a.kind.id === 'capitol' && a.city === capital)) {
        add('capitol', (seats[nation.id] || 'Government House') + ' of ' + capital.name, capital, '', 'The State');
      }
      for (const c of province.cities) if (c.port) add('port', 'Port of ' + c.name, c, '', 'The State');
      const [grown, made] = need(land[province.name], 'what comes from ' + province.name).split(' | ');
      for (const [kind, names, list] of [['farm', farms, grown], ['manufactory', works, made]]) {
        for (const text of list ? list.split(', ') : []) {
          const [makes, where] = text.split(' @');
          const size = (c) => (c === capital ? Infinity : c.population);
          const city = where ? province.cities.find((c) => c.name === where)
            : [...province.cities].sort((a, b) => (kind === 'farm' ? size(a) - size(b) : b.population - a.population))[0];
          add(kind, need(names[makes], 'what is ' + makes) + ' of ' + need(city, 'where is ' + where).name, city, makes, kind === 'farm' ? 'Local landowners' : 'Private owners');
        }
      }
    }
  }

  // Landowners, manufacturers and shipowners each own the nearest thing nobody has a better claim to
  for (const p of people) {
    const kind = Object.keys(owners).find((k) => owners[k].includes(p.position));
    if (!kind) continue;
    const far = (a) => Math.hypot(a.city.x - p.home.x, a.city.y - p.home.y);
    const free = assets.filter((a) => a.kind.id === kind && a.city.province.nation === p.nation && /^(Local|Private)/.test(a.owner));
    const nearest = free.sort((a, b) => far(a) - far(b))[0];
    if (nearest) nearest.owner = p;
    else if (kind === 'shipyard') add(kind, 'Merchant Yard of ' + p.home.name, p.home, '', p); // only the navy builds here
  }

  const standing = assets.length; // from here on, what you have built
  const inCity = new Map();
  /** Put up what you have built in this campaign, in place of whatever another campaign had. */
  function setBuilt(list) {
    assets.length = standing;
    for (const b of list) assets.push({ ...b, kind: kindNamed(b.kind), city: cityNamed(b.city), owner: game.you, built: true });
    inCity.clear();
    for (const a of assets) inCity.set(a.city, [...(inCity.get(a.city) || []), a]);
    // Within a city, in the order the kinds are listed
    for (const inside of inCity.values()) inside.sort((a, b) => assetKinds.indexOf(a.kind) - assetKinds.indexOf(b.kind));
  }
  setBuilt([]);
  const assetsIn = (city) => inCity.get(city) || [];

  /** Who owns something now: a person, or words. What belongs to the Crown is the ruler's. */
  function ownerOf(asset) {
    const { owner } = asset;
    if (owner === 'The Crown') return crownOf(asset.city.province.nation) || 'The State';
    return typeof owner === 'object' && diedOn(owner) !== null ? 'The heirs of ' + owner.name : owner;
  }
  const assetId = (a) => a.city.id + '/' + a.name;
  /** How large it is: everything starts at 1, and grows when it is expanded. */
  const levelOf = (a) => game.life?.sizes[assetId(a)] || 1;
  const assetsOf = (person) => assets.filter((a) => ownerOf(a) === person);

  Object.assign(window.GAME, { assetKinds, assets, assetId, assetsIn, assetsOf, levelOf, setBuilt, ownerOf });
})();

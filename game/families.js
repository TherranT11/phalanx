/*
 * Who everybody is related to, and how old they are. Real people's families are in
 * data/families.js, and invented people are given invented ones here.
 *
 * Relatives who are not in a nation's list cannot be played, but are people all the same.
 */
(() => {
  const { CONTENT, game, nationNamed, cities, people, keyOf, chance, one } = window.GAME;

  const known = new Map(people.map((p) => [keyOf(p), p]));
  const units = []; // { father, mother, children }
  const ties = []; // { from, to, what }

  function addKin(nation, name, sex, born, home, position, real) {
    const kin = { name, sex, born, home, nation, real, position: position || '', note: '', standing: null };
    known.set(keyOf(kin), kin);
    return kin;
  }

  /** Someone by name ('Louis XVI', 'austria/Joseph II'), or written out in full the first time. */
  function find(nation, text) {
    if (!text) return null;
    const [name, sex, born, city, position] = text.split(' | ');
    const found = known.get(name.includes('/') ? name : nation.id + '/' + name);
    if (found) return found;
    const home = nation.cities.find((c) => c.name === city) || cities.find((c) => c.name === city);
    if (!home || !born) throw new Error('data/families.js: who is ' + text + '?');
    return addKin(nation, name, sex, born, home, position, true);
  }

  for (const [id, { families = [] }] of Object.entries(CONTENT.families)) {
    const nation = nationNamed(id);
    // Those written out in full come first, wherever they stand
    for (const text of families.flat(2)) if (text?.includes(' | ')) find(nation, text);
  }
  for (const [id, { families = [], ties: others = [] }] of Object.entries(CONTENT.families)) {
    const nation = nationNamed(id);
    for (const [father, mother, children] of families) {
      units.push({ father: find(nation, father), mother: find(nation, mother), children: children.map((c) => find(nation, c)) });
    }
    for (const [a, b, what, reverse] of others) {
      const [from, to] = [find(nation, a), find(nation, b)];
      ties.push({ from, to, what });
      if (reverse) ties.push({ from: to, to: from, what: reverse });
    }
  }
  const women = new Set([...units.map((u) => u.mother), ...CONTENT.women.map((key) => known.get(key))]);
  for (const p of people) p.sex ??= women.has(p) ? 'f' : 'm';

  /** A family for someone invented: a husband or wife and children, or a mother and brother or sister. */
  function invent(p) {
    const rand = chance(keyOf(p) + ' family');
    const year = Number(p.born);
    const relative = (sex, from, to) => {
      const [his, hers = his] = p.family.split('/');
      const first = () => one(sex === 'f' ? p.pool.women : p.pool.men, rand);
      let name;
      let tries = 0;
      // Two first names, once single ones prove hard to come by
      do {
        const given = new Set(++tries > 12 ? [first(), first()] : [first()]);
        name = [...given].join(' ') + ' ' + (sex === 'f' ? hers : his);
      }
      while (known.has(p.nation.id + '/' + name));
      return addKin(p.nation, name, sex, String(from + Math.floor(rand() * (to - from + 1))), p.home, '', false);
    };
    const anySex = () => (rand() < 0.5 ? 'f' : 'm');
    if (year > 1763 || p.position === 'Clergyman') {
      units.push({ father: null, mother: year > 1755 ? relative('f', year - 36, year - 20) : null, children: [p, relative(anySex(), year - 6, year + 6)] });
      return;
    }
    const spouse = p.sex === 'f' ? relative('m', year - 9, year) : relative('f', year, Math.min(year + 9, 1766));
    const mother = Number((p.sex === 'f' ? p : spouse).born);
    const children = [];
    let next = mother + 20 + Math.floor(rand() * 5);
    for (let n = 1 + Math.floor(rand() * 4); n > 0 && next <= Math.min(1788, mother + 42); n--) {
      children.push(relative(anySex(), next, next));
      next += 2 + Math.floor(rand() * 4);
    }
    units.push({ father: p.sex === 'f' ? spouse : p, mother: p.sex === 'f' ? p : spouse, children });
  }
  for (const p of people) if (!p.real) invent(p);

  const unitsOf = new Map();
  for (const unit of units) {
    for (const p of [unit.father, unit.mother, ...unit.children]) {
      if (p) unitsOf.set(p, [...(unitsOf.get(p) || []), unit]);
    }
  }

  /** Everyone somebody is tied to, closest first: { person, what }. */
  function relationsOf(p) {
    const found = new Map();
    const add = (other, ifMan, ifWoman = ifMan) => {
      if (other && other !== p && !found.has(other)) found.set(other, other.sex === 'f' ? ifWoman : ifMan);
    };
    const mine = unitsOf.get(p) || [];
    const asChild = mine.filter((u) => u.children.includes(p));
    const asParent = mine.filter((u) => !u.children.includes(p));
    for (const u of asParent) add(u.father === p ? u.mother : u.father, 'Husband', 'Wife');
    for (const u of asChild) for (const parent of [u.father, u.mother]) add(parent, 'Father', 'Mother');
    const siblings = asChild.flatMap((u) => [u, ...[u.father, u.mother].filter(Boolean).flatMap((parent) => unitsOf.get(parent))
      .filter((other) => !other.children.includes(u.father) && !other.children.includes(u.mother))]);
    for (const u of siblings) for (const c of u.children) add(c, 'Brother', 'Sister');
    for (const u of asParent) for (const c of u.children) add(c, 'Son', 'Daughter');
    for (const { from, to, what } of ties) if (from === p) add(to, what);
    return [...found].map(([person, what]) => ({ person, what }));
  }

  /** Age at the start of a season. Where the month of birth is not known, one is settled on. */
  function ageOf(p, turn = game.turn) {
    const [year, month] = p.born.replace('c. ', '').split('-').map(Number);
    const months = (1789 - year) * 12 + 3 + turn * 3 - (month || 1 + Math.floor(chance(keyOf(p))() * 12));
    return (p.born.startsWith('c.') ? 'about ' : '') + Math.floor(months / 12);
  }

  const { legacy } = CONTENT;
  function legacyAtFirst(p) {
    if (!p.standing) return parseInt(ageOf(p).replace('about ', ''), 10) < 16 ? 0 : legacy.family;
    const own = CONTENT.legacyOf[keyOf(p)];
    if (own) return own;
    if (['elites', 'officers', 'business'].includes(p.standing.id)) {
      const post = Object.keys(legacy.posts).filter((k) => p.position.startsWith(k)).sort((a, b) => b.length - a.length)[0];
      if (post) return legacy.posts[post];
    }
    const [first, others] = legacy[p.standing.id];
    const start = p.nation.people.find((q) => q.standing === p.standing) === p ? first : others;
    const highest = ['rulers', 'ministers', 'commanders'].includes(p.standing.id);
    return highest && !p.nation.great ? Math.round(start * legacy.lesser) : start;
  }

  /** How much of a name someone has made for themselves. */
  const legacyOf = (p) => legacyAtFirst(p) + (p === game.you && game.life ? game.life.legacy : 0);

  const everyone = () => [...known.values()];
  const personByKey = (key) => known.get(key) || null;

  Object.assign(window.GAME, { relationsOf, ageOf, legacyOf, everyone, personByKey });
})();

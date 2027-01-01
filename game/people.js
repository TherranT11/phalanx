/*
 * Everybody who can be played: those who really lived (data/people.js), then the lesser
 * people of each nation, invented from the posts and names in data/names.js.
 * The same people come out every time, since saved campaigns refer to them by `id`.
 */
(() => {
  const { CONTENT, game, nations, cityNamed } = window.GAME;
  const { standings, posts, ways, names } = CONTENT;

  /** A run of numbers from 0 to 1 that is always the same for the same words. */
  function chance(text) {
    let h = 2166136261;
    for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619);
    return () => {
      h = Math.imul(h ^ (h >>> 15), 2246822519) + 0x9e3779b9 | 0;
      const t = Math.imul(h ^ (h >>> 13), 3266489917);
      return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
    };
  }
  const one = (list, rand) => list[Math.floor(rand() * list.length)];

  /** A name as plain letters for the address: Stanisław is stanislaw. */
  const PLAIN = { ł: 'l', ı: 'i', đ: 'd', ø: 'o', ß: 'ss', æ: 'ae', ħ: 'h' };
  const idOf = (name) => name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x00-\x7f]/g, (c) => PLAIN[c] || '-').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  /** Where the holder of a post lives, or null if the nation has nowhere for them. */
  function homeOf(nation, is, governed, rand) {
    if (is('capital')) return nation.capital;
    if (is('governor')) {
      const province = one(nation.provinces.filter((v) => !governed.has(v)), rand);
      if (!province) return null;
      governed.add(province);
      return province.capital;
    }
    const ports = nation.cities.filter((c) => c.port);
    if (is('port') || is('navy')) return ports.length ? one(ports, rand) : null;
    if (is('big')) return one([...nation.cities].sort((a, b) => b.population - a.population).slice(0, 4), rand);
    return one(nation.cities, rand);
  }

  function invent(nation, real) {
    const way = ways[nation.id];
    const used = new Set(real.map((p) => p.name));
    const families = new Set();
    const governed = new Set();
    const wanted = way.head ? [['rulers', way.head, 1722, 1740, 'capital'], ...posts[way.posts || 'europe']] : posts[way.posts || 'europe'];
    const made = [];
    wanted.forEach(([standing, post, from, to, notes], i) => {
      const is = (word) => notes.split(' ').includes(word);
      if (is('great') && !nation.great) return;
      if (is('navy') && way.noNavy) return;
      if (is('missing') && real.some((p) => p.standing.id === standing)) return;
      const rand = chance(nation.id + post + i);
      const home = homeOf(nation, is, governed, rand);
      if (!home) return;
      const pool = names[(way.in || {})[home.province.name] || way.of];
      let name;
      let itsFamily;
      for (let tries = 0; tries < 60; tries++) {
        const family = one(pool.families, rand);
        const [his, hers = his] = family.split('/');
        itsFamily = family;
        name = one(is('woman') ? pool.women : pool.men, rand) + ' ' + (is('woman') ? hers : his);
        if (used.has(name) || (tries < 40 && families.has(family))) continue; // no two alike, and few related
        break;
      }
      used.add(name);
      families.add(itsFamily);
      made.push({
        name, home, pool, family: itsFamily, sex: is('woman') ? 'f' : 'm', real: false, standing: standings.find((s) => s.id === standing), note: '',
        position: is('governor') ? post + ' ' + home.province.name : post,
        born: String(from + Math.floor(rand() * (to - from + 1)))
      });
    });
    return made;
  }

  for (const nation of nations) {
    const real = standings.flatMap((standing) => (CONTENT.people[nation.id][standing.id] || [])
      .map(([name, position, born, city, note = '']) => ({
        name, position, born, note, standing, real: true, home: nation.cities.find((c) => c.name === city)
      })));
    const all = [...real, ...invent(nation, real)];
    nation.people = standings.flatMap((standing) => all.filter((p) => p.standing === standing))
      .map((p) => ({ ...p, nation, id: idOf(p.name), path: p.standing.path }));
  }
  const people = nations.flatMap((n) => n.people);

  /** How data/families.js and data/timeline.js refer to someone. */
  const keyOf = (p) => p.nation.id + '/' + p.name;
  /** The city someone is in. Only you move about, and whoever you marry lives at your home. */
  const whereIs = (p) => (p === game.you && game.life ? cityNamed(game.life.at) : !p.standing && game.life?.marriages.includes(keyOf(p)) ? game.you.home : p.home);
  const personIn = (nation, id) => nation?.people.find((p) => p.id === id) || null;
  /** What a nation calls a standing: a republic has no throne. */
  const standingName = (standing, nation) => (ways[nation.id].republic && standing.republic) || standing.name;

  Object.assign(window.GAME, { chance, one, standings, people, keyOf, personIn, whereIs, standingName });
})();

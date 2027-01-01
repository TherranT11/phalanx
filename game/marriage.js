/*
 * Seeking a husband or wife. Anybody single may ask one person a season, by letter if they
 * live far away. Numbers, and the unmarried women of each province, are in data/marriage.js.
 */
(() => {
  const {
    CONTENT, game, everyone, isParent, partnersOf, relationsOf, yearsOf, keyOf, diedOn, careerOf, statsOf, whereIs, here, atWar, addGoodwill, isYours, chance, gainLegacy, addCommon
  } = window.GAME;
  const RULES = CONTENT.marriage;
  const CLERGY = /^(Clergyman|Priest|Pope|Grand Master|Cardinal)|bishop/i;

  /** Who someone is married to, while both live, or null. */
  const spouseOf = (p) => partnersOf(p).find((q) => diedOn(q) === null) || null;
  const ofAge = (p) => yearsOf(p) >= RULES.from && (p.sex !== 'f' || yearsOf(p) <= RULES.until);

  // Real people stay as they were: whether they were promised to somebody is not always known
  const single = everyone().filter((p) => !p.real && !isParent(p) && !CLERGY.test(p.position));
  const isSingle = new Set(single);

  /** Why you cannot marry at all, or ''. */
  function whyNoMarriage() {
    const { you } = game;
    if (spouseOf(you)) return 'You are married to ' + spouseOf(you).name + '.';
    if (CLERGY.test(careerOf(you))) return 'The Church does not let you marry.';
    if (yearsOf(you) < RULES.from) return 'You are too young to marry. Wait until you are ' + RULES.from + '.';
    return ofAge(you) ? '' : 'Women marry up to the age of ' + RULES.until + '.';
  }
  /** Whether somebody could become your husband or wife. */
  const suits = (p) => isSingle.has(p) && p.sex !== game.you.sex && ofAge(p) && diedOn(p) === null && !game.life.marriages.includes(keyOf(p)) && !atWar(p.nation, game.nation);
  /** Everybody you could ask. */
  function matches() {
    const kin = new Set(relationsOf(game.you).map((r) => r.person));
    return single.filter((p) => p.sex !== game.you.sex && suits(p) && !kin.has(p));
  }

  /** What is added to your throw besides Influence: [[why, how much]]. */
  function favours(p) {
    const list = [];
    if (whereIs(p) === here()) list.push(['Same city', RULES.sameCity]);
    if (p.nation !== game.nation) list.push(['Foreigner', RULES.foreign]);
    if (Math.abs(yearsOf(p) - yearsOf(game.you)) > RULES.apart) list.push(['Years apart', RULES.tooFarApart]);
    return list;
  }
  const bonusFor = (p) => favours(p).reduce((n, [, more]) => n + more, 0);
  /** How often, in 100, the answer is yes. A tie is a yes. */
  function marriageChance(p) {
    const lead = game.life.influence + bonusFor(p) - statsOf(p).influence;
    let wins = 0;
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + lead >= b) wins++;
    return Math.round(wins / 0.36);
  }
  const hasAsked = () => game.life.ran.includes('marry');

  function marry(p) {
    const { life, you } = game;
    if (whyNoMarriage() || hasAsked() || !matches().includes(p)) return '';
    life.ran.push('marry');
    const rand = chance(life.luck + 'marry' + keyOf(p) + game.turn);
    const [mine, theirs] = [1, 2].map(() => 1 + Math.floor(rand() * 6));
    const { wealth, influence } = statsOf(p);
    const more = bonusFor(p);
    const [a, b] = [mine + life.influence + more, theirs + influence];
    const throws = ' (you ' + mine + ' + ' + life.influence + (more ? (more > 0 ? ' + ' : ' − ') + Math.abs(more) : '') + ' = ' + a + ', ' + p.name + ' ' + theirs + ' + ' + influence + ' = ' + b + ')';
    if (a < b) return p.name + ' turns you down' + throws + '.';
    life.marriages.push(keyOf(p));
    life.wealth += wealth;
    const gains = influence >= life.influence && life.influence < 10 ? RULES.influence : 0;
    life.influence += gains;
    let words = 'You marry ' + p.name + throws + '. ' + (p.sex === 'f' ? 'Her dowry: ' : 'He brings you ') + '+' + wealth + ' Wealth.' + (gains ? ' +' + gains + ' Influence.' : '');
    if (isYours(you.nation) && p.nation !== you.nation) {
      addGoodwill(you.nation, p.nation, RULES.goodwill);
      words += ' +' + RULES.goodwill + ' Goodwill with ' + p.nation.short + '.';
    }
    return words + gainLegacy(RULES.legacy);
  }
  addCommon({ marry });

  Object.assign(window.GAME, { MARRIAGE: RULES, spouseOf, whyNoMarriage, matches, favours, marriageChance, hasAsked });
})();

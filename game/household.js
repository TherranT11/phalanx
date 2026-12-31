/*
 * You: the one character the player is, and their family. The player gives orders for
 * themselves, their spouse and their children, and for nobody else in their faction;
 * game/rival.js decides for the rest. `game.you` is the character's id, or null if
 * they have died and left nobody to follow them.
 */
(() => {
  const { COURT, PEOPLE, game, changed, person } = window.PHALANX;

  const WORDS = { Spouse: { f: 'wife', m: 'husband' }, Child: { f: 'daughter', m: 'son' } };

  const yourself = () => person(game.you);

  /** 'you', 'wife', 'son' and so on, or null for anyone outside your family. Nobody is, if
   *  you give orders for the whole faction. */
  function kinship(c) {
    const you = yourself();
    if (!you || c.power !== you.power || !COURT.RULES.onlyYourself) return null;
    if (c === you) return 'you';
    const [, relation] = you.relationships.find(([id]) => id === c.id) || [];
    return WORDS[relation]?.[c.sex] || null;
  }

  /** A note to put after a name: ' (you)', ' (your son)', or nothing. */
  const kinNote = (c) => ({ you: ' (you)' }[kinship(c)] || (kinship(c) ? ' (your ' + kinship(c) + ')' : ''));

  /** Whether the player gives a character's orders. */
  const isOwn = (c) => c.power === game.player && (!COURT.RULES.onlyYourself || Boolean(kinship(c)));

  /**
   * You have died: become your eldest grown child, or your spouse, or a younger child.
   * Returns news, or null if there is nobody.
   */
  function inherit(dead) {
    const grown = (c) => PEOPLE.ageOf(c, game.turn).years >= PEOPLE.ADULT;
    const family = dead.relationships.filter(([, relation]) => WORDS[relation])
      .map(([id, relation]) => ({ c: person(id), relation })).filter(({ c }) => c && c.power === dead.power);
    const place = ({ c, relation }) => (relation === 'Spouse' ? 1 : grown(c) ? 0 : 2);
    const [next] = family.sort((a, b) => place(a) - place(b) || b.c.years - a.c.years);
    game.you = next ? next.c.id : null;
    return next ? 'You have died. You are now ' + next.c.name + ', ' + dead.name + '’s ' + WORDS[next.relation][next.c.sex] + '.' : null;
  }

  const LINE_ENDED = {}; // the question put to a player who is nobody

  /** Asked when the player must choose someone new to be, or null. */
  const lineEnded = () => (COURT.RULES.onlyYourself && game.player && !game.fallen && !yourself() && successors().length ? LINE_ENDED : null);

  /** Anyone in the faction, the most influential first. */
  const successors = () => game.characters.filter((c) => c.power === game.player).sort((a, b) => b.influence - a.influence);

  function become(id) {
    game.you = id;
    changed({ notice: ['You are now ' + yourself().name + '.'] });
  }

  Object.assign(window.PHALANX, { yourself, kinship, kinNote, isOwn, inherit, lineEnded, successors, become });
})();

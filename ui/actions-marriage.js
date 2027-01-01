/*
 * Seek Marriage: last in everybody's actions tab while they are single, and on the page of
 * anybody they could marry. The rules are in game/marriage.js.
 */
(() => {
  const {
    $, game, act, keyOf, personByKey, yearsOf, relationsOf, careerOf, statsOf, whereIs, MARRIAGE, spouseOf, whyNoMarriage, matches, favours, marriageChance, hasAsked,
    make, para, doer, chooser, action, row, addLast, fillActions, showActions, showCharacter, onCharacter
  } = window.GAME;

  /** Her post, or whose child she is. */
  function whoIs(p) {
    const parent = relationsOf(p).find((r) => r.what === 'Father' || r.what === 'Mother');
    return careerOf(p) || (parent ? (p.sex === 'f' ? 'Daughter' : 'Son') + ' of ' + parent.person.name + (careerOf(parent.person) ? ', ' + careerOf(parent.person) : '') : 'No career');
  }

  let chosen = ''; // kept while you look around

  addLast(() => {
    if (spouseOf(game.you)) return [];
    const about = 'One proposal a season. You roll 1D6 + Influence against 1D6 + theirs, and a tie is a yes. You gain their Wealth, and +' + MARRIAGE.legacy + ' Legacy.';
    const no = whyNoMarriage();
    if (no) return [action('Seek Marriage', about, para(no, 'why'))];
    const all = matches().sort((a, b) => a.name.localeCompare(b.name));
    if (!all.length) return [action('Seek Marriage', about, para('There is nobody to ask.', 'why'))];
    const from = [...new Set(all.map((p) => p.nation))].sort((a, b) => (b === game.nation) - (a === game.nation) || a.short.localeCompare(b.short));
    const who = chooser('Who to ask', from.map((n) => [n.short, all.filter((p) => p.nation === n).map((p) => [keyOf(p), p.name + ', ' + yearsOf(p) + ', ' + whereIs(p).name])]));
    if (!all.some((p) => keyOf(p) === chosen)) chosen = who.options[0].value;
    who.value = chosen;
    who.addEventListener('change', () => {
      chosen = who.value;
      fillActions();
    });
    const p = personByKey(chosen);
    const { wealth, influence } = statsOf(p);
    const read = make('button', 'link', p.name);
    read.type = 'button';
    read.addEventListener('click', () => showCharacter(p));
    const facts = para('', '');
    facts.append(read, ': ' + whoIs(p) + '. Wealth ' + wealth + ', Influence ' + influence + '.' + favours(p).map(([why, n]) => ' ' + why + (n > 0 ? ' +' : ' −') + Math.abs(n) + '.').join(''));
    return [action('Seek Marriage', about, who, facts, hasAsked() ? para('You have proposed to somebody this season.', 'why')
      : row(make('span', '', 'Chance: ' + marriageChance(p) + '%'), doer('Seek Marriage', 0, () => act('marry', p))))];
  });

  onCharacter((p) => {
    const can = Boolean(game.life) && p !== game.you && !whyNoMarriage() && matches().includes(p);
    $('btnMarry').hidden = !can;
    if (!can) return;
    $('btnMarry').textContent = hasAsked() ? 'You have proposed this season' : 'Seek Marriage (' + marriageChance(p) + '%)';
    $('btnMarry').disabled = hasAsked() || game.life.left < 1 || Boolean(game.life.dead);
  });
  $('btnMarry').addEventListener('click', () => {
    const p = game.reading;
    showActions(true); // where the answer is shown
    act('marry', p);
  });
})();

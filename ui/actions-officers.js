/*
 * The actions tab for officers.
 */
(() => {
  const {
    game, make, OFFICERS, act, inNavy, fullStrength, salary, nextRung, titleAt, garrison, whyNoDrill, whyNoStudy, recruits,
    whyNoRecruits, superiors, superiorHere, vacancy, promotionChance, whyNoPromotion, fighting, frontHere, nearestIn, victoryChance, whyNoDanger,
    para, doer, action, row, place, addPanel
  } = window.GAME;

  const crew = () => (inNavy() ? 'Crew' : 'Men');

  /** Words on the left, and the button on the right, or only why there is none. */
  const offer = (text, why, button) => (why ? para(why, 'why') : row(make('span', '', text), button()));

  function drill() {
    return action('Drill Your ' + crew(), 'At your post in ' + garrison().name + '. Command wins fights and promotions.',
      offer('+1 Command', whyNoDrill(), () => doer('Drill', 0, () => act('drill'))));
  }

  function study() {
    const { perStudy, mostStudies } = OFFICERS.promotion;
    return action('Study', 'At your post. Each season of study adds ' + perStudy + '% to your next promotion, up to ' + mostStudies + ' times. So far: ' + game.life.studies + '.',
      offer('+' + perStudy + '% to promotion', whyNoStudy(), () => doer('Study', 0, () => act('study'))));
  }

  function recruit() {
    const { cost } = OFFICERS.recruit;
    return action('Recruit', inNavy() ? 'In any port of your own nation.' : 'In any city of your own nation.',
      offer('+' + recruits() + ' ' + crew().toLowerCase(), whyNoRecruits(), () => doer('Recruit: ' + cost + ' Wealth', cost, () => act('recruit'))));
  }

  function promotion() {
    const next = nextRung();
    const about = next ? 'To ' + titleAt(game.life.rank + 1) + '. Ask a general, an admiral or your ruler, in person, once a season. Command, study and deeds in battle all help.'
      : (inNavy() ? 'Fleets for admirals are still to come.' : 'You will be given an army when a command falls empty.');
    const rest = [];
    if (next) rest.push(row(make('span', '', 'Chance: ' + promotionChance() + '%'), ...(whyNoPromotion() ? [] : [doer('Ask ' + superiorHere().name, 0, () => act('promotion'))])));
    if (whyNoPromotion()) rest.push(para(whyNoPromotion(), 'why'));
    if (next && !superiorHere()) {
      const near = para('Nearest: ');
      superiors().slice(0, 3).forEach((p, i) => near.append(i ? '; ' : '', p.name + ' in ', place(p.home)));
      rest.push(near);
    }
    if (next && vacancy()) rest.push(para(vacancy()[3]));
    return action('Seek Promotion', about, ...rest);
  }

  function volunteer() {
    const { wound, death, legacy, setback } = OFFICERS.danger;
    const about = 'Where there is fighting, once a season. Win for +' + legacy + ' Legacy and +1 Command; be driven back and lose ' + -setback + ' Legacy. You will lose some of your ' + crew().toLowerCase() + ' either way.';
    const rest = [];
    if (whyNoDanger()) {
      rest.push(para(whyNoDanger(), 'why'));
      if (!frontHere()) {
        for (const front of fighting()) {
          const city = nearestIn(front);
          if (!city) continue;
          const text = para(front.name[0].toUpperCase() + front.name.slice(1) + ': ');
          text.append(place(city), ' is nearest.');
          rest.push(text);
        }
      }
    } else {
      rest.push(para('You would fight in ' + frontHere().name + '.'),
        row(make('span', '', 'Win ' + victoryChance() + '%, wound ' + wound + '%, death ' + death + '%'), doer('Volunteer', 0, () => act('danger'))));
    }
    return action('Volunteer for Danger', about, ...rest);
  }

  addPanel('officers', {
    facts: () => [[crew(), game.life.men + ' of ' + fullStrength()], ['Pay', salary() + ' Wealth a season']],
    boxes: () => [drill(), study(), recruit(), promotion(), volunteer()]
  });
})();

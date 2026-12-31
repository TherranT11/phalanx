/*
 * The window for naming a child born to the player's family.
 */
(() => {
  const { $, onChange, person, mustAnswer, nextRequest, nextPetition, lineEnded, nextBirth, surnameFor, randomName, nameChild } = window.PHALANX;

  // One question at a time: the others come first
  const next = () => (nextRequest() || nextPetition() || lineEnded() ? null : nextBirth());

  const { show, clear } = mustAnswer('birthWindow', next, (birth) => {
    const { sex } = person(birth.child);
    $('birthText').textContent = 'The Gods smile upon you. A new baby ' + (sex === 'f' ? 'girl' : 'boy') + ' has been born from ' +
      birth.father + ' and ' + birth.mother + '. What shall we call them?';
    $('birthName').value = '';
    $('birthSurname').textContent = surnameFor(birth).trim();
    $('birthProblem').textContent = '';
  }, (birth) => { $('birthProblem').textContent = nameChild(birth, $('birthName').value) || ''; });

  $('btnRandomName').addEventListener('click', () => {
    const birth = nextBirth();
    const { sex, power } = person(birth.child);
    $('birthName').value = randomName(sex, power, surnameFor(birth), $('birthName').value);
    $('birthProblem').textContent = '';
  });

  onChange(show);

  Object.assign(window.PHALANX, { showBirth: show, clearBirth: clear });
})();

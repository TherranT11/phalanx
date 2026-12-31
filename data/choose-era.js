/*
 * Puts one era's content in play: the one the address asks for, or else 395 AD. The map
 * is built from it as the page loads, so changing era loads the page again.
 */
(() => {
  const { ERAS, eraInAddress } = window.EMPIRE_ERAS;
  const era = eraInAddress() || ERAS.find((e) => e.id === 'fall-of-the-empire');
  const { data, provinces, people, tribes, senate = null, assets = null, annals = null } = window.EMPIRE_CONTENT[era.id];
  window.EMPIRE_ERAS.era = era;
  data.campaign.year = era.year;
  window.EMPIRE_DATA = { ...window.EMPIRE_GEOGRAPHY, ...data };
  window.EMPIRE_PROVINCES = provinces;
  window.EMPIRE_PEOPLE = people;
  window.EMPIRE_TRIBES = tribes;
  window.EMPIRE_ASSETS = { content: assets }; // null where there are none
  window.EMPIRE_ANNALS = { content: annals }; // the same
  window.EMPIRE_SENATE = { content: senate }; // null where there is none
})();

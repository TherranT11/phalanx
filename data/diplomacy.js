/*
 * The two great coalitions, and who belongs to them. The rules are in game/diplomacy.js.
 * Who is at war with whom is under `fronts` in data/officers.js.
 *
 * members: nation: [the turn it joins, the turn it leaves], counted from 0 in the spring of
 *   1789, or null for the end if nobody has left yet. The head never leaves.
 */
window.CONTENT.diplomacy = {
  coalitions: [
    {
      id: 'french', name: 'French Coalition', head: 'france',
      members: {
        austria: [0, 12], // allies since 1756, until France declares war
        spain: [0, 15], naples: [0, 15], duchies: [0, 15] // Bourbon cousins, until Louis XVI dies
      }
    },
    {
      id: 'british', name: 'British Coalition', head: 'britain',
      members: {
        hanover: [0, null], prussia: [0, null], dutch: [0, null], portugal: [0, null],
        austria: [12, null], sardinia: [14, null]
      }
    }
  ]
};

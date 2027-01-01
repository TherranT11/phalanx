# Crowns and Cannon

A strategy game of politics, war and trade in Europe, North Africa and the near East, from the
spring of 1789. Choose one of 33 nations, then who you are in it: anyone from the monarch down to
a lieutenant or an innkeeper.

**Play it:** https://therrant11.github.io/phalanx/ (a desktop browser is needed)

So far you can choose someone, meet their family, travel, and watch history unfold season
by season up to the winter of 1792. Everyone has three actions a season, grows older, and can marry. Business owners,
officers, generals, politicians and ministers have a full set of them, and rulers deal with other nations. Armies march
and fight by themselves, in the wars of history and those that rulers begin. Battles in your own nation are reported to you. The online world is not open yet.

Plain HTML, CSS and JavaScript: open `index.html` in a browser. There is nothing to install or build.

## What is where

| Folder | What it holds |
| --- | --- |
| `data/` | Content: nations and cities, people, names and posts, coastlines and mountains |
| `game/` | The world and its people, put together from `data/`, and saved campaigns |
| `map/` | The camera, and drawing the map |
| `ui/` | The screens, windows and cards |
| `checks/` | Plays through the game in a real browser: `node checks/run.js` (needs Playwright) |

## Changing things

- **Cities, nations and their colours:** `data/nations.js`.
- **Real people:** `data/people.js`. Give someone a line under their standing.
- **Who is related to whom:** `data/families.js`. Invented people get invented families.
- **Legacy:** `legacy` in `data/names.js` for each post, and `legacyOf` in `data/people.js` for
  particular people.
- **What each campaign opens with:** `data/openings.js`.
- **Buildings, farms, ports and shipyards:** `data/assets.js`.
- **What actions cost and earn, and how far ships sail:** `data/actions.js`.
- **Ranks, wars and the odds of a fight:** `data/officers.js`.
- **Standing armies, their generals, uniforms and flags:** `data/armies.js`.
- **How far armies march, their zones, battle cards, National Morale, sieges, new armies, rulers' orders and what generals' actions do:** `data/battles.js`.
- **Growing old, and marriage:** `data/marriage.js`.
- **National Treasuries, what armies cost, and Manpower:** `data/treasury.js`.
- **What politicians and ministers can do, laws and offices:** `data/politics.js`.
- **Factions, their leaders and Support, and marches:** `data/factions.js`.
- **Coalitions, Goodwill, and what war and peace cost:** `data/diplomacy.js`. The wars of history are under `fronts` in `data/officers.js`, and players who rule can change them.
- **Everybody's Wealth, Influence and Command to begin with:** `data/stats.js`.
- **Unrest in each province, how big revolts are, and the rebels' flags:** `data/unrest.js`, and `unrest` in `data/timeline.js`.
- **Events, and who dies or rises because of them:** `data/timeline.js`.
- **The French Revolution, 1789 to 1800:** every event, choice, vote and ending is in `data/revolution.js`. To change how
  often Napoleon takes power, change the `votes` of `brumaire` and `crown` there.
- **Invented people:** `data/names.js` has the posts each nation fills, and the names used. They
  come out the same every time. Changing a list of names changes who they are, and a saved
  campaign as someone who is gone can no longer be loaded.
- **The name of the game:** `TITLE` in `game/state.js`, and the title and heading in `index.html`.
- **Shapes:** `data/shapes.js` and `data/coastlines.js` are generated, so do not edit them by hand.

Files are plain scripts, loaded in the order listed at the bottom of `index.html`. Each adds its
functions to `window.GAME`, and can use only those loaded before it. Map data is from Natural Earth
(public domain).

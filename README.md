# Crowns and Cannons

A map of Europe, North Africa and the near East in 1900: 27 nations and 133 provinces, each
province with a capital and two smaller cities. Choose a great power and one of its offices, such as
the Foreign Minister of Austria-Hungary. Each season, do the work of that office in the Cabinet, and
end the season. The game holds every other office.

**See it:** https://therrant11.github.io/phalanx/ (a desktop browser is needed)

Click a province to see its flag, nation, capital and minor cities, and the
name of the nation to see its government, population and strength. Click an army, then right-click on land
to march it there. Drag to move, scroll to zoom, or use the arrow keys, + and −. Plain HTML, CSS and JavaScript:
open `index.html` in a browser. There is nothing to install or build.

| File | What it holds |
| --- | --- |
| `data/nations.js` | Nations and their colours, provinces, cities, and the names of seas and rivers |
| `data/shapes.js`, `data/coastlines.js` | Borders and coasts. Generated, so do not edit them by hand |
| `data/mountains.js` | Mountain ridges |
| `data/flags.js` | The flags of 1900, simplified |
| `data/armies.js`, `images/` | The armies, where they start, and their pictures |
| `data/campaign.js` | Which powers and offices can be played |
| `data/production.js` | What the industry of the great powers works on |
| `data/directives.js` | The qualities of units, and the production directives |
| `data/diplomacy.js` | Alliances, wars, and foreign ambitions |
| `data/parliament.js` | The peoples of a nation, and the bills of its Head of Government |
| `data/crown.js` | The decrees of the Head of State, the matters on their desk, and who else could be minister |
| `data/welcomes.js` | What each character is told when their campaign begins |
| `data/war.js` | Battles, battle cards, occupation, and the costs of peace |
| `data/navy.js` | Ships, fleets, seas, and battles at sea |
| `data/world-events.js` | What happens in the world of its own accord |
| `data/war-office.js` | War plans, conscription and mobilization |
| `data/commanders.js` | The generals who lead the armies, and the admirals |
| `data/characters.js` | The prominent characters of the great powers |
| `data/statistics.js` | Government, population, stability, industry, resources and manpower of each nation |
| `game/` | The rules of the campaign: seasons, production and directives |
| `ui/` | What lies over the map: the card of what is chosen, the Cabinet and the start menu |
| `map/` | The camera, drawing the map and its armies, and moving around it |
| `checks/run.js` | Opens the map in a real browser and tries it, in two parts at the same time: `node checks/run.js` (needs Playwright) |

Files are plain scripts, loaded in the order listed at the bottom of `index.html`. Map data is from
Natural Earth (public domain).

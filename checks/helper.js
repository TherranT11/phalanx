/*
 * Shared by every check: opens the game in a real browser and reports results.
 *
 * ev('...') runs code inside the game. Everything on window.PHALANX is in reach
 * by name, plus the shorthands listed in SHORTHANDS below.
 */
const os = require('os');
const path = require('path');
const { chromium } = require('playwright');

const PAGE = 'file://' + path.join(__dirname, '..', 'index.html');
const SHOTS = process.env.SHOTS || os.tmpdir(); // where screenshots go

function installEval() {
  const SHORTHANDS = {
    game: ['armies', 'characters', 'marching', 'carting', 'turn', 'player', 'needsDraw'],
    picked: ['army', 'character'],
    hovered: []
  };
  let scope = null;
  const build = () => {
    scope = Object.create(window.PHALANX);
    for (const [holder, names] of Object.entries(SHORTHANDS)) {
      for (const name of names) {
        Object.defineProperty(scope, name, {
          get: () => window.PHALANX[holder][name],
          set: (v) => { window.PHALANX[holder][name] = v; }
        });
      }
    }
    scope.hitTest = document.createElement('canvas').getContext('2d');
  };
  window.runInGame = (code) => {
    if (!scope) build();
    return new Function('scope', 'code', 'with (scope) { return eval(code); }')(scope, code);
  };
}

/** Runs the part of a check named on the command line, such as `node checks/armies.js ui`. */
module.exports = async function check(steps) {
  const part = process.argv[2];
  const browser = await chromium.launch();
  let failed = false;
  try {
    const pg = await browser.newPage({ viewport: { width: 1500, height: 900 } });
    pg.setDefaultTimeout(6000);
    pg.on('pageerror', (e) => { failed = true; console.log('FAIL page error', e.stack); });
    await pg.addInitScript(installEval);
    const wait = (ms) => pg.waitForTimeout(ms);
    await steps({
      part,
      pg,
      wait,
      ok(name, passed, detail) {
        if (!passed) failed = true;
        console.log(passed ? 'PASS' : 'FAIL', name, detail === undefined ? '' : JSON.stringify(detail));
      },
      ev: (code) => pg.evaluate((c) => window.runInGame(c), code),
      vis: (selector) => pg.isVisible(selector),
      txt: async (selector) => (await pg.innerText(selector)).replace(/\s*\n+\s*/g, ' | '),
      shot: (name) => pg.screenshot({ path: path.join(SHOTS, name + '.png') }),
      /** Advance the turn with the button, without watching the marches. */
      async turn() {
        await pg.click('#btnTurn');
        if (await pg.isVisible('#idleWindow')) await pg.click('#btnProceed');
        if (await pg.isVisible('#btnSkip')) await pg.click('#btnSkip');
      },
      /** On the character screen, begin as someone. */
      async begin(name) {
        await pg.click('.person:has-text("' + name + '")');
        await pg.click('#btnBegin');
      },
      async go(hash, { couriers = false, alone = false } = {}) {
        await pg.goto('about:blank');
        // Most give orders to a whole faction, not one character and their family. Set as the
        // rules load, so that it outlasts a refresh. Nor do most want a birth, whose window
        // would cover the page, nor deaths and weddings by chance.
        await pg.addInitScript(([only, births, lives]) => {
          let court;
          Object.defineProperty(window, 'EMPIRE_COURT', {
            configurable: true,
            get: () => court,
            set: (value) => { court = value; court.RULES.onlyYourself = only; if (!births) court.RULES.births.conceive = 99; if (!lives) { court.RULES.marriage.seeks = 0; court.RULES.oldAge.diesOn = 99; } }
          });
        }, [alone, process.argv[1].endsWith('births.js'), process.argv[1].endsWith('aging.js')]);
        // The year's events would hold up the turn as well
        if (!/(annals|wars)\.js$/.test(process.argv[1])) {
          await pg.addInitScript(() => {
            let annals;
            Object.defineProperty(window, 'EMPIRE_ANNALS', { configurable: true, get: () => annals, set: (value) => { annals = value; value.content = null; } });
          });
        }
        await pg.goto(PAGE + hash, { waitUntil: 'domcontentloaded' });
        await wait(800);
        // Most checks want armies to set out at once
        if (!couriers) await pg.evaluate(() => { window.EMPIRE_COURT.RULES.ordersByCourier = false; });
        // and a frontier where nobody raids, invades or asks for anything
        if (!/(diplomacy|frontier)\.js$/.test(process.argv[1])) {
          await pg.evaluate(() => window.runInGame('if (game.player) for (const t of TRIBES) for (const p of CAMPAIGN.powers) if (p.playable) setLevel(t, p, 3)'));
        }
        // Only the battle checks want battles; elsewhere a chance one would hold up the turn
        if (!process.argv[1].endsWith('battles.js')) {
          await pg.evaluate(() => { window.EMPIRE_BATTLE.RULES.meet = -1; });
        }
      }
    });
  } catch (e) {
    failed = true;
    console.log('FAIL', e.stack);
  } finally {
    await browser.close();
  }
  process.exitCode = failed ? 1 : 0;
};

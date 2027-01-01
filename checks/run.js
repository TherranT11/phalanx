/*
 * Runs every check: `node checks/run.js`, or name some: `node checks/run.js armies`.
 * Needs Node and Playwright with Chromium (`npm install --no-save playwright`).
 * The game itself needs none of this.
 */
const { execFile } = require('child_process');
const path = require('path');

const PARTS = {
  'armies': ['nav', 'ui', 'look'],
  'couriers': ['orders', 'exceptions', 'revolt'],
  'diplomacy': ['page', 'raids', 'war', 'settle', 'bribe', 'allies', 'envoys'],
  'governing': ['tax', 'develop', 'remit', 'merge'],
  'eras': ['choose', 'nations', 'map', 'rome', 'carthage', 'saves'],
  'household': ['choose', 'legate', 'ruler', 'nobody', 'death', 'offices', 'old'],
  'senate': ['page', 'votes', 'honors', 'others'],
  'marriage': ['ask', 'answer'],
  'births': ['rules', 'spacing', 'naming'],
  'aging': ['death', 'suitors', 'posts'],
  'assets': ['deal', 'yield'],
  'career': ['enlist', 'desert', 'battle', 'elections', 'consuls', 'suffetes', 'events'],
  'frontier': ['lands', 'defend', 'old'],
  'battles': ['rules', 'fight', 'command', 'chase', 'others'],
  'actions': ['limits', 'regent', 'cohorts', 'rival', 'money', 'patronage', 'legions'],
  'saves': ['heir', 'saves'],
  'characters': ['titles', 'people', 'west', 'farms'],
  'history': ['page', 'deeds'],
  'wars': ['envoys', 'conquest', 'fall', 'fallEra'],
  'turn': ['idle', 'march', 'filter'],
  'annals': ['laws', 'raids', 'war', 'omens', 'others', 'statutes', 'north', 'south'],
  'parthia': ['geo', 'ui'],
  'provinces-and-tabs': ['geo', 'bar', 'prov'],
  'supply': ['flow', 'starve', 'west'],
  'unrest': ['hunger', 'revolt', 'breakaway', 'relief', 'join']
};
const AT_ONCE = 4;

const wanted = process.argv.slice(2);
const jobs = Object.entries(PARTS)
  .filter(([name]) => !wanted.length || wanted.includes(name))
  .flatMap(([name, parts]) => parts.map((part) => [name, part]));

let passed = 0;
let failed = 0;

const run = ([name, part]) => new Promise((resolve) => {
  const file = path.join(__dirname, name + '.js');
  execFile(process.execPath, [file, part], { timeout: 90000 }, (error, stdout, stderr) => {
    const lines = stdout.split('\n');
    const good = lines.filter((l) => l.startsWith('PASS')).length;
    const bad = lines.filter((l) => l.startsWith('FAIL'));
    if (error && !bad.length) bad.push('FAIL stopped early: ' + (stderr || error.message));
    passed += good;
    failed += bad.length;
    console.log((bad.length ? '✗ ' : '✓ ') + name + ' ' + part + ': ' + good + ' passed');
    for (const l of bad) console.log('    ' + l);
    resolve();
  });
});

async function worker() {
  while (jobs.length) await run(jobs.shift());
}

Promise.all(Array.from({ length: AT_ONCE }, worker)).then(() => {
  console.log('\n' + passed + ' passed, ' + failed + ' failed');
  process.exitCode = failed || !passed ? 1 : 0;
});

// Headless JavaScriptCore simulation. No real input, rendering or audio.
// Run from the repo root with balance.js, runtime.js, lighting.js and effects.js loaded.
const noop = () => {};
const navigator = { userAgent: '', platform: '' };
const location = { search: '?test', protocol: 'file:' };
const matchMedia = () => ({matches: false});
const setTimeout = noop, requestAnimationFrame = noop;
const window = { navigator, addEventListener: noop };
const elements = new Map();
function element(id) {
  if (!elements.has(id)) {
    const classes = new Set(['hidden']);
    elements.set(id, {
      clientWidth: 390, clientHeight: 844, style: {}, lastElementChild: {},
      addEventListener: noop, appendChild: noop, setAttribute: noop,
      focus: noop, getContext: () => ({setTransform: noop}),
      classList: {
        add: c => classes.add(c), remove: c => classes.delete(c),
        contains: c => classes.has(c),
        toggle: (c, on) => on ? classes.add(c) : classes.delete(c)
      }
    });
  }
  return elements.get(id);
}
const document = {
  addEventListener: noop, getElementById: element, querySelectorAll: () => [],
  querySelector: id => id.startsWith('.popup') ? null : element(id)
};

function seed(value) {
  Math.random = () => {
    value = (Math.imul(value,1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}
seed(1);
eval(readFile('index.html').split('<script>')[1].split('</script>')[0]);
const game = window.__orbit;
const modes = ['easy', 'normal', 'hard', 'extreme'];
// Settle the camera before comparing relaunches at the same geometry.
game.start(); game.quiet(); game.step(300);
for (const mode of modes) {
  const times = [];
  for (let n = 1; n <= 60; n++) {
    seed(n);
    game.setDifficulty(mode);
    game.start();
    game.step(60*60);
    const run = game.snap();
    if (run.state !== 'over' || !run.hint) throw Error(mode + ' seed ' + n + ': check idle results');
    times.push(run.elapsed);
  }
  times.sort((a,b) => a-b);
  print(mode, 'coasting median (s)', ((times[29]+times[30])/2).toFixed(2));
}

// God Mode checks reachability and the finale sequence, not difficulty.
for (const mode of modes) {
  seed(233);
  game.dev({on:true, god:true, lvl:false, level:1});
  game.setDifficulty(mode);
  game.start();
  const visited = new Set();
  let fight = false;
  for (let tick=0; tick<1800; tick++) {
    const run = game.snap();
    visited.add(run.planetStage);
    if (run.boss === 'fight') fight = true;
    if (run.state === 'over') break;
    game.step(30);
  }
  const result = game.snap();
  if (visited.size !== 20 || !fight || !result.won || result.state !== 'over' || result.hint)
    throw Error(mode + ': incomplete progression or stale crash message');
  print(mode, '20 planets, Mothership fight and landing passed');
}

// Reload the real game with an isolated store to test upgrades from v1.
function assert(ok, message) { if (!ok) throw Error(message); }
const saved = OrbitRuntime.storage(true);
const legacy = ['orbit30','iron','cadet','pilot','ace','legend','half','ascend','win','winx'];
const oldAwards = Object.fromEntries(legacy.map((id,i) => [id, 100+i]));
saved.setItem('orbit.ach', JSON.stringify(oldAwards));
OrbitRuntime.storage = () => saved;
function reload() {
  elements.clear();
  eval(readFile('index.html').split('<script>')[1].split('</script>')[0]);
  return window.__orbit;
}
let g = reload();
assert(g.snap().ach === 10 && legacy.every(id => g.goal(id).earned), 'original achievements lost');
function run(mode='normal') {
  g.dev({on:false, god:false, lvl:false, level:1});
  g.setDifficulty(mode); g.start(); g.quiet();
}
run();
g.set({elapsed:15}); g.step(1);
g.sparkOnShip(); g.step(1); g.pause(true);
g = reload();
assert(g.goal('start').earned && g.goal('collector').progress === 1,'reload lost progress');
const restored = JSON.parse(saved.getItem('orbit.ach'));
assert(legacy.every(id => restored[id] === oldAwards[id]),'timestamps changed');
saved.setItem('orbit.ach','{}'); saved.setItem('orbit.progress','{}');
g = reload();
g.dev({on:true, god:true, lvl:true, level:20}); g.start(); g.step(5); g.pause(true);
assert(!g.snap().ach && !g.goal('ascend').progress, 'practice counted');
run();
assert([15,34,57,84,609].every((s,i)=>g.stageAt([1,2,3,4,19][i])===s),'normal pacing');
g.step(100);
g.shieldPickupOnShip(); g.step(1); g.hitNow();
g.set({elapsed:34}); g.step(1);
assert(g.goal('start').earned && !g.goal('clean').earned,'shield hit should break clean run');
run();
g.set({elapsed:34}); g.step(1);
assert(g.goal('clean').earned && g.goal('orbit30').earned,'clean start');
run('extreme');
for (let i=1;i<=4;i++) {
  g.shieldPickupOnShip(); g.step(1);
  assert(g.goal('full').earned === (i===4),'wrong shield cap');
}
run();
for(let i=1;i<=25;i++) {
  g.sparkOnShip(); g.step(1);
  assert(g.goal('chain').earned === (i>=8),'chain threshold');
  assert(g.goal('collector').earned === (i===25),'spark collection threshold');
}
run(); g.step(100);
for(let i=1;i<=10;i++) {
  g.rock(0.5,1); g.step(10); g.press(); g.step(45);
  assert(g.goal('close').earned === (i===10),'graze threshold ' + i);
}
for(const [i,mode] of modes.entries()) {
  run(mode);
  const goal = ['cadet','pilot','ace','legend'][i];
  assert(!g.goal(goal).earned,'other difficulty awarded ' + goal);
  g.set({elapsed:g.stageAt(4)}); g.step(1);
  assert(g.goal(goal).earned,'missing ' + goal);
}
g.set({elapsed:g.stageAt(19)+0.01,bossDelay:0});
for(let i=0;i<600 && g.snap().boss!=='fight';i++) { g.quiet(); g.step(1); }
assert(g.snap().boss==='fight' && !g.goal('win').earned, 'boss trigger');
g.set({bossTimer:0.01}); g.step(60*18);
assert(g.snap().won && g.snap().ach === 16, 'incomplete awards ' + g.snap().ach);
assert(g.runAwards().includes('Extreme Victor'), 'missing victory recap');
run();
assert(g.runAwards().length===0 && g.snap().ach===16,'relaunch lost records or kept recap');
print('16 achievements, prior saves, practice isolation and relaunch passed');

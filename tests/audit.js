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

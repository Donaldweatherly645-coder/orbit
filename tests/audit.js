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
      addEventListener(name,fn) { if(id==='equipNew') this[name]=fn; }, appendChild: noop, setAttribute: noop,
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
if (typeof RUN_ENDURANCE !== 'undefined' && RUN_ENDURANCE) {
  for (const mode of modes) {
    let wins=0, reachedBoss=0, timedOut=0;
    for (let i=1;i<=50;i++) {
      seed(i); game.setDifficulty(mode); game.start();
      for (let n=0;n<12000;n++) {
        const r=game.snap();
        if (r.state==='finale') { game.step(900); break; }
        if (r.state!=='play') break;
        if (game.canCoast(0.32)===false) game.press();
        game.step(9);
      }
      const end=game.snap();
      if (end.planetStage===19) reachedBoss++;
      if (end.won) wins++;
      if (end.state==='play') timedOut++;
    }
    print(mode,'of 50 runs, planet 20',reachedBoss,'wins',wins,'timeouts',timedOut);
  }
}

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
  let fight = false, arrival = 0;
  for (let tick=0; tick<3200; tick++) {
    const run = game.snap();
    visited.add(run.planetStage);
    if (!arrival && run.planetStage === 19) arrival = run.elapsed;
    if (run.boss === 'fight') fight = true;
    if (run.state === 'over') break;
    game.step(30);
  }
  const result = game.snap();
  if (visited.size !== 20 || !fight || !result.won || result.state !== 'over' || result.hint)
    throw Error(mode + ': incomplete progression or stale crash message');
  print(mode, 'planet 20 at', arrival.toFixed(1), 'seconds, 20 planets, Mothership fight and landing passed');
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
g.set({score:g.stageAt(1)}); g.step(1);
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
assert([800,1800,3050,4600,76650].every((s,i)=>g.stageAt([1,2,3,4,19][i])===s),'normal pacing');
g.step(100);
g.shieldPickupOnShip(); g.step(1); g.hitNow();
g.set({elapsed:34, score:g.stageAt(2)}); g.step(1);
assert(g.goal('start').earned && !g.goal('clean').earned,'shield hit should break clean run');
run();
g.set({elapsed:34, score:g.stageAt(2)}); g.step(1);
assert(g.goal('clean').earned && g.goal('orbit30').earned,'clean start');
run('extreme');
for (let i=1;i<=4;i++) {
  g.shieldPickupOnShip(); g.step(1);
  assert(g.goal('full').earned === (i===4),'wrong shield cap');
}
run();
g.pause(true); g.setDifficulty('hard'); g.pause(false);
g.set({score:g.stageAt(4)}); g.step(1);
assert(!g.goal('ace').earned && !g.goal('pilot').earned,'mixed difficulty award');
for(const [i,mode] of modes.entries()) {
  run(mode);
  const goal = ['cadet','pilot','ace','legend'][i];
  assert(!g.goal(goal).earned,'other difficulty awarded ' + goal);
  g.set({score:g.stageAt(4)}); g.step(1);
  assert(g.goal(goal).earned,'missing ' + goal);
}
run();
for(let i=1;i<=25;i++) {
  g.sparkOnShip(); g.step(1);
  assert(g.goal('chain').earned === (i>=9),'chain threshold');
  assert(g.goal('collector').earned === (i===25),'spark collection threshold');
}
run(); g.step(100);
for(let i=1;i<=10;i++) {
  g.rock(0.5,1); g.step(10); g.press(); g.step(45);
  assert(g.goal('close').earned === (i===10),'graze threshold ' + i);
}
run('extreme');
g.set({elapsed:181, score:g.stageAt(19),bossDelay:0});
for(let i=0;i<600 && g.snap().boss!=='fight';i++) { g.quiet(); g.step(1); }
assert(g.snap().boss==='fight' && !g.goal('win').earned, 'boss trigger');
g.set({bossTimer:0.01}); g.step(60*18);
assert(g.snap().won && g.snap().ach === 16, 'incomplete awards ' + g.snap().ach);
assert(g.runAwards().includes('Extreme Victor'), 'missing victory recap');
run();
assert(g.runAwards().length===0 && g.snap().ach===16,'relaunch lost records or kept recap');
print('16 achievements, prior saves, practice isolation and relaunch passed');

run();
g.step(60*120);
assert(g.snap().score===0 && g.snap().planetStage===0,'time awarded points');
for(let i=0;i<6;i++) { g.sparkOnShip(); g.step(1); }
assert(g.snap().score===750 && !g.snap().planetStage,'early transition');
g.sparkOnShip(); g.step(1);
assert(g.snap().score===910 && g.snap().planetStage===1,'overflow lost');
g.sparkOnShip(); g.step(1);
assert(g.snap().score===1097,'planet and chain bonus');
for(let i=1;i<19;i++) {
  assert(g.stageAt(i+1)-g.stageAt(i)>g.stageAt(i)-g.stageAt(i-1),'flat cost');
  assert(OrbitBalance.sparkValue(i,0)>OrbitBalance.sparkValue(i-1,0),'flat payout');
}
g.pause(true); g.setDifficulty('extreme'); g.pause(false);
assert(g.snap().mixed && g.snap().score===1097 && g.snap().planetStage===1,'mode switch lost progress');
g.expireSpark(); g.step(1); g.sparkOnShip(); g.step(1);
assert(g.snap().score===1207,'expired spark should reset only the bonus');
run('normal'); g.set({score:g.stageAt(19),bossDelay:0});
for(let i=0;i<600 && g.snap().boss!=='fight';i++) { g.quiet(); g.step(1); }
g.set({bossTimer:30, shields:2});
g.pause(true); g.setDifficulty('extreme'); g.pause(false); g.pause(true);
assert(g.snap().progress.endsWith('35s'),'boss charge lost on mode change');
g.set({shields:4}); g.setDifficulty('easy'); g.pause(false);
assert(g.snap().shields===2,'new shield cap ignored');
print('Score gates, rising payouts, chain expiry, overflow and mode switch passed');

// Sample natural attack schedules and a simple reaction pilot. No invincibility for pilot runs.
for (const [i,mode] of modes.entries()) {
  run(mode);
  const warn = [0.85,0.7,0.55,0.45][i];
  for (const speed of [92,380]) {
    assert(g.warningAt(warn+0.01,speed)===0,'warning began early');
    assert(Math.abs(g.warningAt(warn/2,speed)-0.5)<0.001,'warning speed drift');
  }
  for(const [width,height] of [[390,844],[844,390],[720,320],[375,667]]) {
    Object.assign(element('field'),{clientWidth:width,clientHeight:height});
    g.resize();
    assert(g.bossView().gap>16 && g.bossView().top>0,'boss outside safe area');
  }
  Object.assign(element('field'),{clientWidth:390,clientHeight:844}); g.resize();
  seed(400+i);
  g.dev({on:true,god:true,lvl:true,level:20}); g.start();
  const phases=new Set();
  let beamCount=0,beam=false,shot=false;
  for(let n=0;n<1000 && g.snap().state==='play';n++) {
    g.step(6);
    const view=g.bossView();
    if(g.snap().boss!=='fight') continue;
    phases.add(view.phase);
    if(view.shots) shot=true;
    if(view.beam && !beam) beamCount++;
    beam=view.beam;
    assert(!beam || view.phase>=2,'beam during opening');
  }
  print(mode,'boss phases',phases.size,'beams',beamCount,'shots',shot);
  assert(phases.size===3 && beamCount>0 && shot,'missing encounter mechanic');
  const times=[];
  let flips=0;
  for(let trial=1;trial<=20;trial++) {
    seed(trial); g.dev({on:false, god:false,lvl:false}); g.start();
    for(let n=0;n<600 && g.snap().state==='play';n++) {
      if(!g.canCoast(0.32)) { g.press(); flips++; }
      g.step(9);
    }
    times.push(g.snap().elapsed);
  }
  times.sort((a,b)=>a-b);
  print(mode,'active pilot median',((times[9]+times[10])/2).toFixed(2),'seconds, flips',flips);
  assert(flips>0,'pilot never reversed');
}
run();
for(let n=2;n<=20;n++) {
  g.set({score:g.stageAt(n-1)}); g.step(1);
  const want=['echo','chrono','moon','nova','last'].slice(0,Math.min(5,Math.floor(n/3)));
  assert(g.rewards().join()===want.join(),'reward schedule '+n);
}
saved.setItem('orbit.best','12345'); saved.setItem('orbit.scores','{}');
g=reload();
for(const [i,mode] of modes.entries()) {
  run(mode); g.set({score:100+i}); g.hitNow();
  assert(g.snap().best===100+i,'wrong mode record');
}
run(); g.pause(true); g.setDifficulty('easy'); g.pause(false);
g.set({score:456}); g.hitNow();
g=reload();
assert(saved.getItem('orbit.best')==='12345' && JSON.parse(saved.getItem('orbit.scores')).mixed===456,'record migration');
for(const [i,mode] of modes.entries()) { run(mode); assert(g.snap().best===100+i,'mode record lost'); }
print('Warning times, boss clearance, milestone rewards and separate records passed');

// Isolate a new player, then compare saved progression before and after each practice option.
const keys=['scores','best','ach','progress','buffs','career'];
for(const key of keys) saved.setItem('orbit.'+key,['scores','progress','ach','career'].includes(key)?'{}':'0');
const progressSnapshot=()=>JSON.stringify(keys.map(k=>saved.getItem('orbit.'+k)));
g=reload();
run();
for(let i=0;i<5;i++){g.sparkOnShip();g.step(1);}
assert(g.snap().career===600 && g.snap().score===600,'spark total');
g.hitNow(); g.step(10);
assert(g.snap().best===600 && g.snap().career===600,'double credit on death');
element('equipNew').click();
assert(g.snap().trail===1,'equip first trail from results');
g=reload(); run();
assert(g.snap().trail===1,'lost selected trail');
assert(g.snap().career===600 && g.snap().score===0 && g.snap().best===600,'retry lost points');
g.sparkOnShip();g.step(1);g.pause(true);g.backToMenu();
assert(g.snap().career===700 && g.snap().best===600,'quit changed best or lost career');
const beforePractice=progressSnapshot();
for(const config of [{god:false,lvl:false,level:1},{god:false,lvl:true,level:1},
    {god:false,lvl:true,level:12},{god:true,lvl:false,level:1},{god:true,lvl:true,level:20}]) {
  g.dev({on:true,...config});g.start();g.quiet();
  assert(g.snap().devRun,'practice switch alone must disable records');
  g.set({elapsed:190});g.step(1);
  for(let i=0;i<26;i++){g.sparkOnShip();g.step(1);}
  g.pause(true);g.setDifficulty('extreme');g.pause(false);
  if(config.god) {
    g.set({score:g.stageAt(19),bossDelay:0});g.step(60*8);
    g.set({bossTimer:0.01});g.step(60*15);
    assert(g.snap().won,'god mode victory');
  } else {
    for(let j=0;j<10 && g.snap().state==='play';j++){g.hitNow();g.step(60);}
    assert(g.snap().state==='over','practice crash');
  }
  assert(!g.snap().ach && !g.goal('collector').earned && !g.runAwards().length &&
    progressSnapshot()===beforePractice && g.snap().career===700,'practice changed player records');
}
g=reload();run();
g.set({score:799,shields:2});g.sparkOnShip();g.step(1);
assert(g.snap().score===1149 && g.snap().career===1050,'full shield bonus');
assert(g.goal('start').earned,'practice blocked a real award');
run();g.step(100);g.rock(0.5,1);g.step(10);g.press();g.step(45);
assert(g.snap().career===1055 && g.snap().score===5,'near miss credit');
run();g.set({score:g.stageAt(19),bossDelay:0});
for(let i=0;i<600 && g.snap().boss!=='fight';i++){g.quiet();g.step(1);}
g.quiet();g.set({shields:2,bossTimer:0.01});const preWin=g.snap();
g.step(60*15);
assert(g.snap().won && g.snap().score-preWin.score===3500 && g.snap().career-preWin.career===3500,'victory accounting');
print('Lifetime totals, scored retry, five Practice configurations and bonus accounting passed');

for(const mode of modes) {
  run(mode); g.set({nextShield:OrbitBalance.FIRST_SHIELD[mode],nextSlow:OrbitBalance.FIRST_SLOW[mode]});
  const shieldTick=Math.round(60*OrbitBalance.FIRST_SHIELD[mode]),slowTick=Math.round(60*OrbitBalance.FIRST_SLOW[mode]);
  g.step(shieldTick-1);assert(!g.snap().shieldOut && !g.snap().shieldsGot,'early shield');g.step(1);
  assert(g.snap().shieldOut || g.snap().shieldsGot===1,'missing shield');
  g.step(slowTick-shieldTick-1);assert(!g.snap().slowOut && !g.snap().slowsGot,'early slow');g.rock(3,1);g.step(1);
  assert(g.snap().slowOut || g.snap().slowsGot===1,'missing slow');
  const s=g.snap();
  assert(s.nextSlow>=0.85*OrbitBalance.SLOW_DIFF[mode] && s.nextSlow<=1.15*OrbitBalance.SLOW_DIFF[mode],'slow interval');
  run(mode);g.set({nextShield:0,nextSlow:0});g.step(1);
  const cooldown=g.snap().nextShield;
  assert(cooldown>=0.85*OrbitBalance.SHIELD_DIFF[mode] && cooldown<=1.15*OrbitBalance.SHIELD_DIFF[mode],'shield interval');
  g.step(149);assert(!g.snap().slowOut && !g.snap().slowsGot,'pickup clustering');g.rock(3,1);
  g.step(2);assert(g.snap().slowOut || g.snap().slowsGot===1,'pickup timer stalled');
  run(mode);g.set({shields:g.snap().shieldMax,nextShield:1});g.step(120);
  assert(!g.snap().shieldOut && g.snap().nextShield===1,'full shield timer');
  g.hitNow();g.hitNow();assert(g.snap().shields===g.snap().shieldMax-1,'simultaneous damage');
  g.step(61);assert(g.snap().shieldOut || g.snap().shieldsGot===1,'shield timer did not resume');
}
for (const mode of modes) {
  run(mode);
  g.set({nextSlow:0}); g.step(300);
  assert(!g.snap().slowOut && !g.snap().slowsGot,'hourglass spawned on empty ring');
  g.rock(3,1); g.step(1);
  assert(g.snap().slowOut && !g.slowActive(),'expected visible hourglass before danger');
  g.step(42);
  assert(g.slowActive() && g.snap().slowsGot===1,'approaching rock pickup failed');
  run(mode); g.set({nextShield:8}); g.slowPickupOnShip(); g.step(1);
  assert(g.snap().slowT===3 && g.snap().slowsGot===1,'empty field pickup must activate immediately');
  g.step(85);
  assert(g.snap().state==='play' && g.snap().shieldsGot===1 && g.slowActive(),'slow did not open shield route');
  run(mode); g.sparkAhead(1.35); g.rock(2.05,1); g.set({nextShield:0}); g.step(90);
  assert(g.snap().state==='play' && g.snap().shieldsGot===1 && g.snap().shields===0 && g.snap().score>=100,'shield did not protect spark route');
  run(mode); g.set({nextSpark:1.7}); g.shieldPickupOnShip(); g.step(85);
  assert(g.snap().score===100 && g.snap().nextSpark>2,'early spark duplicated');
  run(mode); g.slowPickupOnShip(); g.step(1); g.start();
  assert(!g.slowActive() && g.snap().timeScale===1,'slow motion leaked across runs');
}
print('Danger-timed spawn, immediate hourglass, shield rescue and protected spark passed');
for(const duration of [3,5]) {
  run();if(duration===5)g.grant('chrono');
  g.slowPickupOnShip();g.step(1);
  const begin=g.snap();
  assert(begin.slowT===duration,'slow duration');
  g.step(60); const mid=g.snap();
  assert(mid.timeScale<0.44 && mid.timeScale>=0.4 && Math.abs(mid.angle-begin.angle-OrbitBalance.SPEED)<1e-6,'time scaling');
  g.pause(true);g.step(300);assert(g.snap().slowT===mid.slowT,'pause drained slow');g.pause(false);
  g.step((duration-1)*60-1);assert(g.slowActive(),'early expiry');
  g.step(1);assert(!g.slowActive(),'late expiry');g.step(60);assert(g.snap().timeScale>0.99,'speed recovery');
}
run();g.grant('last');g.grant('chrono');g.set({slowT:0.1});g.hitNow();
assert(g.snap().slowT===5,'Last Stand did not refresh slow motion');
print('Pickup cadence, shield capacity, slow motion, pause, Chrono and Last Stand passed');

// Silent routing checks. Only URL labels enter this fake context.
const starts = [];
let releaseEasy;
globalThis.fetch = async url => ({ok:true, arrayBuffer: async () => url});
const param = new Proxy({value:0}, {get:(o,k) => o[k] ?? noop});
function mockNode() {
  return new Proxy({
    connect:noop, disconnect:noop,
    start(time) { if (this.loop === true) starts.push({url:this.buffer.url,time,node:this}); },
    stop(time) { this.until = time; }
  }, {get:(o,k) => o[k] ?? param});
}
window.AudioContext = class {
  constructor() {
    this.sampleRate = 1; this.currentTime = 1; this.state = 'running';
    for (const name of ['Gain','Delay','BiquadFilter','ConstantSource','BufferSource',
      'DynamicsCompressor','Convolver','Oscillator']) this['create'+name] = mockNode;
  }
  addEventListener() {}
  async suspend() { this.state = 'suspended'; }
  async resume() { this.state = 'running'; }
  createBuffer() { return {getChannelData:()=>[]}; }
  decodeAudioData(url,resolve) {
    const done = () => resolve({url,duration:180});
    if (url.includes('crossing')) releaseEasy = done;
    else done();
  }
};
async function routing() {
  const settle = async () => { for(let i=0;i<20;i++) await Promise.resolve(); };
  const lastIs = part => starts[starts.length-1].url.includes(part);
  g = reload();
  g.unlockAudio(); await settle();
  assert(lastIs('ready-for-launch'),'wrong title track');
  run('normal'); await settle();
  assert(lastIs('phase-eight') && starts[0].node.until <= starts[1].time,'menu handoff');
  g.pause(true); g.setDifficulty('hard'); g.pause(false); await settle();
  assert(starts.length===2 && !g.paused(),'shared track restarted');
  g.setDifficulty('easy'); await settle();
  g.setDifficulty('extreme'); await settle();
  releaseEasy(); await settle();
  assert(starts.length===3 && lastIs('last-save-point'),'stale decode took over');
  g.pause(true); g.setDifficulty('easy'); await settle();
  assert(g.snap().audio==='suspended' && starts.length===3,'changed while paused');
  g.pause(false); await settle();
  assert(lastIs('crossing') && g.snap().musicPlaying,'resume mismatch');
  g.hitNow(); await settle();
  assert(g.snap().state==='over','expected crash');
  g.setDifficulty('normal'); await settle();
  assert(lastIs('phase-eight') && starts.length===5,'results switch');
  g.start(); await settle();
  assert(starts.length===5,'duplicate on retry');
  g.pause(true); g.backToMenu(); await settle();
  assert(lastIs('ready-for-launch') && !g.snap().musicOn,'return to title');
  print('Silent track routing passed');
}
routing().catch(e=>{print(e,e.stack);quit(1);});

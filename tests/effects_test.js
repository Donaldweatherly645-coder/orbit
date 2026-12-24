// JavaScriptCore, without a browser. Use the real effects and save adapter.
(() => {
  function assert(ok, reason) { if (!ok) throw new Error(reason); }
  const stages = [], calls = [];
  globalThis.OrbitLight = {planet(g,x,y,r,p,i) { stages.push(i); }};
  const g = new Proxy({}, {get: (_, name) => (...args) => {
    calls.push(name);
    if (name === 'createRadialGradient') return { addColorStop() {} };
  }});
  const fx = OrbitEffects.create(false);
  fx.transform(4);
  fx.advance(0.3);
  fx.drawPlanet(g,0,0,50,{5:{core:'#ffffff'}},5);
  assert(stages.join() === '4,5' && calls.includes('clip'), 'planet reveal missing');
  fx.advance(0.6);
  stages.length = 0;
  fx.drawPlanet(g,0,0,50,{5:{core:'#ffffff'}},5);
  assert(stages.join() === '5', 'previous surface remained');
  fx.explode(3,4,20,'#ffffff',0.1);
  calls.length = 0;
  fx.draw(g,[]);
  assert(!calls.includes('fillRect'), 'premature ignition');
  fx.advance(0.15);
  fx.draw(g,[]);
  assert(calls.includes('fillRect'), 'no blast');
  for (let i=0;i<50;i++) fx.explode(i,i,20,'#FFFFFF');
  assert(fx.blasts.length === 12, 'unbounded effect count');
  fx.advance(1);
  assert(!fx.blasts.length, 'expired blasts');
  fx.explode(3,4,20,'#FFFFFF'); fx.reset();
  assert(!fx.blasts.length, 'effects leaked into relaunch');
  const reduced = OrbitEffects.create(true);
  stages.length = 0;
  reduced.transform(4);
  reduced.explode(0,0,12,'#ffffff');
  reduced.drawPlanet(g,0,0,50,{5:{core:'#ffffff'}},5);
  assert(!reduced.blasts.length && stages.join() === '5', 'reduced motion');
  const saved = [];
  globalThis.window = {orbitRecords:{'orbit.best':'42'},webkit:{messageHandlers:{orbit:{postMessage(m){saved.push(m);}}}}};
  const storage = OrbitRuntime.storage(false);
  assert(storage.getItem('orbit.best') === '42', 'native read');
  storage.setItem('orbit.best',99);
  storage.setItem('orbit.best',99);
  OrbitRuntime.storage(true).setItem('orbit.best',100);
  assert(saved.length === 1 && saved[0].value === '99' && storage.getItem('orbit.best') === '99','isolated writes');
  print('Effects, reduced motion and native save adapter passed');
})();

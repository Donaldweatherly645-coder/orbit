// Run with jsc balance.js lighting.js tests/lighting_test.js.
// Check actual pixel buffers without requiring a GPU or a browser.
const window = {};
const queue = [];
const setTimeout = task => queue.push(task);
let latest, builds = 0;
const document = {
  createElement() {
    builds++;
    const context = {
      createImageData: (w, h) => ({data: new Uint8ClampedArray(w*h*4)}),
      putImageData(image) { this.last = image; }
    };
    return { getContext: () => context };
  }
};
const g = {
  createRadialGradient: () => ({addColorStop() {}}),
  fillRect() {}, beginPath() {}, arc() {}, stroke() {},
  drawImage(buffer) { latest = buffer.getContext().last.data; }
};
function assert(value, message) { if (!value) throw new Error(message); }
const stages = OrbitBalance.PLANET_STAGES;
const draw = i => OrbitLight.planet(g,0,0,50,stages,i);
Math.random = () => { throw new Error('lighting changed gameplay randomness'); };
OrbitLight.sky(g,700,700);
assert(latest[(160*320+160)*4+3] === 0, 'sky obscures center');
const fingerprints = new Set();
for (let i=0; i<stages.length; i++) {
  draw(i);
  const pixels = latest, count = builds;
  draw(i);
  assert(builds === count && latest === pixels, 'texture rebuilt each frame');
  const n = Math.sqrt(pixels.length/4);
  assert(pixels[3] === 0 && pixels[(n*n/2+n/2)*4+3] === 255, 'invalid silhouette');
  let hash = 0, day = 0, night = 0;
  for (let p=0; p<pixels.length; p+=4) {
    const light = pixels[p]+pixels[p+1]+pixels[p+2];
    hash = (Math.imul(hash,31)+light)|0;
    if (p/4%n + Math.floor(p/4/n) < n) day += light;
    else night += light;
  }
  assert(day > night, 'light direction reversed at stage ' + i);
  fingerprints.add(hash);
  while (queue.length) queue.shift()();
}
assert(fingerprints.size === stages.length, 'duplicate surfaces');
print(stages.length + ' distinct planet textures passed');

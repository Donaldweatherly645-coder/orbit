// Lighting for Orbit. All noise is spatial, never a draw from the gameplay RNG.
const OrbitLight = (() => {
  'use strict';
  const clamp = x => Math.max(0, Math.min(1, x));
  const smooth = x => x * x * (3 - 2 * x);
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const table = new Float32Array(65536);
  for (let i = 0; i < table.length; i++) {
    let v = Math.imul(i ^ 0x29ad, 0x45d9f3b);
    v = Math.imul(v ^ (v >>> 16), 0x45d9f3b);
    table[i] = ((v ^ (v >>> 16)) >>> 0) / 2147483648 - 1;
  }
  function noise(x, y) {
    const a = Math.floor(x), b = Math.floor(y), i = a + b * 256;
    const s = smooth(x - a), t = smooth(y - b);
    return (table[i & 65535] * (1-s) + table[(i+1) & 65535] * s) * (1-t)
      + (table[(i+256) & 65535] * (1-s) + table[(i+257) & 65535] * s) * t;
  }
  function terrain(x, y) {
    let sum = 0, amp = 0.56;
    for (let i = 0; i < 6; i++) {
      sum += amp * noise(x, y);
      const next = 1.64*x - 1.24*y + 13;
      y = 1.24*x + 1.64*y + 37;
      x = next;
      amp *= 0.55;
    }
    return sum;
  }

  // Orthographic sphere. Each row uses the preceding row for relief shading.
  function surface(pixels, size, palette, stage) {
    const day = rgb(palette.core), ground = rgb(palette.mid), night = rgb(palette.edge);
    const above = new Float32Array(size);
    const lava = stage >= 2 && stage <= 6, clouds = stage >= 9;
    const heat = [0,0,0.16,0.4,0.72,1,0.86][stage] || 0;
    for (let j = 0; j < size; j++) {
      const y = (2*j+1)/size - 1;
      let left = 0;
      for (let i = 0; i < size; i++) {
        const x = (2*i+1)/size - 1, rr = x*x + y*y;
        if (rr >= 1) continue;
        const z = Math.sqrt(1-rr);
        const a = x/(0.58+z), b = y/(0.58+z);
        const px = 5*a + 17 + stage*0.34, py = 5*b + 43;
        const warp = terrain(px, py);
        const h = terrain(px*2.3 + warp*1.8, py*2.3 + warp*2.1);
        const relief = (2*h - left - above[i]) * (clouds ? 0.18 : 1.25);
        left = above[i] = h;
        const sun = -0.64*x - 0.59*y + 0.49*z;
        const lit = smooth(clamp(0.41 + sun*0.94));
        const rim = (1-z)**3;
        const latitude = y - x*(0.15 + 0.23*Math.cos(stage));
        const storm = stage >= 13 ? 0.8 * Math.sin(6*a + 5*b + warp*4) : 0;
        const band = Math.sin((18+stage%5*4)*latitude + warp*(stage%3+5) + h*1.9 + stage + storm*4);
        const rock = 0.48 + warp*0.65 + h*0.6;
        const albedo = clouds ? 0.44 + band*0.22 + warp*0.52 + h*0.35 : rock;
        const key = clamp(sun + relief) * (0.6 + clamp(albedo)*0.84);
        const crack = clamp(1 - Math.abs(warp + h*0.32 - 0.09)*13);
        const vein = lava ? heat * (crack*crack + 0.23*clamp(1-4*Math.abs(warp+h*0.32-0.09))) : 0;
        const sparkle = clouds ? clamp((band+0.7*h-0.78)*2.8) * 0.38
          : stage >= 7 ? crack*0.65 : 0;
        const air = rim * (0.35 + lit*0.8) + 0.14*(1-z)*lit;
        const offset = (j*size+i)*4;
        for (let k=0; k<3; k++) {
          const base = ground[k] * (0.32 + clamp(albedo)*0.74);
          const light = base + key * (day[k]*1.1 - base*0.62);
          const shade = night[k]*0.72 + base*(clouds ? 0.23 : 0.09);
          const sky = k===2 ? 235 : k===1 ? 196 : 120;
          const value = shade*(1-lit) + lit*light + air*(0.55*day[k]+0.45*sky)
            + vein*(k===0 ? 255 : k===1 ? 143 : 39) + sparkle*day[k]
            + 61*Math.pow(clamp(sun), 12)*(0.7+h);
          // Roll bright reflections off smoothly instead of clipping to white.
          pixels[offset+k] = value <= 170 ? value : 170 + 85*(1-Math.exp((170-value)/105));
        }
        pixels[offset+3] = 255 * clamp((1-rr)*size*0.25);
      }
    }
  }

  const textures = new Map();
  function texture(palette, stage) {
    if (textures.has(stage)) return textures.get(stage);
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d'), image = g.createImageData(c.width, c.height);
    surface(image.data, c.width, palette, stage);
    g.putImageData(image, 0, 0);
    if (textures.size >= 4) textures.delete(textures.keys().next().value);
    textures.set(stage, c);
    return c;
  }
  function planet(g, x, y, r, stages, stage) {
    const p = stages[stage], globe = texture(p, stage);
    const haze = g.createRadialGradient(x, y, r*0.96, x, y, r*1.48);
    haze.addColorStop(0, p.limb);
    haze.addColorStop(0.28, p.core+'1c');
    haze.addColorStop(1, p.core+'00');
    g.fillStyle = haze;
    g.fillRect(x-r*1.5, y-r*1.5, r*3, r*3);
    g.drawImage(globe, x-r, y-r, 2*r, 2*r);
    // Only the sunward limb catches the bright glint.
    g.beginPath(); g.arc(x,y,r,Math.PI*0.92,Math.PI*1.58);
    g.lineWidth = r*0.014; g.strokeStyle = '#d4f4ffb0'; g.stroke();
    // Warm the next material away from the planet transition.
    if (stages[stage+1] && !textures.has(stage+1) && pending !== stage+1) {
      pending = stage+1;
      const prepare = () => {
        if (pending !== stage+1) return;
        texture(stages[stage+1], stage+1);
        pending = -1;
      };
      if (window.requestIdleCallback) window.requestIdleCallback(prepare);
      else setTimeout(prepare, 300);
    }
  }
  let pending = -1;

  // Low-contrast dust along the outskirts. Keep the orbit itself dark.
  let dust;
  function sky(g, w, h) {
    if (!dust) {
      dust = document.createElement('canvas');
      dust.width = dust.height = 320;
      const skyCtx = dust.getContext('2d'), image = skyCtx.createImageData(320,320);
      for (let y=0; y<320; y++) for (let x=0; x<320; x++) {
        const a = x/160-1, b = y/160-1;
        const bend = terrain(3*a+11, 3*b+55);
        const mist = terrain(7*a+11+bend*2, 8*b+9+bend*2);
        const lane = Math.abs(b + a*0.72 + bend*0.48);
        const edge = smooth(clamp((Math.hypot(a,b)-0.48)*2.1));
        const k = (y*320+x)*4;
        image.data[k] = 99 + 72*a;
        image.data[k+1] = 130 - 38*a;
        image.data[k+2] = 235;
        image.data[k+3] = 88*edge*clamp(0.56+mist)*clamp(1-lane*1.45);
      }
      skyCtx.putImageData(image,0,0);
    }
    g.drawImage(dust,0,0,w,h);
  }

  // Metallic hull with a narrow specular edge and dark underside.
  function hull(g, ry, angry=false) {
    const paint = g.createLinearGradient(0,-ry,0,ry);
    paint.addColorStop(0, angry ? '#ffbda6' : '#dcfff6');
    paint.addColorStop(0.2, angry ? '#954657' : '#538a85');
    paint.addColorStop(0.48, '#182539');
    paint.addColorStop(0.54, angry ? '#ed6470' : '#77dec0');
    paint.addColorStop(0.61, '#21374a');
    paint.addColorStop(1, '#090f1d');
    return paint;
  }
  return { planet, hull, sky };
})();

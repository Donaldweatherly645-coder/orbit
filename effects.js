// Time comes from the game clock, so the transition freezes when paused.
const OrbitEffects = (() => {
  function create(reduced) {
    const blasts = [];
    let previous = -1, age = 0;
    function explode(x, y, r, color, delay = 0) {
      if (reduced) return;
      if (blasts.length >= 12) blasts.shift();
      blasts.push({ x, y, r, color, t: -delay });
    }
    function advance(dt) {
      if (previous >= 0 && (age += dt) >= 0.88) previous = -1;
      for (let i = blasts.length - 1; i >= 0; i--) {
        if ((blasts[i].t += dt) >= 0.56) blasts.splice(i, 1);
      }
    }
    function drawPlanet(g, x, y, r, stages, current) {
      if (previous < 0) {
        OrbitLight.planet(g, x, y, r, stages, current);
        return;
      }
      const p = age / 0.88;
      const radius = r * 1.52 * (1 - (1-p)**2);
      OrbitLight.planet(g, x, y, r, stages, previous);
      g.save();
      g.beginPath(); g.arc(x, y, radius, 0, 2*Math.PI); g.clip();
      OrbitLight.planet(g, x, y, r, stages, current);
      g.restore();
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = (1-p)*0.8;
      g.strokeStyle = stages[current].core;
      g.lineWidth = r * 0.06;
      g.beginPath(); g.arc(x, y, radius, 0, 2*Math.PI); g.stroke();
      g.restore();
    }
    function draw(g, parts) {
      if (!parts.length && !blasts.length) return;
      g.save();
      g.globalCompositeOperation = 'lighter';
      for (const b of blasts) {
        if (b.t < 0) continue;
        const f = b.t/0.56, radius = b.r*(0.14+0.86*(1-(1-f)**3));
        const halo = g.createRadialGradient(b.x,b.y,0,b.x,b.y,radius);
        halo.addColorStop(0, '#fff8e0');
        halo.addColorStop(0.28, b.color);
        halo.addColorStop(1, b.color+'00');
        g.globalAlpha = (1-f)**3;
        g.fillStyle = halo;
        g.fillRect(b.x-radius,b.y-radius,2*radius,2*radius);
        g.globalAlpha = (1-f)**2;
        g.lineWidth = b.r*0.04*(1-f);
        g.strokeStyle = b.color;
        g.beginPath(); g.arc(b.x,b.y,radius,0,2*Math.PI); g.stroke();
      }
      g.lineCap = 'round';
      for (const p of parts) {
        g.globalAlpha = Math.min(1, p.life*1.6);
        if (!reduced && p.vx*p.vx+p.vy*p.vy > 900) {
          g.strokeStyle = p.color;
          g.lineWidth = p.r*0.75;
          g.beginPath(); g.moveTo(p.x,p.y);
          g.lineTo(p.x-p.vx*0.045, p.y-p.vy*0.045); g.stroke();
        }
        g.fillStyle = !reduced && p.life>0.65 ? '#fff6de' : p.color;
        g.fillRect(p.x-p.r/2,p.y-p.r/2,p.r,p.r);
      }
      g.restore();
    }
    return {
      setReduced(value) { reduced = value; if (value) { previous = -1; blasts.length = 0; } },
      blasts, explode, advance, drawPlanet, draw,
      transform(stage) { if (!reduced) { previous = stage; age = 0; } },
      reset() { blasts.length = 0; previous = -1; age = 0; }
    };
  }
  return { create };
})();

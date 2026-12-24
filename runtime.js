// Plain script so opening index.html directly still works.
const OrbitRuntime = (() => {
  'use strict';

  // Keep the existing 60 Hz tuning. Limit catch-up to six ticks after a stall.
  function clock(update) {
    const step = 1 / 60;
    let remainder = 0;
    function advance(seconds) {
      remainder += Math.max(0, Math.min(seconds, 6 * step));
      while (remainder + 1e-10 >= step) {
        remainder -= step;
        update(step);
      }
    }
    return { advance, reset() { remainder = 0; } };
  }

  // Preserve positions relative to the planet and time to impact.
  // Angles, angular velocities and timers are already independent of scale.
  function reframe(oldX, oldY, x, y, scale, groups) {
    for (const group of groups) for (const obj of group) {
      if (!obj) continue;
      if ('x' in obj) obj.x = x + (obj.x - oldX) * scale;
      if ('y' in obj) obj.y = y + (obj.y - oldY) * scale;
      for (const key of ['vx', 'vy', 'r', 'hoverR', 'maxR']) {
        if (key in obj) obj[key] *= scale;
      }
    }
  }

  // Never read or write player records from the regression page.
  function storage(testing) {
    if (!testing && window.orbitRecords && window.webkit?.messageHandlers?.orbit) {
      const records = window.orbitRecords;
      return {
        getItem(key) { return records[key] ?? null; },
        setItem(key, value) {
          if (records[key] === String(value)) return;
          records[key] = String(value);
          window.webkit.messageHandlers.orbit.postMessage({key, value: records[key]});
        }
      };
    }
    if (!testing) {
      try { return window.localStorage; } catch (_) { /* private browsing */ }
    }
    const data = new Map();
    return {
      getItem(key) { return data.has(key) ? data.get(key) : null; },
      setItem(key, value) { data.set(key, String(value)); }
    };
  }
  return { clock, reframe, storage };
})();

const OrbitBalance = (() => {
  'use strict';
  /* ---------- difficulty ---------- */
  // "normal" matches the game's original, un-tuned numbers exactly.
  const DIFF = {
    easy:   { label: 'EASY',   speedBase: 92,  speedRamp: 1.6, speedCap: 240, cadenceBase: 1.45, cadenceFloor: 0.42, cadenceRamp: 0.008, dualAt: 65, dualChance: 0.18, initialDelay: 1.8 },
    normal: { label: 'NORMAL', speedBase: 108, speedRamp: 2.3, speedCap: 300, cadenceBase: 1.25, cadenceFloor: 0.34, cadenceRamp: 0.011, dualAt: 48, dualChance: 0.28, initialDelay: 1.5 },
    hard:   { label: 'HARD',   speedBase: 122, speedRamp: 2.7, speedCap: 330, cadenceBase: 0.82, cadenceFloor: 0.15, cadenceRamp: 0.018, dualAt: 14, dualChance: 0.5, initialDelay: 0.9 },
    extreme:{ label: 'EXTREME',speedBase: 138, speedRamp: 3.2, speedCap: 380, cadenceBase: 0.55, cadenceFloor: 0.09, cadenceRamp: 0.024, dualAt: 5,  dualChance: 0.62, initialDelay: 0.6 },
  };
  // UFOs: a turret-style hazard that hovers, charges up, then fires a
  // straight shot at wherever the ship was the instant it finished
  // charging. spawnEvery/fireEvery are [min,max] second ranges.
  const UFO_DIFF = {
    easy:    { spawnEvery: [22, 30], chargeTime: 0.75, shotSpeed: 165, fireEvery: [3.2, 4.2], lifespan: 9,  maxAlive: 1 },
    normal:  { spawnEvery: [16, 24], chargeTime: 0.6,  shotSpeed: 195, fireEvery: [2.6, 3.6], lifespan: 11, maxAlive: 1 },
    hard:    { spawnEvery: [10, 16], chargeTime: 0.48, shotSpeed: 230, fireEvery: [2.0, 2.8], lifespan: 13, maxAlive: 2 },
    extreme: { spawnEvery: [6, 10],  chargeTime: 0.38, shotSpeed: 260, fireEvery: [1.5, 2.2], lifespan: 15, maxAlive: 3 },
  };
  // UFO escalation: more sightings the further out you get. Each tier has
  // a start (planet 1) and end (planet 20) and moves smoothly between them.
  //   aliveEnd  -- most UFOs on screen at once by planet 20 (starts at UFO_DIFF.maxAlive)
  //   rate      -- [start, end] fire budget: max UFO shots per second, ALL
  //                UFOs combined. This is the hard ceiling that keeps it
  //                fair -- more UFOs means more angles, never more shots
  //   inFlight  -- [start, end] most UFO shots in the air (or charging) at once
  // Then the budget shrinks by up to 40% while lots of debris is inbound,
  // so a heavy asteroid wave and a heavy volley never stack.
  const UFO_SCALE = {
    easy:    { aliveEnd: 3, rate: [0.35, 0.8], inFlight: [2, 3] },
    normal:  { aliveEnd: 4, rate: [0.45, 1.1], inFlight: [2, 4] },
    hard:    { aliveEnd: 5, rate: [0.85, 1.6], inFlight: [3, 5] },
    extreme: { aliveEnd: 6, rate: [1.6,  2.4], inFlight: [4, 6] },
  };
  const DEBRIS_HEAVY = 16;        // this much inbound debris counts as "full pressure"
  const lerp = (a, b, k) => a + (b - a) * k;
  // average seconds between shield pickups -- more frequent on harder
  // tiers, since there's more to survive and more UFOs to eat a hit from
  const SHIELD_DIFF = { easy: 26, normal: 22, hard: 17, extreme: 13 };
  // shields stack: each pickup adds a layer (up to shieldMax()) and each hit
  // peels exactly one off -- see shieldAbsorb.
  // most shield layers you can hold, by difficulty
  const SHIELD_CAP = { easy: 2, normal: 2, hard: 3, extreme: 4 };
  // slow motion: an hourglass pickup that slows every hazard (not the ship)
  // for SLOW_TIME seconds, then eases time back to full speed
  const SLOW_DIFF = { easy: 32, normal: 28, hard: 24, extreme: 20 };
  const SLOW_TIME = 3, SLOW_SCALE = 0.4;
  const SLOW_AFTER_PLANET = 8;
  const PLANET_CLEAR_TIME = 1.0;   // s: a new planet clears hazards this close (in travel time) to the orbit
  const PLANET_GRACE = 0.6;        // s: hits ignored right after a new planet   // seconds: no hourglass spawns this soon after a new planet

  // The finale. A few seconds after the planet reaches its final form, the
  // UFOs' mothership arrives and parks above the orbit. You can't shoot it:
  // the planet is charging a cannon, and you have to outlast the mothership
  // until the charge is full (time: seconds). Its four turrets charge and
  // fire aimed shots like the UFOs do, and every few seconds it paints a red
  // arc on the orbit where you're heading and then burns it with a beam --
  // flip away before it fires. Halfway through it gets angrier: everything
  // comes faster. When the charge is full the planet fires a giant laser,
  // the mothership blows apart, and your ship flies down and lands.
  // fireEvery/beamEvery are [min,max] second ranges; arc is the beam's
  // half-width in radians; cadence stretches the gap between debris.
  const BOSS_DIFF = {
    easy:    { time: 45, fireEvery: [2.8, 3.8], beamEvery: [6.5, 8.5], warn: 1.4,  arc: 0.42, cadence: 2.2 },
    normal:  { time: 60, fireEvery: [2.2, 3.2], beamEvery: [5, 7],     warn: 1.15, arc: 0.48, cadence: 1.9 },
    hard:    { time: 60, fireEvery: [1.7, 2.5], beamEvery: [4, 5.5],   warn: 1.0,  arc: 0.52, cadence: 1.7 },
    extreme: { time: 70, fireEvery: [1.3, 1.9], beamEvery: [3.2, 4.5], warn: 0.85, arc: 0.56, cadence: 1.5 },
  };
  const BOSS_DELAY = 8, BOSS_ARRIVE = 3.2, BEAM_BURN = 0.7, ENRAGE = 0.75;
  const LASER_CHARGE = 0.9, LASER_BOOM = 2.0, LASER_END = 3.8, LAND_TIME = 4.2, LAND_HOLD = 2.2;
  const BOSS_BONUS = 2500, SHIELD_BONUS = 500;

  // planet progression: the planet visibly transforms through 20 stages the
  // longer you survive -- geological, then crystalline/bioluminescent, then
  // cosmic, then stellar/mythic. Rings, moons, and a pulsing corona unlock
  // progressively alongside the palette, so later stages don't just look
  // different, they look genuinely more elaborate. Same 20-stage ladder on
  // every difficulty -- only the pace differs (see STAGE_THRESH below).
  const PLANET_STAGES = [
    { label: 'DORMANT',       core: '#6E5C37', mid: '#3A3324', edge: '#141A2B', limb: 'rgba(168,203,230,.22)', seam: 'rgba(110,92,55,.5)',  glow: 0,  rings: 0, moons: 0, corona: 0 },
    { label: 'STIRRING',      core: '#7A6E5A', mid: '#443F33', edge: '#141522', limb: 'rgba(168,203,230,.26)', seam: 'rgba(130,120,95,.5)', glow: 2,  rings: 0, moons: 0, corona: 0 },
    { label: 'WARMING',       core: '#A56B3C', mid: '#4E2C17', edge: '#160F0A', limb: 'rgba(255,170,90,.26)',  seam: 'rgba(165,107,60,.52)',glow: 4,  rings: 0, moons: 0, corona: 0 },
    { label: 'IGNITING',      core: '#C97A3C', mid: '#5A2E16', edge: '#160E0A', limb: 'rgba(255,154,60,.28)',  seam: 'rgba(201,122,60,.55)',glow: 7,  rings: 0, moons: 0, corona: 0 },
    { label: 'SMOLDERING',    core: '#E06A34', mid: '#7A2410', edge: '#180805', limb: 'rgba(255,110,60,.32)',  seam: 'rgba(224,106,52,.58)',glow: 9,  rings: 0, moons: 0, corona: 0 },
    { label: 'MOLTEN',        core: '#FFB25C', mid: '#B33A1E', edge: '#210A06', limb: 'rgba(255,120,60,.4)',   seam: 'rgba(255,178,92,.6)', glow: 12, rings: 0, moons: 0, corona: 0 },
    { label: 'CRACKING',      core: '#FF9E6B', mid: '#9C3A5C', edge: '#1C0A18', limb: 'rgba(255,140,120,.42)', seam: 'rgba(120,220,220,.4)',glow: 14, rings: 1, moons: 0, corona: 0 },
    { label: 'CRYSTALLIZING', core: '#7EE8D8', mid: '#2C7A82', edge: '#0A1E24', limb: 'rgba(126,232,216,.42)', seam: 'rgba(180,255,240,.5)',glow: 15, rings: 1, moons: 0, corona: 0 },
    { label: 'LUMINOUS',      core: '#8CFFB0', mid: '#1F9E6E', edge: '#062018', limb: 'rgba(140,255,176,.45)', seam: 'rgba(200,255,220,.55)',glow:16, rings: 1, moons: 1, corona: 0 },
    { label: 'ELECTRIC',      core: '#9EC6FF', mid: '#3A4FCF', edge: '#0A0E2A', limb: 'rgba(158,198,255,.48)', seam: 'rgba(220,230,255,.55)',glow:17, rings: 1, moons: 2, corona: 0 },
    { label: 'NEBULOUS',      core: '#D89CFF', mid: '#6E2FA8', edge: '#180A28', limb: 'rgba(216,156,255,.5)',  seam: 'rgba(240,210,255,.55)',glow:18, rings: 2, moons: 2, corona: 0 },
    { label: 'AURORIC',       core: '#B8FFD9', mid: '#3FA87A', edge: '#0C2418', limb: 'rgba(184,255,217,.5)',  seam: 'rgba(190,140,255,.5)',glow: 19, rings: 2, moons: 2, corona: 1 },
    { label: 'PRISMATIC',     core: '#FFC2E8', mid: '#8C5FD9', edge: '#180F2E', limb: 'rgba(255,194,232,.5)',  seam: 'rgba(160,200,255,.55)',glow:20, rings: 2, moons: 3, corona: 1 },
    { label: 'RADIANT',       core: '#FFEFB0', mid: '#E0A93C', edge: '#241708', limb: 'rgba(255,239,176,.55)', seam: 'rgba(255,220,140,.6)',glow: 22, rings: 2, moons: 3, corona: 2 },
    { label: 'STELLAR',       core: '#FFFDE8', mid: '#FFC94C', edge: '#2A1C08', limb: 'rgba(255,253,232,.58)', seam: 'rgba(255,220,140,.62)',glow:24, rings: 3, moons: 3, corona: 2 },
    { label: 'SUPERNOVA',     core: '#FFF2D6', mid: '#FF6A3C', edge: '#2A0A06', limb: 'rgba(255,140,90,.6)',   seam: 'rgba(255,220,180,.65)',glow:27, rings: 3, moons: 3, corona: 3 },
    { label: 'CELESTIAL',     core: '#E8EBFF', mid: '#5A6FE0', edge: '#0A0C24', limb: 'rgba(180,190,255,.6)',  seam: 'rgba(230,235,255,.65)',glow:29, rings: 3, moons: 4, corona: 3 },
    { label: 'EMPYREAN',      core: '#FFF6D0', mid: '#FFD24C', edge: '#241A06', limb: 'rgba(255,236,160,.62)', seam: 'rgba(255,246,208,.68)',glow:31, rings: 3, moons: 4, corona: 4 },
    { label: 'TRANSCENDENT',  core: '#F2E9FF', mid: '#8C5FD9', edge: '#1A0F2E', limb: 'rgba(200,150,255,.55)', seam: 'rgba(230,200,255,.68)',glow:34, rings: 4, moons: 4, corona: 4 },
    { label: 'ASCENDANT',     core: '#FFFFFF', mid: '#C9A8FF', edge: '#140A28', limb: 'rgba(255,255,255,.65)', seam: 'rgba(255,220,255,.72)',glow:38, rings: 4, moons: 5, corona: 5 },
  ];
  // Stages track how long you've survived, not raw score: score snowballs
  // with the spark multiplier, which made early stages fly by every few
  // seconds for anyone chaining sparks. "Progress" is seconds alive plus a
  // small bonus per spark caught, so good play still speeds things up, but
  // only by a bit. On NORMAL each stage costs 15s of progress at first,
  // stretching to ~42s near the top, so the final form lands around the
  // 8-10 minute mark: a real achievement, but within reach. EASY stretches
  // the ladder a little; HARD and EXTREME shrink it, since their runs are
  // shorter and far more intense.
  const SPARK_PROGRESS = 1;   // seconds of progress per spark caught
  const STAGE_PACE = { easy: 1.1, normal: 1, hard: 0.85, extreme: 0.75 };
  function buildThresholds(pace) {
    const n = PLANET_STAGES.length - 1; // 19 gaps
    const th = [0];
    let cum = 0;
    for (let i = 0; i < n; i++) {
      // Bring the first evolution forward. From the fourth gap on, use
      // the original cadence. Round cumulative time, not individual gaps.
      const gap = i < 3 ? 15 + 4*i : 24 + 18 * (i / (n - 1));
      cum += gap * (i === 0 ? Math.min(1, pace) : pace);
      th.push(Math.round(cum));
    }
    return th;
  }
  const STAGE_THRESH = {
    easy:    buildThresholds(STAGE_PACE.easy),
    normal:  buildThresholds(STAGE_PACE.normal),
    hard:    buildThresholds(STAGE_PACE.hard),
    extreme: buildThresholds(STAGE_PACE.extreme),
  };
  function stageFor(diff, s) {
    const th = STAGE_THRESH[diff];
    let idx = 0;
    for (let i = 1; i < th.length; i++) if (s >= th[i]) idx = i;
    return idx;
  }

  // ambient backdrop: EXTREME's psychedelic blobs, generalized so every
  // difficulty gets a version of it, scaled to stay "appealing, not
  // overwhelming" on the easier tiers. extreme's numbers here reproduce
  // its original, already-shipped look exactly (all multipliers at 1).
  const BG_DIFF = {
    easy:    { blobs: 3, sat: 55, lightIn: 48, lightOut: 42, alpha: 0.24, hueSpeedMul: 0.4, radiusMul: 0.8,  driftMul: 0.55, vigIn: 0.5,  vigMid: 0.22 },
    normal:  { blobs: 4, sat: 72, lightIn: 55, lightOut: 48, alpha: 0.34, hueSpeedMul: 0.6, radiusMul: 0.88, driftMul: 0.7,  vigIn: 0.55, vigMid: 0.24 },
    hard:    { blobs: 5, sat: 88, lightIn: 60, lightOut: 52, alpha: 0.44, hueSpeedMul: 0.8, radiusMul: 0.95, driftMul: 0.85, vigIn: 0.58, vigMid: 0.25 },
    extreme: { blobs: 6, sat: 95, lightIn: 62, lightOut: 55, alpha: 0.5,  hueSpeedMul: 1,   radiusMul: 1,    driftMul: 1,    vigIn: 0.6,  vigMid: 0.25 },
  };

  const SPEED = 2.15;        // rad/s
  /* ---------- snagged rocks ---------- */
  // Every few seconds, the next regular piece to reach the orbit gets
  // caught on it: it glows red there for a while, then cracks apart. Never
  // aimed and never extra -- it's an ordinary piece that lingers. It stays
  // longer than one lap of the ship (~2.9s), so a ship coasting in one
  // direction runs into it; an active player flips away, and with two up
  // bounces between them.
  // Per difficulty, one consistent set of knobs:
  //   every -- seconds between snags
  //   life  -- how long a caught rock stays. Always > one ship lap (~2.9s),
  //            so coasting still runs into it
  //   calm  -- only snag when no more than this many rocks are inbound, so
  //            heavy waves stay pure dodging (0 = no limit). Set to the
  //            quieter side of each tier's measured traffic (HARD: median
  //            ~24 inbound, EXTREME: ~38), so snags turn up in the lulls
  //   creep -- rad/s the caught rock slides along the orbit (0 = stays put),
  //            so the safe space keeps shifting
  // EASY/NORMAL lean on snags (their sparse debris is what let a ship
  // coast); HARD/EXTREME are dense already, so theirs are lighter -- and
  // EXTREME's creep instead of sitting still.
  const SNAG = {
    easy:    { every: 3.0, life: 4.5, calm: 0,  creep: 0 },
    normal:  { every: 3.0, life: 4.5, calm: 0,  creep: 0 },
    hard:    { every: 3.6, life: 3.0, calm: 20, creep: 0 },
    extreme: { every: 4.2, life: 3.0, calm: 34, creep: 0.32 },
  };
  const SNAG_SPACING = 1.2;   // radians: never snag this close to another, so you can't be boxed in
  return {
    DIFF, UFO_DIFF, UFO_SCALE, DEBRIS_HEAVY, lerp, SHIELD_DIFF,
    SHIELD_CAP, SLOW_DIFF, SLOW_TIME, SLOW_SCALE, SLOW_AFTER_PLANET, PLANET_CLEAR_TIME,
    PLANET_GRACE, BOSS_DIFF, BOSS_DELAY, BOSS_ARRIVE, BEAM_BURN, ENRAGE,
    LASER_CHARGE, LASER_BOOM, LASER_END, LAND_TIME, LAND_HOLD, BOSS_BONUS,
    SHIELD_BONUS, PLANET_STAGES, SPARK_PROGRESS, STAGE_PACE, STAGE_THRESH, stageFor,
    BG_DIFF, SPEED, SNAG, SNAG_SPACING
  };
})();

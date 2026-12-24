# Orbit

A single-button arcade game. Debris is falling toward the planet — the only thing you can do about it is reverse your orbit.

**[Play it →](https://donaldweatherly645-coder.github.io/orbit/)**

## How to play

Your ship is locked in a fixed orbit around the planet. Press the one button to flip which direction you're circling — that's the entire control scheme.

- **Dodge** debris by timing your flips so you're never where a piece lands.
- **Graze** debris closely without touching it for a five-point bonus when you move clear. A direct hit never awards a near miss.
- **Grab sparks** as they appear on the orbit ring to build a score multiplier — the longer your streak, the more each spark is worth.
- **Grab shields** to survive hits. Each shield absorbs one hit. A tenth of a second of protection prevents overlapping hits from stripping the whole stack at once. How many you can hold depends on the difficulty: 2 on EASY and NORMAL, 3 on HARD, 4 on EXTREME (shown as rings around your ship and dots in the HUD), with a red "SHIELD -1" / "SHIELD DOWN" flash so you always know where you stand.
- **Catch the violet hourglass** for three seconds of slow motion: every hazard crawls at 40% speed while your ship keeps full speed, then time eases back up to normal.
- **Watch for UFOs.** They hover nearby, glow, and charge up before firing a shot straight at wherever you are the instant they finish charging. The further out you get, the more of them show up -- by the last planets before the Mothership, EASY can have 3 hovering at once and EXTREME up to 6. More UFOs means shots from more directions, not a wall of fire: UFOs share a fire budget (a cap on shots per second, growing gently with each planet), they never start charging at the same instant, only a few shots can be in the air at once, and they ease off while a heavy wave of debris is inbound.
- **Reach the next score target.** All difficulties use the same 20 planets. The first four targets are 800, 1,800, 3,050 and 4,600 points. Planet 20 takes 76,650. Surviving alone gives zero points. Excess points carry forward. Each spark starts at 100 points on planet 1 and gains 10 in base value per planet. Each consecutive catch adds 10% to the next spark, up to +90%. Letting a spark expire resets only the bonus. Debris pressure ramps with score and levels off if you stall.
- **Change difficulty from Pause.** Your score, planet, upgrades and cannon charge carry over. Shields are limited to the new mode’s capacity. A run played on multiple difficulties is marked Mixed. It can earn general awards and personal bests. Mode-specific awards require staying on that difficulty until earned.
- **Each planet gives a predictable reward.** A shockwave clears nearby threats. Each milestone below grants an upgrade for the rest of the run. On other planets, you gain one shield or 250 points if already full.

  | Upgrade | Planet | Effect |
  |---|---|---|
  | Hull Patch | Other | Restore one shield |
  | Chrono Core | 6 | Slow motion lasts 5s instead of 3, and the next hourglass arrives 30% sooner. Hourglasses get a rose halo |
  | Echo Shield | 3 | Every 10 near misses restores a shield. If your shields are full, one charge is banked (a ring around the dots) and paid out the moment you have room; only one can be banked |
  | Guardian Moon | 9 | A moon circles your ship and smashes one rock, then recharges for 5s. Rocks only |
  | Nova Pulse | 12 | Every 30s a shockwave clears rocks and shots near the planet, then shows how many it got |
  | Last Stand | 15 | Once per run, survive a fatal hit with no shields: the hit and the danger right around you are cleared, 0.8s of grace, and slow motion (3s, or 5s with Chrono Core) |

  Pause to review the upgrades you have earned. Shield slots, the slow-motion ring and Echo Shield dots indicate your current defenses.
- **Beat the Mothership.** Stay alive while the cannon charges for 45, 60, 60 or 70 seconds by difficulty. The opening teaches aimed turret fire. After 30% charge, dashed sectors predict beam strikes. At 70% the reactor opens and attacks accelerate. The cannon fires automatically and awards 2,500 points plus 500 per remaining shield. A short forecast checks possible escape routes before new shots and beams. It cannot guarantee every combination is avoidable.
- **Watch for snagged rocks.** Every few seconds, one of the falling rocks gets caught on your orbit instead of passing through: it glows red there, then cracks apart. It's not aimed at you and it's not an extra rock -- but it stays longer than it takes your ship to go all the way round, so you can't just coast in one direction. Flip away from it, and when two are up, bounce between them. They change with difficulty: on EASY and NORMAL they linger 4.5s; on HARD they last 3s and only appear in the quieter moments, so heavy waves stay pure dodging; on EXTREME the same, but they **creep** slowly along the orbit, so the safe space keeps shifting.
- An unshielded hit ends your run unless Last Stand or temporary protection saves you.

Each run uses a recorded song that loops for as long as you last: "Crossing the Meteor Belt" on EASY, "Phase Eight Pursuit" on NORMAL and HARD, and the faster, more intense "Last Save Point" on EXTREME. All three behave the same way, and all the songs are mastered to the same loudness. The title screen has its own song, "Ready for Launch": it starts with your first tap on the title screen (browsers don't allow sound before that), fades out when you launch, and the run's song begins the instant it has gone quiet -- the two are never heard at the same time. After a crash the run's song keeps playing under the results: relaunching keeps the same track in place when the selection still uses it. Changing to a different track on results switches it immediately. A change from Pause takes effect on resume. Normal and Hard share one song. Back to Main Menu fades the run track into Ready for Launch. After a win (whose finale ends the run's song), "Ready for Launch" returns on the results screen. The game still steers it: grabbing a buff (a shield, slow-mo or a planet upgrade) sparkles a bright shimmer over the top, and every new planet is announced by a cymbal crash and a quick fanfare, pitched to fit the song. The sound toggle in Pause or Settings, or `M`, mutes it along with the sound effects. Slow motion gets its own musical treatment: the song winds down like a tape slowing to a stop over about a second -- gently at first, then sinking -- with speed and pitch dropping together and just a touch of softening and room, so it still sounds like the same song, only slower -- and the game slows on the same curve. When slow motion ends, the song and the game snap back to full speed in under half a second so the pace never drags, and a cymbal crash lands the song back on its feet. A new planet reached mid-slow-mo saves its fanfare until the song is back up to speed.

| Input | Action |
|---|---|
| Click / Tap | Flip orbit direction |
| `Space`, `←`, `→`, `Enter` | Flip orbit direction |
| `M` | Toggle sound |
| `Esc` / `P` | Pause / resume |

The sky changes with difficulty and evolves every five planets. Incoming arcs fill as rocks approach. Each warning starts before the leading edge reaches the ship’s collision area, measured in hazard time.

| Mode | Setting | Warning |
|---|---|---|
| Easy | Deep space | 0.85s |
| Normal | Stellar nursery | 0.70s |
| Hard | Dying star | 0.55s |
| Extreme | Black hole | 0.45s |

Settings includes separate Music and Effects switches, High contrast, Less motion and the records for each difficulty. Mixed runs have their own best. Older shared scores remain listed as Previous overall.

**Lifetime points** stay on this device after a crash, a retry or a return to the menu. Each scored point counts once. Your next attempt starts at zero for planet targets and personal bests. The lifetime counter starts with this update because older saves only recorded selected results. Unlock Glacier at 500, Aurora at 2,500, Orchid at 10,000, Rose at 40,000 and Starlight at 100,000. Select a trail in Settings or equip it on the results screen. Colors have no gameplay advantage.

**Achievements** are grouped by Survival, Exploration, Mastery and Victory. Each goal requires one run. The panel shows the highest progress recorded on this device. Older unlocks keep their dates. Partial records begin with this version. A short notification appears in flight and results list all new awards.

| Achievement | Goal |
|---|---|
| First Orbit / Iron Nerves | Survive 30 seconds / 3 minutes |
| Getting Started | Reach planet 2 |
| Cadet / Pilot / Ace / Legend | Reach planet 5 on Easy / Normal / Hard / Extreme |
| Halfway There / Ascendant | Reach planet 10 / 20 |
| Close Call | Graze 10 rocks |
| Spark Collector | Collect 25 sparks |
| Chain Reaction | Catch 9 sparks in a row |
| Untouchable | Reach planet 3 without taking a hit, including shield hits |
| Fully Protected | Fill every shield slot at once |
| Mission Complete / Extreme Victor | Defeat the Mothership on any difficulty / Extreme |

**Practice** is in Settings on the title and results screens. Expand Practice and enable it to see two options.

- **INVINCIBLE** makes your ship invincible: hits pass straight through.
- **LEVEL SELECT** starts every run on the planet you pick with the ◀ ▶ buttons (it wraps, so planet 20 is one tap back from planet 1). You start with the upgrades the earlier planets would have given you. Planet 20 brings the Mothership in a few seconds after launch.

Each toggle stays as you left it, across runs and visits, until you switch it off. With Practice off, neither applies. Every launch with Practice enabled is marked Practice, even on Planet 1 with Invincible off. Temporary points let you advance through planets. These runs cannot change records, lifetime points, achievement progress or buff totals. The old address shortcuts still work: `?dev=boss` turns on level select at planet 20, `?dev=god` turns on god mode, and `?dev=boss,god` does both.

## Install it on your phone

Orbit works as a Home Screen app: it gets its own icon, opens full screen with no browser bars, and keeps working offline. On the title screen, **PLAY OFFLINE** installs it directly on Android, and on iPhone opens a short how-to (Apple doesn't let websites add themselves to the Home Screen).

- **iPhone / iPad (Safari):** open the game, tap **Share**, then **Add to Home Screen**.
- **Android (Chrome):** open the menu (⋮), then **Install app** or **Add to Home screen**.

Use the top-right sound control before play or the sound switch in Pause. During play, the upper strip shows score, shield slots, active spark bonus and the current planet. The cyan bar tracks your score toward the next target. At the finale it turns gold and tracks cannon charge.

**Pause:** during a run, the ❚❚ button in the top right (or `Esc` / `P`) pauses everything -- the game, every timer and all sound. Leaving the app mid-run pauses it too. **RESUME** picks up exactly where you left off, with sound as it was; **BACK TO MAIN MENU** ends the run (it isn't scored) and fades over to the menu song. On iPhone: On iOS 17 and later, music plays even with the silent switch on; on older iOS, flip the side switch off silent.

Pause to see your current planet and progress to the next one. After a crash, the results show the hazard that ended the run and a tip for the next attempt. A new personal best is marked above the difficulty buttons.

## Planet surfaces

![Orbit surface progression from Dormant to Ascendant](planet-surfaces.webp)

The preview shows each surface in play order, before rings, moons and atmosphere are drawn. The game generates its own textures in `lighting.js` and keeps up to four planet surfaces in memory. The preview is only used here.

## iPhone project

[Open the iPhone setup and test guide](ios/README.md). The Xcode target bundles the game for offline play and adds optional haptics, app-specific saves and interruption handling. Planet reveals, impact rings and engine sparks are shared with the browser game.

## Running it locally

Keep the project folder together. Open index.html directly or use a local server for offline and audio testing. No build step or packages are required.

- `balance.js` holds difficulty, planet progression, hazard and boss settings.
- `runtime.js` handles the 60 Hz simulation clock, resizing and save isolation. Catch-up is capped at 100 ms per frame.
- `styles.css` controls the interface. Game logic and drawing remain in `index.html`.
- `sw.js` caches the game and its supporting files for offline play.

```bash
open index.html
```

Or serve it if your browser is picky about local files:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Release checks

Before shipping: `python3 tests/check.py` (asset rules + service-worker scenarios) and `tests/regression.html` in a browser (gameplay, collisions, shields, run state, audio). See [tests/README.md](tests/README.md). If you replace a song's audio, run `python3 tests/check.py --fix` so installed copies pick it up.

## Tech

Vanilla HTML/CSS/JS, rendered on a `<canvas>`. No frameworks, no build tooling. Sound effects are synthesized at runtime with the Web Audio API; the soundtrack is four tracks played through the same mixer.

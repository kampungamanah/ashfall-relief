[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![make.fun rank](https://make.fun/badge/best-flight-game-20261219-1200/rank/kampungamanah/ashfall-relief.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![make.fun reward](https://make.fun/badge/best-flight-game-20261219-1200/reward/kampungamanah/ashfall-relief.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

# ASHFALL RELIEF: 12 sorties, 4 aircraft, 18 refits, 24 feats, 3 regions, 60 objectives — dusk volcanic rescue flying

A complete flight game in the browser: fly a twin-prop rescue aeroplane over a dusk
volcanic archipelago — ember rings, cargo airdrops, medevac pickups, water drops on
slope fires, night beacon chains and graded landings, with throttle discipline, ash
that eats engines, crosswind gusts, stalls, and a 6-part damage model. No downloads,
no network: open `game/index.html` (or run `node serve.ts`) and press FLY.

## How to play

Pick an aircraft, a difficulty (Calm is the first-open default) and a sortie in the
hangar, then press **FLY**. Each sortie is 5 objectives in order — the HUD banner and
the guidance arrow always show the live one, the minimap shows the whole chain.
Finish with a graded landing: centreline, sink rate and speed all count, and the
PAPI lights beside the threshold tell you the glidepath (2 white + 2 red is perfect).
Credits from objectives and landing grades buy 18 refits between sorties; 24 feats
track the career. Damage is billed at debrief, so bring her home clean.

- **Rings** — fly through the ember ring at its altitude.
- **Cargo drops** — press B over the glowing zone, 180–1400 ft.
- **Medevac pickups** — pass under 170 ft and under 95 kt.
- **Water drops** — press B over the fire.
- **Beacons** — pass near the light column in the dark.
- **Landing** — gear down (G), aligned, gentle sink; S grades pay best.

## Controls

| Input | Action |
|---|---|
| ↑ / ↓ | Pitch |
| ← / → or A / D | Bank |
| W / S (Shift / Ctrl trim, mouse wheel) | Throttle |
| Hold mouse | Steer toward the pointer |
| G | Landing gear |
| F | Flaps (lower stall, more drag) |
| B | Drop cargo / water |
| P | Pause |
| R | Restart sortie |
| M | Mute |

Touch buttons appear on small screens: pitch/bank pads, THR+/THR−, GEAR, FLAP, DROP, pause.

## The counts (all implemented, all in `game/src/data.js`)

- **12 sorties, 60 objectives** (5 each): First Light Run, Ash Drift Survey, Cargo to
  Kala Village, Medevac: Broken Ridge, Water on the Slopes, Night Beacon Chain, Storm
  Front Crossing, Short Field: Pebble Strip, Twin Crater Tour, Supply Line North,
  Ashfall Evacuation, The Long Ember.
- **4 aircraft** with distinct handling: Kestrel K-2 "Mule" (balanced), Albatross A-9
  (fast, thirsty), Pelican P-4 (tough short-field lifter), Dart D-1 "Ember" (agile, fragile).
- **18 refits**: engine tunes, ash filters, long-range tanks, lightweight frame,
  reinforced gear, flap servos, prop pitch kit, wing fences, sealed intakes, nav
  lights, cargo winch, water scoop, med bay kit, radar altimeter, storm windows,
  belly armour — every effect is real in the flight model.
- **24 feats**: from First Flight and Greased It (S landing) to Ember Legend
  (flawless final sortie) and Ashstorm Ace.
- **3 regions**: Ember Coast, Caldera Highlands, Night Shoals — distinct palettes,
  wind, ash density and runway lengths, each a seeded world of islands, twin volcano
  cones with lava, lit villages and ash banks.
- **3 difficulties**: Calm (default), Standard, Ashstorm — wind, ash damage, ring
  size, fuel burn, landing tolerance and pay all scale.

## Flight model

Fuel burn follows the throttle lever; below stall speed the nose drops and the frame
buffets; bank turns the nose; ash banks damage both engines (divert or push — filters
help); gusts shove you off course; damage is tracked in 6 parts (engine L, engine R,
wing, fuselage, gear, tail) and each part changes the handling. The lit 7-gauge panel
(airspeed, altimeter, compass, vertical speed, RPM L/R, fuel), big ALT/SPD/HDG
numerals, minimap, damage diagram and warnings are all drawn live. Sound is
synthesized WebAudio: engine drone, wind, chimes.

## Structure

- `game/index.html` — page, hangar/panel markup and styles.
- `game/src/data.js` — aircraft, regions, sorties, refits, feats, difficulties.
- `game/src/terrain.js` — seeded worlds, chase-view projection, terrain drawing, PAPI.
- `game/src/aircraft.js` — the twin-prop aeroplane, chase and side views.
- `game/src/physics.js` — flight model, damage, stall, landing grading.
- `game/src/missions.js` — objective chain, guidance, world markers.
- `game/src/panel.js` — HUD numerals, 7-gauge panel, minimap, warnings.
- `game/src/input.js` — keyboard, mouse and touch input.
- `game/src/audio.js` — synthesized engine/wind/chime audio.
- `game/src/debrief.js` — sortie scoring, career, feat evaluation.
- `game/src/main.js` — screens, render loop, screenshot states.

## Run

```sh
node serve.ts            # play at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the make.fun dossier
```

MIT licensed. All art is drawn in code; all code is original.

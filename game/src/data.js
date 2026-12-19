// ASHFALL RELIEF — career data: aircraft, regions, sorties, refits, feats, difficulties.
// Every countable promise in the README lives here so the counts can be grepped and checked:
// 12 sorties x 5 objectives = 60 objectives, 4 aircraft, 18 refits, 24 feats, 3 regions.

export const DIFFICULTIES = [
  { id: 'calm', name: 'Calm', desc: 'Gentle wind, kind ash, wide rings. First-open default.',
    windScale: 0.5, ashScale: 0.5, ringScale: 1.3, burnScale: 0.8, creditScale: 1.0, landTol: 1.4 },
  { id: 'standard', name: 'Standard', desc: 'The archipelago as it is. Honest wind and ash.',
    windScale: 1.0, ashScale: 1.0, ringScale: 1.0, burnScale: 1.0, creditScale: 1.25, landTol: 1.0 },
  { id: 'ashstorm', name: 'Ashstorm', desc: 'Brutal gusts, engine-eating ash, tight rings. Pays 1.6x.',
    windScale: 1.7, ashScale: 1.9, ringScale: 0.8, burnScale: 1.15, creditScale: 1.6, landTol: 0.75 },
];

export const AIRCRAFT = [
  { id: 'kestrel', name: 'Kestrel K-2 "Mule"', role: 'Balanced rescue twin',
    desc: 'The squadron workhorse. Forgiving stall, honest climb, carries everything.',
    maxSpeed: 165, cruise: 118, climb: 1450, stall: 62, fuel: 100, burn: 0.62,
    tough: 1.0, turn: 1.0, accel: 14, body: '#d8d3c3', accent: '#e8641e', wing: '#b9b2a0' },
  { id: 'albatross', name: 'Albatross A-9', role: 'Fast long-range twin',
    desc: 'Sleek and quick between islands. Drinks fuel and hates short strips.',
    maxSpeed: 205, cruise: 152, climb: 1650, stall: 74, fuel: 130, burn: 0.95,
    tough: 0.85, turn: 0.85, accel: 17, body: '#cfd8e2', accent: '#2e7fb8', wing: '#aebbc9' },
  { id: 'pelican', name: 'Pelican P-4', role: 'Tough short-field lifter',
    desc: 'Slow, stubborn, lands on a beach towel. Huge tanks, gentle stall.',
    maxSpeed: 132, cruise: 96, climb: 1150, stall: 48, fuel: 160, burn: 0.55,
    tough: 1.45, turn: 0.9, accel: 11, body: '#d9c9a8', accent: '#7a9e43', wing: '#bfb08d' },
  { id: 'dart', name: 'Dart D-1 "Ember"', role: 'Agile scout twin',
    desc: 'Turns on a wingtip and climbs like smoke. Fragile in ash and on arrival.',
    maxSpeed: 188, cruise: 138, climb: 1950, stall: 68, fuel: 78, burn: 0.78,
    tough: 0.7, turn: 1.35, accel: 19, body: '#3a3f4a', accent: '#ffb020', wing: '#2c3038' },
];

export const REGIONS = [
  { id: 'ember-coast', name: 'Ember Coast', seed: 1103,
    desc: 'Black-sand islands under a bruised dusk. The home strip and the gentle water.',
    skyTop: '#1b1740', skyMid: '#3b2a63', skyLow: '#8a4a6b', sun: '#ff9a3c',
    sea: '#141c33', sea2: '#1d2a4a', land: '#2c2a33', land2: '#45404e', sand: '#6b5a4a',
    lava: '#ff6a1a', wind: 7, ash: 0.35, runwayLen: 1500, night: 0.25 },
  { id: 'caldera', name: 'Caldera Highlands', seed: 2711,
    desc: 'Rust ridges and twin craters. Ash banks sit on the passes and eat engines.',
    skyTop: '#160f2e', skyMid: '#40224a', skyLow: '#a34a3a', sun: '#ff7a26',
    sea: '#10182b', sea2: '#182238', land: '#3a2c2c', land2: '#5a4038', sand: '#7a5c48',
    lava: '#ff5a0a', wind: 12, ash: 1.0, runwayLen: 1200, night: 0.4 },
  { id: 'night-shoals', name: 'Night Shoals', seed: 4099,
    desc: 'Deep blue dark, village lights, beacon chains. Fly the lights, trust the panel.',
    skyTop: '#070a24', skyMid: '#131a3d', skyLow: '#2c2a55', sun: '#e8b06a',
    sea: '#0a1024', sea2: '#101a36', land: '#1e2233', land2: '#2e3448', sand: '#4a4a5e',
    lava: '#ff8a2a', wind: 9, ash: 0.55, runwayLen: 1350, night: 0.85 },
];

// Objective types: ring (fly through), drop (press B over the zone), pickup (low slow pass),
// water (press B over the fire), beacon (pass near the light), land (graded landing, always last).
// x/y are world units (x east, y north); the home runway sits at x=0 running north-south.
export const SORTIES = [
  { id: 's01', name: 'First Light Run', region: 'ember-coast', reward: 220,
    desc: 'Three ember rings over the home water, then bring her home. Learn the Mule.',
    objectives: [
      { type: 'ring', x: 0, y: 900, alt: 850, label: 'Ring 1 — harbour mouth' },
      { type: 'ring', x: 500, y: 2100, alt: 1000, label: 'Ring 2 — black-sand point' },
      { type: 'ring', x: -400, y: 3200, alt: 900, label: 'Ring 3 — lighthouse turn' },
      { type: 'ring', x: -900, y: 1900, alt: 750, label: 'Ring 4 — homeward gate' },
      { type: 'land', x: 0, y: 0, alt: 0, label: 'Land at Ember Strip' } ] },
  { id: 's02', name: 'Ash Drift Survey', region: 'caldera', reward: 300,
    desc: 'Thread the passes between ash banks. Inside the grey, engines suffer — skirt or push.',
    objectives: [
      { type: 'ring', x: 200, y: 1100, alt: 1200, label: 'Ring 1 — south pass' },
      { type: 'ring', x: 900, y: 2300, alt: 1500, label: 'Ring 2 — crater rim' },
      { type: 'ring', x: 300, y: 3500, alt: 1300, label: 'Ring 3 — ash gap' },
      { type: 'ring', x: -700, y: 2400, alt: 1100, label: 'Ring 4 — west shoulder' },
      { type: 'land', x: 0, y: 0, alt: 0, label: 'Land at Caldera Field' } ] },
  { id: 's03', name: 'Cargo to Kala Village', region: 'ember-coast', reward: 340,
    desc: 'Medicine crates for Kala. Line up, mind the wind, drop with B inside the zone.',
    objectives: [
      { type: 'ring', x: -300, y: 1000, alt: 900, label: 'Ring 1 — departure gate' },
      { type: 'drop', x: -1400, y: 2600, alt: 700, label: 'Drop zone — Kala Village' },
      { type: 'ring', x: -600, y: 3700, alt: 1100, label: 'Ring 2 — ridge crossing' },
      { type: 'ring', x: 300, y: 2200, alt: 850, label: 'Ring 3 — return gate' },
      { type: 'land', x: 0, y: 0, alt: 0, label: 'Land at Ember Strip' } ] },
  { id: 's04', name: 'Medevac: Broken Ridge', region: 'caldera', reward: 420,
    desc: 'A climber waits on Broken Ridge. Come in low and slow — under 160 ft, under 95 kt.',
    objectives: [
      { type: 'ring', x: 400, y: 1200, alt: 1400, label: 'Ring 1 — climb gate' },
      { type: 'pickup', x: 1500, y: 2900, alt: 120, label: 'Pickup — Broken Ridge ledge' },
      { type: 'ring', x: 700, y: 3900, alt: 1500, label: 'Ring 2 — patient aboard' },
      { type: 'ring', x: -200, y: 2300, alt: 1200, label: 'Ring 3 — descent gate' },
      { type: 'land', x: 0, y: 0, alt: 0, label: 'Land gently — patient aboard' } ] },
  { id: 's05', name: 'Water on the Slopes', region: 'caldera', reward: 460,
    desc: 'Two slope fires are walking toward the villages. Scoop low, drop with B on the flames.',
    objectives: [
      { type: 'ring', x: -200, y: 1100, alt: 1000, label: 'Ring 1 — scoop run' },
      { type: 'water', x: -1300, y: 2400, alt: 500, label: 'Fire 1 — west slope' },
      { type: 'water', x: 1100, y: 3300, alt: 550, label: 'Fire 2 — east slope' },
      { type: 'ring', x: 200, y: 2100, alt: 1000, label: 'Ring 2 — smoke clear' },
      { type: 'land', x: 0, y: 0, alt: 0, label: 'Land at Caldera Field' } ] },
  { id: 's06', name: 'Night Beacon Chain', region: 'night-shoals', reward: 480,
    desc: 'Four beacons in the dark. The panel is lit, the sea is not. Follow the chain home.',
    objectives: [
      { type: 'beacon', x: 600, y: 1200, alt: 900, label: 'Beacon 1 — shoal light' },
      { type: 'beacon', x: 1600, y: 2400, alt: 1100, label: 'Beacon 2 — channel light' },
      { type: 'beacon', x: 600, y: 3600, alt: 950, label: 'Beacon 3 — far light' },
      { type: 'beacon', x: -800, y: 2200, alt: 800, label: 'Beacon 4 — home light' },
      { type: 'land', x: 0, y: 0, alt: 0, label: 'Night landing at Shoals Strip' } ] },
  { id: 's07', name: 'Storm Front Crossing', region: 'ember-coast', reward: 540,
    desc: 'A front is parked on the course. Gusts shove, ash bites. Throttle discipline pays.',
    objectives: [
      { type: 'ring', x: 300, y: 1000, alt: 950, label: 'Ring 1 — front edge' },
      { type: 'ring', x: 1200, y: 2300, alt: 1250, label: 'Ring 2 — in the murk' },
      { type: 'ring', x: 400, y: 3500, alt: 1150, label: 'Ring 3 — far side' },
      { type: 'ring', x: -600, y: 2000, alt: 900, label: 'Ring 4 — homeward' },
      { type: 'land', x: 0, y: 0, alt: 0, label: 'Crosswind landing' } ] },
  { id: 's08', name: 'Short Field: Pebble Strip', region: 'night-shoals', reward: 560,
    desc: 'Pebble Strip is 700 units of gravel and optimism. Slow, steep, precise — or go around.',
    objectives: [
      { type: 'ring', x: -400, y: 1100, alt: 800, label: 'Ring 1 — circuit entry' },
      { type: 'ring', x: -1200, y: 2300, alt: 900, label: 'Ring 2 — downwind' },
      { type: 'ring', x: -300, y: 3200, alt: 750, label: 'Ring 3 — base turn' },
      { type: 'ring', x: 400, y: 1700, alt: 650, label: 'Ring 4 — final gate' },
      { type: 'land', x: 0, y: 0, alt: 0, label: 'Short-field landing', shortField: true } ] },
  { id: 's09', name: 'Twin Crater Tour', region: 'caldera', reward: 620,
    desc: 'The scenic route, if lava counts as scenery. Four rings around both craters.',
    objectives: [
      { type: 'ring', x: 800, y: 1400, alt: 1600, label: 'Ring 1 — east rim' },
      { type: 'ring', x: 1700, y: 2800, alt: 1800, label: 'Ring 2 — crater saddle' },
      { type: 'ring', x: 500, y: 4000, alt: 1650, label: 'Ring 3 — north rim' },
      { type: 'ring', x: -900, y: 2600, alt: 1400, label: 'Ring 4 — west rim' },
      { type: 'land', x: 0, y: 0, alt: 0, label: 'Land at Caldera Field' } ] },
  { id: 's10', name: 'Supply Line North', region: 'ember-coast', reward: 680,
    desc: 'Two villages, two drops, one tank of fuel. Plan the throttle or walk home.',
    objectives: [
      { type: 'drop', x: -1500, y: 2100, alt: 650, label: 'Drop 1 — Suna Village' },
      { type: 'ring', x: -500, y: 3300, alt: 1050, label: 'Ring 1 — north gate' },
      { type: 'drop', x: 1300, y: 3000, alt: 700, label: 'Drop 2 — Tala Village' },
      { type: 'ring', x: 500, y: 1600, alt: 900, label: 'Ring 2 — fuel check' },
      { type: 'land', x: 0, y: 0, alt: 0, label: 'Land at Ember Strip' } ] },
  { id: 's11', name: 'Ashfall Evacuation', region: 'caldera', reward: 780,
    desc: 'Pick up the ridge crew, drop supplies to the cut-off village, beat the ash home.',
    objectives: [
      { type: 'pickup', x: -1600, y: 2500, alt: 120, label: 'Pickup — ridge crew' },
      { type: 'drop', x: 1400, y: 3200, alt: 650, label: 'Drop — cut-off village' },
      { type: 'ring', x: 600, y: 4100, alt: 1500, label: 'Ring 1 — ash ceiling' },
      { type: 'ring', x: -400, y: 2200, alt: 1200, label: 'Ring 2 — last light' },
      { type: 'land', x: 0, y: 0, alt: 0, label: 'Evacuation landing' } ] },
  { id: 's12', name: 'The Long Ember', region: 'night-shoals', reward: 1000,
    desc: 'Everything the squadron does, in one long dusk: rings, a drop, a fire, the dark, home.',
    objectives: [
      { type: 'ring', x: 700, y: 1300, alt: 1000, label: 'Ring 1 — ember gate' },
      { type: 'drop', x: 1700, y: 2600, alt: 650, label: 'Drop — far village' },
      { type: 'water', x: 300, y: 3900, alt: 500, label: 'Fire — north slope' },
      { type: 'beacon', x: -1100, y: 2600, alt: 900, label: 'Beacon — home chain' },
      { type: 'land', x: 0, y: 0, alt: 0, label: 'Final landing at Shoals Strip' } ] },
];

export const REFITS = [
  { id: 'engine1', name: 'Engine Tune I', cost: 180, desc: '+8% thrust, sharper throttle response.' },
  { id: 'engine2', name: 'Engine Tune II', cost: 420, desc: '+8% more thrust. Needs Tune I.', needs: 'engine1' },
  { id: 'filters1', name: 'Ash Filters I', cost: 160, desc: 'Ash damages engines 35% slower.' },
  { id: 'filters2', name: 'Ash Filters II', cost: 380, desc: 'Ash damage halved again. Needs Filters I.', needs: 'filters1' },
  { id: 'tanks', name: 'Long-Range Tanks', cost: 300, desc: '+35% fuel capacity on every aircraft.' },
  { id: 'frame', name: 'Lightweight Frame', cost: 260, desc: 'Stall speed 6 kt lower, climb +6%.' },
  { id: 'gear', name: 'Reinforced Gear', cost: 220, desc: 'Hard landings hurt far less; sink tolerance up.' },
  { id: 'flaps', name: 'Flap Servos', cost: 200, desc: 'Flaps bite harder: stall 5 kt lower with flaps, less drag.' },
  { id: 'props', name: 'Prop Pitch Kit', cost: 240, desc: '+5% top speed, steadier cruise.' },
  { id: 'fences', name: 'Wing Fences', cost: 210, desc: 'Roll authority +15%, wing damage pulls less.' },
  { id: 'intakes', name: 'Sealed Intakes', cost: 230, desc: 'Engines shrug off light ash; small thrust bonus in ash.' },
  { id: 'navlights', name: 'Bright Nav Lights', cost: 120, desc: 'Beacons and rings glow sooner at night; +10% night credits.' },
  { id: 'winch', name: 'Cargo Winch', cost: 190, desc: 'Drop accuracy window 30% wider.' },
  { id: 'scoop', name: 'Water Scoop', cost: 190, desc: 'Water drops cover 30% more fire.' },
  { id: 'medkit', name: 'Med Bay Kit', cost: 210, desc: 'Medevac pickups accept 15 kt more speed; +25% pickup credits.' },
  { id: 'radalt', name: 'Radar Altimeter', cost: 170, desc: 'Approach callouts: PAPI and sink warnings sharpen.' },
  { id: 'windows', name: 'Storm Windows', cost: 150, desc: 'Gusts shove 20% less; buffet shake calmer.' },
  { id: 'armour', name: 'Belly Armour', cost: 340, desc: 'All damage taken 25% less. Heavy, worth it.' },
];

export const FEATS = [
  { id: 'first-flight', name: 'First Flight', desc: 'Complete any sortie.' },
  { id: 'rings-10', name: 'Ring Runner', desc: 'Fly through 10 rings.' },
  { id: 'rings-50', name: 'Ember Threader', desc: 'Fly through 50 rings.' },
  { id: 'grade-s', name: 'Greased It', desc: 'Earn an S-grade landing.' },
  { id: 'night-owl', name: 'Night Owl', desc: 'Complete a Night Shoals sortie.' },
  { id: 'storm-rider', name: 'Storm Rider', desc: 'Complete Storm Front Crossing.' },
  { id: 'clean-sheet', name: 'Clean Sheet', desc: 'Finish a sortie with zero damage.' },
  { id: 'fumes', name: 'On Fumes', desc: 'Land with under 10% fuel.' },
  { id: 'drops-3', name: 'Postman', desc: 'Make 3 accurate cargo drops.' },
  { id: 'medevac-3', name: 'Angel Flight', desc: 'Complete 3 medevac pickups.' },
  { id: 'fires-3', name: 'Rainmaker', desc: 'Douse 3 slope fires.' },
  { id: 'all-regions', name: 'Archipelago Pilot', desc: 'Complete a sortie in all 3 regions.' },
  { id: 'all-aircraft', name: 'Hangar Rat', desc: 'Fly all 4 aircraft.' },
  { id: 'all-sorties', name: 'Squadron Veteran', desc: 'Complete all 12 sorties.' },
  { id: 'rich', name: 'Quartermaster', desc: 'Hold 5,000 credits at once.' },
  { id: 'stall-save', name: 'Stall Save', desc: 'Recover from a stall without crashing.' },
  { id: 'ash-survivor', name: 'Ash Survivor', desc: 'Land with an engine over 50% ash damage.' },
  { id: 'short-field-s', name: 'Pebble Artist', desc: 'S-grade the Pebble Strip landing.' },
  { id: 'speed-demon', name: 'Speed Demon', desc: 'Exceed 190 kt in level flight.' },
  { id: 'slow-steady', name: 'Slow and Steady', desc: 'Complete a sortie never exceeding 100 kt.' },
  { id: 'beacon-chain', name: 'Light Keeper', desc: 'Complete Night Beacon Chain.' },
  { id: 'grand-tour', name: 'The Long Ember', desc: 'Complete the final sortie.' },
  { id: 'flawless-grand', name: 'Ember Legend', desc: 'Finish The Long Ember with zero damage.' },
  { id: 'ashstorm-win', name: 'Ashstorm Ace', desc: 'Complete any sortie on Ashstorm difficulty.' },
];

export function regionById(id) { return REGIONS.find((r) => r.id === id) || REGIONS[0]; }
export function aircraftById(id) { return AIRCRAFT.find((a) => a.id === id) || AIRCRAFT[0]; }
export function sortieById(id) { return SORTIES.find((s) => s.id === id) || SORTIES[0]; }
export function difficultyById(id) { return DIFFICULTIES.find((d) => d.id === id) || DIFFICULTIES[0]; }

// Fold owned refits into the multipliers the flight model reads. One place, so every
// refit effect is real in physics and easy to audit.
export function computeMods(owned) {
  const has = (id) => owned.includes(id);
  return {
    thrust: 1 + (has('engine1') ? 0.08 : 0) + (has('engine2') ? 0.08 : 0) + (has('intakes') ? 0.03 : 0),
    ashResist: (has('filters1') ? 0.65 : 1) * (has('filters2') ? 0.55 : 1) * (has('intakes') ? 0.85 : 1),
    fuelCap: has('tanks') ? 1.35 : 1,
    stallCut: (has('frame') ? 6 : 0) + (has('flaps') ? 5 : 0),
    climb: has('frame') ? 1.06 : 1,
    sinkTol: has('gear') ? 1.5 : 1,
    flapDrag: has('flaps') ? 0.6 : 1,
    topSpeed: has('props') ? 1.05 : 1,
    roll: has('fences') ? 1.15 : 1,
    wingPull: has('fences') ? 0.5 : 1,
    nightGlow: has('navlights') ? 1.6 : 1,
    nightPay: has('navlights') ? 1.1 : 1,
    dropWindow: has('winch') ? 1.3 : 1,
    waterCover: has('scoop') ? 1.3 : 1,
    pickupSpeed: has('medkit') ? 15 : 0,
    pickupPay: has('medkit') ? 1.25 : 1,
    gustCalm: has('windows') ? 0.8 : 1,
    armour: has('armour') ? 0.75 : 1,
    sharpPapi: has('radalt'),
  };
}

export const TOTAL_OBJECTIVES = SORTIES.reduce((n, s) => n + s.objectives.length, 0);

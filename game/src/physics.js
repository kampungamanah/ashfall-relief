// ASHFALL RELIEF — flight model: throttle/turn discipline, fuel burn tied to throttle,
// a 6-part damage model (engine L, engine R, wing, fuselage, gear, tail), ash-cloud engine
// damage, crosswind gusts, stall behaviour, and graded landings. Pure step function:
// given a state, pilot input and environment, advance the aeroplane.

const DEG = Math.PI / 180;
export const DAMAGE_PARTS = ['engineL', 'engineR', 'wing', 'fuselage', 'gear', 'tail'];

export function createFlight(aircraft, region, difficulty, mods) {
  return {
    x: 0, y: -1500, alt: 850, heading: 0,
    speed: aircraft.cruise * 0.72, throttle: 0.62,
    pitch: 0, bank: 0, vspeed: 0,
    fuel: aircraft.fuel * mods.fuelCap, fuelCap: aircraft.fuel * mods.fuelCap,
    gearDown: true, flaps: 0,
    damage: { engineL: 0, engineR: 0, wing: 0, fuselage: 0, gear: 0, tail: 0 },
    stalled: false, stallTime: 0, stallRecovered: false,
    ashTime: 0, maxSpeedSeen: 0, time: 0,
    gustPhase: 0, buffet: 0, onGround: false, crashed: false,
    aircraft, region, difficulty, mods,
  };
}

export function stallSpeedOf(f) {
  const flapCut = f.flaps > 0 ? 9 : 0;
  return Math.max(34, f.aircraft.stall - flapCut - f.mods.stallCut + f.damage.wing * 16);
}

export function totalDamage(f) {
  return DAMAGE_PARTS.reduce((n, p) => n + f.damage[p], 0) / DAMAGE_PARTS.length;
}

// Advance one step. input: {pitch -1..1 (up positive), bank -1..1 (right positive),
// throttleDelta -1..1}. env: {ash 0..1, groundH}. Returns event flags for the caller.
export function stepFlight(f, input, dt, env) {
  const ev = { stalledNow: false, recoveredNow: false, touchedDown: false, crashedNow: false, engineOut: false };
  if (f.crashed) return ev;
  f.time += dt;
  const ac = f.aircraft, mods = f.mods, diff = f.difficulty;

  // Throttle lever.
  f.throttle = clamp(f.throttle + input.throttleDelta * dt * 0.85, 0, 1);

  // Damage shaping: dead engines cut thrust and yaw the nose; tail damage dulls pitch;
  // wing damage pulls the roll; fuselage damage adds drag.
  const engL = 1 - f.damage.engineL, engR = 1 - f.damage.engineR;
  const thrustPower = (engL + engR) / 2;
  if (thrustPower < 0.12 && !f.engineOutFlag) { f.engineOutFlag = true; ev.engineOut = true; }
  const yawPull = (engR - engL) * 7; // deg/s toward the dead engine
  const pitchAuthority = 1 - f.damage.tail * 0.55;
  const rollPull = f.damage.wing * 9 * mods.wingPull;

  // Attitude: inputs drive target bank/pitch, airframe eases toward them.
  const targetBank = clamp(input.bank, -1, 1) * 55;
  f.bank += (targetBank - f.bank) * Math.min(1, dt * 3.2);
  const targetPitch = clamp(input.pitch, -1, 1) * 15 * pitchAuthority;
  f.pitch += (targetPitch - f.pitch) * Math.min(1, dt * 2.6);

  // Stall: below stall speed the nose drops, sink builds, buffet shakes the frame.
  const stallSpd = stallSpeedOf(f);
  const wasStalled = f.stalled;
  f.stalled = f.speed < stallSpd && !f.onGround;
  if (f.stalled && !wasStalled) { ev.stalledNow = true; f.stallTime = 0; }
  if (f.stalled) {
    f.stallTime += dt;
    f.pitch += (-11 - f.pitch) * Math.min(1, dt * 2.2);
    f.buffet = Math.min(1, f.buffet + dt * 3);
  } else {
    f.buffet = Math.max(0, f.buffet - dt * 2.5);
    if (wasStalled && f.stallTime > 0.4) { ev.recoveredNow = true; f.stallRecovered = true; }
  }

  // Speed: thrust vs drag. Climbing trades speed, diving gains it. Flaps and gear drag.
  const maxSpd = ac.maxSpeed * mods.topSpeed;
  const thrust = f.throttle * ac.accel * mods.thrust * thrustPower * (f.fuel > 0 ? 1 : 0);
  const drag = (f.speed / maxSpd) ** 2 * ac.accel * 1.02 + (f.flaps > 0 ? 2.6 * mods.flapDrag : 0) + (f.gearDown ? 0.9 : 0) + f.damage.fuselage * 2.2;
  const gravityTrade = -f.pitch * 0.62;
  f.speed = clamp(f.speed + (thrust - drag + gravityTrade) * dt, 0, maxSpd * 1.12);
  f.maxSpeedSeen = Math.max(f.maxSpeedSeen, f.speed);

  // Vertical speed from pitch and speed (kt -> fpm), minus stall sink.
  const climbCap = ac.climb * mods.climb * (0.35 + thrustPower * 0.65);
  let vs = f.speed * Math.sin(f.pitch * DEG) * 96;
  vs = clamp(vs, -3400, climbCap);
  if (f.stalled) vs -= 700 + (stallSpd - f.speed) * 22;
  if (f.fuel <= 0) vs = Math.min(vs, -320);
  f.vspeed = vs;
  f.alt += (vs / 60) * dt;

  // Heading: bank turns the nose; engine asymmetry and gusts add their say.
  const turnRate = f.bank * 0.62 * ac.turn * mods.roll * clamp(f.speed / 110, 0.35, 1.25);
  f.gustPhase += dt * (0.7 + f.region.wind * 0.05);
  const gust = Math.sin(f.gustPhase * 2.3) * f.region.wind * diff.windScale * mods.gustCalm;
  f.heading = normHeading(f.heading + (turnRate + yawPull + rollPull * Math.sign(f.bank || 1) * 0.12 + gust * 0.14) * dt);

  // Position: forward speed in world units, plus steady crosswind drift.
  const unitsPerSec = f.speed * 0.62;
  const windDrift = f.region.wind * diff.windScale * mods.gustCalm * 0.55;
  f.x += (Math.sin(f.heading * DEG) * unitsPerSec + windDrift * 0.7) * dt;
  f.y += (Math.cos(f.heading * DEG) * unitsPerSec - windDrift * 0.25) * dt;
  f.x = clamp(f.x, -5200, 5200);
  f.y = clamp(f.y, -3200, 6800);
  f.alt = clamp(f.alt, -50, 5200);

  // Fuel burn follows the throttle lever, harder with damaged engines.
  const burn = Math.pow(f.throttle, 1.5) * ac.burn * diff.burnScale * (1 + (1 - thrustPower) * 0.5) * 0.55;
  f.fuel = Math.max(0, f.fuel - burn * dt);

  // Ash: engines ingest it. Density x time x difficulty, blunted by filters and armour.
  if (env.ash > 0.02 && !f.onGround) {
    f.ashTime += dt * env.ash;
    const rate = env.ash * 0.016 * diff.ashScale * mods.ashResist * mods.armour / ac.tough;
    f.damage.engineL = clamp(f.damage.engineL + rate * dt * (0.9 + 0.2 * Math.sin(f.time * 1.7)), 0, 1);
    f.damage.engineR = clamp(f.damage.engineR + rate * dt * (0.9 + 0.2 * Math.cos(f.time * 1.3)), 0, 1);
    f.damage.fuselage = clamp(f.damage.fuselage + rate * dt * 0.22, 0, 1);
  }
  // Overspeed with flaps out strains the wing.
  if (f.flaps > 0 && f.speed > ac.cruise * 1.25) {
    f.damage.wing = clamp(f.damage.wing + dt * 0.02 * mods.armour / ac.tough, 0, 1);
  }

  // Ground contact.
  const groundH = env.groundH;
  if (f.alt <= groundH) {
    f.alt = groundH;
    if (!f.onGround) {
      ev.touchedDown = true;
      f.onGround = true;
      f.touchdown = {
        sink: -f.vspeed, speed: f.speed, heading: f.heading,
        x: f.x, y: f.y, gearDown: f.gearDown, groundH,
      };
    }
    f.speed = Math.max(0, f.speed - dt * 26);
    f.vspeed = 0;
    if (f.speed < 4) f.stopped = true;
  } else {
    f.onGround = false;
    f.stopped = false;
  }
  return ev;
}

// Grade a touchdown against the runway. Returns grade S/A/B/C, or a crash verdict with
// the reason spelled out. Centreline, sink rate and speed all count, as the brief demands.
export function gradeLanding(f, runway, shortField) {
  const td = f.touchdown || { sink: -f.vspeed, speed: f.speed, heading: f.heading, x: f.x, y: f.y, gearDown: f.gearDown };
  const tol = f.difficulty.landTol;
  const halfLen = (shortField ? 700 : runway.len) / 2;
  const onStrip = Math.abs(td.x - runway.x) < runway.wid * 0.9 && Math.abs(td.y - runway.y) < halfLen;
  const hdg = normHeading(td.heading);
  const align = Math.min(hdg, 360 - hdg, Math.abs(hdg - 180));
  const sinkLimit = 620 * f.mods.sinkTol * tol;
  const speedLimit = (shortField ? 92 : 118) * tol;
  if (!onStrip) return { grade: 'CRASH', score: 0, crash: true, notes: ['Touched down off the strip.'] };
  if (align > 22) return { grade: 'CRASH', score: 0, crash: true, notes: ['Touched down across the strip.'] };
  if (!td.gearDown) {
    return { grade: 'C', score: 18, crash: false, belly: true,
      notes: ['Gear-up arrival. The belly armour earned its keep.'] };
  }
  if (td.sink > sinkLimit * 1.7 || td.speed > speedLimit * 1.35) {
    return { grade: 'CRASH', score: 0, crash: true,
      notes: [`Arrived at ${Math.round(td.sink)} fpm sink and ${Math.round(td.speed)} kt. The strip declined.`] };
  }
  const centre = Math.abs(td.x - runway.x);
  let score = 100;
  score -= centre * 0.55;
  score -= Math.max(0, td.sink - 180) * 0.045;
  score -= Math.max(0, td.speed - 78) * 0.5;
  score -= align * 0.7;
  score = clamp(Math.round(score), 5, 100);
  const grade = score >= 88 ? 'S' : score >= 72 ? 'A' : score >= 52 ? 'B' : 'C';
  const notes = [
    `Centreline offset ${Math.round(centre)} units.`,
    `Sink ${Math.round(td.sink)} fpm at ${Math.round(td.speed)} kt.`,
  ];
  if (td.sink > sinkLimit) notes.push('Heavy arrival — gear and fuselage took a knock.');
  return { grade, score, crash: false, notes, heavy: td.sink > sinkLimit };
}

// Apply landing knocks to the damage model.
export function applyLandingDamage(f, result) {
  const k = f.mods.armour / f.aircraft.tough;
  if (result.crash) {
    f.damage.fuselage = 1; f.damage.wing = Math.min(1, f.damage.wing + 0.7);
    f.damage.gear = 1; f.damage.tail = Math.min(1, f.damage.tail + 0.5);
    f.crashed = true;
    return;
  }
  if (result.belly) {
    f.damage.fuselage = clamp(f.damage.fuselage + 0.45 * k, 0, 1);
    f.damage.gear = clamp(f.damage.gear + 0.3 * k, 0, 1);
    return;
  }
  if (result.heavy) {
    f.damage.gear = clamp(f.damage.gear + 0.3 * k, 0, 1);
    f.damage.fuselage = clamp(f.damage.fuselage + 0.16 * k, 0, 1);
  }
}

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function normHeading(h) { return ((h % 360) + 360) % 360; }

// Bearing from the aeroplane to a world point, degrees 0=N.
export function bearingTo(f, x, y) {
  return normHeading(Math.atan2(x - f.x, y - f.y) / DEG);
}
export function distanceTo(f, x, y) {
  return Math.hypot(x - f.x, y - f.y);
}

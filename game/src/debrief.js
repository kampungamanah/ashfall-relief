// ASHFALL RELIEF — debrief: sortie scoring (objectives, landing grade, damage bill),
// career bookkeeping, and feat evaluation. Pure functions over the run + career records;
// main.js renders the result into the debrief panel.

import { totalDamage, DAMAGE_PARTS } from './physics.js';
import { FEATS, regionById } from './data.js';

export function createCareer() {
  return {
    credits: 350,
    ownedRefits: [],
    completedSorties: [],
    flownAircraft: [],
    completedRegions: [],
    feats: [],
    counters: { rings: 0, drops: 0, pickups: 0, fires: 0, sorties: 0, landingsS: 0 },
    bestGrades: {},
    totalCreditsEarned: 0,
  };
}

export function loadCareer() {
  const fresh = createCareer();
  try {
    const raw = localStorage.getItem('ashfall-relief-career');
    if (!raw) return fresh;
    const parsed = JSON.parse(raw);
    return { ...fresh, ...parsed, counters: { ...fresh.counters, ...(parsed.counters || {}) } };
  } catch {
    return fresh;
  }
}

export function saveCareer(career) {
  try { localStorage.setItem('ashfall-relief-career', JSON.stringify(career)); } catch { /* in-memory career still works */ }
}

// Score a finished (or failed) sortie and fold it into the career. Returns the debrief data.
export function settleSortie(career, run, flight, landing) {
  const sortie = run.sortie;
  const lines = [];
  sortie.objectives.forEach((obj, i) => {
    lines.push({ label: obj.label, done: run.done[i], note: run.results[i] || (run.done[i] ? 'Done' : 'Not reached') });
  });
  const success = !run.failed && landing && !landing.crash;
  let bonus = 0;
  if (success) {
    bonus = Math.round(sortie.reward * flight.difficulty.creditScale);
    const gradePay = { S: 220, A: 150, B: 90, C: 40 }[landing.grade] || 0;
    bonus += gradePay;
    if (regionById(sortie.region).night > 0.6) bonus = Math.round(bonus * flight.mods.nightPay);
  }
  const damageBill = Math.round(totalDamage(flight) * 320);
  const gross = run.creditsEarned + bonus;
  const net = success ? Math.max(0, gross - damageBill) : 0;
  career.credits += net;
  career.totalCreditsEarned += net;

  // Career counters + completion records.
  career.counters.rings += run.ringsHit;
  career.counters.drops += run.dropsAccurate;
  career.counters.pickups += run.pickups;
  career.counters.fires += run.firesDoused;
  if (!career.flownAircraft.includes(flight.aircraft.id)) career.flownAircraft.push(flight.aircraft.id);
  if (success) {
    career.counters.sorties += 1;
    if (!career.completedSorties.includes(sortie.id)) career.completedSorties.push(sortie.id);
    if (!career.completedRegions.includes(sortie.region)) career.completedRegions.push(sortie.region);
    const prev = career.bestGrades[sortie.id];
    const rank = { S: 4, A: 3, B: 2, C: 1 };
    if (!prev || rank[landing.grade] > rank[prev]) career.bestGrades[sortie.id] = landing.grade;
    if (landing.grade === 'S') career.counters.landingsS += 1;
  }

  const newFeats = evaluateFeats(career, run, flight, landing, success);
  saveCareer(career);
  return {
    success,
    lines,
    landing,
    objectiveCredits: run.creditsEarned,
    bonus,
    damageBill,
    net,
    newFeats,
    damage: { ...flight.damage },
    failReason: run.failReason,
    fuelLeft: Math.round(flight.fuel),
    maxSpeed: Math.round(flight.maxSpeedSeen),
    timeSec: Math.round(flight.time),
  };
}

function evaluateFeats(career, run, flight, landing, success) {
  const earned = [];
  const grant = (id) => {
    if (!career.feats.includes(id)) { career.feats.push(id); earned.push(FEATS.find((f) => f.id === id)); }
  };
  const sortie = run.sortie;
  if (success) grant('first-flight');
  if (career.counters.rings >= 10) grant('rings-10');
  if (career.counters.rings >= 50) grant('rings-50');
  if (success && landing.grade === 'S') grant('grade-s');
  if (success && sortie.region === 'night-shoals') grant('night-owl');
  if (success && sortie.id === 's07') grant('storm-rider');
  if (success && totalDamage(flight) === 0) grant('clean-sheet');
  if (success && flight.fuel < flight.fuelCap * 0.1) grant('fumes');
  if (career.counters.drops >= 3) grant('drops-3');
  if (career.counters.pickups >= 3) grant('medevac-3');
  if (career.counters.fires >= 3) grant('fires-3');
  if (career.completedRegions.length >= 3) grant('all-regions');
  if (career.flownAircraft.length >= 4) grant('all-aircraft');
  if (career.completedSorties.length >= 12) grant('all-sorties');
  if (career.credits >= 5000) grant('rich');
  if (flight.stallRecovered && success) grant('stall-save');
  if (success && (flight.damage.engineL > 0.5 || flight.damage.engineR > 0.5)) grant('ash-survivor');
  if (success && sortie.id === 's08' && landing.grade === 'S') grant('short-field-s');
  if (flight.maxSpeedSeen > 190) grant('speed-demon');
  if (success && flight.maxSpeedSeen <= 100) grant('slow-steady');
  if (success && sortie.id === 's06') grant('beacon-chain');
  if (success && sortie.id === 's12') grant('grand-tour');
  if (success && sortie.id === 's12' && totalDamage(flight) === 0) grant('flawless-grand');
  if (success && flight.difficulty.id === 'ashstorm') grant('ashstorm-win');
  return earned.filter(Boolean);
}

// Human-readable damage summary for the debrief panel.
export function damageSummary(damage) {
  const names = { engineL: 'Engine L', engineR: 'Engine R', wing: 'Wing', fuselage: 'Fuselage', gear: 'Gear', tail: 'Tail' };
  return DAMAGE_PARTS.map((p) => ({ name: names[p], pct: Math.round(damage[p] * 100) }));
}

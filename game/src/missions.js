// ASHFALL RELIEF — sortie runtime: the live objective chain (rings, drops, pickups, water,
// beacons, landing), guidance to the next objective, and the world markers the pilot flies at.

import { bearingTo, distanceTo, normHeading } from './physics.js';
import { projectPoint } from './terrain.js';

export function createSortieRun(sortie, difficulty) {
  return {
    sortie,
    index: 0,
    done: sortie.objectives.map(() => false),
    results: sortie.objectives.map(() => null),
    ringsHit: 0, dropsAccurate: 0, pickups: 0, firesDoused: 0, beaconsLit: 0,
    creditsEarned: 0, startedAt: 0, finished: false, failed: false, failReason: '',
    cargoReady: true, waterReady: true, patientAboard: false,
    ringScale: difficulty.ringScale,
    message: '', messageTime: 0,
  };
}

export function currentObjective(run) {
  return run.sortie.objectives[run.index] || null;
}

export function guidance(run, flight) {
  const obj = currentObjective(run);
  if (!obj) return null;
  const dist = distanceTo(flight, obj.x, obj.y);
  const bearing = bearingTo(flight, obj.x, obj.y);
  const rel = ((bearing - flight.heading + 540) % 360) - 180;
  return { dist, bearing, rel, obj };
}

function completeObjective(run, flight, note, creditBase) {
  const obj = currentObjective(run);
  run.done[run.index] = true;
  run.results[run.index] = note;
  const pay = Math.round(creditBase * flight.difficulty.creditScale);
  run.creditsEarned += pay;
  run.message = note;
  run.messageTime = 3.2;
  run.index += 1;
  if (run.index >= run.sortie.objectives.length) run.finished = true;
  return { type: 'objective', obj, note, pay };
}

// Check the live objective against the aeroplane. action: 'drop' when B was pressed this frame.
// Returns an event object when something happens, else null.
export function updateObjectives(run, flight, action, world) {
  if (run.finished || run.failed) return null;
  const obj = currentObjective(run);
  if (!obj) return null;
  const dist = distanceTo(flight, obj.x, obj.y);
  const altErr = Math.abs(flight.alt - obj.alt);

  if (obj.type === 'ring') {
    const radius = 150 * run.ringScale;
    if (dist < radius && altErr < 170 * run.ringScale) {
      run.ringsHit += 1;
      return completeObjective(run, flight, `Ring threaded — ${obj.label}`, 40);
    }
    return null;
  }
  if (obj.type === 'beacon') {
    const radius = 320 * flight.mods.nightGlow;
    if (dist < radius && altErr < 420) {
      run.beaconsLit += 1;
      return completeObjective(run, flight, `Beacon lit — ${obj.label}`, 45);
    }
    return null;
  }
  if (obj.type === 'pickup') {
    const speedOk = flight.speed < 95 + flight.mods.pickupSpeed;
    if (dist < 260 && flight.alt < 170 && speedOk && !flight.onGround) {
      run.pickups += 1;
      run.patientAboard = true;
      const ev = completeObjective(run, flight, `Patient aboard — ${obj.label}`, 120);
      ev.pay = Math.round(ev.pay * flight.mods.pickupPay);
      run.creditsEarned += Math.round(120 * flight.difficulty.creditScale * (flight.mods.pickupPay - 1));
      return ev;
    }
    if (dist < 260 && flight.alt < 170 && !speedOk) {
      run.message = 'Too fast for the pickup — under ' + (95 + flight.mods.pickupSpeed) + ' kt.';
      run.messageTime = 1.6;
    }
    return null;
  }
  if (obj.type === 'drop' || obj.type === 'water') {
    if (action !== 'drop') return null;
    const windowR = (obj.type === 'drop' ? 300 * flight.mods.dropWindow : 340 * flight.mods.waterCover);
    const altOk = flight.alt > 180 && flight.alt < 1400;
    if (dist < windowR && altOk) {
      if (obj.type === 'drop') {
        run.dropsAccurate += 1;
        const accuracy = Math.max(0, 1 - dist / windowR);
        return completeObjective(run, flight, `Cargo away — ${obj.label} (${Math.round(accuracy * 100)}% on the mark)`, 90 + Math.round(accuracy * 60));
      }
      run.firesDoused += 1;
      return completeObjective(run, flight, `Water on the fire — ${obj.label}`, 110);
    }
    run.message = dist >= windowR ? 'Too far from the zone to drop.' : 'Drop altitude is 180–1400 ft.';
    run.messageTime = 1.8;
    return { type: 'miss', obj };
  }
  if (obj.type === 'land') {
    return null; // landing is graded by physics on touchdown; main.js completes it
  }
  return null;
}

// Draw the live objective marker: ember ring, drop-zone circle, pickup flare, fire, beacon beam.
export function drawObjectiveMarker(ctx, view, flight, run, world, t) {
  const obj = currentObjective(run);
  if (!obj) return;
  const pulse = 0.75 + 0.25 * Math.sin(t * 4);
  if (obj.type === 'ring') {
    const p = projectPoint(view, flight, obj.x, obj.y, obj.alt);
    if (!p) return;
    const r = Math.max(10, 150 * run.ringScale * p.s);
    ctx.strokeStyle = `rgba(255,122,26,${pulse})`;
    ctx.lineWidth = Math.max(2.5, r * 0.09);
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,200,120,0.85)';
    ctx.lineWidth = Math.max(1.2, r * 0.035);
    ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.82, 0, Math.PI * 2); ctx.stroke();
    // Ember motes on the ring rim.
    ctx.fillStyle = '#ffb35c';
    for (let i = 0; i < 8; i++) {
      const a = t * 1.6 + i * Math.PI / 4;
      ctx.beginPath();
      ctx.arc(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, Math.max(1.6, r * 0.05), 0, Math.PI * 2);
      ctx.fill();
    }
    label(ctx, p.x, p.y - r - 10, obj.label, p.dist);
    return;
  }
  if (obj.type === 'land') {
    const p = projectPoint(view, flight, obj.x, obj.y, 30);
    if (!p) return;
    label(ctx, p.x, p.y - 26, obj.shortField ? 'PEBBLE STRIP — LAND' : 'HOME STRIP — LAND', p.dist);
    return;
  }
  // Ground objectives: a glowing zone on the terrain plus a light column.
  const p = projectPoint(view, flight, obj.x, obj.y, 0);
  if (!p) return;
  const zoneR = Math.max(12, 300 * p.s);
  const colors = { drop: '#ffd23c', water: '#ff5a2a', pickup: '#7dff9a', beacon: '#9ad1ff' };
  const col = colors[obj.type] || '#ffffff';
  ctx.strokeStyle = col;
  ctx.globalAlpha = pulse;
  ctx.lineWidth = Math.max(2, zoneR * 0.06);
  ctx.beginPath(); ctx.ellipse(p.x, p.y, zoneR, zoneR * 0.34, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 1;
  // Light column so the zone reads from altitude.
  const top = projectPoint(view, flight, obj.x, obj.y, 900);
  if (top) {
    const grad = ctx.createLinearGradient(0, top.y, 0, p.y);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(1, col);
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = grad;
    ctx.fillRect(p.x - zoneR * 0.16, top.y, zoneR * 0.32, p.y - top.y);
    ctx.globalAlpha = 1;
  }
  if (obj.type === 'water') drawFire(ctx, p, zoneR, t);
  if (obj.type === 'pickup') {
    ctx.fillStyle = '#7dff9a';
    ctx.beginPath(); ctx.arc(p.x, p.y - 8, Math.max(2.5, zoneR * 0.09) * pulse, 0, Math.PI * 2); ctx.fill();
  }
  label(ctx, p.x, p.y - zoneR * 0.5 - 12, obj.label, p.dist);
}

function drawFire(ctx, p, zoneR, t) {
  for (let i = 0; i < 7; i++) {
    const fx = p.x + Math.sin(i * 2.4 + t * 2) * zoneR * 0.4;
    const fh = zoneR * (0.3 + 0.18 * Math.sin(t * 7 + i * 1.9));
    ctx.fillStyle = i % 2 ? 'rgba(255,90,20,0.85)' : 'rgba(255,170,40,0.9)';
    ctx.beginPath();
    ctx.moveTo(fx - zoneR * 0.09, p.y);
    ctx.lineTo(fx, p.y - fh);
    ctx.lineTo(fx + zoneR * 0.09, p.y);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(50,46,54,0.5)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y - zoneR * 0.55, zoneR * 0.5, zoneR * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
}

function label(ctx, x, y, text, dist) {
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 16;
  ctx.fillStyle = 'rgba(10,10,22,0.72)';
  ctx.fillRect(x - w / 2, y - 13, w, 20);
  ctx.fillStyle = '#ffe2b8';
  ctx.fillText(text, x, y + 2);
  ctx.textAlign = 'left';
}

// Guidance arrow at the screen edge when the objective is off-view, plus distance text.
export function drawGuidanceArrow(ctx, view, flight, run) {
  const g = guidance(run, flight);
  if (!g) return;
  const cx = view.cx, cy = view.h * 0.44;
  const relRad = g.rel * Math.PI / 180;
  const p = projectPoint(view, flight, g.obj.x, g.obj.y, g.obj.alt || 0);
  const onScreen = p && p.x > 30 && p.x < view.w - 30 && p.y > 60 && p.y < view.h - 120;
  if (!onScreen) {
    const ax = cx + Math.sin(relRad) * Math.min(view.w, view.h) * 0.34;
    const ay = cy - Math.cos(relRad) * Math.min(view.w, view.h) * 0.2;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(relRad);
    ctx.fillStyle = '#ff8a2a';
    ctx.beginPath();
    ctx.moveTo(0, -16); ctx.lineTo(10, 8); ctx.lineTo(0, 3); ctx.lineTo(-10, 8);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe2b8';
    ctx.fillText(`${Math.round(g.dist)} m`, ax, ay + 26);
    ctx.textAlign = 'left';
  }
}

export { normHeading };

// ASHFALL RELIEF — instruments: the big-numeral HUD (ALT / SPD / HDG), the lit 7-gauge panel
// (airspeed, altimeter, compass, vertical speed, RPM left, RPM right, fuel), the minimap,
// the 6-part damage diagram, warnings and the objective banner. Drawn in canvas so the
// screenshots carry the full flown-instrument look the brief asks for.

import { stallSpeedOf, totalDamage, normHeading } from './physics.js';
import { guidance } from './missions.js';
import { papiWhites } from './terrain.js';

function gaugeFace(ctx, x, y, r, label) {
  const g = ctx.createRadialGradient(x, y - r * 0.3, r * 0.2, x, y, r);
  g.addColorStop(0, '#2b3040');
  g.addColorStop(1, '#14161f');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffb35c';
  ctx.lineWidth = Math.max(1.4, r * 0.06);
  ctx.stroke();
  ctx.fillStyle = '#cfd6e4';
  ctx.font = `700 ${Math.max(7, r * 0.24)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(label, x, y + r * 0.62);
  ctx.textAlign = 'left';
}

function needle(ctx, x, y, r, frac, color) {
  const a = Math.PI * 0.75 + frac * Math.PI * 1.5;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.8, r * 0.09);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78);
  ctx.stroke();
  ctx.fillStyle = '#e8ecf4';
  ctx.beginPath(); ctx.arc(x, y, Math.max(1.8, r * 0.1), 0, Math.PI * 2); ctx.fill();
}

function tickArc(ctx, x, y, r, ticks, dangerFrom) {
  for (let i = 0; i <= ticks; i++) {
    const frac = i / ticks;
    const a = Math.PI * 0.75 + frac * Math.PI * 1.5;
    ctx.strokeStyle = dangerFrom !== null && frac >= dangerFrom ? '#ff5a3c' : '#8a93a8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.86);
    ctx.lineTo(x + Math.cos(a) * r * 0.97, y + Math.sin(a) * r * 0.97);
    ctx.stroke();
  }
}

// The 7-gauge lit panel along the bottom. panelBottom leaves room for touch buttons.
export function drawInstrumentPanel(ctx, view, flight, panelBottom) {
  const panelH = Math.min(150, Math.max(96, view.h * 0.2));
  const y0 = panelBottom - panelH;
  ctx.fillStyle = 'rgba(12,12,24,0.88)';
  ctx.fillRect(0, y0, view.w, panelH);
  ctx.fillStyle = '#ff8a2a';
  ctx.fillRect(0, y0, view.w, 2.5);
  const gauges = [
    { label: 'SPD kt', frac: flight.speed / 220, danger: 0.86 },
    { label: 'ALT ft', frac: (flight.alt % 1000) / 1000, danger: null },
    { label: 'HDG', frac: flight.heading / 360, danger: null },
    { label: 'VSI', frac: 0.5 + Math.max(-0.5, Math.min(0.5, flight.vspeed / 4000)), danger: 0.08 },
    { label: 'RPM L', frac: flight.throttle * (1 - flight.damage.engineL), danger: null },
    { label: 'RPM R', frac: flight.throttle * (1 - flight.damage.engineR), danger: null },
    { label: 'FUEL', frac: flight.fuelCap ? flight.fuel / flight.fuelCap : 0, danger: null },
  ];
  const slotW = view.w / 7;
  const r = Math.min(slotW * 0.42, panelH * 0.35);
  const cy = y0 + panelH * 0.47;
  gauges.forEach((g, i) => {
    const cx = slotW * (i + 0.5);
    gaugeFace(ctx, cx, cy, r, g.label);
    tickArc(ctx, cx, cy, r, 10, g.danger);
    const lowFuel = g.label === 'FUEL' && g.frac < 0.18;
    needle(ctx, cx, cy, r, Math.max(0, Math.min(1, g.frac)), lowFuel ? '#ff5a3c' : '#ffd23c');
    // Digital readout under each gauge.
    ctx.font = `700 ${Math.max(9, r * 0.3)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9c4';
    const values = [Math.round(flight.speed), Math.round(flight.alt), String(Math.round(flight.heading)).padStart(3, '0'),
      (flight.vspeed >= 0 ? '+' : '') + Math.round(flight.vspeed), Math.round(flight.throttle * (1 - flight.damage.engineL) * 100),
      Math.round(flight.throttle * (1 - flight.damage.engineR) * 100), Math.round(flight.fuel)];
    ctx.fillText(String(values[i]), cx, y0 + panelH - 10);
    ctx.textAlign = 'left';
  });
  // Throttle lever strip above the panel, left side.
  const tw = Math.min(150, view.w * 0.3);
  ctx.fillStyle = 'rgba(10,10,22,0.7)';
  ctx.fillRect(10, y0 - 26, tw, 18);
  ctx.fillStyle = '#3a4152';
  ctx.fillRect(14, y0 - 19, tw - 8, 5);
  ctx.fillStyle = '#ff8a2a';
  ctx.fillRect(14, y0 - 19, (tw - 8) * flight.throttle, 5);
  ctx.font = '700 10px system-ui, sans-serif';
  ctx.fillStyle = '#ffe2b8';
  ctx.fillText('THR', 14, y0 - 29);
  // Gear / flap lamps.
  lamp(ctx, 10, y0 - 58, flight.gearDown ? '#7dff9a' : '#5a6274', flight.gearDown ? 'GEAR DOWN' : 'GEAR UP');
  lamp(ctx, 10, y0 - 84, flight.flaps > 0 ? '#ffd23c' : '#5a6274', flight.flaps > 0 ? 'FLAPS' : 'FLAPS UP');
  return panelH;
}

function lamp(ctx, x, y, color, text) {
  ctx.fillStyle = 'rgba(10,10,22,0.7)';
  ctx.fillRect(x, y, 108, 20);
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x + 11, y + 10, 5, 0, Math.PI * 2); ctx.fill();
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.fillStyle = '#e8ecf4';
  ctx.fillText(text, x + 22, y + 14);
}

// Big readable HUD numerals: ALT, SPD, HDG. On wide screens they sit top-centre; on
// narrow phones they drop to their own full-width row under the banner/minimap row so
// nothing overlaps. Objective banner top-left, credits under the minimap.
export function drawHudTop(ctx, view, flight, run, career) {
  const narrow = view.w < 560;
  const big = narrow ? 21 : Math.max(20, Math.min(34, view.w * 0.032));
  const cells = [
    { label: 'ALT', value: `${Math.round(flight.alt)} ft` },
    { label: 'SPD', value: `${Math.round(flight.speed)} kt` },
    { label: 'HDG', value: `${String(Math.round(normHeading(flight.heading))).padStart(3, '0')}°` },
  ];
  const cellW = narrow ? (view.w - 32) / 3 : Math.min(170, view.w / 3.4);
  const totalW = cellW * 3;
  let x = (view.w - totalW) / 2;
  const y = narrow ? 118 : 8;
  ctx.fillStyle = 'rgba(8,8,20,0.78)';
  ctx.fillRect(x - 8, y, totalW + 16, big + 28);
  ctx.strokeStyle = 'rgba(255,138,42,0.7)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(x - 8, y, totalW + 16, big + 28);
  for (const cell of cells) {
    ctx.font = `700 ${big * 0.42}px system-ui, sans-serif`;
    ctx.fillStyle = '#ffb35c';
    ctx.textAlign = 'center';
    ctx.fillText(cell.label, x + cellW / 2, y + big * 0.55);
    ctx.font = `800 ${big}px system-ui, sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(cell.value, x + cellW / 2, y + big + 19);
    x += cellW;
  }
  ctx.textAlign = 'left';
  // Sortie + objective banner, top-left.
  const obj = run ? run.sortie.objectives[run.index] : null;
  ctx.fillStyle = 'rgba(8,8,20,0.78)';
  const bw = narrow ? view.w - 118 : Math.min(330, view.w * 0.3);
  ctx.fillRect(8, 8, bw, 58);
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23c';
  ctx.fillText(run ? run.sortie.name.toUpperCase() : '', 16, 26);
  ctx.font = '600 11.5px system-ui, sans-serif';
  ctx.fillStyle = '#e8ecf4';
  if (obj) {
    const g = guidance(run, flight);
    let line = `OBJ ${run.index + 1}/${run.sortie.objectives.length}: ${obj.label}`;
    while (ctx.measureText(line).width > bw - 16 && line.length > 12) line = line.slice(0, -2);
    if (line !== `OBJ ${run.index + 1}/${run.sortie.objectives.length}: ${obj.label}`) line += '…';
    ctx.fillText(line, 16, 43);
    ctx.fillText(g ? `${Math.round(g.dist)} m · brg ${String(Math.round(g.bearing)).padStart(3, '0')}°` : '', 16, 59);
  }
  // Credits under the minimap, right-aligned.
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23c';
  const cred = `CR ${career.credits + (run ? run.creditsEarned : 0)}`;
  const mapSize = Math.min(118, Math.max(84, view.w * 0.16));
  ctx.fillText(cred, view.w - 8 - ctx.measureText(cred).width, 8 + mapSize + 16);
  return y + big + 28; // HUD bottom edge, for the stall-speed note
}

// Minimap in the top-right corner, clear of the centre play area.
export function drawMinimap(ctx, view, flight, run, world) {
  const size = Math.min(118, Math.max(84, view.w * 0.16));
  const x0 = view.w - size - 8, y0 = 8;
  ctx.fillStyle = 'rgba(8,10,22,0.85)';
  ctx.fillRect(x0, y0, size, size);
  ctx.strokeStyle = 'rgba(255,138,42,0.7)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(x0, y0, size, size);
  const scale = size / 9500;
  const mx = (wx) => x0 + size / 2 + wx * scale;
  const my = (wy) => y0 + size / 2 - (wy - 2400) * scale;
  // Islands + volcanoes.
  ctx.fillStyle = '#4a4658';
  for (const isl of world.islands) {
    ctx.beginPath(); ctx.arc(mx(isl.x), my(isl.y), Math.max(2, isl.r * scale), 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#ff6a1a';
  for (const v of world.volcanoes) {
    ctx.beginPath(); ctx.arc(mx(v.x), my(v.y), 3.4, 0, Math.PI * 2); ctx.fill();
  }
  // Ash banks.
  ctx.fillStyle = 'rgba(150,140,155,0.5)';
  for (const c of world.ashClouds) {
    ctx.beginPath(); ctx.arc(mx(c.x), my(c.y), Math.max(2, c.r * scale), 0, Math.PI * 2); ctx.fill();
  }
  // Runway.
  ctx.strokeStyle = '#e8ecf4';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(mx(world.runway.x), my(world.runway.y - world.runway.len / 2));
  ctx.lineTo(mx(world.runway.x), my(world.runway.y + world.runway.len / 2));
  ctx.stroke();
  // Objectives: done dim, current ember, future pale.
  if (run) {
    run.sortie.objectives.forEach((o, i) => {
      ctx.fillStyle = run.done[i] ? '#5a6274' : i === run.index ? '#ff8a2a' : '#cfd6e4';
      ctx.beginPath(); ctx.arc(mx(o.x), my(o.y), i === run.index ? 4 : 2.6, 0, Math.PI * 2); ctx.fill();
    });
  }
  // Own ship triangle.
  const px = mx(flight.x), py = my(flight.y);
  const a = flight.heading * Math.PI / 180;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(a);
  ctx.fillStyle = '#ffd23c';
  ctx.beginPath();
  ctx.moveTo(0, -6); ctx.lineTo(4.4, 5); ctx.lineTo(-4.4, 5);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.font = '700 9px system-ui, sans-serif';
  ctx.fillStyle = '#ffb35c';
  ctx.fillText('N', x0 + size / 2 - 3, y0 + 11);
}

// 6-part damage diagram, left side above the gear/flap lamps (clear of the aeroplane).
export function drawDamageDiagram(ctx, view, flight, panelBottom) {
  const w = 118, h = 86;
  const panelTop = panelBottom - Math.min(150, Math.max(96, view.h * 0.2));
  const x0 = 8, y0 = panelTop - 92 - h;
  ctx.fillStyle = 'rgba(8,8,20,0.8)';
  ctx.fillRect(x0, y0, w, h);
  ctx.strokeStyle = 'rgba(255,138,42,0.55)';
  ctx.strokeRect(x0, y0, w, h);
  ctx.font = '700 9px system-ui, sans-serif';
  ctx.fillStyle = '#ffb35c';
  ctx.fillText('AIRFRAME', x0 + 8, y0 + 13);
  const parts = [
    ['ENG L', flight.damage.engineL], ['ENG R', flight.damage.engineR],
    ['WING', flight.damage.wing], ['FUSE', flight.damage.fuselage],
    ['GEAR', flight.damage.gear], ['TAIL', flight.damage.tail],
  ];
  parts.forEach(([name, dmg], i) => {
    const px = x0 + 8 + (i % 2) * 56, py = y0 + 22 + Math.floor(i / 2) * 20;
    ctx.fillStyle = dmg > 0.66 ? '#ff5a3c' : dmg > 0.33 ? '#ffd23c' : '#7dff9a';
    ctx.fillRect(px, py, 10, 10);
    ctx.fillStyle = '#e8ecf4';
    ctx.font = '700 9px system-ui, sans-serif';
    ctx.fillText(name, px + 14, py + 9);
  });
  ctx.fillStyle = '#cfd6e4';
  ctx.fillText(`TOTAL ${Math.round(totalDamage(flight) * 100)}%`, x0 + 8, y0 + h - 7);
}

// Centre warnings: STALL, ASH, GEAR, PAPI callout on approach, plus transient messages.
export function drawWarnings(ctx, view, flight, run, world, t) {
  const warns = [];
  if (flight.stalled) warns.push({ text: 'STALL — NOSE DOWN, ADD POWER', color: '#ff5a3c' });
  if (flight.ashNow > 0.05) warns.push({ text: 'ASH INGESTION — ENGINES SUFFERING', color: '#ffd23c' });
  const obj = run ? run.sortie.objectives[run.index] : null;
  if (obj && obj.type === 'land' && !flight.gearDown) warns.push({ text: 'GEAR UP ON APPROACH — PRESS G', color: '#ff5a3c' });
  if (flight.fuel < flight.fuelCap * 0.15 && flight.fuel > 0) warns.push({ text: 'LOW FUEL', color: '#ffd23c' });
  if (flight.fuel <= 0) warns.push({ text: 'FUEL EXHAUSTED — GLIDE HOME', color: '#ff5a3c' });
  let y = Math.max(view.h * 0.2, (view.w < 560 ? 167 : 70) + 34);
  ctx.textAlign = 'center';
  for (const w of warns) {
    const blink = Math.sin(t * 8) > -0.2;
    if (!blink && w.color === '#ff5a3c') { y += 30; continue; }
    ctx.font = '800 17px system-ui, sans-serif';
    const tw = ctx.measureText(w.text).width + 24;
    ctx.fillStyle = 'rgba(10,6,6,0.8)';
    ctx.fillRect(view.cx - tw / 2, y - 19, tw, 26);
    ctx.fillStyle = w.color;
    ctx.fillText(w.text, view.cx, y);
    y += 30;
  }
  // PAPI callout when the landing objective is live and the strip is near.
  if (obj && obj.type === 'land' && world) {
    const whites = papiWhites(flight, world.runway, flight.mods.sharpPapi);
    const call = whites === 2 ? 'ON GLIDEPATH' : whites > 2 ? 'HIGH — EASE DOWN' : 'LOW — ADD POWER';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillStyle = whites === 2 ? '#7dff9a' : '#ffd23c';
    ctx.fillText(`PAPI ${whites}W ${4 - whites}R · ${call}`, view.cx, y + 6);
    y += 24;
  }
  if (run && run.messageTime > 0 && run.message) {
    ctx.font = '700 15px system-ui, sans-serif';
    const tw = ctx.measureText(run.message).width + 24;
    ctx.fillStyle = 'rgba(8,8,20,0.82)';
    ctx.fillRect(view.cx - tw / 2, y - 19, tw, 26);
    ctx.fillStyle = '#ffe2b8';
    ctx.fillText(run.message, view.cx, y);
  }
  ctx.textAlign = 'left';
  // Stall-speed tick reminder under the HUD numerals.
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(232,236,244,0.75)';
  const hudBottom = view.w < 560 ? 118 + 49 : 8 + 62;
  ctx.fillText(`stall ${Math.round(stallSpeedOf(flight))} kt`, view.cx - 30, hudBottom + 14);
}

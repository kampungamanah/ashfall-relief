// ASHFALL RELIEF — terrain: seeded region worlds (islands, volcanoes, villages, ash banks,
// runway) and the chase-view projection that turns world points into screen points.
// All art is drawn in code; the same seed always builds the same archipelago.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DEG = Math.PI / 180;

// Build one region's world: islands with wobbly coasts, two volcano cones with lava,
// villages with lit windows, ash banks at flying altitude, and the home runway.
export function buildRegionWorld(region) {
  const rnd = mulberry32(region.seed);
  const islands = [];
  const islandSpots = [
    { x: -900, y: 1800, r: 950 }, { x: 1100, y: 2600, r: 1050 }, { x: -300, y: 3600, r: 900 },
    { x: 1500, y: 4200, r: 800 }, { x: -1700, y: 800, r: 700 }, { x: 400, y: 5200, r: 1100 },
    { x: -1500, y: 4300, r: 750 }, { x: 2200, y: 1200, r: 650 }, { x: 0, y: -1600, r: 1000 },
  ];
  for (const spot of islandSpots) {
    const pts = [];
    const n = 14;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2;
      const rr = spot.r * (0.72 + rnd() * 0.45);
      pts.push({ x: spot.x + Math.cos(ang) * rr, y: spot.y + Math.sin(ang) * rr * 0.8 });
    }
    islands.push({ x: spot.x, y: spot.y, r: spot.r, pts, shade: rnd() });
  }
  const volcanoes = [
    { x: 1100, y: 2900, r: 620, h: 1900 },
    { x: -700, y: 4100, r: 520, h: 1500 },
  ];
  const villages = [];
  const villageSpots = [
    { x: -1400, y: 2600 }, { x: 1300, y: 3000 }, { x: -1500, y: 2100 },
    { x: 1700, y: 2600 }, { x: -400, y: 900 }, { x: 900, y: 4300 },
  ];
  for (const v of villageSpots) {
    const houses = [];
    for (let i = 0; i < 16; i++) {
      houses.push({ dx: (rnd() - 0.5) * 420, dy: (rnd() - 0.5) * 320, lit: rnd() > 0.35 });
    }
    villages.push({ x: v.x, y: v.y, houses });
  }
  const ashClouds = [];
  const ashCount = Math.round(5 + region.ash * 6);
  for (let i = 0; i < ashCount; i++) {
    ashClouds.push({
      x: (rnd() - 0.5) * 3600, y: 900 + rnd() * 3600, r: 380 + rnd() * 420,
      altLo: 500 + rnd() * 500, altHi: 1500 + rnd() * 700, drift: rnd() * Math.PI * 2,
    });
  }
  const runway = { x: 0, y: 0, len: region.runwayLen, wid: 90, heading: 0 };
  return { region, islands, volcanoes, villages, ashClouds, runway };
}

// Is the point inside an ash bank at this altitude? Returns 0..1 density.
export function ashDensityAt(world, x, y, alt) {
  let best = 0;
  for (const c of world.ashClouds) {
    if (alt < c.altLo || alt > c.altHi) continue;
    const dx = x - c.x, dy = y - c.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < c.r) best = Math.max(best, 1 - d / c.r);
  }
  return best;
}

// Ground height under a point: volcano cones and island domes rise from the sea (0).
export function groundHeightAt(world, x, y) {
  let h = 0;
  for (const v of world.volcanoes) {
    const dx = x - v.x, dy = y - v.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < v.r) h = Math.max(h, v.h * (1 - d / v.r));
  }
  for (const isl of world.islands) {
    const dx = x - isl.x, dy = (y - isl.y) / 0.8;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < isl.r) h = Math.max(h, 260 * (1 - d / isl.r));
  }
  const rw = world.runway;
  if (Math.abs(x - rw.x) < 260 && Math.abs(y - rw.y) < rw.len * 0.75) h = 0;
  return h;
}

// Chase-view projection. view: {w,h,horizon,focal,cx}. flight: {x,y,alt,heading}.
// Returns {x,y,s,dist} in screen pixels, or null when behind the camera.
export function projectPoint(view, flight, wx, wy, alt) {
  const dx = wx - flight.x;
  const dy = wy - flight.y;
  const hdg = flight.heading * DEG;
  const fwd = dx * Math.sin(hdg) + dy * Math.cos(hdg);
  const right = dx * Math.cos(hdg) - dy * Math.sin(hdg);
  if (fwd < 30) return null;
  const camAlt = flight.alt + 46;
  const s = view.focal / fwd;
  return {
    x: view.cx + right * s,
    y: view.horizon + (camAlt - alt) * s * 0.62,
    s, dist: fwd, right,
  };
}

function drawSky(ctx, view, region, t) {
  const g = ctx.createLinearGradient(0, 0, 0, view.horizon + 40);
  g.addColorStop(0, region.skyTop);
  g.addColorStop(0.55, region.skyMid);
  g.addColorStop(1, region.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, view.w, view.horizon + 40);
  // Low ember sun, fixed on the western skyline.
  const sunX = view.w * 0.78, sunY = view.horizon - view.h * 0.05;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, view.w * 0.34);
  glow.addColorStop(0, 'rgba(255,150,60,0.85)');
  glow.addColorStop(0.25, 'rgba(255,110,40,0.35)');
  glow.addColorStop(1, 'rgba(255,90,30,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, view.w, view.horizon + 40);
  ctx.fillStyle = region.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, Math.max(10, view.w * 0.018), 0, Math.PI * 2); ctx.fill();
  // Stars fade in with the region's night factor.
  if (region.night > 0.3) {
    ctx.fillStyle = `rgba(230,235,255,${0.75 * region.night})`;
    const rnd = mulberry32(77);
    for (let i = 0; i < 90; i++) {
      const sx = rnd() * view.w, sy = rnd() * view.horizon * 0.8;
      ctx.fillRect(sx, sy, 1.6, 1.6);
    }
  }
  // Far volcano silhouettes on the horizon line.
  ctx.fillStyle = 'rgba(18,14,34,0.85)';
  ctx.beginPath();
  ctx.moveTo(0, view.horizon + 6);
  ctx.lineTo(view.w * 0.16, view.horizon - view.h * 0.09);
  ctx.lineTo(view.w * 0.3, view.horizon + 6);
  ctx.lineTo(view.w * 0.52, view.horizon - view.h * 0.13);
  ctx.lineTo(view.w * 0.66, view.horizon + 6);
  ctx.lineTo(view.w, view.horizon + 6);
  ctx.closePath(); ctx.fill();
  // Lava ember at the big silhouette's crater.
  const flick = 0.7 + 0.3 * Math.sin(t * 3.1);
  ctx.fillStyle = `rgba(255,110,26,${0.8 * flick})`;
  ctx.beginPath();
  ctx.ellipse(view.w * 0.52, view.horizon - view.h * 0.128, view.w * 0.012, 3, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawSea(ctx, view, region, flight) {
  const g = ctx.createLinearGradient(0, view.horizon, 0, view.h);
  g.addColorStop(0, region.sea2);
  g.addColorStop(1, region.sea);
  ctx.fillStyle = g;
  ctx.fillRect(0, view.horizon, view.w, view.h - view.horizon);
  // Sun glitter path on the water.
  ctx.fillStyle = 'rgba(255,140,60,0.10)';
  ctx.beginPath();
  ctx.moveTo(view.w * 0.7, view.horizon);
  ctx.lineTo(view.w * 0.86, view.horizon);
  ctx.lineTo(view.w * 0.98, view.h);
  ctx.lineTo(view.w * 0.58, view.h);
  ctx.closePath(); ctx.fill();
  // Scrolling wave flecks: world-anchored grid so the sea visibly moves beneath.
  ctx.fillStyle = 'rgba(180,200,255,0.16)';
  const step = 220;
  const x0 = Math.floor((flight.x - 2600) / step) * step;
  const y0 = Math.floor((flight.y - 200) / step) * step;
  for (let gx = x0; gx < flight.x + 2600; gx += step) {
    for (let gy = y0; gy < flight.y + 4200; gy += step) {
      const p = projectPoint(view, flight, gx + ((gx * 7 + gy * 13) % 90), gy, 0);
      if (!p || p.x < -20 || p.x > view.w + 20 || p.y > view.h) continue;
      const wdt = Math.max(2, p.s * 26);
      ctx.fillRect(p.x, p.y, wdt, Math.max(1, p.s * 2.2));
    }
  }
}

function drawIsland(ctx, view, flight, isl, region) {
  const pts = [];
  for (const pt of isl.pts) {
    const p = projectPoint(view, flight, pt.x, pt.y, 0);
    if (!p) return;
    pts.push(p);
  }
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  ctx.fillStyle = isl.shade > 0.5 ? region.land : region.land2;
  ctx.fill();
  ctx.strokeStyle = region.sand;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Lit windows on the island's village side.
  const c = projectPoint(view, flight, isl.x, isl.y, 40);
  if (c && c.dist < 3200) {
    ctx.fillStyle = 'rgba(255,190,90,0.9)';
    const rnd = mulberry32(Math.round(isl.x + isl.y));
    for (let i = 0; i < 7; i++) {
      ctx.fillRect(c.x + (rnd() - 0.5) * c.s * 260, c.y + (rnd() - 0.5) * c.s * 60, 2.4, 2.4);
    }
  }
}

function drawVolcano(ctx, view, flight, v, region, t) {
  const base = [];
  const n = 12;
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2;
    const p = projectPoint(view, flight, v.x + Math.cos(ang) * v.r, v.y + Math.sin(ang) * v.r * 0.85, 0);
    if (!p) return;
    base.push(p);
  }
  const peak = projectPoint(view, flight, v.x, v.y, v.h);
  if (!peak) return;
  // Cone faces, far side first; west faces catch the dusk light, east faces fall dark.
  for (let i = 0; i < n; i++) {
    const a = base[i], b = base[(i + 1) % n];
    ctx.beginPath();
    ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(peak.x, peak.y);
    ctx.closePath();
    const midX = (a.x + b.x) / 2;
    ctx.fillStyle = midX < peak.x ? region.land2 : region.land;
    ctx.fill();
  }
  // Ash strata bands across the cone so it reads as layered rock, not a tent.
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = Math.max(1, peak.s * 3);
  for (const frac of [0.3, 0.55, 0.78]) {
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const b = base[i % n];
      const sx = peak.x + (b.x - peak.x) * frac;
      const sy = peak.y + (b.y - peak.y) * frac;
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
  }
  // Crater lava + smoke plume.
  const flick = 0.75 + 0.25 * Math.sin(t * 4 + v.x);
  const lavaGlow = ctx.createRadialGradient(peak.x, peak.y, 1, peak.x, peak.y, Math.max(8, peak.s * 130));
  lavaGlow.addColorStop(0, 'rgba(255,120,30,0.55)');
  lavaGlow.addColorStop(1, 'rgba(255,120,30,0)');
  ctx.fillStyle = lavaGlow;
  ctx.beginPath();
  ctx.ellipse(peak.x, peak.y, Math.max(8, peak.s * 130), Math.max(4, peak.s * 40), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = region.lava;
  ctx.globalAlpha = flick;
  ctx.beginPath();
  ctx.ellipse(peak.x, peak.y, Math.max(3, peak.s * 60), Math.max(1.5, peak.s * 16), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(60,55,70,0.5)';
  for (let i = 0; i < 5; i++) {
    const py = peak.y - peak.s * (60 + i * 70) - (t * 14 + i * 23) % 30;
    ctx.beginPath();
    ctx.ellipse(peak.x + Math.sin(t * 0.7 + i) * peak.s * 30, py, peak.s * (40 + i * 26), peak.s * 22, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Lava runnel down the near face.
  const foot = projectPoint(view, flight, v.x - v.r * 0.3, v.y - v.r * 0.6, 60);
  if (foot) {
    ctx.strokeStyle = 'rgba(255,100,20,0.75)';
    ctx.lineWidth = Math.max(1.5, peak.s * 7);
    ctx.beginPath(); ctx.moveTo(peak.x, peak.y); ctx.lineTo(foot.x, foot.y); ctx.stroke();
  }
}

export function runwayCorners(runway) {
  const hl = runway.len / 2, hw = runway.wid / 2;
  return [
    { x: runway.x - hw, y: runway.y - hl }, { x: runway.x + hw, y: runway.y - hl },
    { x: runway.x + hw, y: runway.y + hl }, { x: runway.x - hw, y: runway.y + hl },
  ];
}

// PAPI: four lights beside the threshold; white = above glidepath, red = below.
// Bush-strip glidepath is a steep 12 degrees. Returns whites shown (4 high .. 0 low).
export function papiWhites(flight, runway, sharp) {
  const dy = runway.y - runway.len / 2 - flight.y;
  const dist = Math.max(60, Math.abs(dy));
  const angle = Math.atan2(Math.max(0, flight.alt), dist) * 57.3;
  const ideal = 12.0;
  const band = sharp ? 0.7 : 1.2;
  if (angle > ideal + band * 2) return 4;
  if (angle > ideal + band) return 3;
  if (angle > ideal - band) return 2;
  if (angle > ideal - band * 2) return 1;
  return 0;
}

function drawRunway(ctx, view, flight, world, t, sharpPapi) {
  const rw = world.runway;
  const corners = runwayCorners(rw).map((c) => projectPoint(view, flight, c.x, c.y, 0));
  if (corners.some((c) => !c)) return;
  ctx.beginPath();
  ctx.moveTo(corners[0].x, corners[0].y);
  for (let i = 1; i < 4; i++) ctx.lineTo(corners[i].x, corners[i].y);
  ctx.closePath();
  ctx.fillStyle = '#23232c';
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,240,230,0.85)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Centreline dashes + threshold bars.
  ctx.strokeStyle = 'rgba(245,245,235,0.9)';
  for (let i = 0; i < 9; i++) {
    const yy = rw.y - rw.len / 2 + (i + 0.5) * (rw.len / 9);
    const a = projectPoint(view, flight, rw.x, yy - 30, 0);
    const b = projectPoint(view, flight, rw.x, yy + 30, 0);
    if (!a || !b) continue;
    ctx.lineWidth = Math.max(1.5, a.s * 5);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  // Edge lights, ember white.
  ctx.fillStyle = '#ffe9b0';
  for (let i = 0; i <= 8; i++) {
    const yy = rw.y - rw.len / 2 + i * (rw.len / 8);
    for (const sx of [-1, 1]) {
      const p = projectPoint(view, flight, rw.x + sx * (rw.wid / 2 + 12), yy, 6);
      if (!p) continue;
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.6, p.s * 4), 0, Math.PI * 2); ctx.fill();
    }
  }
  // PAPI box left of the near threshold.
  const whites = papiWhites(flight, rw, sharpPapi);
  const base = projectPoint(view, flight, rw.x - rw.wid / 2 - 46, rw.y - rw.len / 2 + 40, 8);
  if (base) {
    const r = Math.max(2.2, base.s * 6);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i < whites ? '#ffffff' : '#ff2a1e';
      ctx.beginPath();
      ctx.arc(base.x + i * r * 2.3, base.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (flight.alt < 650) {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.font = `700 ${Math.max(9, r * 3.2)}px system-ui, sans-serif`;
      ctx.fillText('PAPI', base.x, Math.min(base.y - r * 2.4, view.h - 170));
    }
  }
}

function drawVillage(ctx, view, flight, village) {
  const c = projectPoint(view, flight, village.x, village.y, 0);
  if (!c || c.dist > 4200) return;
  for (const hse of village.houses) {
    const p = projectPoint(view, flight, village.x + hse.dx, village.y + hse.dy, 12);
    if (!p) continue;
    const s = Math.max(1.5, p.s * 16);
    ctx.fillStyle = '#17141f';
    ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s * 0.7);
    if (hse.lit) {
      ctx.fillStyle = '#ffc266';
      ctx.fillRect(p.x - s * 0.14, p.y - s * 0.14, s * 0.28, s * 0.28);
    }
  }
}

function drawAshBanks(ctx, view, flight, world, t) {
  for (const c of world.ashClouds) {
    const midAlt = (c.altLo + c.altHi) / 2;
    const p = projectPoint(view, flight, c.x, c.y, midAlt);
    if (!p || p.dist > 5200) continue;
    const wdt = Math.min(view.w * 0.55, c.r * p.s * 2);
    // Cluster of soft puffs, denser in the middle, so the bank reads as ash not a disc.
    const rnd = mulberry32(Math.round(c.x * 3 + c.y));
    for (let i = 0; i < 13; i++) {
      const ox = (rnd() - 0.5) * wdt * 0.9 + Math.sin(c.drift + i + t * 0.1) * wdt * 0.03;
      const oy = (rnd() - 0.5) * wdt * 0.26;
      const rr = wdt * (0.07 + rnd() * 0.1);
      const grad = ctx.createRadialGradient(p.x + ox, p.y + oy, 1, p.x + ox, p.y + oy, rr);
      grad.addColorStop(0, 'rgba(66,60,74,0.38)');
      grad.addColorStop(1, 'rgba(66,60,74,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(p.x + ox, p.y + oy, rr, rr * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(140,128,138,0.28)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - wdt * 0.05, wdt * 0.16, wdt * 0.05, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Falling ash motes near the camera: sells speed and the ashfall mood.
function drawAshMotes(ctx, view, flight, t) {
  ctx.fillStyle = 'rgba(200,195,205,0.5)';
  const rnd = mulberry32(4242);
  for (let i = 0; i < 46; i++) {
    const seedX = rnd(), seedY = rnd(), seedS = rnd();
    const drift = (t * (26 + seedS * 40) + seedY * view.h) % view.h;
    const x = ((seedX * view.w + Math.sin(t + i) * 14 + flight.heading * 2) % view.w + view.w) % view.w;
    ctx.fillRect(x, drift, 1 + seedS * 2, 1 + seedS * 2);
  }
}

// Full terrain pass: sky, sea, islands, volcanoes, villages, runway, ash.
export function drawTerrain(ctx, view, world, flight, t, sharpPapi) {
  drawSky(ctx, view, world.region, t);
  drawSea(ctx, view, world.region, flight);
  const sorted = [...world.islands].sort((a, b) => {
    const da = (a.x - flight.x) ** 2 + (a.y - flight.y) ** 2;
    const db = (b.x - flight.x) ** 2 + (b.y - flight.y) ** 2;
    return db - da;
  });
  for (const isl of sorted) drawIsland(ctx, view, flight, isl, world.region);
  for (const v of world.volcanoes) drawVolcano(ctx, view, flight, v, world.region, t);
  for (const vil of world.villages) drawVillage(ctx, view, flight, vil);
  drawRunway(ctx, view, flight, world, t, sharpPapi);
  drawAshBanks(ctx, view, flight, world, t);
  drawAshMotes(ctx, view, flight, t);
}

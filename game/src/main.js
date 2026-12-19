// ASHFALL RELIEF — main: screen state machine (hangar title, flight, pause, debrief),
// the render loop, DOM wiring for every menu button, career persistence hooks, and the
// deterministic ?shot= states used for the entry screenshots.

import { AIRCRAFT, DIFFICULTIES, SORTIES, REFITS, FEATS, TOTAL_OBJECTIVES,
  regionById, aircraftById, sortieById, difficultyById, computeMods } from './data.js';
import { buildRegionWorld, drawTerrain, ashDensityAt, groundHeightAt } from './terrain.js';
import { drawAircraftChase, drawAircraftSide } from './aircraft.js';
import { createFlight, stepFlight, gradeLanding, applyLandingDamage, totalDamage } from './physics.js';
import { createSortieRun, updateObjectives, drawObjectiveMarker, drawGuidanceArrow, currentObjective } from './missions.js';
import { drawInstrumentPanel, drawHudTop, drawMinimap, drawDamageDiagram, drawWarnings } from './panel.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { loadCareer, saveCareer, settleSortie, damageSummary } from './debrief.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const audio = createAudio();

const career = loadCareer();
const selection = { aircraftId: 'kestrel', difficultyId: 'calm', sortieId: 's01' };

let screen = 'menu'; // menu | fly | debrief
let paused = false;
let world = null;
let flight = null;
let run = null;
let debriefData = null;
let endTimer = 0;
let endKind = '';
let propAngle = 0;
let elapsed = 0;
let shotMode = null;

const view = { w: 960, h: 540, horizon: 230, focal: 620, cx: 480 };
let touchVisible = false;

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  view.w = window.innerWidth;
  view.h = window.innerHeight;
  canvas.width = Math.round(view.w * dpr);
  canvas.height = Math.round(view.h * dpr);
  canvas.style.width = view.w + 'px';
  canvas.style.height = view.h + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  view.cx = view.w / 2;
  view.horizon = view.h * 0.42;
  view.focal = view.h * 1.18;
  touchVisible = view.w <= 760 || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  document.body.classList.toggle('touch-on', touchVisible);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function panelBottom() { return touchVisible ? view.h - 118 : view.h; }
function panelHeight() { return Math.min(150, Math.max(96, view.h * 0.2)); }

const input = createInput(canvas, {
  onWheelThrottle(delta) {
    if (flight && screen === 'fly' && !paused) {
      flight.throttle = Math.max(0, Math.min(1, flight.throttle + delta));
    }
  },
});

// ---------------------------------------------------------------- menu building

const $ = (id) => document.getElementById(id);

function buildAircraftCards() {
  const wrap = $('aircraftCards');
  wrap.innerHTML = '';
  for (const ac of AIRCRAFT) {
    const btn = document.createElement('button');
    btn.className = 'ac-card' + (ac.id === selection.aircraftId ? ' selected' : '');
    btn.dataset.aircraft = ac.id;
    btn.setAttribute('aria-label', `Select aircraft ${ac.name}`);
    const thumb = document.createElement('canvas');
    thumb.width = 190; thumb.height = 74;
    thumb.className = 'ac-thumb';
    btn.appendChild(thumb);
    const name = document.createElement('span');
    name.className = 'ac-name';
    name.textContent = ac.name;
    btn.appendChild(name);
    const stats = document.createElement('span');
    stats.className = 'ac-stats';
    stats.textContent = `SPD ${ac.cruise} · CLIMB ${ac.climb} · FUEL ${ac.fuel} · TOUGH ${ac.tough.toFixed(2)}`;
    btn.appendChild(stats);
    btn.addEventListener('click', () => {
      selection.aircraftId = ac.id;
      audio.unlock(); audio.click();
      buildAircraftCards();
      updateMenuDetail();
    });
    wrap.appendChild(btn);
    drawAircraftSide(thumb.getContext('2d'), 190, 74, ac, 0.7);
  }
}

function buildDifficultyRow() {
  const wrap = $('difficultyRow');
  wrap.innerHTML = '';
  for (const d of DIFFICULTIES) {
    const btn = document.createElement('button');
    btn.className = 'pill' + (d.id === selection.difficultyId ? ' selected' : '');
    btn.dataset.difficulty = d.id;
    btn.textContent = d.name;
    btn.addEventListener('click', () => {
      selection.difficultyId = d.id;
      audio.unlock(); audio.click();
      buildDifficultyRow();
      updateMenuDetail();
    });
    wrap.appendChild(btn);
  }
}

function buildSortieGrid() {
  const wrap = $('sortieGrid');
  wrap.innerHTML = '';
  SORTIES.forEach((s, i) => {
    const btn = document.createElement('button');
    const done = career.completedSorties.includes(s.id);
    btn.className = 'sortie-btn' + (s.id === selection.sortieId ? ' selected' : '') + (done ? ' done' : '');
    btn.dataset.sortie = s.id;
    btn.textContent = `${i + 1}`;
    btn.title = s.name;
    btn.setAttribute('aria-label', `Sortie ${i + 1}: ${s.name}`);
    btn.addEventListener('click', () => {
      selection.sortieId = s.id;
      audio.unlock(); audio.click();
      buildSortieGrid();
      updateMenuDetail();
    });
    wrap.appendChild(btn);
  });
}

function updateMenuDetail() {
  const s = sortieById(selection.sortieId);
  const ac = aircraftById(selection.aircraftId);
  const d = difficultyById(selection.difficultyId);
  const idx = SORTIES.indexOf(s) + 1;
  $('sortieDetail').innerHTML =
    `<strong>${idx}. ${s.name}</strong> · ${regionById(s.region).name} · reward ${s.reward} cr<br>` +
    `${s.desc}<br><span class="dim">${ac.name} · ${d.name} · ${s.objectives.length} objectives: ` +
    `${s.objectives.map((o) => o.label).join(' → ')}</span>`;
  $('careerLine').textContent =
    `Credits ${career.credits} · Sorties done ${career.completedSorties.length}/12 · Feats ${career.feats.length}/24 · Refits ${career.ownedRefits.length}/18`;
}

function buildRefits() {
  const wrap = $('refitList');
  wrap.innerHTML = '';
  for (const r of REFITS) {
    const owned = career.ownedRefits.includes(r.id);
    const needsMet = !r.needs || career.ownedRefits.includes(r.needs);
    const row = document.createElement('div');
    row.className = 'refit-row';
    const text = document.createElement('div');
    text.innerHTML = `<strong>${r.name}</strong> — ${r.desc}` +
      (r.needs && !needsMet ? `<br><span class="dim">Needs ${REFITS.find((x) => x.id === r.needs).name} first.</span>` : '');
    const btn = document.createElement('button');
    btn.className = 'buy-btn';
    btn.dataset.refit = r.id;
    if (owned) { btn.textContent = 'FITTED'; btn.disabled = true; }
    else if (!needsMet) { btn.textContent = 'LOCKED'; btn.disabled = true; }
    else if (career.credits < r.cost) { btn.textContent = `${r.cost} cr`; btn.disabled = true; }
    else {
      btn.textContent = `BUY ${r.cost} cr`;
      btn.addEventListener('click', () => {
        career.credits -= r.cost;
        career.ownedRefits.push(r.id);
        saveCareer(career);
        audio.unlock(); audio.chime();
        buildRefits();
        updateMenuDetail();
        toast(`${r.name} fitted.`);
      });
    }
    row.appendChild(text);
    row.appendChild(btn);
    wrap.appendChild(row);
  }
  $('refitCredits').textContent = `Credits: ${career.credits}`;
}

function buildFeats() {
  const wrap = $('featList');
  wrap.innerHTML = '';
  for (const f of FEATS) {
    const earned = career.feats.includes(f.id);
    const row = document.createElement('div');
    row.className = 'feat-row' + (earned ? ' earned' : '');
    row.innerHTML = `<span class="feat-badge">${earned ? '★' : '☆'}</span> <strong>${f.name}</strong> — ${f.desc}`;
    wrap.appendChild(row);
  }
  $('featCount').textContent = `${career.feats.length} of ${FEATS.length} feats earned`;
}

let toastTimer = 0;
function toast(text) {
  const el = $('toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

// ---------------------------------------------------------------- flight lifecycle

function startSortie() {
  const sortie = sortieById(selection.sortieId);
  const region = regionById(sortie.region);
  const ac = aircraftById(selection.aircraftId);
  const diff = difficultyById(selection.difficultyId);
  const mods = computeMods(career.ownedRefits);
  world = buildRegionWorld(region);
  flight = createFlight(ac, region, diff, mods);
  run = createSortieRun(sortie, diff);
  run.message = `${sortie.name} — ${sortie.objectives[0].label}`;
  run.messageTime = 4;
  debriefData = null;
  endTimer = 0; endKind = '';
  paused = false;
  screen = 'fly';
  showScreen();
  statusEl.textContent = `Flying ${sortie.name}. Objective: ${sortie.objectives[0].label}`;
}

function finishSortie(kind, landing) {
  endKind = kind;
  endTimer = kind === 'crash' ? 1.6 : 1.1;
  if (kind === 'crash') {
    run.failed = true;
    run.failReason = landing && landing.notes ? landing.notes[0] : 'The aeroplane came down.';
    audio.crash();
  }
  if (kind === 'early') {
    run.failed = true;
    run.failReason = 'Landed before the sortie was done. The squadron needed those objectives.';
  }
  if (kind === 'success') audio.fanfare();
  settlePending = landing;
}
let settlePending = null;

function showDebrief() {
  debriefData = settleSortie(career, run, flight, settlePending || { grade: 'C', score: 0, crash: run.failed, notes: [run.failReason] });
  screen = 'debrief';
  const d = debriefData;
  $('debriefTitle').textContent = d.success ? `SORTIE COMPLETE — GRADE ${d.landing.grade}` : 'SORTIE FAILED';
  $('debriefSub').textContent = `${run.sortie.name} · ${flight.aircraft.name} · ${flight.difficulty.name}`;
  const rows = d.lines.map((l) =>
    `<div class="obj-row ${l.done ? 'done' : ''}"><span>${l.done ? '✓' : '✗'}</span> ${l.label}<span class="dim"> — ${l.note}</span></div>`).join('');
  const dmg = damageSummary(d.damage).map((p) =>
    `<span class="dmg-chip ${p.pct > 66 ? 'bad' : p.pct > 33 ? 'warn' : ''}">${p.name} ${p.pct}%</span>`).join('');
  const feats = d.newFeats.length
    ? `<div class="feats-new">New feats: ${d.newFeats.map((f) => '★ ' + f.name).join(' · ')}</div>` : '';
  $('debriefBody').innerHTML =
    (d.success ? '' : `<div class="fail-reason">${d.failReason}</div>`) +
    rows +
    (d.landing && d.landing.notes ? `<div class="landing-notes">${d.landing.notes.join(' ')}</div>` : '') +
    `<div class="dmg-row">${dmg}</div>` +
    `<div class="ledger">Objectives ${d.objectiveCredits} cr · Bonus ${d.bonus} cr · Damage bill −${d.damageBill} cr · <strong>Net ${d.net} cr</strong></div>` +
    `<div class="ledger dim">Fuel left ${d.fuelLeft} · Top speed ${d.maxSpeed} kt · Time ${d.timeSec}s · Credits now ${career.credits}</div>` +
    feats;
  showScreen();
  buildSortieGrid();
  updateMenuDetail();
  statusEl.textContent = d.success ? `Sortie complete, grade ${d.landing.grade}` : 'Sortie failed';
}

function showScreen() {
  $('menu').style.display = screen === 'menu' ? 'flex' : 'none';
  $('debrief').style.display = screen === 'debrief' ? 'flex' : 'none';
  $('touchControls').style.display = screen === 'fly' && touchVisible ? 'block' : 'none';
  $('flightBtns').style.display = screen === 'fly' && !touchVisible ? 'flex' : 'none';
  $('pauseOverlay').style.display = paused && screen === 'fly' ? 'flex' : 'none';
  if (screen === 'menu') {
    $('refitsPanel').style.display = menuPanel === 'refits' ? 'flex' : 'none';
    $('featsPanel').style.display = menuPanel === 'feats' ? 'flex' : 'none';
    $('helpPanel').style.display = menuPanel === 'help' ? 'flex' : 'none';
  }
}

let menuPanel = 'none';

function handleAction(action) {
  if (action === 'mute') {
    const muted = audio.toggleMute();
    toast(muted ? 'Sound off' : 'Sound on');
    return;
  }
  if (screen === 'menu') {
    if (action === 'confirm') startSortie();
    return;
  }
  if (screen === 'debrief') {
    if (action === 'confirm') { screen = 'menu'; showScreen(); }
    return;
  }
  if (screen !== 'fly') return;
  if (action === 'pause') { paused = !paused; showScreen(); audio.click(); return; }
  if (action === 'restart') { startSortie(); return; }
  if (paused) return;
  if (action === 'gear') {
    flight.gearDown = !flight.gearDown;
    run.message = flight.gearDown ? 'Gear down.' : 'Gear up.';
    run.messageTime = 1.4;
    audio.click();
  } else if (action === 'flaps') {
    flight.flaps = flight.flaps > 0 ? 0 : 1;
    run.message = flight.flaps > 0 ? 'Flaps down — slower stall, more drag.' : 'Flaps up.';
    run.messageTime = 1.4;
    audio.click();
  } else if (action === 'drop') {
    pendingDrop = true;
  }
}
let pendingDrop = false;

// ---------------------------------------------------------------- update + render

function updateFlight(dt) {
  const pilot = input.read();
  const ash = ashDensityAt(world, flight.x, flight.y, flight.alt);
  flight.ashNow = ash;
  const groundH = groundHeightAt(world, flight.x, flight.y);
  const ev = stepFlight(flight, pilot, dt, { ash, groundH });
  if (ev.stalledNow) audio.warn();
  if (ev.recoveredNow) { run.message = 'Stall recovered. Nice hands.'; run.messageTime = 2; }
  if (ev.engineOut) { run.message = 'Engines are dying — find the strip.'; run.messageTime = 3; audio.warn(); }

  const action = pendingDrop ? 'drop' : null;
  pendingDrop = false;
  const objEv = updateObjectives(run, flight, action, world);
  if (objEv && objEv.type === 'objective') {
    audio.chime();
    const next = currentObjective(run);
    if (next) statusEl.textContent = `Objective complete. Next: ${next.label}`;
  } else if (objEv && objEv.type === 'miss') {
    audio.thump();
  }

  if (ev.touchedDown && endTimer === 0) {
    const obj = currentObjective(run);
    if (obj && obj.type === 'land') {
      const landing = gradeLanding(flight, world.runway, obj.shortField);
      applyLandingDamage(flight, landing);
      run.done[run.index] = !landing.crash;
      run.results[run.index] = landing.crash ? landing.notes[0] : `Grade ${landing.grade} (${landing.score}/100)`;
      if (!landing.crash) { run.index += 1; run.finished = true; }
      finishSortie(landing.crash ? 'crash' : 'success', landing);
    } else if (groundH > 40 || flight.touchdown.sink > 760 || flight.touchdown.speed > 150) {
      const landing = { grade: 'CRASH', score: 0, crash: true, notes: [groundH > 40 ? 'Flew into the terrain.' : 'Came down far too hard.'] };
      applyLandingDamage(flight, landing);
      finishSortie('crash', landing);
    } else {
      finishSortie('early', { grade: 'C', score: 10, crash: false, notes: ['Touched down with objectives still open.'] });
    }
  }
  if (endTimer > 0) {
    endTimer -= dt;
    if (endTimer <= 0) showDebrief();
  }
  if (run.messageTime > 0) run.messageTime -= dt;
  propAngle += dt * (6 + flight.throttle * 46) * (flight.damage.engineL > 0.92 && flight.damage.engineR > 0.92 ? 0.1 : 1);
  audio.setFlight(flight.throttle, flight.speed, true);
}

const menuCamera = { x: 0, y: -900, alt: 780, heading: 14 };

function render(t) {
  ctx.clearRect(0, 0, view.w, view.h);
  if (screen === 'menu') {
    if (!world) world = buildRegionWorld(regionById(sortieById(selection.sortieId).region));
    drawTerrain(ctx, view, world, menuCamera, t, false);
    return;
  }
  if (!flight || !world) return;
  const shake = flight.buffet * 3;
  const shX = shake ? Math.sin(t * 47) * shake : 0;
  const shY = shake ? Math.cos(t * 53) * shake : 0;
  ctx.save();
  ctx.translate(shX, shY);
  drawTerrain(ctx, view, world, flight, t, flight.mods.sharpPapi);
  if (run) {
    drawObjectiveMarker(ctx, view, flight, run, world, t);
    drawGuidanceArrow(ctx, view, flight, run);
  }
  ctx.restore();
  // The aeroplane: lower-centre, always fully above the instrument panel.
  const pb = panelBottom();
  const panelTop = pb - panelHeight();
  const planeY = Math.min(view.h * 0.6, panelTop - 64);
  const scale = Math.max(0.52, Math.min(1.12, Math.min(view.w, view.h) / 540));
  drawAircraftChase(ctx, view.cx + shX, planeY + shY, scale, {
    bank: flight.bank, pitch: flight.pitch, propAngle,
    aircraft: flight.aircraft, damage: flight.damage,
    gearDown: flight.gearDown, flapsDown: flight.flaps > 0,
    t, throttle: flight.throttle,
  });
  drawHudTop(ctx, view, flight, run, career);
  drawMinimap(ctx, view, flight, run, world);
  drawInstrumentPanel(ctx, view, flight, pb);
  drawDamageDiagram(ctx, view, flight, pb);
  drawWarnings(ctx, view, flight, run, world, t);
  if (flight.crashed) {
    ctx.fillStyle = 'rgba(120,20,8,0.32)';
    ctx.fillRect(0, 0, view.w, view.h);
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd9c9';
    ctx.fillText('DOWN — CREW SAFE, AIRFRAME NOT', view.cx, view.h * 0.34);
    ctx.textAlign = 'left';
  }
  if (!touchVisible) {
    ctx.font = '600 11.5px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(232,236,244,0.75)';
    ctx.fillText('Arrows/A·D steer · W/S throttle · G gear · F flaps · B drop · P pause · R restart · M mute', 10, 84);
  }
}

let lastTs = 0;
function loop(ts) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.033, lastTs ? (ts - lastTs) / 1000 : 0.016);
  lastTs = ts;
  elapsed += dt;
  for (const action of input.drainActions()) handleAction(action);
  if (screen === 'fly' && !paused && !shotMode) updateFlight(dt);
  else if (screen !== 'fly') audio.setFlight(0, 0, false);
  render(shotMode ? 12.5 : elapsed);
}

// ---------------------------------------------------------------- DOM buttons

$('flyBtn').addEventListener('click', () => { audio.unlock(); audio.click(); startSortie(); });
$('refitsBtn').addEventListener('click', () => { menuPanel = 'refits'; buildRefits(); showScreen(); audio.click(); });
$('featsBtn').addEventListener('click', () => { menuPanel = 'feats'; buildFeats(); showScreen(); audio.click(); });
$('helpBtn').addEventListener('click', () => { menuPanel = 'help'; showScreen(); audio.click(); });
$('menuMuteBtn').addEventListener('click', () => handleAction('mute'));
document.querySelectorAll('[data-close-panel]').forEach((btn) => {
  btn.addEventListener('click', () => { menuPanel = 'none'; showScreen(); audio.click(); });
});
$('resumeBtn').addEventListener('click', () => { paused = false; showScreen(); });
$('restartBtn').addEventListener('click', () => startSortie());
$('pauseHangarBtn').addEventListener('click', () => { paused = false; screen = 'menu'; world = null; showScreen(); });
$('pauseMuteBtn').addEventListener('click', () => handleAction('mute'));
$('flightPauseBtn').addEventListener('click', () => handleAction('pause'));
$('flightMuteBtn').addEventListener('click', () => handleAction('mute'));
$('debriefHangarBtn').addEventListener('click', () => { screen = 'menu'; world = null; showScreen(); });
$('debriefAgainBtn').addEventListener('click', () => startSortie());
$('debriefNextBtn').addEventListener('click', () => {
  const i = SORTIES.findIndex((s) => s.id === selection.sortieId);
  selection.sortieId = SORTIES[(i + 1) % SORTIES.length].id;
  buildSortieGrid();
  updateMenuDetail();
  startSortie();
});

// ---------------------------------------------------------------- shot states

function applyShotMode() {
  const params = new URLSearchParams(location.search);
  shotMode = params.get('shot');
  if (!shotMode) return;
  if (shotMode === 'hangar') {
    menuPanel = 'refits';
    buildRefits();
    showScreen();
    // Bottom-sheet the refits so the title and aircraft row stay visible above it.
    const panel = $('refitsPanel');
    panel.style.background = 'rgba(6,5,18,0.38)';
    panel.style.alignItems = 'flex-end';
    panel.style.padding = '0 10px 10px';
    const sheet = panel.querySelector('.panel');
    sheet.style.width = 'min(780px, 98%)';
    sheet.style.maxHeight = '52dvh';
    return;
  }
  if (shotMode === 'cover') {
    startSortie();
    flight.x = 60; flight.y = 820; flight.alt = 1020; flight.heading = 14;
    flight.speed = 126; flight.throttle = 0.72; flight.bank = -7; flight.pitch = 2;
    run.index = 1;
    run.done[0] = true; run.results[0] = 'Ring threaded';
    run.message = 'Ember ring ahead — thread it';
    run.messageTime = 99;
    return;
  }
  if (shotMode === 'landing') {
    startSortie();
    flight.x = 14; flight.y = -1250; flight.alt = 112; flight.heading = 2;
    flight.speed = 82; flight.throttle = 0.3; flight.gearDown = true; flight.flaps = 1;
    flight.vspeed = -520; flight.bank = 1; flight.pitch = -4;
    run.index = 4;
    run.done = [true, true, true, true, false];
    run.message = 'Final approach — mind the PAPI';
    run.messageTime = 99;
    return;
  }
  if (shotMode === 'debrief') {
    selection.sortieId = 's05';
    startSortie();
    run.done = [true, true, true, true, true];
    run.results = ['Ring threaded', 'Water on the fire', 'Water on the fire', 'Ring threaded', 'Grade A (81/100)'];
    run.ringsHit = 2; run.firesDoused = 2; run.creditsEarned = 300;
    run.index = 5; run.finished = true;
    flight.damage.engineL = 0.22; flight.damage.wing = 0.08;
    flight.fuel = 41; flight.maxSpeedSeen = 142; flight.time = 214;
    settlePending = { grade: 'A', score: 81, crash: false, notes: ['Centreline offset 9 units.', 'Sink 240 fpm at 84 kt.'] };
    showDebrief();
    // Render the flight behind the debrief panel for context.
    flight.x = 0; flight.y = -200; flight.alt = 300; flight.heading = 0;
    return;
  }
}

// Debug handle for automated playtests (read-only state snapshot).
window.__ashfall = {
  get screen() { return screen; },
  get paused() { return paused; },
  get flight() { return flight; },
  get run() { return run; },
  get career() { return career; },
  counts: { sorties: SORTIES.length, objectives: TOTAL_OBJECTIVES, aircraft: AIRCRAFT.length, refits: REFITS.length, feats: FEATS.length },
};

buildAircraftCards();
buildDifficultyRow();
buildSortieGrid();
updateMenuDetail();
showScreen();
applyShotMode();
requestAnimationFrame(loop);

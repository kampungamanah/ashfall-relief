// ASHFALL RELIEF — pilot input: keyboard (arrows/WASD pitch+bank, W/S throttle via Shift/Ctrl
// and +/- too, G gear, F flaps, B drop, P pause, R restart, M mute), mouse hold-to-steer with
// wheel throttle, and on-screen touch buttons. One read() shape for the flight model.

export function createInput(canvas, callbacks) {
  const keys = new Set();
  const held = { left: false, right: false, up: false, down: false, thrUp: false, thrDown: false };
  const actions = [];
  let mouseSteer = null; // {x,y} while held

  function queueAction(name) { actions.push(name); }

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (e.repeat) return;
    keys.add(k);
    if (k === 'g') queueAction('gear');
    else if (k === 'f') queueAction('flaps');
    else if (k === 'b') queueAction('drop');
    else if (k === 'p' || k === 'escape') queueAction('pause');
    else if (k === 'r') queueAction('restart');
    else if (k === 'm') queueAction('mute');
    else if (k === 'enter') queueAction('confirm');
  });
  window.addEventListener('keyup', (e) => { keys.delete(e.key.toLowerCase()); });
  window.addEventListener('blur', () => { keys.clear(); mouseSteer = null; });

  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') mouseSteer = { x: e.clientX, y: e.clientY };
  });
  window.addEventListener('pointermove', (e) => {
    if (mouseSteer) { mouseSteer.x = e.clientX; mouseSteer.y = e.clientY; }
  });
  window.addEventListener('pointerup', () => { mouseSteer = null; });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    callbacks.onWheelThrottle(e.deltaY < 0 ? 0.08 : -0.08);
  }, { passive: false });

  // Touch buttons: data-hold for continuous, data-action for one-shot.
  document.querySelectorAll('[data-hold]').forEach((btn) => {
    const name = btn.getAttribute('data-hold');
    const on = (e) => { e.preventDefault(); held[name] = true; btn.classList.add('pressed'); };
    const off = (e) => { e.preventDefault(); held[name] = false; btn.classList.remove('pressed'); };
    btn.addEventListener('pointerdown', on);
    btn.addEventListener('pointerup', off);
    btn.addEventListener('pointerleave', off);
    btn.addEventListener('pointercancel', off);
  });
  document.querySelectorAll('[data-action]').forEach((btn) => {
    btn.addEventListener('click', () => queueAction(btn.getAttribute('data-action')));
  });

  function read() {
    let pitch = 0, bank = 0, throttleDelta = 0;
    if (keys.has('arrowup')) pitch += 1;
    if (keys.has('arrowdown')) pitch -= 1;
    if (keys.has('arrowleft') || keys.has('a')) bank -= 1;
    if (keys.has('arrowright') || keys.has('d')) bank += 1;
    // W/S are throttle (documented); arrows + A/D steer. Shift/Ctrl also trim throttle.
    if (keys.has('w') || keys.has('shift')) throttleDelta += 1;
    if (keys.has('s') || keys.has('control')) throttleDelta -= 1;
    if (held.up) pitch += 1;
    if (held.down) pitch -= 1;
    if (held.left) bank -= 1;
    if (held.right) bank += 1;
    if (held.thrUp) throttleDelta += 1;
    if (held.thrDown) throttleDelta -= 1;
    if (mouseSteer) {
      const cx = window.innerWidth / 2, cy = window.innerHeight * 0.42;
      bank += clamp((mouseSteer.x - cx) / (window.innerWidth * 0.28), -1, 1);
      pitch += clamp((cy - mouseSteer.y) / (window.innerHeight * 0.24), -1, 1);
    }
    return {
      pitch: clamp(pitch, -1, 1),
      bank: clamp(bank, -1, 1),
      throttleDelta: clamp(throttleDelta, -1, 1),
    };
  }

  function drainActions() {
    const out = actions.splice(0, actions.length);
    return out;
  }

  return { read, drainActions, queueAction };
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

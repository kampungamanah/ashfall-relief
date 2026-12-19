// ASHFALL RELIEF — aircraft drawing: the twin-prop rescue plane in chase view (rear three-quarter)
// and side profile for the hangar cards. Built from shapes: fuselage, high wing, twin nacelles with
// spinning props, tail fin and stabiliser, gear legs, nav lights, damage smoke.

function roundedBody(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x - w / 2 + r, y - h / 2);
  ctx.lineTo(x + w / 2 - r, y - h / 2);
  ctx.quadraticCurveTo(x + w / 2, y - h / 2, x + w / 2, y - h / 2 + r);
  ctx.lineTo(x + w / 2, y + h / 2 - r);
  ctx.quadraticCurveTo(x + w / 2, y + h / 2, x + w / 2 - r, y + h / 2);
  ctx.lineTo(x - w / 2 + r, y + h / 2);
  ctx.quadraticCurveTo(x - w / 2, y + h / 2, x - w / 2, y + h / 2 - r);
  ctx.lineTo(x - w / 2, y - h / 2 + r);
  ctx.quadraticCurveTo(x - w / 2, y - h / 2, x - w / 2 + r, y - h / 2);
  ctx.closePath();
}

// Chase view: we see the tail, the wing span and both props. bank/pitch tilt the whole airframe.
export function drawAircraftChase(ctx, x, y, scale, opts) {
  const { bank, pitch, propAngle, aircraft, damage, gearDown, flapsDown, t, throttle } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(bank * Math.PI / 180);
  ctx.scale(scale, scale * (1 - Math.abs(pitch) * 0.004));
  const body = aircraft.body, accent = aircraft.accent, wingC = aircraft.wing;

  // Prop wash blur discs behind the wing line.
  for (const sx of [-1, 1]) {
    const engDmg = sx < 0 ? damage.engineL : damage.engineR;
    const px = sx * 62, py = 2;
    if (engDmg < 0.92) {
      ctx.fillStyle = 'rgba(220,225,235,0.16)';
      ctx.beginPath(); ctx.ellipse(px, py, 30, 30, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(235,240,250,0.5)';
      ctx.lineWidth = 2.4;
      for (let b = 0; b < 3; b++) {
        const a = propAngle * (sx < 0 ? 1 : -1) + b * (Math.PI * 2 / 3);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.cos(a) * 28, py + Math.sin(a) * 28);
        ctx.stroke();
      }
    }
    // Nacelle.
    ctx.fillStyle = wingC;
    roundedBody(ctx, px, py + 4, 17, 26, 7); ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(px - 8.5, py - 2, 17, 4);
    // Damage smoke trail.
    if (engDmg > 0.35) {
      ctx.fillStyle = `rgba(40,38,44,${0.35 + engDmg * 0.4})`;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(px + Math.sin(t * 9 + i * 2 + sx) * 4, py + 20 + i * 13, 5 + i * 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Main wing (high wing, slight dihedral drawn as two panels).
  ctx.fillStyle = wingC;
  ctx.beginPath();
  ctx.moveTo(-128, 8); ctx.lineTo(-14, -4); ctx.lineTo(14, -4); ctx.lineTo(128, 8);
  ctx.lineTo(124, 16); ctx.lineTo(12, 6); ctx.lineTo(-12, 6); ctx.lineTo(-124, 16);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = accent;
  ctx.fillRect(-128, 8, 16, 7); ctx.fillRect(112, 8, 16, 7);
  // Flaps droop when deployed.
  if (flapsDown) {
    ctx.fillStyle = wingC;
    ctx.fillRect(-96, 15, 62, 6); ctx.fillRect(34, 15, 62, 6);
  }
  // Wing damage scorch.
  if (damage.wing > 0.3) {
    ctx.fillStyle = `rgba(30,26,26,${damage.wing * 0.7})`;
    ctx.beginPath(); ctx.ellipse(58, 6, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Fuselage: rear view taper with cargo door and rescue stripe.
  const fusGrad = ctx.createLinearGradient(0, -34, 0, 30);
  fusGrad.addColorStop(0, body);
  fusGrad.addColorStop(1, wingC);
  ctx.fillStyle = fusGrad;
  roundedBody(ctx, 0, 0, 34, 62, 15); ctx.fill();
  ctx.fillStyle = accent;
  ctx.fillRect(-17, -4, 34, 7);
  ctx.fillStyle = 'rgba(20,24,34,0.85)';
  roundedBody(ctx, 0, -20, 22, 12, 5); ctx.fill(); // cockpit glass hint
  ctx.strokeStyle = 'rgba(30,30,36,0.6)';
  ctx.lineWidth = 1.4;
  roundedBody(ctx, 0, 14, 24, 22, 5); ctx.stroke(); // cargo door
  ctx.fillStyle = '#c22e2e';
  ctx.fillRect(-3, 8, 6, 12); ctx.fillRect(-6, 11, 12, 6); // rescue cross

  // Tail: vertical fin + stabiliser, accent flash.
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(-3, -26); ctx.lineTo(0, -52); ctx.lineTo(7, -50); ctx.lineTo(5, -24);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = wingC;
  ctx.beginPath();
  ctx.moveTo(-46, -20); ctx.lineTo(46, -20); ctx.lineTo(42, -13); ctx.lineTo(-42, -13);
  ctx.closePath(); ctx.fill();
  if (damage.tail > 0.4) {
    ctx.fillStyle = 'rgba(30,26,26,0.65)';
    ctx.beginPath(); ctx.ellipse(2, -40, 6, 10, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Gear legs when down.
  if (gearDown) {
    ctx.strokeStyle = '#22242c';
    ctx.lineWidth = 3.4;
    for (const sx of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(sx * 12, 26); ctx.lineTo(sx * 16, 42); ctx.stroke();
      ctx.fillStyle = '#15161c';
      ctx.beginPath(); ctx.arc(sx * 17, 45, 5.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.beginPath(); ctx.moveTo(0, 28); ctx.lineTo(0, 40); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 43, 4.2, 0, Math.PI * 2); ctx.fill();
  }

  // Nav lights: red left, green right, white tail strobe. Brightness pulses with throttle.
  const blink = (t * 1.4) % 1 < 0.12 ? 1 : 0.25;
  ctx.fillStyle = `rgba(255,60,50,${0.55 + blink * 0.45})`;
  ctx.beginPath(); ctx.arc(-127, 11, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = `rgba(60,255,120,${0.55 + blink * 0.45})`;
  ctx.beginPath(); ctx.arc(127, 11, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = `rgba(255,255,255,${blink})`;
  ctx.beginPath(); ctx.arc(0, -51, 2.6, 0, Math.PI * 2); ctx.fill();
  // Exhaust shimmer at high throttle.
  if (throttle > 0.7) {
    ctx.fillStyle = 'rgba(255,170,80,0.35)';
    ctx.beginPath(); ctx.ellipse(0, 34, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Side profile for hangar cards: nose right, high wing, twin prop disc, tail fin.
export function drawAircraftSide(ctx, w, h, aircraft, propAngle) {
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2, cy = h * 0.56, s = Math.min(w / 190, h / 92);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  // Fuselage.
  ctx.fillStyle = aircraft.body;
  ctx.beginPath();
  ctx.moveTo(-82, 4);
  ctx.quadraticCurveTo(-86, -8, -62, -11);
  ctx.lineTo(38, -13);
  ctx.quadraticCurveTo(74, -12, 84, -2);
  ctx.quadraticCurveTo(88, 4, 78, 9);
  ctx.lineTo(-58, 12);
  ctx.quadraticCurveTo(-80, 12, -82, 4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = aircraft.accent;
  ctx.fillRect(-80, 1, 160, 5);
  // Cockpit + windows.
  ctx.fillStyle = 'rgba(18,26,40,0.9)';
  ctx.beginPath();
  ctx.moveTo(52, -12); ctx.lineTo(72, -9); ctx.lineTo(76, -3); ctx.lineTo(54, -3);
  ctx.closePath(); ctx.fill();
  for (let i = 0; i < 5; i++) ctx.fillRect(28 - i * 17, -7, 9, 6);
  // Wing + nacelle + prop.
  ctx.fillStyle = aircraft.wing;
  ctx.beginPath();
  ctx.moveTo(-6, -12); ctx.lineTo(26, -12); ctx.lineTo(18, 8); ctx.lineTo(-14, 8);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(22, 2, 13, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(230,236,248,0.75)';
  ctx.lineWidth = 2.6;
  for (let b = 0; b < 3; b++) {
    const a = propAngle + b * (Math.PI * 2 / 3);
    ctx.beginPath(); ctx.moveTo(34, 2); ctx.lineTo(34 + Math.cos(a) * 3, 2 + Math.sin(a) * 26); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(220,225,235,0.18)';
  ctx.beginPath(); ctx.ellipse(34, 2, 4, 27, 0, 0, Math.PI * 2); ctx.fill();
  // Tail.
  ctx.fillStyle = aircraft.accent;
  ctx.beginPath();
  ctx.moveTo(-78, -6); ctx.lineTo(-70, -30); ctx.lineTo(-58, -29); ctx.lineTo(-58, -8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = aircraft.wing;
  ctx.beginPath();
  ctx.moveTo(-84, 2); ctx.lineTo(-56, 2); ctx.lineTo(-58, 8); ctx.lineTo(-82, 8);
  ctx.closePath(); ctx.fill();
  // Gear.
  ctx.strokeStyle = '#22242c'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(8, 12); ctx.lineTo(10, 24); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-46, 12); ctx.lineTo(-44, 24); ctx.stroke();
  ctx.fillStyle = '#15161c';
  ctx.beginPath(); ctx.arc(11, 26, 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-43, 26, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

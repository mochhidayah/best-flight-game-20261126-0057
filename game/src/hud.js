// The instrument panel: speed tape, altimeter tape, heading compass,
// fuel and hull gauges, score and the mission line. Lit dials on dark glass,
// drawn every frame from the flight state — never a picture of instruments.

import { PLANE } from './config.js';

function panel(ctx, x, y, w, h, radius = 10) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 14, 24, 0.72)';
  ctx.strokeStyle = 'rgba(120, 200, 255, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function tape(ctx, x, y, w, h, value, step, unit, accent) {
  panel(ctx, x, y, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const mid = y + h / 2;
  const pxPerUnit = h / (step * 6);
  const base = Math.round(value / step) * step;
  ctx.font = '600 13px ui-monospace, monospace';
  ctx.textAlign = 'left';
  for (let i = -3; i <= 3; i++) {
    const v = base + i * step;
    if (v < 0) continue;
    const yy = mid - (v - value) * pxPerUnit;
    ctx.strokeStyle = 'rgba(160, 220, 255, 0.5)';
    ctx.beginPath();
    ctx.moveTo(x + 8, yy);
    ctx.lineTo(x + 22, yy);
    ctx.stroke();
    // The big centred value already shows this tick — skip its label.
    if (Math.abs(v - value) < step * 0.45) continue;
    ctx.fillStyle = '#cfeaff';
    ctx.fillText(String(v), x + 28, yy + 4);
  }
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(x + w, mid - 9);
  ctx.lineTo(x + w, mid + 9);
  ctx.lineTo(x + w - 12, mid);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#eaf7ff';
  ctx.font = '700 20px ui-monospace, monospace';
  ctx.textAlign = 'right';
  ctx.fillText(String(Math.round(value)), x + w - 30, mid + 7);
  ctx.fillStyle = '#7fb8d8';
  ctx.font = '600 10px ui-monospace, monospace';
  ctx.fillText(unit, x + w - 30, mid + 22);
  ctx.restore();
}

function gauge(ctx, x, y, w, label, frac, color, warnAt) {
  ctx.fillStyle = '#9fc6de';
  ctx.font = '700 11px ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 6);
  panel(ctx, x, y, w, 10, 5);
  const low = frac <= warnAt;
  ctx.fillStyle = low && Math.floor(performance.now() / 300) % 2 === 0 ? '#ff5a4e' : color;
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 2, Math.max(0, (w - 4) * frac), 6, 3);
  ctx.fill();
  ctx.fillStyle = '#eaf7ff';
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(frac * 100)}%`, x + w, y - 6);
}

export function drawHud(ctx, W, H, flight, course, mission, score, state) {
  // Heading compass strip, top centre.
  const cx = W / 2;
  panel(ctx, cx - 190, 14, 380, 34, 8);
  ctx.save();
  ctx.beginPath();
  ctx.rect(cx - 190, 14, 380, 34);
  ctx.clip();
  ctx.font = '700 13px ui-monospace, monospace';
  ctx.textAlign = 'center';
  const pxPerDeg = 3.2;
  const base = Math.round(flight.heading / 10) * 10;
  for (let d = -60; d <= 60; d += 10) {
    const h = (base + d + 360) % 360;
    const xx = cx + d * pxPerDeg - ((flight.heading - base) * pxPerDeg);
    const label = h === 0 ? 'N' : h === 90 ? 'E' : h === 180 ? 'S' : h === 270 ? 'W' : String(h).padStart(3, '0');
    ctx.fillStyle = h % 90 === 0 ? '#ffd166' : '#cfeaff';
    ctx.fillText(label, xx, 36);
    ctx.strokeStyle = 'rgba(160,220,255,0.5)';
    ctx.beginPath();
    ctx.moveTo(xx, 16);
    ctx.lineTo(xx, 24);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(cx, 48);
  ctx.lineTo(cx - 6, 40);
  ctx.lineTo(cx + 6, 40);
  ctx.closePath();
  ctx.fill();

  // Speed tape (left), altitude tape (right).
  tape(ctx, 16, H - 210, 108, 180, flight.speed, 20, 'km/h', '#38e1c6');
  tape(ctx, W - 124, H - 210, 108, 180, flight.altitude, 50, 'm', '#ffd166');

  // Vertical speed needle under the altimeter.
  const vs = flight.verticalSpeed;
  ctx.fillStyle = vs > 0.5 ? '#38e1c6' : vs < -0.5 ? '#ff8a5c' : '#9fc6de';
  ctx.font = '700 14px ui-monospace, monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`${vs >= 0 ? '+' : ''}${vs.toFixed(1)} m/s`, W - 16, H - 216);

  // Fuel + hull, bottom left, clear of the speed tape.
  gauge(ctx, 140, H - 66, 190, 'FUEL', flight.fuel / PLANE.fuelCapacity, '#38e1c6', 0.18);
  gauge(ctx, 140, H - 34, 190, 'HULL', flight.hull / PLANE.hull, '#7fb8ff', 0.3);

  // Score block, top left.
  panel(ctx, 16, 14, 230, 64, 10);
  ctx.fillStyle = '#7fb8d8';
  ctx.font = '700 11px ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillText('SCORE', 28, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 26px ui-monospace, monospace';
  ctx.fillText(String(score).padStart(6, '0'), 28, 62);
  if (course.combo > 1) {
    ctx.fillStyle = '#ffd166';
    ctx.font = '800 15px ui-monospace, monospace';
    ctx.fillText(`COMBO ×${course.combo}`, 160, 62);
  }

  // Mission line, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#eaf7ff';
  ctx.font = '800 15px ui-monospace, monospace';
  ctx.fillText(mission.name, W - 16, 32);
  const ring = course.nextRing();
  ctx.fillStyle = '#9fc6de';
  ctx.font = '600 12px ui-monospace, monospace';
  ctx.fillText(
    ring ? `RING ${course.nextIndex + 1}/${course.rings.length} — ${Math.max(0, Math.round(ring.distance - flight.distance))} m`
      : `RINGS ${course.ringsHit}/${course.rings.length}`,
    W - 16, 52,
  );
  ctx.fillText(`DIST ${Math.round(flight.distance)} m / ${5200} m`, W - 16, 70);

  // Stall + wind warnings.
  if (flight.stalled) {
    ctx.fillStyle = '#ff5a4e';
    ctx.font = '800 22px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ STALL — NOSE DOWN, THROTTLE UP', cx, 92);
  } else if (flight.fuel < 18 && flight.fuel > 0) {
    ctx.fillStyle = '#ffb84e';
    ctx.font = '800 18px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('LOW FUEL', cx, 92);
  }
  if (Math.abs(flight.wind) > 4) {
    ctx.fillStyle = '#9fc6de';
    ctx.font = '600 12px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`WIND ${flight.wind > 0 ? '→' : '←'} ${Math.abs(flight.wind).toFixed(0)} m/s`, cx, 112);
  }
}

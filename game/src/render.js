// The chase view: sky, sun, clouds, ridge silhouettes, a perspective ground
// plane, the rings ahead, the runway, and the Cendrawasih herself, banking
// under the pilot. Everything is canvas paths — no images, no assets.

import { VIEW } from './config.js';
import { clamp, lerp } from './rng.js';

const SKIES = {
  noon: { top: '#2f7fd0', mid: '#7ec0ee', low: '#cfe8f7', sun: '#fff3c4', sunX: 0.78, sunY: 0.16, ground: ['#4f8f4a', '#3e7a3e'], ridgeFar: '#6f8fb5', ridgeNear: '#4a6b8f', fog: 0 },
  dusk: { top: '#2c2350', mid: '#b65a6e', low: '#ff9d5c', sun: '#ffd9a0', sunX: 0.2, sunY: 0.3, ground: ['#5c4a3a', '#4a3a2e'], ridgeFar: '#5a4468', ridgeNear: '#3c2f4e', fog: 0.08 },
  dawn: { top: '#7d8aa8', mid: '#d9a8a0', low: '#f2d7c4', sun: '#ffe9c9', sunX: 0.5, sunY: 0.24, ground: ['#6a7d5a', '#55684a'], ridgeFar: '#8a97a8', ridgeNear: '#6a7688', fog: 0.42 },
};

function skyGradient(ctx, W, H, pal) {
  const g = ctx.createLinearGradient(0, 0, 0, H * VIEW.horizon + 40);
  g.addColorStop(0, pal.top);
  g.addColorStop(0.55, pal.mid);
  g.addColorStop(1, pal.low);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H * VIEW.horizon + 42);
}

function drawSun(ctx, W, H, pal) {
  const x = W * pal.sunX;
  const y = H * pal.sunY;
  const glow = ctx.createRadialGradient(x, y, 4, x, y, 120);
  glow.addColorStop(0, pal.sun);
  glow.addColorStop(0.25, 'rgba(255, 240, 190, 0.55)');
  glow.addColorStop(1, 'rgba(255, 240, 190, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 130, y - 130, 260, 260);
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(x, y, 26, 0, Math.PI * 2);
  ctx.fill();
}

function ridgeLayer(ctx, W, H, valley, distance, sideSign, color, amp, baseY) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, H);
  const steps = 26;
  for (let i = 0; i <= steps; i++) {
    const sx = (i / steps) * W;
    const look = distance + (i / steps) * 2600;
    const h = valley.silhouetteAt(look, sideSign * (i < steps / 2 ? -1 : 1)) * amp;
    ctx.lineTo(sx, baseY - h * 0.55);
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
}

function groundPlane(ctx, W, H, valley, flight, pal, time) {
  const horizonY = H * VIEW.horizon;
  const g = ctx.createLinearGradient(0, horizonY, 0, H);
  g.addColorStop(0, pal.ground[0]);
  g.addColorStop(1, pal.ground[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, horizonY, W, H - horizonY);

  // Perspective bands rushing past, faster when the plane is fast.
  const speed = flight.speed;
  for (let i = 0; i < 14; i++) {
    const z = ((i * 130 + (flight.distance * 2.2) % 130) / 130);
    const depth = Math.pow(z, 2.1);
    const y = horizonY + depth * (H - horizonY);
    const nextDepth = Math.pow(Math.min(1, z + 1 / 14), 2.1);
    const y2 = horizonY + nextDepth * (H - horizonY);
    if (y2 - y < 1) continue;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.10)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(0, y, W, y2 - y);
  }
  // Centreline dashes of the valley floor, drifting with lateral offset.
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  const drift = clamp(-flight.lateral * 0.9, -W * 0.4, W * 0.4);
  for (let i = 0; i < 10; i++) {
    const z = ((i * 130 + (flight.distance * 2.2) % 130) / 130);
    const depth = Math.pow(z, 2.1);
    const y = horizonY + depth * (H - horizonY) + 6;
    const len = 6 + depth * 34;
    const x = W / 2 + drift * depth - len / 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y);
    ctx.stroke();
  }
  void speed;
  void time;
}

function projectRing(ctx, W, H, flight, ring, isNext, flash) {
  const horizonY = H * VIEW.horizon;
  const dz = ring.distance - flight.distance;
  if (dz < 12 || dz > 2600) return;
  const scale = 620 / dz;
  const sx = W / 2 + (ring.lateral - flight.lateral) * scale * 1.15;
  const sy = horizonY + (flight.altitude - ring.altitude) * scale * 1.05;
  const r = Math.max(3, ring.radius * scale);
  const alpha = clamp(1.15 - dz / 2600, 0.25, 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineWidth = Math.max(2, r * 0.14);
  ctx.strokeStyle = flash ? '#7dffb0' : isNext ? '#ffd166' : 'rgba(140, 230, 255, 0.85)';
  ctx.shadowColor = ctx.strokeStyle;
  ctx.shadowBlur = isNext ? 18 : 6;
  ctx.beginPath();
  ctx.ellipse(sx, sy, r, r * 0.94, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.beginPath();
  ctx.ellipse(sx, sy, r * 0.86, r * 0.8, 0, 0, Math.PI * 2);
  ctx.fill();
  if (isNext) {
    ctx.fillStyle = '#ffd166';
    ctx.font = '800 13px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`RING ${ring.index + 1}`, sx, sy - r - 10);
  }
  ctx.restore();
}

function drawRunway(ctx, W, H, flight, valley) {
  const horizonY = H * VIEW.horizon;
  const dz = valley.runwayStart - flight.distance;
  if (dz > 2400 || flight.distance > valley.runwayEnd + 200) return;
  const near = Math.max(30, valley.runwayEnd - flight.distance);
  const far = Math.max(60, dz);
  const wNear = 900 / near * 34;
  const wFar = 900 / far * 34;
  const yNear = horizonY + (1 - Math.pow(near / 2400, 1.6)) * (H - horizonY) * 0.98 + 4;
  const yFar = horizonY + (1 - Math.pow(Math.min(1, far / 2400), 1.6)) * (H - horizonY) * 0.98 + 4;
  const cx = W / 2 - flight.lateral * 1.4;
  ctx.save();
  ctx.fillStyle = '#2e3440';
  ctx.beginPath();
  ctx.moveTo(cx - wNear, yNear);
  ctx.lineTo(cx - wFar, yFar);
  ctx.lineTo(cx + wFar, yFar);
  ctx.lineTo(cx + wNear, yNear);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f5f5f5';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, yNear - 4);
  ctx.lineTo(cx, yFar + 4);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${Math.max(10, 34 - dz / 60)}px ui-monospace, monospace`;
  ctx.textAlign = 'center';
  ctx.fillText('09', cx, yFar + 34);
  ctx.restore();
}

function drawClouds(ctx, W, H, valley, flight, pal) {
  const horizonY = H * VIEW.horizon;
  for (const c of valley.clouds) {
    const dz = ((c.z - flight.distance) % 2800 + 2800) % 2800 + 120;
    const scale = 500 / dz;
    const sx = W / 2 + (c.x - flight.lateral * 0.4) * scale;
    const sy = horizonY - c.y * scale * 0.9;
    if (sx < -160 || sx > W + 160 || sy < -60) continue;
    ctx.save();
    ctx.globalAlpha = c.a * (pal.fog ? 0.9 : 0.75);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(sx, sy, c.s * scale, c.s * scale * 0.36, 0, 0, Math.PI * 2);
    ctx.ellipse(sx + c.s * scale * 0.5, sy + 4, c.s * scale * 0.6, c.s * scale * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// The Cendrawasih, seen from behind and slightly above: tail, wings, fuselage.
function drawPlane(ctx, W, H, flight, time) {
  const cx = W / 2;
  const cy = H * 0.78;
  const s = 1.0;
  const bank = (flight.bank * Math.PI) / 180;
  const pitchDip = clamp(flight.pitch * 0.9, -14, 14);
  ctx.save();
  ctx.translate(cx, cy + pitchDip * 0.6);
  ctx.rotate(bank * 0.9);
  ctx.scale(s, s);

  // Main wings, slight dihedral.
  ctx.fillStyle = '#d8433a';
  ctx.beginPath();
  ctx.moveTo(-14, 6);
  ctx.lineTo(-150, 26);
  ctx.lineTo(-150, 38);
  ctx.lineTo(-10, 22);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(14, 6);
  ctx.lineTo(150, 26);
  ctx.lineTo(150, 38);
  ctx.lineTo(10, 22);
  ctx.closePath();
  ctx.fill();
  // Wing tips, cream.
  ctx.fillStyle = '#f7ead2';
  ctx.fillRect(-150, 26, 16, 12);
  ctx.fillRect(134, 26, 16, 12);
  // Tailplane + fin.
  ctx.fillStyle = '#b83228';
  ctx.beginPath();
  ctx.moveTo(-8, -52);
  ctx.lineTo(-64, -34);
  ctx.lineTo(-64, -26);
  ctx.lineTo(-6, -38);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(8, -52);
  ctx.lineTo(64, -34);
  ctx.lineTo(64, -26);
  ctx.lineTo(6, -38);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d8433a';
  ctx.beginPath();
  ctx.moveTo(-4, -52);
  ctx.lineTo(0, -92);
  ctx.lineTo(10, -92);
  ctx.lineTo(12, -50);
  ctx.closePath();
  ctx.fill();
  // Fuselage, shaded, nose forward (up-screen).
  const fg = ctx.createLinearGradient(-16, 0, 16, 0);
  fg.addColorStop(0, '#8f2a20');
  fg.addColorStop(0.5, '#e8e2d4');
  fg.addColorStop(1, '#8f2a20');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(-13, 30);
  ctx.quadraticCurveTo(-17, -30, -9, -78);
  ctx.lineTo(9, -78);
  ctx.quadraticCurveTo(17, -30, 13, 30);
  ctx.quadraticCurveTo(0, 40, -13, 30);
  ctx.fill();
  // Canopy glint.
  ctx.fillStyle = 'rgba(120, 200, 255, 0.85)';
  ctx.beginPath();
  ctx.ellipse(0, -58, 7, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  // Spinning prop hint at the nose.
  const propA = (time * 22) % Math.PI;
  ctx.strokeStyle = 'rgba(40, 40, 40, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, -82, 26, 5, propA, 0, Math.PI * 2);
  ctx.stroke();
  // Nav lights: red port, green starboard, blinking white tail.
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath();
  ctx.arc(-150, 32, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2eff7a';
  ctx.beginPath();
  ctx.arc(150, 32, 4, 0, Math.PI * 2);
  ctx.fill();
  if (Math.floor(time * 2) % 2 === 0) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -92, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Speed lines when fast and low.
  if (flight.speed > 200 && flight.altitude < 500) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) {
      const yy = H * (0.3 + ((i * 97 + time * 900) % 500) / 900);
      const xx = (i % 2 === 0 ? 60 : W - 60) + Math.sin(i * 7) * 30;
      ctx.beginPath();
      ctx.moveTo(xx, yy);
      ctx.lineTo(xx + (i % 2 === 0 ? 40 : -40), yy + 26);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawParticles(ctx, W, H, particles) {
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function renderWorld(ctx, W, H, flight, valley, course, mission, particles, time, flashRing, hideRings = false) {
  const pal = SKIES[mission.timeOfDay] || SKIES.noon;
  const horizonY = H * VIEW.horizon;
  skyGradient(ctx, W, H, pal);
  drawSun(ctx, W, H, pal);
  drawClouds(ctx, W, H, valley, flight, pal);
  ridgeLayer(ctx, W, H, valley, flight.distance + 900, -1, pal.ridgeFar, 1.0, horizonY + 6);
  ridgeLayer(ctx, W, H, valley, flight.distance + 320, 1, pal.ridgeNear, 0.75, horizonY + 10);
  groundPlane(ctx, W, H, valley, flight, pal, time);
  drawRunway(ctx, W, H, flight, valley);
  if (!hideRings) {
    for (const ring of course.ringsAhead()) {
      projectRing(ctx, W, H, flight, ring, ring === course.nextRing(), flashRing === ring.index);
    }
  }
  drawPlane(ctx, W, H, flight, time);
  drawParticles(ctx, W, H, particles);
  // Fog / dusk haze over everything.
  if (pal.fog > 0) {
    const fg = ctx.createLinearGradient(0, horizonY - 60, 0, H);
    fg.addColorStop(0, `rgba(226, 214, 200, ${pal.fog * 0.55})`);
    fg.addColorStop(1, `rgba(226, 214, 200, ${pal.fog})`);
    ctx.fillStyle = fg;
    ctx.fillRect(0, horizonY - 60, W, H - horizonY + 60);
  }
  // Vignette.
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
}

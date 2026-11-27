// Cendrawasih Ridge Run — the game itself.
// A chase-view flight game: three sorties over one procedurally grown valley,
// rings to thread, fuel and hull to mind, and a dawn landing to stick.
// Menu → flying → complete / crashed, with the best score kept in localStorage.

import { FlightState } from './physics.js';
import { Valley } from './terrain.js';
import { RingCourse, missionById, scoreForLanding, clampScore } from './missions.js';
import { PilotInput } from './input.js';
import { SoundBank } from './audio.js';
import { renderWorld } from './render.js';
import { drawHud } from './hud.js';
import { MISSIONS, VIEW, SCORE, WORLD } from './config.js';
import { shotParams, applyShot } from './shots.js';
import { clamp } from './rng.js';

const BEST_KEY = 'cendrawasih-ridge-run-best';

export class RidgeRunGame {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.W = VIEW.width;
    this.H = VIEW.height;
    this.canvas.width = this.W;
    this.canvas.height = this.H;
    this.input = new PilotInput(canvas);
    this.sound = new SoundBank();
    this.state = 'menu'; // menu | playing | paused | crashed | complete | landed
    this.menuIndex = 0;
    this.seed = 20261126;
    this.flight = new FlightState();
    this.valley = null;
    this.course = null;
    this.mission = MISSIONS[0];
    this.score = 0;
    this.time = 0;
    this.elapsed = 0;
    this.particles = [];
    this.flashRing = -1;
    this.flashTimer = 0;
    this.message = '';
    this.messageTimer = 0;
    this.frozen = false;
    this.best = Number(window.localStorage.getItem(BEST_KEY) || 0);
    this.landingReport = null;
    this.crashCause = '';
    this.alarmTimer = 0;
  }

  startMission(index, opts = {}) {
    this.mission = MISSIONS[index];
    this.menuIndex = index;
    this.valley = new Valley(this.seed + index * 101, this.mission.terrain);
    this.course = new RingCourse(this.mission, this.seed + index * 101);
    this.flight = new FlightState();
    this.flight.altitude = this.mission.terrain === 'canyon' ? 210 : 280;
    this.score = 0;
    this.elapsed = 0;
    this.particles = [];
    this.landingReport = null;
    this.crashCause = '';
    this.message = this.mission.brief;
    this.messageTimer = 4;
    this.state = 'playing';
    if (!opts.quiet) this.sound.unlock();
  }

  step(dt, input) {
    if (this.state !== 'playing' || this.frozen) return;
    const prevDistance = this.flight.distance;
    const { ground } = this.flight.update(dt, input, this.mission.weather, (d, l) => this.valley.groundAt(d, l));
    this.elapsed += dt;

    const result = this.course.checkCrossing(prevDistance, this.flight);
    if (result === 'hit' || result === 'perfect') {
      const pts = this.course.ringPoints(result);
      this.score += pts;
      this.flashRing = this.course.rings[this.course.nextIndex - 1].index;
      this.flashTimer = 0.6;
      this.burstRing(this.course.rings[this.course.nextIndex - 1]);
      this.sound.ringChime(this.course.combo);
      this.message = result === 'perfect' ? `PERFECT GATE +${pts}` : `RING +${pts}`;
      this.messageTimer = 1.4;
    } else if (result === 'miss') {
      this.message = 'RING MISSED — COMBO LOST';
      this.messageTimer = 1.6;
      this.sound.alarm();
    }
    if (this.flashTimer > 0) this.flashTimer -= dt;

    // Low fuel warning, once every few seconds.
    this.alarmTimer -= dt;
    if (this.flight.fuel < 18 && this.flight.fuel > 0 && this.alarmTimer <= 0) {
      this.sound.alarm();
      this.alarmTimer = 3;
    }

    // Terrain strike while airborne at speed = crash.
    if (this.flight.hull <= 0) {
      this.crash('HULL FAILURE — the ridge won this one');
      return;
    }
    if (this.flight.onGround && this.flight.speed > 0 && this.flight.distance < this.valley.runwayStart - 50) {
      if (this.flight.verticalSpeed < -6 || this.flight.speed > 200) {
        this.crash('CONTROLLED FLIGHT INTO TERRAIN');
        return;
      }
    }
    // Out of fuel over the ridge: a forced landing wherever she stops.
    if (this.flight.fuel <= 0 && this.flight.onGround && this.flight.speed < 5) {
      this.crash('OUT OF FUEL — forced landing short of the strip');
      return;
    }

    // Runway: touching down inside the strip at landing speed completes the sortie.
    if (this.valley.isOverRunway(this.flight.distance, this.flight.lateral)
      && this.flight.onGround && this.flight.speed < 150 && this.flight.speed > 0) {
      this.finishMission(true);
      return;
    }
    // Ran past the end of the course without landing.
    if (this.flight.distance >= WORLD.courseLength) {
      if (this.mission.id === 'dawn-landing') {
        this.crash('OVERSHOT THE STRIP — no runway left');
      } else {
        this.finishMission(false);
      }
      return;
    }
    if (this.course.allDone(this.flight.distance) && this.mission.id !== 'dawn-landing') {
      this.finishMission(false);
    }
  }

  burstRing(ring) {
    const horizonY = this.H * VIEW.horizon;
    const dz = Math.max(12, ring.distance - this.flight.distance);
    const scale = 620 / dz;
    const sx = this.W / 2 + (ring.lateral - this.flight.lateral) * scale * 1.15;
    const sy = horizonY + (this.flight.altitude - ring.altitude) * scale * 1.05;
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      this.particles.push({
        x: sx + Math.cos(a) * 20,
        y: sy + Math.sin(a) * 20,
        vx: Math.cos(a) * 120,
        vy: Math.sin(a) * 120,
        size: 2 + Math.random() * 3,
        life: 0.7,
        max: 0.7,
        color: i % 3 === 0 ? '#ffd166' : '#7dffb0',
      });
    }
  }

  updateParticles(dt) {
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  crash(cause) {
    this.crashCause = cause;
    this.state = 'crashed';
    this.sound.crash();
    this.sound.setFlight(0, 0, false);
    this.saveBest();
  }

  finishMission(landed, opts = {}) {
    if (landed) {
      const report = scoreForLanding(this.flight, this.elapsed, this.course.ringsHit, this.course.rings.length);
      this.score += report.points;
      this.landingReport = report;
      this.state = 'complete';
      if (!opts.quiet) this.sound.landingJingle();
    } else {
      const timeBonus = Math.max(0, Math.round((300 - this.elapsed) * SCORE.timeBonusPerSecond));
      this.score += timeBonus;
      this.state = 'complete';
      this.landingReport = { points: timeBonus, soft: false, ringBonus: this.course.ringsHit * 100, timeBonus };
      if (!opts.quiet) this.sound.landingJingle();
    }
    this.score = clampScore(this.score);
    this.sound.setFlight(0, 0, false);
    this.saveBest();
  }

  saveBest() {
    if (this.score > this.best) {
      this.best = this.score;
      window.localStorage.setItem(BEST_KEY, String(this.best));
    }
  }

  handleMenuInput() {
    const input = this.input;
    if (input.tapped('up') || input.tapped('left')) {
      this.menuIndex = (this.menuIndex + MISSIONS.length - 1) % MISSIONS.length;
    }
    if (input.tapped('down') || input.tapped('right')) {
      this.menuIndex = (this.menuIndex + 1) % MISSIONS.length;
    }
    if (input.tapped('confirm')) {
      this.sound.unlock();
      this.startMission(this.menuIndex);
    }
  }

  update(dt) {
    this.time += dt;
    if (this.state === 'menu') {
      this.handleMenuInput();
      // A slow demo flight drifts behind the title, so the menu is alive.
      this.flight.distance += 26 * dt;
      this.flight.heading = 90 + Math.sin(this.time * 0.1) * 4;
    } else if (this.state === 'playing') {
      if (this.input.tapped('pause')) {
        this.state = 'paused';
      } else if (this.input.tapped('restart')) {
        this.startMission(this.menuIndex);
      } else {
        this.step(dt, this.input);
      }
    } else if (this.state === 'paused') {
      if (this.input.tapped('pause') || this.input.tapped('confirm')) this.state = 'playing';
    } else if (this.state === 'crashed' || this.state === 'complete') {
      if (this.input.tapped('restart') || this.input.tapped('confirm')) {
        this.startMission(this.menuIndex);
      } else if (this.input.tapped('pause')) {
        this.state = 'menu';
      }
    }
    if (this.messageTimer > 0) this.messageTimer -= dt;
    this.updateParticles(dt);
    this.sound.setFlight(this.flight.throttle, this.flight.speed, this.state === 'playing');
    this.input.consume();
  }

  drawMenu(ctx) {
    const W = this.W;
    const H = this.H;
    ctx.fillStyle = 'rgba(6, 12, 22, 0.45)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = '800 15px ui-monospace, monospace';
    ctx.fillText('M A K E . F U N   •   F L I G H T   G A M E', W / 2, 92);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 64px ui-monospace, monospace';
    ctx.fillText('CENDRAWASIH', W / 2, 158);
    ctx.fillStyle = '#7ec0ee';
    ctx.font = '800 34px ui-monospace, monospace';
    ctx.fillText('R I D G E   R U N', W / 2, 200);
    ctx.fillStyle = '#cfeaff';
    ctx.font = '600 15px ui-monospace, monospace';
    ctx.fillText('One valley. Three sorties. Thread the rings, mind the fuel, stick the landing.', W / 2, 232);

    MISSIONS.forEach((m, i) => {
      const y = 300 + i * 74;
      const selected = i === this.menuIndex;
      ctx.fillStyle = selected ? 'rgba(255, 209, 102, 0.16)' : 'rgba(8, 14, 24, 0.6)';
      ctx.strokeStyle = selected ? '#ffd166' : 'rgba(120, 200, 255, 0.35)';
      ctx.lineWidth = selected ? 2 : 1;
      ctx.beginPath();
      ctx.roundRect(W / 2 - 330, y, 660, 60, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = selected ? '#ffd166' : '#eaf7ff';
      ctx.font = '800 20px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`${i + 1}. ${m.name}`, W / 2 - 306, y + 26);
      ctx.fillStyle = '#9fc6de';
      ctx.font = '600 13px ui-monospace, monospace';
      ctx.fillText(m.tag, W / 2 - 306, y + 46);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#7fb8d8';
      ctx.fillText(m.weather.toUpperCase(), W / 2 + 306, y + 26);
    });

    ctx.fillStyle = '#eaf7ff';
    ctx.font = '600 14px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('↑↓ choose sortie   •   ENTER fly   •   W/S pitch   •   A/D bank   •   SHIFT throttle   •   mouse = stick', W / 2, 556);
    ctx.fillStyle = '#7fb8d8';
    ctx.fillText(`BEST SCORE  ${String(this.best).padStart(6, '0')}   •   M mute   •   P pause`, W / 2, 582);
  }

  drawEndCard(ctx, crashed) {
    const W = this.W;
    const H = this.H;
    ctx.fillStyle = 'rgba(6, 12, 22, 0.62)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = crashed ? '#ff5a4e' : '#7dffb0';
    ctx.font = '800 44px ui-monospace, monospace';
    ctx.fillText(crashed ? 'SORTIE LOST' : 'SORTIE COMPLETE', W / 2, 190);
    ctx.fillStyle = '#eaf7ff';
    ctx.font = '600 16px ui-monospace, monospace';
    ctx.fillText(crashed ? this.crashCause : this.mission.name, W / 2, 226);
    const rows = crashed
      ? [
          ['SCORE', String(this.score)],
          ['RINGS', `${this.course.ringsHit}/${this.course.rings.length}`],
          ['BEST COMBO', `×${this.course.bestCombo}`],
          ['DISTANCE', `${Math.round(this.flight.distance)} m`],
        ]
      : [
          ['SCORE', String(this.score)],
          ['RINGS', `${this.course.ringsHit}/${this.course.rings.length}`],
          ['BEST COMBO', `×${this.course.bestCombo}`],
          ['LANDING BONUS', `+${this.landingReport ? this.landingReport.points : 0}`],
          ['TIME', `${Math.round(this.elapsed)} s`],
        ];
    ctx.font = '700 18px ui-monospace, monospace';
    rows.forEach(([k, v], i) => {
      const y = 280 + i * 34;
      ctx.fillStyle = '#7fb8d8';
      ctx.textAlign = 'right';
      ctx.fillText(k, W / 2 - 20, y);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.fillText(v, W / 2 + 20, y);
    });
    ctx.fillStyle = '#ffd166';
    ctx.font = '800 16px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`BEST  ${String(this.best).padStart(6, '0')}`, W / 2, 280 + rows.length * 34 + 16);
    ctx.fillStyle = '#eaf7ff';
    ctx.font = '600 15px ui-monospace, monospace';
    ctx.fillText('ENTER / R — fly again      •      ↑↓ — pick another sortie from the menu (ESC)', W / 2, H - 80);
  }

  drawPaused(ctx) {
    ctx.fillStyle = 'rgba(6, 12, 22, 0.6)';
    ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 40px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', this.W / 2, this.H / 2 - 10);
    ctx.fillStyle = '#9fc6de';
    ctx.font = '600 15px ui-monospace, monospace';
    ctx.fillText('P / ENTER — resume      •      R — restart sortie', this.W / 2, this.H / 2 + 26);
  }

  render() {
    const ctx = this.ctx;
    const W = this.W;
    const H = this.H;
    if (!this.valley) {
      this.valley = new Valley(this.seed, MISSIONS[0].terrain);
      this.course = new RingCourse(MISSIONS[0], this.seed);
    }
    renderWorld(ctx, W, H, this.flight, this.valley, this.course, this.mission, this.particles, this.time, this.flashTimer > 0 ? this.flashRing : -1, this.state === 'menu');
    if (this.state === 'playing' || this.state === 'paused') {
      drawHud(ctx, W, H, this.flight, this.course, this.mission, this.score, this.state);
      if (this.messageTimer > 0) {
        ctx.fillStyle = '#ffd166';
        ctx.font = '800 20px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(this.message, W / 2, 150);
      }
    }
    if (this.state === 'menu') this.drawMenu(ctx);
    if (this.state === 'paused') this.drawPaused(ctx);
    if (this.state === 'crashed') this.drawEndCard(ctx, true);
    if (this.state === 'complete') this.drawEndCard(ctx, false);
  }

  frame(dt) {
    this.update(dt);
    this.render();
  }
}

function boot() {
  const canvas = document.getElementById('game');
  const game = new RidgeRunGame(canvas);
  window.__ridgeRun = game;
  const shot = shotParams();
  if (shot) {
    applyShot(game, shot);
  } else {
    game.valley = new Valley(game.seed, MISSIONS[0].terrain);
    game.course = new RingCourse(MISSIONS[0], game.seed);
  }
  let last = performance.now();
  function loop(now) {
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    if (!game.frozen) game.frame(dt);
    else game.render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // Mute toggle, global.
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyM') game.sound.toggleMute();
  });
  // Clicking a menu card starts that sortie.
  canvas.addEventListener('click', () => {
    if (game.state === 'menu') {
      game.sound.unlock();
      game.startMission(game.menuIndex);
    }
  });
  document.getElementById('status').textContent =
    'Cendrawasih Ridge Run: a chase-view flight game. Pick a sortie, thread the rings, mind the fuel, stick the landing.';
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}

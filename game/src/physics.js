// The flight model: a light prop plane with lift, drag, gravity and wind.
// Throttle sets thrust, pitch trades speed for altitude, bank turns the nose,
// and a stall waits below minimum speed. Nothing is scripted — the numbers
// in config.js decide whether the sortie ends in a ring or a ridge.

import { PLANE, WORLD } from './config.js';
import { clamp, damp } from './rng.js';

export class FlightState {
  constructor() {
    this.reset();
  }

  reset() {
    this.distance = 0;      // metres along the course
    this.lateral = 0;       // metres off the centreline (+ right)
    this.altitude = 260;    // metres above the valley floor
    this.speed = 150;       // km/h
    this.throttle = 0.62;
    this.pitch = 0;         // degrees, + nose up
    this.bank = 0;          // degrees, + right wing down
    this.heading = 90;      // degrees, 090 = east along the course
    this.fuel = PLANE.fuelCapacity;
    this.hull = PLANE.hull;
    this.stalled = false;
    this.onGround = false;
    this.verticalSpeed = 0;
    this.wind = 0;
    this.gustPhase = 0;
  }

  update(dt, input, weather, groundHeightAt) {
    const wasFlying = !this.onGround;

    // Throttle: Shift/E spools up, Ctrl/Q spools down, B cuts to idle.
    this.throttle = clamp(this.throttle + input.throttleAxis() * 0.55 * dt, 0, 1);
    if (input.held('brake')) this.throttle = Math.max(0, this.throttle - 1.6 * dt);

    // Wind: a slow gust that pushes the nose sideways and shoves the wing.
    this.gustPhase += dt * (weather === 'windy' ? 0.9 : 0.35);
    const gust = Math.sin(this.gustPhase) * Math.sin(this.gustPhase * 0.37 + 1.7);
    this.wind = gust * WORLD.windGust * (weather === 'windy' ? 1.6 : weather === 'fog' ? 0.4 : 1);

    // Pitch and bank answer the stick, damped so the plane feels heavy, not twitchy.
    const pitchTarget = input.pitchAxis() * PLANE.pitchAuthority;
    const bankTarget = input.rollAxis() * PLANE.maxBank;
    this.pitch = damp(this.pitch, pitchTarget, 3.2, dt);
    this.bank = damp(this.bank, bankTarget, 3.0, dt);

    // Thrust vs drag sets the speed; pitch trades speed for climb.
    const thrust = this.throttle * PLANE.maxSpeed;
    const drag = this.speed * this.speed * 0.0016;
    const climbCost = this.pitch * 1.9;
    const targetSpeed = clamp(thrust - drag - climbCost, 0, PLANE.maxSpeed);
    this.speed = damp(this.speed, targetSpeed, 0.9, dt);

    // Lift: enough speed and the wing flies; too little and she sinks, then stalls.
    const liftFactor = clamp(this.speed / PLANE.minSpeed, 0, 1.25);
    this.stalled = this.speed < PLANE.minSpeed * 0.92 && !this.onGround;
    let vs = this.pitch * 0.55 * liftFactor;
    vs += (this.throttle - 0.5) * PLANE.climbRate * 0.35;
    if (this.stalled) vs -= 11;
    if (this.throttle < 0.12) vs -= PLANE.sinkRate * 0.45;
    this.verticalSpeed = damp(this.verticalSpeed, vs, 2.4, dt);
    this.altitude += this.verticalSpeed * dt;

    // Bank turns the heading; the turn tightens with speed, the nose follows.
    const turnRate = (this.bank / PLANE.maxBank) * PLANE.turnRate * clamp(this.speed / 160, 0.35, 1.15);
    this.heading = (this.heading + turnRate * dt + 360) % 360;

    // Forward motion, plus the wind shoving the plane sideways.
    const speedMs = (this.speed * 1000) / 3600;
    this.distance += speedMs * dt;
    this.lateral += Math.sin((this.bank * Math.PI) / 180) * speedMs * 0.55 * dt;
    this.lateral += this.wind * dt * 0.6;
    this.lateral = clamp(this.lateral, -260, 260);

    // Fuel: thirsty at full power, sipping at cruise, empty means a glider.
    const burn = this.throttle > 0.85
      ? PLANE.fuelBurnFull
      : PLANE.fuelBurnCruise * (0.4 + this.throttle);
    this.fuel = Math.max(0, this.fuel - burn * dt);
    if (this.fuel <= 0) this.throttle = 0;

    // Terrain: the ground is a fact, not a suggestion. A hard hit costs hull;
    // a soft one is a bush landing — throttle up and she will roll and lift again.
    const ground = groundHeightAt(this.distance, this.lateral);
    if (this.altitude <= ground + 2) {
      if (wasFlying && this.verticalSpeed < -3.5) {
        this.hull -= Math.min(60, 18 + Math.abs(this.verticalSpeed) * 4);
      }
      this.altitude = ground + 2;
      this.onGround = true;
      if (this.throttle > 0.55) {
        this.speed = Math.min(PLANE.maxSpeed * this.throttle, this.speed + this.throttle * 42 * dt);
        if (this.speed > 95 && this.pitch > 8) {
          this.onGround = false;
          this.altitude += 3;
        }
      } else {
        this.speed = damp(this.speed, 0, 1.4, dt);
      }
      if (this.speed < 8 && this.throttle <= 0.55) this.speed = 0;
    } else {
      this.onGround = false;
    }
    if (this.altitude > 1250) {
      this.altitude = 1250;
      this.verticalSpeed = Math.min(0, this.verticalSpeed);
    }
    return { ground };
  }
}

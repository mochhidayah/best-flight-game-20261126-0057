// Missions: what a sortie is for, and how the pilot is scored for it.
// Rings hang in the air ahead of the plane; each one is a gate with a centre,
// a radius and a reward, and the combo only survives while every gate is flown.

import { MISSIONS, SCORE, WORLD } from './config.js';
import { mulberry32, clamp } from './rng.js';

export class RingCourse {
  constructor(mission, seed) {
    this.mission = mission;
    this.rings = [];
    const rand = mulberry32(seed + 777);
    const n = mission.rings;
    const usable = WORLD.courseLength - 1600;
    for (let i = 0; i < n; i++) {
      const d = 500 + (usable * i) / Math.max(1, n - 1);
      const lateral = (rand() * 2 - 1) * (mission.terrain === 'canyon' ? 70 : 120);
      const alt = mission.terrain === 'canyon'
        ? 150 + rand() * 130
        : 240 + rand() * 320;
      this.rings.push({
        index: i,
        distance: d,
        lateral,
        altitude: alt,
        radius: WORLD.ringRadius,
        passed: false,
        missed: false,
        perfect: false,
      });
    }
    this.nextIndex = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.ringsHit = 0;
  }

  nextRing() {
    return this.rings[this.nextIndex] || null;
  }

  ringsAhead() {
    return this.rings.slice(this.nextIndex, this.nextIndex + 3);
  }

  // Returns 'hit' | 'perfect' | 'miss' | null when the plane crosses a ring plane.
  checkCrossing(prevDistance, flight) {
    const ring = this.nextRing();
    if (!ring) return null;
    if (prevDistance < ring.distance && flight.distance >= ring.distance) {
      const dx = flight.lateral - ring.lateral;
      const dy = flight.altitude - ring.altitude;
      const off = Math.sqrt(dx * dx + dy * dy);
      if (off <= ring.radius) {
        ring.passed = true;
        ring.perfect = off <= ring.radius * 0.38;
        this.ringsHit++;
        this.combo++;
        this.bestCombo = Math.max(this.bestCombo, this.combo);
        this.nextIndex++;
        return ring.perfect ? 'perfect' : 'hit';
      }
      ring.missed = true;
      this.combo = 0;
      this.nextIndex++;
      return 'miss';
    }
    return null;
  }

  allDone(distance) {
    return this.nextIndex >= this.rings.length || distance >= WORLD.courseLength;
  }

  ringPoints(result) {
    if (result === 'perfect') return SCORE.ring + SCORE.ringComboStep * this.combo + SCORE.gatePerfect;
    if (result === 'hit') return SCORE.ring + SCORE.ringComboStep * this.combo;
    return 0;
  }
}

export function missionById(id) {
  return MISSIONS.find((m) => m.id === id) || MISSIONS[0];
}

export function scoreForLanding(flight, timeSeconds, ringsHit, totalRings) {
  const soft = Math.abs(flight.verticalSpeed) < 2.5 && flight.speed < 130;
  let points = SCORE.landing + (soft ? SCORE.landingSoft : 0);
  points += Math.max(0, Math.round((300 - timeSeconds) * SCORE.timeBonusPerSecond));
  points += ringsHit * 100;
  return { points, soft, ringBonus: ringsHit * 100 };
}

export function clampScore(v) {
  return clamp(Math.round(v), 0, 999999);
}

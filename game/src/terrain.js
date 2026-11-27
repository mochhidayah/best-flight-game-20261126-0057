// The valley: ridges, a gorge and a dawn strip, all grown from one seed.
// The terrain is two ridge lines (left wall, right wall) plus a floor, so the
// renderer and the flight model read the same ground and never disagree.

import { WORLD } from './config.js';
import { makeRidge, mulberry32, clamp } from './rng.js';

export class Valley {
  constructor(seed, kind) {
    this.seed = seed;
    this.kind = kind; // 'ridge' | 'canyon' | 'valley'
    const base = kind === 'canyon' ? 300 : kind === 'valley' ? 150 : 520;
    this.leftRidge = makeRidge(seed + 11, 900, base);
    this.rightRidge = makeRidge(seed + 47, 760, base * 0.85);
    this.floorWave = makeRidge(seed + 83, 1500, kind === 'valley' ? 26 : 60);
    this.rand = mulberry32(seed + 131);
    this.clouds = [];
    for (let i = 0; i < WORLD.cloudCount; i++) {
      this.clouds.push({
        x: this.rand() * 2400 - 300,
        y: 60 + this.rand() * 260,
        z: 300 + this.rand() * 2600,
        s: 40 + this.rand() * 90,
        a: 0.5 + this.rand() * 0.4,
      });
    }
    // The runway sits at the end of the course, on the valley floor.
    this.runwayStart = WORLD.courseLength - 900;
    this.runwayEnd = WORLD.courseLength - 260;
  }

  // Ground height (metres) at a course distance and lateral offset.
  // Near the centreline the floor is gentle; out at the walls it climbs hard.
  groundAt(distance, lateral) {
    const floor = 40 + this.floorWave(distance);
    const edge = clamp(Math.abs(lateral) / 240, 0, 1);
    const wall = Math.pow(edge, 2.2);
    const ridge = lateral >= 0 ? this.rightRidge(distance) : this.leftRidge(distance);
    let h = floor + wall * Math.max(60, ridge);
    if (this.kind === 'canyon') {
      h = floor + wall * Math.max(180, ridge) + (Math.abs(lateral) > 120 ? 120 : 0);
    }
    // The runway is graded flat.
    if (distance > this.runwayStart - 120 && distance < this.runwayEnd + 60 && Math.abs(lateral) < 46) {
      h = 42;
    }
    return Math.max(0, h);
  }

  // Height of the ridge silhouette at a lateral screen offset, for the backdrop.
  silhouetteAt(distance, side) {
    const ridge = side < 0 ? this.leftRidge(distance) : this.rightRidge(distance);
    return Math.max(30, ridge * 0.9 + 60);
  }

  isOverRunway(distance, lateral) {
    return distance >= this.runwayStart && distance <= this.runwayEnd && Math.abs(lateral) < 40;
  }
}

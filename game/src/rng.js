// Seeded randomness for the ridge, the clouds and the gusts.
// Same seed, same valley — so a screenshot run and a replay agree,
// and a missed ring is the pilot's fault, never the dice's.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth 1-D value noise: a wavy line that never jumps.
export function makeRidge(seed, wavelength, amplitude) {
  const rand = mulberry32(seed);
  const knots = [];
  const count = 64;
  for (let i = 0; i < count; i++) knots.push(rand() * 2 - 1);
  const smooth = (t) => t * t * (3 - 2 * t);
  return function heightAt(x) {
    const u = x / wavelength;
    const i = Math.floor(u);
    const f = smooth(u - i);
    const a = knots[((i % count) + count) % count];
    const b = knots[(((i + 1) % count) + count) % count];
    return (a + (b - a) * f) * amplitude;
  };
}

export function pick(rand, list) {
  return list[Math.floor(rand() * list.length)];
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function damp(current, target, rate, dt) {
  const k = 1 - Math.exp(-rate * dt);
  return current + (target - current) * k;
}

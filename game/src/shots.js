// Screenshot poses: ?shot=start|play|end&seed=N
// The game can be driven to a fixed, readable frame for the dossier:
// the title screen, a mid-flight ring chase, and the mission-complete card.
// Deterministic: same seed, same frame, every run.

export function shotParams() {
  const q = new URLSearchParams(window.location.search);
  const shot = q.get('shot');
  if (!shot) return null;
  const seed = Number(q.get('seed') || 1);
  return { shot, seed: Number.isFinite(seed) ? seed : 1 };
}

// Drive the game into the requested pose, then freeze the world
// so the captured frame is stable.
export function applyShot(game, { shot, seed }) {
  game.seed = seed;
  if (shot === 'start') {
    game.state = 'menu';
    game.menuIndex = 0;
  } else if (shot === 'play') {
    game.startMission(0, { quiet: true });
    // A simple autopilot steers for the next ring, so the frame shows a hit,
    // not a miss: bank toward the ring's lateral offset, pitch toward its height.
    const steer = {
      pitchAxis() {
        const ring = game.course.nextRing();
        if (!ring) return 0;
        return Math.max(-1, Math.min(1, (ring.altitude - game.flight.altitude) / 70));
      },
      rollAxis() {
        const ring = game.course.nextRing();
        if (!ring) return 0;
        return Math.max(-1, Math.min(1, (ring.lateral - game.flight.lateral) / 55));
      },
      throttleAxis: () => 0,
      held: () => false,
      tapped: () => false,
      consume: () => {},
    };
    for (let i = 0; i < 60 * 14; i++) game.step(1 / 60, steer);
    game.state = 'playing';
    game.frozen = true;
  } else if (shot === 'end') {
    game.startMission(2, { quiet: true });
    const fakeInput = {
      pitchAxis: () => 0,
      rollAxis: () => 0,
      throttleAxis: () => 0,
      held: () => false,
      tapped: () => false,
      consume: () => {},
    };
    for (let i = 0; i < 60 * 6; i++) game.step(1 / 60, fakeInput);
    game.finishMission(true, { quiet: true });
    game.state = 'complete';
    game.frozen = true;
  }
}

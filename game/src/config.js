// Cendrawasih Ridge Run — tuning constants.
// One place for every number the flight model, the world and the HUD agree on,
// so a tweak here retunes the whole game instead of one file drifting away.

export const VIEW = { width: 1280, height: 720, horizon: 0.42 };

export const PLANE = {
  minSpeed: 55,      // km/h — below this the wing stops flying
  maxSpeed: 330,     // km/h — full throttle, level, clean air
  cruiseSpeed: 175,
  climbRate: 9.5,    // m/s at full power, level pitch
  sinkRate: 7.0,     // m/s gliding with throttle closed
  turnRate: 42,      // degrees of heading per second at full bank
  maxBank: 58,       // degrees of visual roll
  pitchAuthority: 26,
  fuelCapacity: 100,
  fuelBurnCruise: 0.55, // units per second at cruise throttle
  fuelBurnFull: 1.35,
  hull: 100,
};

export const WORLD = {
  groundBase: 0,        // metres — valley floor
  ridgeHeight: 520,     // metres — tallest ridge line
  ringRadius: 26,       // metres — a ring's inner radius
  ringSpacing: 420,     // metres between rings along the course
  courseLength: 5200,   // metres per sortie
  windGust: 6,          // m/s peak crosswind gust
  cloudCount: 26,
};

export const SCORE = {
  ring: 250,
  ringComboStep: 50,    // extra per consecutive ring
  gatePerfect: 150,     // dead-centre bonus
  landing: 1200,
  landingSoft: 600,     // gentle touchdown bonus
  timeBonusPerSecond: 8,
};

export const MISSIONS = [
  {
    id: 'ring-rally',
    name: 'RING RALLY',
    tag: 'Merapi Ridge — 12 rings',
    brief: 'Thread every ring over the ridge. Miss one and the combo dies.',
    rings: 12,
    terrain: 'ridge',
    weather: 'clear',
    timeOfDay: 'noon',
  },
  {
    id: 'canyon-dash',
    name: 'CANYON DASH',
    tag: 'Low pass through the gorge',
    brief: 'Stay low, stay fast. The walls forgive nothing and the fuel gauge even less.',
    rings: 10,
    terrain: 'canyon',
    weather: 'windy',
    timeOfDay: 'dusk',
  },
  {
    id: 'dawn-landing',
    name: 'DAWN LANDING',
    tag: 'Fog, one strip, no second try',
    brief: 'Fly the valley in morning fog, then put her down on strip 09. Flare, don’t slam.',
    rings: 6,
    terrain: 'valley',
    weather: 'fog',
    timeOfDay: 'dawn',
  },
];

export const KEYS = {
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  throttleUp: ['ShiftLeft', 'ShiftRight', 'KeyE'],
  throttleDown: ['ControlLeft', 'ControlRight', 'KeyQ'],
  brake: ['KeyB'],
  pause: ['KeyP', 'Escape'],
  restart: ['KeyR'],
  confirm: ['Enter', 'Space'],
};

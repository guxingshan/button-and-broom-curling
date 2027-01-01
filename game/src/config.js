// Sheet geometry, teams and tuning for Button & Broom, an original top-down curling game.
// Distances are in stylised metres: the sheet is compressed so the whole rink, hack to
// house, fits one landscape screen while stones stay readable from above.

export const VIEW = { width: 1280, height: 720 };

export const SHEET = {
  left: -3.4,          // behind the hack
  right: 24.6,         // back boards past the house
  halfWidth: 4.1,      // side line to centre line
  hackX: 0,            // delivery point
  nearHogX: 3.2,       // hog line near the hack
  farHogX: 15.4,       // a stone must cross this (or touch a stone in play) to stay
  teeX: 20.4,          // centre of the house (the button)
  backX: 23.1,         // back line: stones fully past it are out
  houseRadius: 2.45,   // outer (12-foot) ring
  ring8: 1.63,
  ring4: 0.82,
  buttonRadius: 0.3,
};

export const STONE_RADIUS = 0.3;
export const STONES_PER_TEAM = 8;
export const ENDS_IN_MATCH = 4;

export const TEAMS = [
  {
    id: 'you',
    name: 'Aurora Reds',
    short: 'RED',
    handle: '#d7263d',
    handleDark: '#8f1626',
    glow: 'rgba(215,38,61,0.55)',
  },
  {
    id: 'cpu',
    name: 'Solar Yellows',
    short: 'YEL',
    handle: '#f4b41a',
    handleDark: '#a97608',
    glow: 'rgba(244,180,26,0.55)',
  },
];

// Delivery weights, named the way skips call them. Speed is metres per second at release.
export const WEIGHTS = [
  { name: 'Guard', speed: 3.85 },
  { name: 'Draw', speed: 4.18 },
  { name: 'Control', speed: 4.38 },
  { name: 'Take-out', speed: 5.5 },
  { name: 'Peel', speed: 6.8 },
];

export const PHYSICS = {
  friction: 0.42,        // ice deceleration, m/s^2
  curlAccel: 0.055,       // sideways acceleration from rotation at full turn
  sweepFrictionCut: 0.13, // sweeping removes this share of friction
  sweepCurlCut: 0.55,    // ... and this share of curl, so the stone runs straighter
  restitution: 0.94,     // stone-on-stone bounciness
  stopSpeed: 0.045,      // below this a stone is at rest
  maxCurl: 1,            // turn setting range is -1..1
};

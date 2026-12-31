export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const MAX_FRAME = 0.25;
export const SEED_DEFAULT = 20261228;
export const END_COUNT = 4;
export const STONES_PER_TEAM = 8;
export const STONE_RADIUS = 14;

export const SHEET = {
  left: 395,
  right: 885,
  top: 91,
  bottom: 674,
  centerX: 640,
  buttonY: 181,
  backLine: 102,
  farHog: 278,
  nearHog: 456,
  hackY: 430,
  house12: 124,
  house8: 83,
  house4: 42,
  button: 14,
};

export const PHYSICS = {
  friction: 29,
  sideBounce: 0.72,
  backBounce: 0.38,
  curl: 10.5,
  minimumCurlSpeed: 32,
  stoneRestitution: 0.93,
  stopSpeed: 3.2,
  maxSpeed: 208,
};

export const TEAMS = {
  yellow: { id: 'yellow', name: 'YELLOW', color: '#f5c84b', dark: '#7e5d12', pale: '#fff2bd' },
  red: { id: 'red', name: 'red', color: '#f06468', dark: '#872f3b', pale: '#ffd0ca' },
};

export const COLORS = {
  background: '#071724',
  panel: '#10293a',
  panelLight: '#17374a',
  text: '#edf6fa',
  muted: '#8fa9b7',
  ice: '#bfe8f3',
  iceLight: '#def7fb',
  iceShade: '#91cada',
  line: '#fbffff',
  blue: '#4b98b3',
  navy: '#102b3c',
  sweep: 'rgba(255,255,255,.72)',
  gold: '#f5c84b',
  green: '#82d4ba',
};

export const FONT = 'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'house-call.best';

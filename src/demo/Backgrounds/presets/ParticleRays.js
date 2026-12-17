const LOOK = {
  color: '#ff4d3d',
  particleColor: '#ff9270',
  intensity: 1,
  spread: 1,
  length: 1,
  originX: 0.5,
  angle: 0,
  rayCount: 12,
  particleCount: 16500,
  particleSize: 1,
  speed: 1
};

export const DEFAULT_PROPS = {
  preset: 'ember',
  ...LOOK,
  sparkle: 1,
  hoverRadius: 0.16,
  rippleStrength: 1,
  rippleSpeed: 1,
  intro: true,
  introDuration: 1.6,
  lightMode: false
};

export const PRESETS = {
  ember: {},
  moonbeam: {
    color: '#5487ff',
    particleColor: '#c4e7ff',
    spread: 0.55,
    length: 1.65,
    originX: 0.8,
    angle: -36,
    rayCount: 6,
    particleCount: 6000,
    particleSize: 1.2,
    speed: 0.45
  },
  canopy: {
    color: '#33d9a1',
    particleColor: '#ffe597',
    intensity: 0.9,
    spread: 1.55,
    length: 1.35,
    originX: 0.26,
    angle: 24,
    rayCount: 22,
    particleCount: 3500,
    particleSize: 1.7,
    speed: 0.7
  },
  ultraviolet: {
    color: '#994dff',
    particleColor: '#76eaff',
    intensity: 1.35,
    spread: 0.4,
    length: 1.8,
    rayCount: 4,
    particleCount: 18000,
    particleSize: 0.85,
    speed: 1.65
  },
  honey: {
    color: '#ff9e38',
    particleColor: '#ffe6ad',
    spread: 0.85,
    length: 2,
    originX: 0.08,
    angle: 54,
    rayCount: 9,
    particleCount: 5000,
    particleSize: 1.35,
    speed: 0.55
  },
  frost: {
    color: '#d3e6ff',
    particleColor: '#ffffff',
    intensity: 0.55,
    spread: 2.2,
    length: 0.7,
    rayCount: 30,
    particleCount: 15000,
    particleSize: 0.9,
    speed: 0.3
  }
};

const LIGHT_SWAP = {
  moonbeam: { color: '#2455d9', particleColor: '#164182' },
  canopy: { color: '#008566', particleColor: '#936200' },
  ultraviolet: { color: '#7821dc', particleColor: '#056997' },
  honey: { color: '#e5650b', particleColor: '#9e4600' },
  frost: { color: '#455877', particleColor: '#1e293b' }
};

export const PRESET_OPTIONS = [
  { value: 'ember', label: 'Ember' },
  { value: 'moonbeam', label: 'Moonbeam' },
  { value: 'canopy', label: 'Canopy' },
  { value: 'ultraviolet', label: 'Ultraviolet' },
  { value: 'honey', label: 'Honey' },
  { value: 'frost', label: 'Frost' }
];

export const presetProps = (value, { light = false, defaults = {} } = {}) => {
  const base = Object.fromEntries(Object.keys(LOOK).map(key => [key, defaults[key] ?? LOOK[key]]));
  return { ...base, ...PRESETS[value], ...(light ? LIGHT_SWAP[value] : null) };
};

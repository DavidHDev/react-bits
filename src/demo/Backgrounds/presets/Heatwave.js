export const LOOK = {
  colors: ['#4a3a9c', '#8eb2ea', '#6e8c3c', '#d6f2ef', '#f2d48c'],
  source: 'bottom',
  tilt: 0,
  spacing: 1,
  spread: 1,
  stretch: 1,
  sharpness: 1,
  heat: 1,
  fill: 0.3,
  haze: 0.25,
  shimmer: 0,
  speed: 1
};

export const DEFAULT_PROPS = {
  preset: 'classic',
  ...LOOK,
  grain: 0.25,
  fade: 0,
  opacity: 1,
  intro: true,
  mouseInteraction: true,
  mouseStrength: 1,
  clickWave: true
};

export const PRESETS = {
  classic: {},
  infrared: {
    colors: ['#4a1424', '#b3302c', '#ef7a35', '#ffcf75', '#fff4dc'],
    sharpness: 1.15,
    shimmer: 0.5,
    speed: 0.8
  },
  glacier: {
    colors: ['#1d2b6b', '#2f62c9', '#5fb0f0', '#c9ecff', '#ffffff'],
    source: 'top',
    spacing: 0.85,
    spread: 1.5,
    speed: 0.6
  },
  rings: {
    colors: ['#3f3f46', '#a1a1aa', '#fafafa'],
    source: 'center',
    spacing: 1.1,
    spread: 4,
    stretch: 0.68,
    fill: 0,
    haze: 0
  },
  mirage: {
    colors: ['#5a3b1f', '#b07a3c', '#e7c07a', '#fff1d0'],
    spacing: 0.6,
    stretch: 1.4,
    sharpness: 1.6,
    shimmer: 1,
    speed: 0.5
  }
};

const LIGHT_AIR = { fill: 0.15, haze: 0.15 };

export const LIGHT_SWAP = {
  classic: { colors: ['#dcd7fb', '#a9bdf3', '#6f8fe8', '#5b4bd1', '#f0a13a'], ...LIGHT_AIR },
  infrared: { colors: ['#f8dcd2', '#f09a6c', '#dd5530', '#a32432', '#f0b13a'], ...LIGHT_AIR },
  glacier: { colors: ['#dde7fb', '#93b6f0', '#4a7fdc', '#2453b8', '#13317f'], ...LIGHT_AIR },
  rings: { colors: ['#e4e4e7', '#a1a1aa', '#27272a'] },
  mirage: { colors: ['#f3e4c8', '#d9a75e', '#a8662a', '#6b3b16'], ...LIGHT_AIR }
};

export const PRESET_OPTIONS = [
  { value: 'classic', label: 'Classic' },
  { value: 'infrared', label: 'Infrared' },
  { value: 'glacier', label: 'Glacier' },
  { value: 'rings', label: 'Rings' },
  { value: 'mirage', label: 'Mirage' }
];

export const presetProps = (value, { light = false, defaults = {} } = {}) => {
  const base = Object.fromEntries(Object.keys(LOOK).map(key => [key, defaults[key] ?? LOOK[key]]));
  return {
    ...base,
    ...PRESETS[value],
    ...(light ? LIGHT_SWAP[value] : null)
  };
};

export const LOOK = {
  colors: ['#f2f5ff', '#7fb2ff', '#2f6bff'],
  colorSpread: 1,
  colorSpeed: 0.15,
  lines: 5,
  layers: 3,
  twist: 1,
  direction: 'clockwise',
  speed: 1,
  spin: 0.2,
  thickness: 1,
  warp: 0.5,
  streaks: 0.6,
  depth: 1,
  blur: 0.35,
  glow: 0.6,
  brightness: 1
};

export const DEFAULT_PROPS = {
  preset: 'classic',
  ...LOOK,
  grain: 0,
  fade: 0,
  variation: 0,
  opacity: 1,
  intro: true,
  mouseInteraction: true,
  mouseStrength: 1,
  clickBurst: true,
  lightMode: false
};

export const PRESETS = {
  classic: {},
  ember: { colors: ['#fff4e6', '#ffb057', '#ff5a1f'], twist: 0.8, warp: 0.7 },
  aurora: { colors: ['#eafff7', '#4ff0c0', '#2f7bff'], colorSpread: 1.6, lines: 6, streaks: 0.8 },
  vortex: { lines: 8, layers: 4, twist: 1.8, speed: 1.8, spin: 0.4, thickness: 0.7, blur: 0.2 },
  drift: { lines: 3, twist: 0.55, speed: 0.45, spin: 0.08, thickness: 1.8, warp: 1, blur: 0.9, glow: 0.9 },
  mono: { colors: ['#ffffff'], lines: 6, layers: 2, streaks: 0.85, glow: 0.35, blur: 0 }
};

export const LIGHT_SWAP = {
  classic: {},
  ember: {},
  aurora: {},
  vortex: {},
  drift: {},
  mono: {}
};

export const PRESET_OPTIONS = [
  { value: 'classic', label: 'Classic' },
  { value: 'ember', label: 'Ember' },
  { value: 'aurora', label: 'Aurora' },
  { value: 'vortex', label: 'Vortex' },
  { value: 'drift', label: 'Drift' },
  { value: 'mono', label: 'Mono' }
];

export const presetProps = (value, { light = false, defaults = {} } = {}) => {
  const base = Object.fromEntries(Object.keys(LOOK).map(key => [key, defaults[key] ?? LOOK[key]]));
  return {
    ...base,
    ...PRESETS[value],
    ...(light ? LIGHT_SWAP[value] : null)
  };
};

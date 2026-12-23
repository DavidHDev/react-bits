import { componentMetadata } from '../../constants/Information.js';

const covers = [
  'Backgrounds/HoloMosaic',
  'Backgrounds/LineSpiral',
  'Animations/DitherVeil',
  'Backgrounds/LiquidChrome',
  'Components/MorphSlider'
];

const samples = [
  ['TextAnimations', ['TechText', 'EchoText', 'DepthText']],
  ['Animations', ['DitherVeil', 'CrystalizedBall', 'ElectricLogo']],
  ['Backgrounds', ['HoloMosaic', 'GradientWaves', 'LineSpiral']],
  ['Components', ['FlexCarousel', 'CircularCarousel', 'MorphSlider']],
  ['Micro', ['PulseHeart', 'SquishSwitch', 'TearTicket']]
];

const excluded = new Set(['GlowCursor', 'DriftWall']);
const rows = [
  { speed: -0.039, start: 0.41, ranks: [17, 12, 4, 2, 10, 13, 11] },
  { speed: 0.048, start: -0.1, ranks: [16, 6, 0, 14, 15, 5, 7] },
  { speed: -0.038, start: -0.38, ranks: [20, 18, 8, 1, 3, 19, 9] },
  { speed: 0.044, start: 0.24, ranks: [26, 21, 22, 25, 23, 24, 27] }
];
const newest = Object.values(componentMetadata)
  .filter(item => item.category !== 'Micro' && !item.hidden && item.videoUrl && item.added && !excluded.has(item.name))
  .sort((a, b) => b.added.localeCompare(a.added) || a.name.localeCompare(b.name));

const preview = ({ name, docsUrl, videoUrl }) => ({ name, path: new URL(docsUrl).pathname, videoUrl });
const poster = key => componentMetadata[key].videoUrl.replace(/\.webm$/, '.webp');

export default {
  covers: covers.map(key => preview(componentMetadata[key])),
  samples: Object.fromEntries(
    samples.map(([category, names]) => [category, names.map(name => poster(category + '/' + name))])
  ),
  rows: rows.map(({ speed, start, ranks }) => ({ speed, start, clips: ranks.map(rank => preview(newest[rank])) }))
};

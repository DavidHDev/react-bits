import code from '@content/Backgrounds/LineSpiral/LineSpiral.jsx?raw';
import css from '@content/Backgrounds/LineSpiral/LineSpiral.css?raw';
import tailwind from '@tailwind/Backgrounds/LineSpiral/LineSpiral.jsx?raw';
import tsCode from '@ts-default/Backgrounds/LineSpiral/LineSpiral.tsx?raw';
import tsTailwind from '@ts-tailwind/Backgrounds/LineSpiral/LineSpiral.tsx?raw';

export const lineSpiral = {
  usage: `import LineSpiral from './LineSpiral';

<div style={{ width: '100%', height: '600px', position: 'relative' }}>
  <LineSpiral
    colors={['#f2f5ff', '#7fb2ff', '#2f6bff']}
    lines={5}
    layers={3}
    twist={1}
    speed={1}
    spin={0.2}
    streaks={0.6}
    glow={0.6}
    mouseInteraction={true}
    clickBurst={true}
  />
</div>`,
  code,
  css,
  tailwind,
  tsCode,
  tsTailwind
};

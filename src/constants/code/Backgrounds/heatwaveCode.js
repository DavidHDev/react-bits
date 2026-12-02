import code from '@content/Backgrounds/Heatwave/Heatwave.jsx?raw';
import css from '@content/Backgrounds/Heatwave/Heatwave.css?raw';
import tailwind from '@tailwind/Backgrounds/Heatwave/Heatwave.jsx?raw';
import tsCode from '@ts-default/Backgrounds/Heatwave/Heatwave.tsx?raw';
import tsTailwind from '@ts-tailwind/Backgrounds/Heatwave/Heatwave.tsx?raw';

export const heatwave = {
  usage: `import Heatwave from './Heatwave';

<div style={{ width: '100%', height: '600px', position: 'relative' }}>
  <Heatwave
    colors={['#4a3a9c', '#8eb2ea', '#6e8c3c', '#d6f2ef', '#f2d48c']}
    source="bottom"
    spacing={1}
    spread={1}
    heat={1}
    speed={1}
    mouseInteraction={true}
    clickWave={true}
  />
</div>`,
  code,
  css,
  tailwind,
  tsCode,
  tsTailwind
};

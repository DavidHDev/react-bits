import code from '@content/Backgrounds/Antigravity/Antigravity.jsx?raw';
import css from '@content/Backgrounds/Antigravity/Antigravity.css?raw';
import tailwind from '@tailwind/Backgrounds/Antigravity/Antigravity.jsx?raw';
import tsCode from '@ts-default/Backgrounds/Antigravity/Antigravity.tsx?raw';
import tsTailwind from '@ts-tailwind/Backgrounds/Antigravity/Antigravity.tsx?raw';

export const antigravity = {
  usage: `import Antigravity from './Antigravity';

<div style={{ width: '100%', height: '400px', position: 'relative' }}>
  <Antigravity
    colors={['#2C64ED', '#F84240', '#FFD200']}
    colorMode="flow"
    count={1000}
    magnetRadius={18}
    ringRadius={16}
    particleSize={1}
    autoAnimate={true}
    clickRipple={true}
  />
</div>`,
  code,
  css,
  tailwind,
  tsCode,
  tsTailwind
};

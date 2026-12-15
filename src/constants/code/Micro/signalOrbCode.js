import code from '@content/Micro/SignalOrb/SignalOrb.jsx?raw';
import css from '@content/Micro/SignalOrb/SignalOrb.css?raw';
import tailwind from '@tailwind/Micro/SignalOrb/SignalOrb.jsx?raw';
import tsCode from '@ts-default/Micro/SignalOrb/SignalOrb.tsx?raw';
import tsTailwind from '@ts-tailwind/Micro/SignalOrb/SignalOrb.tsx?raw';

export const signalOrb = {
  dependencies: ``,
  usage: `import SignalOrb from './SignalOrb';

<SignalOrb
  state="thinking"
  size={204}
  color="#2852f5"
  highlight="#7ec9ff"
/>`,
  code,
  css,
  tailwind,
  tsCode,
  tsTailwind
};

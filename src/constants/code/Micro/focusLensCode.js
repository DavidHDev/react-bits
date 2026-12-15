import code from '@content/Micro/FocusLens/FocusLens.jsx?raw';
import css from '@content/Micro/FocusLens/FocusLens.css?raw';
import tailwind from '@tailwind/Micro/FocusLens/FocusLens.jsx?raw';
import tsCode from '@ts-default/Micro/FocusLens/FocusLens.tsx?raw';
import tsTailwind from '@ts-tailwind/Micro/FocusLens/FocusLens.tsx?raw';

export const focusLens = {
  dependencies: ``,
  usage: `import FocusLens from './FocusLens';

<FocusLens
  src="/photo.jpg"
  alt="The pier at dusk"
  zoom={2.4}
  diameter={140}
/>`,
  code,
  css,
  tailwind,
  tsCode,
  tsTailwind
};

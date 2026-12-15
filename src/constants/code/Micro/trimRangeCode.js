import code from '@content/Micro/TrimRange/TrimRange.jsx?raw';
import css from '@content/Micro/TrimRange/TrimRange.css?raw';
import tailwind from '@tailwind/Micro/TrimRange/TrimRange.jsx?raw';
import tsCode from '@ts-default/Micro/TrimRange/TrimRange.tsx?raw';
import tsTailwind from '@ts-tailwind/Micro/TrimRange/TrimRange.tsx?raw';
export const trimRange = {
  dependencies: `motion @hugeicons/react @hugeicons/core-free-icons`,
  usage: `import TrimRange from './TrimRange';

<TrimRange
  defaultValue={[6, 22.5]}
  minLength={1}
  step={0.1}
  onCommit={([start, end]) => console.log(start, end)}
/>`,
  code,
  css,
  tailwind,
  tsCode,
  tsTailwind
};

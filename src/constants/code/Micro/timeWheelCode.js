import code from '@content/Micro/TimeWheel/TimeWheel.jsx?raw';
import css from '@content/Micro/TimeWheel/TimeWheel.css?raw';
import tailwind from '@tailwind/Micro/TimeWheel/TimeWheel.jsx?raw';
import tsCode from '@ts-default/Micro/TimeWheel/TimeWheel.tsx?raw';
import tsTailwind from '@ts-tailwind/Micro/TimeWheel/TimeWheel.tsx?raw';
export const timeWheel = {
  dependencies: `motion`,
  usage: `import TimeWheel from './TimeWheel';

<TimeWheel
  defaultValue="09:41"
  format="12h"
  minuteStep={1}
  onChange={time => console.log(time)}
/>`,
  code,
  css,
  tailwind,
  tsCode,
  tsTailwind
};

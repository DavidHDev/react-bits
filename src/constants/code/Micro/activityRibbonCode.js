import code from '@content/Micro/ActivityRibbon/ActivityRibbon.jsx?raw';
import css from '@content/Micro/ActivityRibbon/ActivityRibbon.css?raw';
import tailwind from '@tailwind/Micro/ActivityRibbon/ActivityRibbon.jsx?raw';
import tsCode from '@ts-default/Micro/ActivityRibbon/ActivityRibbon.tsx?raw';
import tsTailwind from '@ts-tailwind/Micro/ActivityRibbon/ActivityRibbon.tsx?raw';

export const activityRibbon = {
  dependencies: ``,
  usage: `import ActivityRibbon from './ActivityRibbon';

const hourlyUsage = [4130, 2820, 3120, 4630, 7320, 5230, 4170, 3280, 6740, 5880, 6410, 8240].map(
  (value, hour) => ({ label: String(hour + 8).padStart(2, '0') + ':00', value })
);

<ActivityRibbon
  label="Token usage"
  unit="tokens"
  data={hourlyUsage}
  onIndexChange={(index, point) => console.log(point.label, point.value)}
/>`,
  code,
  css,
  tailwind,
  tsCode,
  tsTailwind
};

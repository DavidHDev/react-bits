import code from '@content/Micro/ContextMeter/ContextMeter.jsx?raw';
import css from '@content/Micro/ContextMeter/ContextMeter.css?raw';
import tailwind from '@tailwind/Micro/ContextMeter/ContextMeter.jsx?raw';
import tsCode from '@ts-default/Micro/ContextMeter/ContextMeter.tsx?raw';
import tsTailwind from '@ts-tailwind/Micro/ContextMeter/ContextMeter.tsx?raw';

export const contextMeter = {
  dependencies: 'motion @hugeicons/react @hugeicons/core-free-icons',
  usage: `import ContextMeter from './ContextMeter';

<ContextMeter
  title="Context window"
  limit={128000}
  segments={48}
  defaultOpen={false}
  showRemaining={true}
  surfaceColor="#19191b"
  color="#fafafa"
  duration={360}
  width={320}
  radius={22}
  items={[
    { label: 'Conversation', tokens: 43200 },
    { label: 'Files', tokens: 24800 },
    { label: 'Tool calls', tokens: 10800 },
    { label: 'Instructions', tokens: 3120 }
  ]}
/>`,
  code,
  css,
  tailwind,
  tsCode,
  tsTailwind
};

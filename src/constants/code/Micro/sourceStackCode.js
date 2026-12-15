import code from '@content/Micro/SourceStack/SourceStack.jsx?raw';
import css from '@content/Micro/SourceStack/SourceStack.css?raw';
import tailwind from '@tailwind/Micro/SourceStack/SourceStack.jsx?raw';
import tsCode from '@ts-default/Micro/SourceStack/SourceStack.tsx?raw';
import tsTailwind from '@ts-tailwind/Micro/SourceStack/SourceStack.tsx?raw';

export const sourceStack = {
  dependencies: 'motion @hugeicons/react @hugeicons/core-free-icons',
  usage: `import SourceStack from './SourceStack';

<SourceStack
  label="Sources"
  defaultOpen={false}
  defaultIndex={0}
  iconSize={30}
  overlap={9}
  showExcerpt={true}
  newTab={true}
  surfaceColor="#19191b"
  color="#fafafa"
  duration={340}
  width={332}
  radius={22}
  onSourceChange={(index, source) => console.log(index, source.href)}
/>`,
  code,
  css,
  tailwind,
  tsCode,
  tsTailwind
};

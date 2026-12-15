import code from '@content/Micro/RewriteDiff/RewriteDiff.jsx?raw';
import css from '@content/Micro/RewriteDiff/RewriteDiff.css?raw';
import tailwind from '@tailwind/Micro/RewriteDiff/RewriteDiff.jsx?raw';
import tsCode from '@ts-default/Micro/RewriteDiff/RewriteDiff.tsx?raw';
import tsTailwind from '@ts-tailwind/Micro/RewriteDiff/RewriteDiff.tsx?raw';

export const rewriteDiff = {
  dependencies: 'motion @hugeicons/react @hugeicons/core-free-icons',
  usage: `import RewriteDiff from './RewriteDiff';

<RewriteDiff
  original="We can meet on Friday to review the design."
  suggestion="We can meet on Thursday to finalize the design."
  title="Suggested edits"
  addedColor="#70e1ac"
  removedColor="#fc8d92"
  fontSize={16}
  strikeThrough={true}
  surfaceColor="#19191b"
  color="#fafafa"
  duration={260}
  width={408}
  radius={22}
  onComplete={text => console.log(text)}
/>`,
  code,
  css,
  tailwind,
  tsCode,
  tsTailwind
};

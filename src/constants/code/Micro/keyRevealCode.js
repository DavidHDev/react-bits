import code from '@content/Micro/KeyReveal/KeyReveal.jsx?raw';
import css from '@content/Micro/KeyReveal/KeyReveal.css?raw';
import tailwind from '@tailwind/Micro/KeyReveal/KeyReveal.jsx?raw';
import tsCode from '@ts-default/Micro/KeyReveal/KeyReveal.tsx?raw';
import tsTailwind from '@ts-tailwind/Micro/KeyReveal/KeyReveal.tsx?raw';

export const keyReveal = {
  dependencies: `motion @hugeicons/react @hugeicons/core-free-icons`,
  usage: `import KeyReveal from './KeyReveal';

<KeyReveal
  value="rb_demo_9Vx2Lm74"
  label="API key"
  mode="hold"
  hideAfter={5000}
  prefix={3}
  suffix={4}
  background="#19191b"
  color="#fafafa"
  accent="#91dfbf"
  width={352}
  radius={18}
  stagger={16}
  showIcon={true}
  copyable={true}
  disabled={false}
/>`,
  code,
  css,
  tailwind,
  tsCode,
  tsTailwind
};

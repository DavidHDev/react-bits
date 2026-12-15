import code from '@content/Micro/AgentGate/AgentGate.jsx?raw';
import css from '@content/Micro/AgentGate/AgentGate.css?raw';
import tailwind from '@tailwind/Micro/AgentGate/AgentGate.jsx?raw';
import tsCode from '@ts-default/Micro/AgentGate/AgentGate.tsx?raw';
import tsTailwind from '@ts-tailwind/Micro/AgentGate/AgentGate.tsx?raw';

export const agentGate = {
  dependencies: 'motion @hugeicons/react @hugeicons/core-free-icons',
  usage: `import AgentGate from './AgentGate';

<AgentGate
  title="Read project files?"
  description="Atlas wants to read your project notes."
  defaultScope="once"
  folderColor="#ffbf4a"
  showScope={true}
  reversible={true}
  surfaceColor="#19191b"
  color="#fafafa"
  duration={320}
  width={348}
  radius={22}
  onDecision={(decision, scope) => console.log(decision, scope)}
/>`,
  code,
  css,
  tailwind,
  tsCode,
  tsTailwind
};

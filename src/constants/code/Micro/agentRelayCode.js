import code from '@content/Micro/AgentRelay/AgentRelay.jsx?raw';
import css from '@content/Micro/AgentRelay/AgentRelay.css?raw';
import tailwind from '@tailwind/Micro/AgentRelay/AgentRelay.jsx?raw';
import tsCode from '@ts-default/Micro/AgentRelay/AgentRelay.tsx?raw';
import tsTailwind from '@ts-tailwind/Micro/AgentRelay/AgentRelay.tsx?raw';

export const agentRelay = {
  dependencies: ``,
  usage: `import AgentRelay from './AgentRelay';

<AgentRelay
  agents={[
    { id: 'scout', name: 'Scout', task: 'Research', color: '#46bfa6' },
    { id: 'studio', name: 'Studio', task: 'Design', color: '#a689ff' },
    { id: 'forge', name: 'Forge', task: 'Engineering', color: '#fc995c' }
  ]}
  onChange={id => console.log('Selected agent', id)}
/>`,
  code,
  css,
  tailwind,
  tsCode,
  tsTailwind
};

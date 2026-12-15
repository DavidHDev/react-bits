import code from '@content/Micro/FoldSend/FoldSend.jsx?raw';
import css from '@content/Micro/FoldSend/FoldSend.css?raw';
import tailwind from '@tailwind/Micro/FoldSend/FoldSend.jsx?raw';
import tsCode from '@ts-default/Micro/FoldSend/FoldSend.tsx?raw';
import tsTailwind from '@ts-tailwind/Micro/FoldSend/FoldSend.tsx?raw';

export const foldSend = {
  dependencies: `motion`,
  usage: `import FoldSend from './FoldSend';

<FoldSend
  onSend={async () => {
    const response = await fetch('/api/send', { method: 'POST' });
    if (!response.ok) throw new Error('Delivery failed');
  }}
  onError={error => console.error(error)}
  label="Send message"
  pendingLabel="Sending"
  successLabel="Sent"
  retryLabel="Try again"
  background="#242426"
  color="#fafafa"
  successColor="#8cd8b6"
  errorColor="#f29b91"
  width={166}
  height={50}
  radius={15}
  foldDuration={480}
  flightDuration={570}
  resetDelay={1700}
  disabled={false}
/>`,
  code,
  css,
  tailwind,
  tsCode,
  tsTailwind
};

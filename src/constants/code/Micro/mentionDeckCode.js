import code from '@content/Micro/MentionDeck/MentionDeck.jsx?raw';
import css from '@content/Micro/MentionDeck/MentionDeck.css?raw';
import tailwind from '@tailwind/Micro/MentionDeck/MentionDeck.jsx?raw';
import tsCode from '@ts-default/Micro/MentionDeck/MentionDeck.tsx?raw';
import tsTailwind from '@ts-tailwind/Micro/MentionDeck/MentionDeck.tsx?raw';

export const mentionDeck = {
  dependencies: `motion @hugeicons/react @hugeicons/core-free-icons`,
  usage: `import MentionDeck from './MentionDeck';

<MentionDeck
  items={[
    { id: 'mira', name: 'Mira Chen', type: 'person', color: '#f9ba8e' },
    { id: 'agent', name: 'Research agent', type: 'agent' },
    { id: 'brief', name: 'Design brief', type: 'document', color: '#91bfff' }
  ]}
  defaultValue={['mira']}
  onChange={ids => console.log(ids)}
  placeholder="Add context"
  side="top"
  background="#19191b"
  color="#fafafa"
  accent="#bea4ff"
  width={354}
  radius={18}
  duration={210}
  maxItems={5}
  showType={true}
  disabled={false}
/>`,
  code,
  css,
  tailwind,
  tsCode,
  tsTailwind
};

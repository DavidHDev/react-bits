import code from '@content/Micro/GhostComplete/GhostComplete.jsx?raw';
import css from '@content/Micro/GhostComplete/GhostComplete.css?raw';
import tailwind from '@tailwind/Micro/GhostComplete/GhostComplete.jsx?raw';
import tsCode from '@ts-default/Micro/GhostComplete/GhostComplete.tsx?raw';
import tsTailwind from '@ts-tailwind/Micro/GhostComplete/GhostComplete.tsx?raw';

export const ghostComplete = {
  dependencies: `motion @hugeicons/react @hugeicons/core-free-icons`,
  usage: `import GhostComplete from './GhostComplete';

const draft = "Hi Mira,\\n\\nThursday at 2 works for me. I’ll";

<GhostComplete
  defaultValue={draft}
  suggestions={[draft + ' send a calendar invite with the meeting link.']}
  onSend={async text => {
    const response = await fetch('/api/reply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    });
    if (!response.ok) throw new Error('Reply failed');
  }}
  recipient="Mira Chen"
  placeholder="Write a reply…"
  background="#19191b"
  editorColor="#101012"
  color="#fafafa"
  accent="#c3aeff"
  width={414}
  radius={21}
  duration={190}
  maxRows={7}
  wordByWord={true}
  disabled={false}
/>`,
  code,
  css,
  tailwind,
  tsCode,
  tsTailwind
};

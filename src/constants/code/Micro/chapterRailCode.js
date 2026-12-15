import code from '@content/Micro/ChapterRail/ChapterRail.jsx?raw';
import css from '@content/Micro/ChapterRail/ChapterRail.css?raw';
import tailwind from '@tailwind/Micro/ChapterRail/ChapterRail.jsx?raw';
import tsCode from '@ts-default/Micro/ChapterRail/ChapterRail.tsx?raw';
import tsTailwind from '@ts-tailwind/Micro/ChapterRail/ChapterRail.tsx?raw';
export const chapterRail = {
  dependencies: `motion`,
  usage: `import ChapterRail from './ChapterRail';

<ChapterRail
  duration={240}
  defaultValue={53}
  chapters={[
    { start: 0, title: 'First light', thumbnail: '/images/dawn.jpg' },
    { start: 30, title: 'In bloom', thumbnail: '/images/field.jpg' },
    { start: 82, title: 'The pier', thumbnail: '/images/pier.jpg' },
    { start: 128, title: 'Blue hour', thumbnail: '/images/dusk.jpg' }
  ]}
  onCommit={seconds => console.log('Seek to', seconds)}
/>`,
  code,
  css,
  tailwind,
  tsCode,
  tsTailwind
};

import code from '@content/Components/LiquidDrag/LiquidDrag.jsx?raw';
import css from '@content/Components/LiquidDrag/LiquidDrag.css?raw';
import tailwind from '@tailwind/Components/LiquidDrag/LiquidDrag.jsx?raw';
import tsCode from '@ts-default/Components/LiquidDrag/LiquidDrag.tsx?raw';
import tsTailwind from '@ts-tailwind/Components/LiquidDrag/LiquidDrag.tsx?raw';

export const liquidDragItems = [
  {
    title: 'iMac G3™',
    image: '/assets/demo/liquid-drag/imac-g3.webp',
    background: '#b7dfe7',
    color: '#0d2630',
    imageScale: 1.22
  },
  {
    title: 'iBook G3™',
    image: '/assets/demo/liquid-drag/ibook.webp',
    background: '#f4d0b1',
    color: '#301c15',
    imageScale: 1.16
  },
  {
    title: 'iPod™',
    image: '/assets/demo/liquid-drag/ipod.webp',
    background: '#c7cfee',
    color: '#171a2a',
    imageScale: 1.16
  },
  {
    title: 'Macintosh™',
    image: '/assets/demo/liquid-drag/macintosh.webp',
    background: '#e8decc',
    color: '#2a231c',
    imageScale: 1.2
  }
];

const items = liquidDragItems.map(
  ({ title, image, background, color, imageScale }) =>
    `  { title: '${title}', image: 'https://reactbits.dev${image}', background: '${background}', color: '${color}', imageScale: ${imageScale} }`
);

export const liquidDrag = {
  usage: `import LiquidDrag from './LiquidDrag';

const items = [
${items.join(',\n')}
];

<div style={{ height: '500px' }}>
  <LiquidDrag
    items={items}
    initialIndex={0}
    duration={0.85}
    dragSensitivity={1}
    distortion={1}
    dispersion={1}
    shine={1}
    titleSize={1}
    imageSize={1}
    rotateImages={false}
    fontFamily="Helvetica Neue, Arial, sans-serif"
    fontWeight={500}
    maxDpr={2}
    draggable
    keyboard
    showArrows
    loop
  />
</div>`,
  code,
  css,
  tailwind,
  tsCode,
  tsTailwind
};

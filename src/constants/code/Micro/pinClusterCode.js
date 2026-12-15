import code from '@content/Micro/PinCluster/PinCluster.jsx?raw';
import css from '@content/Micro/PinCluster/PinCluster.css?raw';
import tailwind from '@tailwind/Micro/PinCluster/PinCluster.jsx?raw';
import tsCode from '@ts-default/Micro/PinCluster/PinCluster.tsx?raw';
import tsTailwind from '@ts-tailwind/Micro/PinCluster/PinCluster.tsx?raw';
export const pinCluster = {
  dependencies: `motion @hugeicons/react @hugeicons/core-free-icons`,
  usage: `import PinCluster from './PinCluster';

<PinCluster
  pins={[
    { id: 'coffee', title: 'Sunroom Coffee', detail: 'Café', color: '#ff9c6a' },
    { id: 'park', title: 'Rose Garden', detail: 'Park', color: '#77d5a5' },
    { id: 'gallery', title: 'Northlight', detail: 'Gallery', color: '#96c5ff' }
  ]}
  onChange={placeId => console.log(placeId)}
/>`,
  code,
  css,
  tailwind,
  tsCode,
  tsTailwind
};

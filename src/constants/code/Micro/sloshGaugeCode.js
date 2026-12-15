import code from '@content/Micro/SloshGauge/SloshGauge.jsx?raw';
import css from '@content/Micro/SloshGauge/SloshGauge.css?raw';
import tailwind from '@tailwind/Micro/SloshGauge/SloshGauge.jsx?raw';
import tsCode from '@ts-default/Micro/SloshGauge/SloshGauge.tsx?raw';
import tsTailwind from '@ts-tailwind/Micro/SloshGauge/SloshGauge.tsx?raw';

export const sloshGauge = {
  dependencies: ``,
  usage: `import { useState } from 'react';
import SloshGauge from './SloshGauge';

export default function VolumeControl() {
  const [level, setLevel] = useState(60);

  return (
    <SloshGauge
      value={level}
      onChange={setLevel}
      interactive
      showValue
      liquidColor="#566d89"
      glassColor="#1d1d20"
      width={112}
      height={220}
      radius={24}
      ticks={5}
      viscosity={0.35}
      tilt={0.3}
      splash={0.2}
      unit="%"
      ariaLabel="Volume"
    />
  );
}`,
  code,
  css,
  tailwind,
  tsCode,
  tsTailwind
};

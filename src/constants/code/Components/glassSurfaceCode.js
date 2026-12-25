import code from '@content/Components/GlassSurface/GlassSurface.jsx?raw';
import css from '@content/Components/GlassSurface/GlassSurface.css?raw';
import tailwind from '@tailwind/Components/GlassSurface/GlassSurface.jsx?raw';
import tsCode from '@ts-default/Components/GlassSurface/GlassSurface.tsx?raw';
import tsTailwind from '@ts-tailwind/Components/GlassSurface/GlassSurface.tsx?raw';

export const glassSurface = {
  usage: `import { useState } from 'react';
import GlassSurface, { GlassGroup, GlassLens } from './GlassSurface';

<GlassSurface
  width={320}
  height={72}
  borderRadius={36}
  tint="auto"
  tintOpacity={0.7}
  frost={10}
  refraction={1}
  depth={20}
  zoom={1}
  dispersion={0}
  shine={1}
  lightAngle={0}
  shadow={0.5}
  saturation={1}
  brightness={1}
  elasticity={1}
  followPointer={false}
>
  <span>Your content</span>
</GlassSurface>

<GlassSurface shape="/logo.svg" width={280} height={280} />

<GlassGroup
  merge={16}
  style={{ display: 'flex', gap: 12 }}
>
  <GlassSurface width={240} height={64}>Tabs</GlassSurface>
  <GlassSurface width={64} height={64}>Search</GlassSurface>
</GlassGroup>

const [tab, setTab] = useState(0);

<GlassSurface width={300} height={62} borderRadius={31}>
  <nav style={{ display: 'flex', width: '100%', height: 54, padding: '0 4px' }}>
    {['Home', 'Listen', 'Profile'].map((name, i) => (
      <button
        key={name}
        style={{ flex: 1, background: 'none', border: 0, color: 'inherit', font: 'inherit' }}
        onClick={() => setTab(i)}
      >
        {name}
      </button>
    ))}
  </nav>
  <GlassLens value={tab} onChange={setTab} />
</GlassSurface>`,
  code,
  css,
  tailwind,
  tsCode,
  tsTailwind
};

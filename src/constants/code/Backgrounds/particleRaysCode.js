import code from '@content/Backgrounds/ParticleRays/ParticleRays.jsx?raw';
import css from '@content/Backgrounds/ParticleRays/ParticleRays.css?raw';
import tailwind from '@tailwind/Backgrounds/ParticleRays/ParticleRays.jsx?raw';
import tsCode from '@ts-default/Backgrounds/ParticleRays/ParticleRays.tsx?raw';
import tsTailwind from '@ts-tailwind/Backgrounds/ParticleRays/ParticleRays.tsx?raw';

export const particleRays = {
  usage: `import ParticleRays from './ParticleRays';

<div style={{ width: '100%', height: '600px', position: 'relative' }}>
  <ParticleRays
    color="#ff4d3d"
    particleColor="#ff9270"
    angle={0}
    spread={1}
    particleCount={16500}
    sparkle={1}
    rippleStrength={1}
    intro={true}
  />
</div>`,
  code,
  css,
  tailwind,
  tsCode,
  tsTailwind
};

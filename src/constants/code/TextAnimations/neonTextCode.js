import code from '@content/TextAnimations/NeonText/NeonText.jsx?raw';
import css from '@content/TextAnimations/NeonText/NeonText.css?raw';
import tailwind from '@tailwind/TextAnimations/NeonText/NeonText.jsx?raw';
import tsCode from '@ts-default/TextAnimations/NeonText/NeonText.tsx?raw';
import tsTailwind from '@ts-tailwind/TextAnimations/NeonText/NeonText.tsx?raw';

export const neonText = {
  dependencies: ``,
  usage: `import NeonText from './NeonText';

<div style={{ width: '100%', height: '500px', position: 'relative' }}>
  <NeonText
    text="2027"
    fontFamily="Sacramento"
    fontUrl="https://fonts.googleapis.com/css2?family=Sacramento&display=swap"
    colors={['#b14dff']}
    thickness={0.055}
    letterSpacing={-0.09}
    glow={1}
    grain={0.3}
    flicker={0.25}
    glass={false}
    interactive
    intro
  />
</div>`,
  code,
  css,
  tailwind,
  tsCode,
  tsTailwind
};

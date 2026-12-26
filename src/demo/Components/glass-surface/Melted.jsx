import { useState } from 'react';
import { useMotionValueEvent } from 'motion/react';
import GlassSurface, { GlassGroup } from '../../../content/Components/GlassSurface/GlassSurface';

export const Rounded = ({ radius, children, ...props }) => {
  const [corner, setCorner] = useState(radius.get());
  useMotionValueEvent(radius, 'change', value => setCorner(Math.round(value * 2) / 2));

  return (
    <GlassSurface {...props} borderRadius={corner}>
      {children}
    </GlassSurface>
  );
};

export const Melted = ({ blend, children, ref, ...props }) => {
  const [merge, setMerge] = useState(blend.get());
  useMotionValueEvent(blend, 'change', value => setMerge(Math.round(value * 10) / 10));

  return (
    <GlassGroup ref={ref} {...props} merge={merge}>
      {children}
    </GlassGroup>
  );
};

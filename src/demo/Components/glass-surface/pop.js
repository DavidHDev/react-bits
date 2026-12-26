import { useEffect, useRef, useState } from 'react';
import { useMotionValueEvent, useReducedMotion } from 'motion/react';
import { loosen } from './melt';
import { useSteadySpring } from './scene';

export const usePop = ({ open, grow, shrink, elasticity }) => {
  const soft = useReducedMotion() ? 0 : elasticity;
  const shown = useSteadySpring(0, loosen(grow, 1));
  const [mounted, setMounted] = useState(false);
  const wanted = useRef(open);
  wanted.current = open;

  useEffect(() => {
    if (open) setMounted(true);
    shown.set(open ? 1 : 0, loosen(open ? grow : shrink, soft));
  }, [open, shown, grow, shrink, soft]);

  useMotionValueEvent(shown, 'change', value => {
    if (!wanted.current && value <= 0) setMounted(false);
  });

  return { shown, mounted };
};

export const useDismiss = (ref, open, onClose, area = '.demo-container') => {
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    const ends = new AbortController();
    window.addEventListener(
      'pointerdown',
      ({ target }) => {
        const { current: node } = ref;
        if (node && !node.contains(target) && node.closest(area)?.contains(target)) close.current();
      },
      { capture: true, signal: ends.signal }
    );
    window.addEventListener('keydown', ({ key }) => key === 'Escape' && close.current(true), { signal: ends.signal });
    return () => ends.abort();
  }, [ref, open, area]);
};

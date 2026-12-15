import { createElement } from 'react';
import { MotionConfig as Config } from 'motion/react';
import useReducedMotion from '../hooks/useReducedMotion';

export * from 'motion/react';
export { useReducedMotion };

// Motion's own "user" mode reads the OS setting, bypassing the site preference.
export function MotionConfig({ reducedMotion, ...props }) {
  const reduced = useReducedMotion();
  return createElement(Config, {
    ...props,
    reducedMotion: reducedMotion === 'user' ? (reduced ? 'always' : 'never') : reducedMotion
  });
}

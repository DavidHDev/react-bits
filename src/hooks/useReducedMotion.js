import { useSyncExternalStore } from 'react';

const preference = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)');

function subscribe(onChange) {
  preference.addEventListener('change', onChange);
  return () => preference.removeEventListener('change', onChange);
}

const getSnapshot = () => preference.matches;

export default function useReducedMotion() {
  return useSyncExternalStore(subscribe, getSnapshot, () => true);
}

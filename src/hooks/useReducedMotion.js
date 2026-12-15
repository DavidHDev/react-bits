import { useSyncExternalStore } from 'react';
import { prefersReducedMotion, subscribeMotion } from '../utils/motionPreference';

export default function useReducedMotion() {
  return useSyncExternalStore(subscribeMotion, prefersReducedMotion, () => true);
}

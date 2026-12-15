import { useSyncExternalStore } from 'react';
import { getMotionPreference, setMotionPreference, subscribeMotion } from '../utils/motionPreference';

export function useMotionPreference() {
  const motionPreference = useSyncExternalStore(subscribeMotion, getMotionPreference, () => 'system');
  return { motionPreference, setMotionPreference };
}

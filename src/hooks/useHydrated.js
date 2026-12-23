import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};
const client = () => true;
const server = () => false;

// Only the initial hydration pass must match the prerendered HTML.
export default function useHydrated() {
  return useSyncExternalStore(subscribe, client, server);
}

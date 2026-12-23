const STORAGE_KEY = 'react-bits-motion';
const device = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)');
let deviceReduced = Boolean(device && device.matches);
const listeners = new Set();

const normalize = value => (value === 'reduced' || value === 'full' ? value : 'system');

function readPreference() {
  try {
    return normalize(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return 'system';
  }
}

let preference = typeof window !== 'undefined' ? readPreference() : 'system';

export const getMotionPreference = () => preference;
export const prefersReducedMotion = () => (preference === 'system' ? deviceReduced : preference === 'reduced');

export const scrollBehavior = () => (prefersReducedMotion() ? 'instant' : 'smooth');

export function subscribeMotion(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function sync() {
  document.documentElement.dataset.rbMotion = prefersReducedMotion() ? 'reduced' : 'full';
  listeners.forEach(listener => listener());
}

function apply(value) {
  if (preference === value) return;
  preference = value;
  sync();
}

export function setMotionPreference(value) {
  const next = normalize(value);
  try {
    if (next === 'system') window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // The preference still works for this page when storage is blocked.
  }
  apply(next);
}

if (typeof window !== 'undefined') {
  // Hidden export frames render the animation independently of the editor's playback preference.
  const frame = ['/studio-frame.html', '/shape-frame.html'].includes(window.location.pathname);
  if (frame && new URLSearchParams(window.location.search).get('clock') === 'manual') {
    preference = 'full';
  } else {
    device?.addEventListener?.('change', () => {
      deviceReduced = Boolean(device.matches);
      if (preference === 'system') sync();
    });
    window.addEventListener('storage', event => {
      if (event.key === STORAGE_KEY || event.key === null) apply(readPreference());
    });
  }
  sync();
}

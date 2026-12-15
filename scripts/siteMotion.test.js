import assert from 'node:assert/strict';
import test from 'node:test';
import parse from 'postcss-safe-parser';
import { previewMotion, siteMotionStyles } from './siteMotion.js';

const key = 'react-bits-motion';

async function setup(t, { saved, blocked = false, path = '/' } = {}) {
  const device = Object.assign(new EventTarget(), { matches: true });
  const storage = new Map([[key, saved]]);
  const dataset = {};
  globalThis.document = { documentElement: { dataset } };
  globalThis.window = Object.assign(new EventTarget(), {
    location: new URL(path, 'https://reactbits.dev'),
    matchMedia: () => device,
    localStorage: blocked
      ? undefined
      : {
          getItem: name => storage.get(name),
          setItem: (name, value) => storage.set(name, value),
          removeItem: name => storage.delete(name)
        }
  });
  t.after(() => {
    delete globalThis.window;
    delete globalThis.document;
  });
  const motion = await import('../src/utils/motionPreference.js?' + encodeURIComponent(t.name));
  return { motion, device, storage, dataset };
}

test('System follows the device, explicit modes override it, and returning to System clears the override', async t => {
  const { motion, device, storage, dataset } = await setup(t, { saved: 'unknown' });
  assert.equal(motion.getMotionPreference(), 'system');
  assert.equal(dataset.rbMotion, 'reduced');
  const changes = [];
  const unsubscribe = motion.subscribeMotion(() => changes.push(motion.prefersReducedMotion()));
  motion.setMotionPreference('full');
  assert.equal(dataset.rbMotion, 'full');
  assert.equal(storage.get(key), 'full');
  assert.equal(device.matches, true);
  device.matches = false;
  device.dispatchEvent(new Event('change'));
  motion.setMotionPreference('reduced');
  assert.equal(motion.scrollBehavior(), 'instant');
  motion.setMotionPreference('system');
  assert.equal(storage.has(key), false);
  assert.equal(dataset.rbMotion, 'full');
  device.matches = true;
  device.dispatchEvent(new Event('change'));
  unsubscribe();
  motion.setMotionPreference('full');
  assert.deepEqual(changes, [false, true, false, true]);
});

test('saved settings and changes in other tabs update the page', async t => {
  const { motion, storage, dataset } = await setup(t, { saved: 'full' });
  assert.equal(dataset.rbMotion, 'full');
  storage.set(key, 'reduced');
  window.dispatchEvent(Object.assign(new Event('storage'), { key }));
  assert.equal(motion.getMotionPreference(), 'reduced');
  assert.equal(dataset.rbMotion, 'reduced');
  storage.clear();
  window.dispatchEvent(Object.assign(new Event('storage'), { key: null }));
  assert.equal(motion.getMotionPreference(), 'system');
});

test('a blocked storage API still allows an in-memory override', async t => {
  const { motion, dataset } = await setup(t, { blocked: true });
  motion.setMotionPreference('full');
  assert.equal(dataset.rbMotion, 'full');
});

test('manually clocked exports stay animated', async t => {
  const { dataset } = await setup(t, { saved: 'reduced', path: '/studio-frame.html?clock=manual' });
  assert.equal(dataset.rbMotion, 'full');
});

test('only live demo modules adapt motion queries and Motion imports', () => {
  const path = '/src/content/Test.jsx';
  const code = `import { useReducedMotion } from 'motion/react';
    window.matchMedia('(prefers-reduced-motion: reduce)');
    mm.add("(prefers-reduced-motion: no-preference)", animate);`;
  const result = previewMotion.transform(code, path);
  assert.match(result, /@\/utils\/previewMotion/);
  assert.ok(result.includes("__rbReduced() ? 'all' : 'not all'"));
  assert.ok(result.includes("__rbReduced() ? 'not all' : 'all'"));
  assert.equal(previewMotion.transform(code, path + '?raw'), undefined);
  assert.equal(previewMotion.transform(code, '/src/demo/Test.jsx'), undefined);
});

test('motion CSS scopes all selectors and preserves unrelated media queries', () => {
  const css = parse(`
    @media (prefers-reduced-motion: reduce) { .a, .b { animation: none } }
    @media (max-width: 700px) { @media (prefers-reduced-motion: no-preference) { .c { animation: fade 1s } } }
  `);
  siteMotionStyles.Once(css);
  assert.deepEqual(css.first.selectors, [
    ':where([data-rb-motion="reduced"]) .a',
    ':where([data-rb-motion="reduced"]) .b'
  ]);
  assert.equal(css.last.params, '(max-width: 700px)');
  assert.equal(css.last.first.selector, ':where([data-rb-motion="full"]) .c');
});

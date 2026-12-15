import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { DEMO_PAGE_FILL } from '../src/constants/demoColors.js';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const script = html.match(/<script\b[^>]*\bid=["']rb-boot-script["'][^>]*>([\s\S]*?)<\/script>/);
const style = html.match(/<style\b[^>]*\bid=["']rb-boot-style["'][^>]*>([\s\S]*?)<\/style>/);

function runBoot({ savedTheme = null, storageThrows = false, storageAccessThrows = false, pathname = '/' } = {}) {
  assert.ok(script, 'index.html must include the inline boot script');
  const attributes = new Map();
  const timers = new Map();
  const events = new Map();
  const storageReads = [];
  const clearedTimers = [];
  let nextTimer = 0;
  const window = {
    location: { pathname },
    addEventListener(type, handler) {
      if (!events.has(type)) events.set(type, new Set());
      events.get(type).add(handler);
    },
    removeEventListener(type, handler) {
      events.get(type)?.delete(handler);
    }
  };
  const sandbox = {
    window,
    document: {
      documentElement: {
        setAttribute: (name, value) => attributes.set(name, String(value)),
        removeAttribute: name => attributes.delete(name)
      }
    },
    setTimeout(callback, delay) {
      const id = ++nextTimer;
      timers.set(id, { callback, delay });
      return id;
    },
    clearTimeout(id) {
      clearedTimers.push(id);
      timers.delete(id);
    }
  };
  Object.defineProperty(sandbox, 'localStorage', {
    get() {
      if (storageAccessThrows) throw new Error('Storage access is blocked');
      return {
        getItem(key) {
          storageReads.push(key);
          if (storageThrows) throw new Error('Storage read failed');
          return savedTheme;
        }
      };
    }
  });
  vm.runInNewContext(script[1], sandbox, { filename: 'index.html#rb-boot-script', timeout: 1000 });
  return {
    attributes,
    timers,
    events,
    storageReads,
    clearedTimers,
    window,
    dispatchPageShow(persisted) {
      for (const handler of [...(events.get('pageshow') ?? [])]) handler({ persisted });
    },
    fireTimer(id) {
      const timer = timers.get(id);
      assert.ok(timer, `Timer ${id} must be pending`);
      timers.delete(id);
      timer.callback();
    }
  };
}

function assertFinished(boot) {
  assert.equal(boot.attributes.has('data-rb-boot'), false);
  assert.equal(boot.attributes.has('data-rb-home'), false);
  assert.equal(boot.timers.size, 0);
  assert.equal(boot.events.get('pageshow')?.size ?? 0, 0);
  assert.equal(Object.hasOwn(boot.window, '__RB_FINISH_BOOT__'), false);
}

function cssRule(selector) {
  assert.ok(style, 'index.html must include inline boot styles');
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return style[1].match(new RegExp(`(?:^|})\\s*${escaped}\\s*{([^}]*)}`))?.[1] ?? '';
}

for (const [savedTheme, expectedTheme] of [
  ['light', 'light'],
  ['dark', 'dark'],
  [null, 'dark'],
  ['system', 'dark'],
  ['LIGHT', 'dark'],
  [' light ', 'dark']
]) {
  test(`boot applies ${expectedTheme} for stored theme ${JSON.stringify(savedTheme)}`, () => {
    const boot = runBoot({ savedTheme });
    assert.deepEqual(boot.storageReads, ['react-bits-theme']);
    assert.equal(boot.attributes.get('data-theme'), expectedTheme);
    assert.equal(boot.attributes.has('data-rb-boot'), true);
    assert.equal(typeof boot.window.__RB_FINISH_BOOT__, 'function');
  });
}

test('the initial page, live demo surface and recorded backdrop share the same dark color', () => {
  const variables = readFileSync(new URL('../src/css/variables.css', import.meta.url), 'utf8');
  assert.equal(variables.match(/--bg-body:\s*(#[\da-f]+)/i)?.[1], DEMO_PAGE_FILL.dark);
  assert.equal(style[1].match(/--rb-boot-bg:\s*(#[\da-f]+)/i)?.[1], DEMO_PAGE_FILL.dark);
  assert.equal(html.match(/<meta name="theme-color" content="([^"]+)"/)?.[1], DEMO_PAGE_FILL.dark);
});

test('blocked storage access and failed reads both fall back to dark without interrupting boot', () => {
  for (const options of [{ storageThrows: true }, { storageAccessThrows: true }]) {
    const boot = runBoot(options);
    assert.equal(boot.attributes.get('data-theme'), 'dark');
    assert.equal(boot.attributes.has('data-rb-boot'), true);
    boot.window.__RB_FINISH_BOOT__();
    assertFinished(boot);
  }
});

test('completion clears boot resources idempotently and preserves the theme', () => {
  const boot = runBoot({ savedTheme: 'light' });
  const finish = boot.window.__RB_FINISH_BOOT__;
  const [deadline] = boot.timers.keys();
  assert.equal(boot.events.get('pageshow')?.size, 1);
  finish();
  assertFinished(boot);
  assert.ok(boot.clearedTimers.includes(deadline));
  assert.equal(boot.attributes.get('data-theme'), 'light');
  assert.doesNotThrow(() => finish());
  assertFinished(boot);
});

test('the prerendered hero is only shown on the homepage while the app starts', () => {
  assert.equal(runBoot().attributes.has('data-rb-home'), true);
  assert.equal(runBoot({ pathname: '/get-started/introduction' }).attributes.has('data-rb-home'), false);
  assert.match(style[1], /html\[data-rb-boot\]:not\(\[data-rb-home\]\) #root > \.rb-intro\s*\{\s*display:\s*none/);
  assert.doesNotMatch(cssRule('html[data-rb-boot] #root'), /visibility:\s*hidden|display:\s*none/);
});

test('the independent ten-second watchdog reveals the app when its JavaScript never finishes loading', () => {
  const boot = runBoot();
  assert.equal(boot.timers.size, 1);
  const [[deadline, timer]] = boot.timers;
  assert.equal(timer.delay, 10000);
  boot.fireTimer(deadline);
  assertFinished(boot);
});

test('only a persisted pageshow completes boot, so bfcache restores cannot leave the app hidden', () => {
  const boot = runBoot();
  boot.dispatchPageShow(false);
  assert.equal(boot.attributes.has('data-rb-boot'), true);
  assert.equal(boot.timers.size, 1);
  boot.dispatchPageShow(true);
  assertFinished(boot);
  boot.dispatchPageShow(true);
  assertFinished(boot);
});

test('the theme loads before app markup without a logo overlay', () => {
  assert.ok(script);
  assert.ok(style);
  const appStart = html.indexOf('<!--rb-app-start-->');
  const appEnd = html.indexOf('<!--rb-app-end-->');
  assert.ok(appStart >= 0 && appEnd > appStart, 'prerender replacement markers must exist in order');
  assert.ok(script.index < html.indexOf('</head>'));
  assert.ok(style.index < html.indexOf('</head>'));
  const prerendered = html.replace(
    /<!--rb-app-start-->[\s\S]*?<!--rb-app-end-->/,
    '<!--rb-app-start--><div id="root"><h1>Prerendered route</h1></div><!--rb-app-end-->'
  );
  assert.doesNotMatch(html, /rb-boot-loader|ln-loader-pulse|Loading React Bits/);
  assert.ok(prerendered.includes(script[0]));
  assert.ok(prerendered.includes(style[0]));
});

test('prerendered content is visible without JavaScript', () => {
  const htmlTag = html.match(/<html\b[^>]*>/)?.[0];
  assert.ok(htmlTag);
  assert.doesNotMatch(htmlTag, /data-rb-boot/);
  assert.doesNotMatch(cssRule('#root'), /\b(?:visibility:\s*hidden|display:\s*none)\s*;/);
  assert.doesNotMatch(html.match(/<div\b[^>]*\bid=["']root["'][^>]*>/)?.[0] ?? '', /\bhidden\b/);
});

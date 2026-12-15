import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { ActiveUsers } from './activeUsers.js';
import worker from './index.js';

const origin = 'https://reactbits.dev';
const minute = 60_000;
const hour = 60 * minute;
const day = 24 * hour;
const cookie = '_ga=GA1.1.12345678.1797184800';

function fixture(t) {
  let now = Date.UTC(2026, 11, 13, 12, 35);
  t.mock.method(Date, 'now', () => now);
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const kv = new Map();
  let alarm = null;
  const storage = {
    kv: { get: key => kv.get(key), put: (key, value) => kv.set(key, value) },
    sql: {
      exec(query, ...bindings) {
        const params = bindings.map(value => (value instanceof ArrayBuffer ? new Uint8Array(value) : value));
        const statement = db.prepare(query);
        if (!statement.columns().length) statement.run(...params);
        return { one: () => statement.get(...params) };
      }
    },
    getAlarm: async () => alarm,
    setAlarm: async time => {
      alarm = time;
    }
  };
  let instance = new ActiveUsers({ storage });
  const env = {
    ACTIVE_USERS: {
      getByName: name => {
        assert.equal(name, 'reactbits.dev');
        return { fetch: (url, init) => instance.fetch(new Request(url, init)) };
      }
    }
  };
  const call = (method = 'GET', headers = {}) =>
    worker.fetch(new Request(origin + '/api/active-users', { method, headers }), env);
  return {
    call,
    env,
    db,
    visit: (id = cookie) => call('POST', { origin, cookie: id }),
    count: async () => {
      const result = await call();
      assert.equal(result.status, 200);
      const data = await result.json();
      assert.deepEqual(Object.keys(data), ['activeUsers', 'updatedAt']);
      return data.activeUsers;
    },
    restart: () => {
      instance = new ActiveUsers({ storage });
    },
    advance: ms => {
      now += ms;
    },
    runAlarm: async () => {
      assert.ok(alarm !== null && alarm <= now);
      alarm = null;
      await instance.alarm();
      return alarm;
    }
  };
}

test('the first 24 hours are hidden, including after a cold start', async t => {
  const { call, visit, advance, restart, count } = fixture(t);
  assert.equal((await call()).status, 204);
  await visit();
  advance(hour);
  assert.equal((await call()).status, 204);
  advance(day - hour - 1);
  restart();
  assert.equal((await call()).status, 204);
  await visit();
  advance(1);
  assert.equal(await count(), 1);
});

test('one distinct browser across tabs, midnight and object restarts', async t => {
  const { advance, count, visit, restart } = fixture(t);
  await visit();
  advance(5 * minute);
  await visit('_ga=GA1.1.222.1797184999');
  advance(13 * hour - 5 * minute);
  restart();
  await Promise.all([visit(), visit('prefs=dark; ' + cookie + '; theme=dark')]);
  advance(11 * hour);
  assert.equal(await count(), 2);
  advance(5 * minute);
  assert.equal(await count(), 1);
  advance(13 * hour - 5 * minute);
  assert.equal(await count(), 0);
});

test('GET polling and HEAD never extend a visit, even when cleanup is delayed', async t => {
  const { advance, count, visit, call } = fixture(t);
  await visit();
  advance(day - 1);
  await call();
  advance(1);
  assert.equal(await count(), 0);
  await visit();
  advance(minute);
  const head = await call('HEAD');
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
  assert.equal(await count(), 1);
  advance(day - minute);
  assert.equal(await count(), 0);
});

test('only a salted digest and last activity are stored, and cleanup stops when idle', async t => {
  const { advance, visit, db, runAlarm } = fixture(t);
  await visit();
  const row = db.prepare('SELECT * FROM activity').get();
  assert.deepEqual(Object.keys(row), ['id', 'seen']);
  assert.equal(row.id.byteLength, 32);
  advance(15 * minute);
  await visit('_ga=GA1.1.333.1797184999');
  advance(day - 15 * minute);
  assert.ok(await runAlarm());
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM activity').get().n, 1);
  advance(16 * minute);
  assert.equal(await runAlarm(), null);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM activity').get().n, 0);
});

test('reads share a snapshot for at most a minute', async t => {
  const { advance, visit, count } = fixture(t);
  await visit();
  advance(day);
  assert.equal(await count(), 0);
  await visit();
  advance(minute - 1);
  assert.equal(await count(), 0);
  advance(1);
  assert.equal(await count(), 1);
});

test('cross-origin activity, missing or malformed IDs, and privacy opt-outs do not count', async t => {
  const { call, advance, db } = fixture(t);
  for (const other of ['', 'https://fake.example', 'https://reactbits.dev.example']) {
    assert.equal((await call('POST', { origin: other, cookie })).status, 403);
  }
  for (const headers of [
    {},
    { cookie: 'no' + cookie },
    { cookie: cookie + 'extra' },
    { cookie, dnt: '1' },
    { cookie, 'sec-gpc': '1' }
  ]) {
    assert.equal((await call('POST', { origin, ...headers })).status, 204);
  }
  advance(day);
  assert.equal((await call()).status, 204);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM activity').get().n, 0);
});

test('rejects unsupported methods and does not cache storage errors', async t => {
  const { call, env } = fixture(t);
  const unsupported = await call('PUT');
  assert.equal(unsupported.status, 405);
  assert.equal(unsupported.headers.get('allow'), 'GET, HEAD, POST');
  delete env.ACTIVE_USERS;
  const failed = await call();
  assert.equal(failed.status, 503);
  assert.equal(failed.headers.get('cache-control'), 'no-store');
  assert.equal(await failed.text(), '');
});

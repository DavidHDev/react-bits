const MINUTE = 60_000;
const ACTIVITY_WINDOW = 24 * 60 * MINUTE;
const STARTED_KEY = `started:${ACTIVITY_WINDOW}`;
const NO_STORE = { 'cache-control': 'no-store' };
const empty = status => new Response(null, { status, headers: NO_STORE });

// Keep only the latest activity per browser so repeat visits count once in 24 hours.
export class ActiveUsers {
  constructor(ctx) {
    this.storage = ctx.storage;
    const { sql, kv } = this.storage;
    sql.exec('CREATE TABLE IF NOT EXISTS activity (id BLOB PRIMARY KEY, seen INTEGER NOT NULL) WITHOUT ROWID');
    sql.exec('CREATE INDEX IF NOT EXISTS by_seen ON activity(seen)');
    this.salt = kv.get('salt');
    if (!this.salt) {
      this.salt = crypto.randomUUID();
      kv.put('salt', this.salt);
    }
  }

  prune(now) {
    this.storage.sql.exec('DELETE FROM activity WHERE seen <= ?', now - ACTIVITY_WINDOW);
  }

  async alarm() {
    const { sql } = this.storage;
    this.prune(Date.now());
    const { oldest } = sql.exec('SELECT MIN(seen) AS oldest FROM activity').one();
    if (oldest !== null) await this.storage.setAlarm(oldest + ACTIVITY_WINDOW + MINUTE);
  }

  async record(id) {
    const { sql, kv } = this.storage;
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(this.salt + id));
    const now = Date.now();
    if (kv.get(STARTED_KEY) === undefined) kv.put(STARTED_KEY, now);
    sql.exec(
      'INSERT INTO activity (id, seen) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET seen = excluded.seen',
      digest,
      now
    );
    if ((await this.storage.getAlarm()) === null) await this.storage.setAlarm(now + ACTIVITY_WINDOW);
    return empty(204);
  }

  async fetch(request) {
    if (request.method === 'POST') return this.record(await request.text());

    const now = Date.now();
    const started = this.storage.kv.get(STARTED_KEY);
    // Wait for a complete window, including when expanding a shorter retention period.
    if (started === undefined || now - started < ACTIVITY_WINDOW) return empty(204);
    if (!this.report || now - this.report.updatedAt >= MINUTE) {
      this.prune(now);
      const { total } = this.storage.sql.exec('SELECT COUNT(*) AS total FROM activity').one();
      this.report = { activeUsers: total, updatedAt: now };
    }
    const ttl = Math.floor((this.report.updatedAt + MINUTE - now) / 1000);
    return Response.json(this.report, { headers: { 'cache-control': `public, max-age=${ttl}` } });
  }
}

export async function serveActiveUsers(request, env) {
  const { method, headers } = request;
  if (!['GET', 'HEAD', 'POST'].includes(method)) {
    return new Response(null, { status: 405, headers: { allow: 'GET, HEAD, POST' } });
  }
  try {
    const counter = env.ACTIVE_USERS.getByName('reactbits.dev');
    const endpoint = 'https://reactbits.dev/api/active-users';
    if (method === 'POST') {
      if (headers.get('origin') !== new URL(request.url).origin) return empty(403);
      if (headers.get('dnt') === '1' || headers.get('sec-gpc') === '1') return empty(204);

      // Use only the existing Analytics cookie, never a new cookie, IP address or fingerprint.
      const id = headers.get('cookie')?.match(/(?:^|;\s*)_ga=GA\d+\.\d+\.(\d{1,20}\.\d{1,20})(?:;|$)/)?.[1];
      if (!id) return empty(204);
      return await counter.fetch(endpoint, { method, body: id });
    }
    const result = await counter.fetch(endpoint);
    return method === 'HEAD' ? new Response(null, result) : result;
  } catch {
    return empty(503);
  }
}

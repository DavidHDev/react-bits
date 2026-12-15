import { useEffect, useState } from 'react';

const REFRESH_MS = 60_000;
const MAX_AGE_MS = 120_000;

export default function useActiveUsers() {
  const [count, setCount] = useState(null);

  useEffect(() => {
    let pending;
    let poll;
    let expiry;
    let expiresAt = 0;

    const refresh = async () => {
      if (document.hidden || pending) return;
      const controller = new AbortController();
      pending = controller;
      const timeout = setTimeout(() => controller.abort(), 8000);
      let data;
      try {
        const response = await fetch('/api/active-users', { signal: controller.signal, credentials: 'omit' });
        if (response.ok && response.headers.get('content-type')?.includes('application/json')) {
          data = await response.json();
        }
      } catch {
        // Keep the count hidden until a fresh report is available.
      } finally {
        clearTimeout(timeout);
      }

      if (pending !== controller) return;
      pending = null;
      clearTimeout(expiry);
      const { activeUsers, updatedAt } = data ?? {};
      const age = Date.now() - updatedAt;
      if (
        !Number.isSafeInteger(activeUsers) ||
        activeUsers < 0 ||
        !Number.isSafeInteger(updatedAt) ||
        age < 0 ||
        age >= MAX_AGE_MS
      ) {
        setCount(null);
        return;
      }

      expiresAt = updatedAt + MAX_AGE_MS;
      setCount(activeUsers);
      expiry = setTimeout(() => setCount(null), MAX_AGE_MS - age);
    };

    const stop = () => {
      clearInterval(poll);
      pending?.abort();
      pending = null;
    };
    const syncVisibility = () => {
      stop();
      if (!document.hidden) {
        if (Date.now() >= expiresAt) setCount(null);
        refresh();
        poll = setInterval(refresh, REFRESH_MS);
      }
    };

    syncVisibility();
    document.addEventListener('visibilitychange', syncVisibility);
    return () => {
      document.removeEventListener('visibilitychange', syncVisibility);
      stop();
      clearTimeout(expiry);
    };
  }, []);

  return count;
}

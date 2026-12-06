import { useEffect, useState } from 'react';

const REPO_API = 'https://api.github.com/repos/DavidHDev/react-bits';
const CACHE_KEY = 'github_stars_cache';
const CACHE_DURATION = 24 * 60 * 60 * 1000;
const DEFAULT_STARS = 53700;

const toCount = value => {
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? value : null;
  if (typeof value !== 'string') return null;
  const match = value.trim().match(/^([\d.]+)\s*([km])?$/i);
  if (!match) return null;
  const scale = { k: 1e3, m: 1e6 }[match[2]?.toLowerCase()] || 1;
  return Math.round(Number(match[1]) * scale) || null;
};

const readCache = () => {
  try {
    const { count, timestamp } = JSON.parse(localStorage.getItem(CACHE_KEY)) || {};
    const stars = toCount(count);
    return stars ? { stars, fresh: Date.now() - timestamp < CACHE_DURATION } : null;
  } catch {
    return null;
  }
};

let request = null;

const fetchStars = () => {
  request ??= fetch(REPO_API)
    .then(response => response.json())
    .then(data => {
      const stars = toCount(data.stargazers_count);
      if (!stars) return null;
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify({ count: stars, timestamp: Date.now() }));
      } catch {}
      return stars;
    })
    .catch(() => null);
  return request;
};

export const formatStars = stars => {
  if (stars < 1000) return String(stars);
  return `${(Math.ceil(stars / 100) / 10).toFixed(1).replace(/\.0$/, '')}K`;
};

export const useStars = () => {
  const [stars, setStars] = useState(() => readCache()?.stars ?? DEFAULT_STARS);

  useEffect(() => {
    if (readCache()?.fresh) return undefined;
    let active = true;
    fetchStars().then(count => {
      if (active && count) setStars(count);
    });
    return () => {
      active = false;
    };
  }, []);

  return stars;
};

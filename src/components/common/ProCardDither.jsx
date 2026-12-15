import { useEffect, useRef } from 'react';

const CELL = 2;
const MAX_NOISE_COLUMNS = 144;
const FPS = 30;
const BAYER = (() => {
  const m = [0];
  for (let size = 1; size < 8; size *= 2) {
    const next = new Array(size * 2 * size * 2);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const v = m[y * size + x] * 4;
        next[y * size * 2 + x] = v;
        next[y * size * 2 + x + size] = v + 2;
        next[(y + size) * size * 2 + x] = v + 3;
        next[(y + size) * size * 2 + x + size] = v + 1;
      }
    }
    m.length = 0;
    m.push(...next);
  }
  return m.map(v => (v + 0.5) / 64);
})();
const INK = {
  dark: { base: [124, 72, 255], tip: [214, 190, 255] },
  light: { base: [112, 64, 220], tip: [190, 160, 250] }
};

const latticePhases = new Float64Array(32 * 32);
const latticeValues = new Float64Array(32 * 32);
const hash2 = (x, y) => {
  const index = (x & 31) + (y & 31) * 32;
  const phase = x * 127.1 + y * 311.7;
  if (phase !== latticePhases[index]) {
    const v = Math.sin(phase) * 43758.5453;
    latticePhases[index] = phase;
    latticeValues[index] = v - Math.floor(v);
  }
  return latticeValues[index];
};
const noise2 = (x, y) => {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
};
const fbm = (x, y) =>
  0.55 * noise2(x, y) + 0.3 * noise2(x * 2.03 + 17.1, y * 2.03 - 9.2) + 0.15 * noise2(x * 4.1 - 5.3, y * 4.1 + 3.7);

const readTheme = () => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');

const ProCardDither = ({ className }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let cols = 0;
    let rows = 0;
    let image = null;
    let visible = false;
    let raf = 0;
    let last = 0;
    let time = 0;

    const draw = () => {
      if (!image) return;
      const data = image.data;
      const { base, tip } = INK[readTheme()];
      const t = time * 0.4;
      const aspect = cols / rows;
      const step = Math.ceil(cols / MAX_NOISE_COLUMNS);
      const center = (step - 1) / 2;
      data.fill(0);
      for (let y = 0; y < rows; y += step) {
        const rise = 1 - (y + center) / rows;
        const sy = rise * 1.6 - t * 1.05;
        for (let x = 0; x < cols; x += step) {
          const u = (x + center) / cols;
          const nx = u * aspect;
          const side = Math.abs(u - 0.5) * 2;
          const profile = 0.12 + 0.62 * Math.pow(side, 2.4);
          const qx = fbm(nx * 1.3 + t * 0.15, sy);
          const qy = fbm(nx * 1.3 + 5.2, sy + 1.3);
          const turb = fbm(nx * 2.4 + qx * 3.2 - t * 0.25, rise * 2.6 + qy * 3.2 - t * 1.7);
          const heat = profile + 0.12 - rise + (turb - 0.5) * 1.25 * (0.55 + rise);
          if (heat <= 0) continue;
          const k = Math.min(1, heat / 0.42);
          const body = k * k * (3 - 2 * k);
          const grain = fbm(nx * 7.5 + qx * 2.5, rise * 7 - t * 2.6);
          const value = body * (0.32 + 0.55 * grain);
          const mix = 1 - body;
          for (let py = y; py < Math.min(y + step, rows); py++) {
            for (let px = x; px < Math.min(x + step, cols); px++) {
              if (value <= BAYER[(py & 7) * 8 + (px & 7)]) continue;
              const i = (py * cols + px) * 4;
              data[i] = base[0] + (tip[0] - base[0]) * mix;
              data[i + 1] = base[1] + (tip[1] - base[1]) * mix;
              data[i + 2] = base[2] + (tip[2] - base[2]) * mix;
              data[i + 3] = 255;
            }
          }
        }
      }
      ctx.putImageData(image, 0, 0);
    };

    const tick = now => {
      raf = 0;
      if (!visible || document.hidden || reduced.matches) return;
      if (now - last >= 1000 / FPS) {
        time += Math.min(now - last, 100) / 1000;
        last = now;
        draw();
      }
      raf = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (!visible || document.hidden || !image) return;
      draw();
      if (reduced.matches || raf) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    const sizeObserver = new ResizeObserver(([{ contentRect }]) => {
      const width = Math.ceil(contentRect.width / CELL);
      const height = Math.ceil(contentRect.height / CELL);
      if (!width || !height || (cols === width && rows === height)) return;
      cols = canvas.width = width;
      rows = canvas.height = height;
      image = ctx.createImageData(cols, rows);
      wake();
    });
    sizeObserver.observe(canvas);

    const viewObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    });
    viewObserver.observe(canvas);

    const themeObserver = new MutationObserver(wake);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    document.addEventListener('visibilitychange', wake);
    reduced.addEventListener('change', wake);

    return () => {
      cancelAnimationFrame(raf);
      sizeObserver.disconnect();
      viewObserver.disconnect();
      themeObserver.disconnect();
      document.removeEventListener('visibilitychange', wake);
      reduced.removeEventListener('change', wake);
    };
  }, []);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
};

export default ProCardDither;

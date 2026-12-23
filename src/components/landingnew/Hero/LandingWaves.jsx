import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import useReducedMotion from '../../../hooks/useReducedMotion';
import WorkerWaves from './WorkerWaves';
import './LandingWaves.css';

const GradientWaves = lazy(() => import('../../../content/Backgrounds/GradientWaves/GradientWaves'));

const mix = (a, b, t) => {
  if (typeof b === 'number') return a + (b - a) * t;
  if (typeof b !== 'string' || b === a) return b;
  const from = parseInt(a.slice(1), 16);
  const to = parseInt(b.slice(1), 16);
  const channel = shift => Math.round(((from >> shift) & 255) * (1 - t) + ((to >> shift) & 255) * t);
  return `#${((channel(16) << 16) | (channel(8) << 8) | channel(0)).toString(16).padStart(6, '0')}`;
};

function Waves({ values, dpr, quality, visible, animate, onLoss }) {
  const reduced = useReducedMotion();
  const [offscreen, setOffscreen] = useState(() =>
    Boolean(window.Worker && HTMLCanvasElement.prototype.transferControlToOffscreen)
  );
  const fallback = useCallback(() => setOffscreen(false), []);
  const [frame, setFrame] = useState(values);
  const current = useRef(values);

  useEffect(() => {
    const from = current.current;
    if (from === values) return undefined;
    if (!animate || !visible) {
      current.current = values;
      setFrame(values);
      return undefined;
    }

    const keys = Object.keys(values).filter(key => from[key] !== values[key]);
    const start = performance.now();
    let id = 0;
    const tick = now => {
      const t = Math.min(1, (now - start) / 900);
      const ease = 1 - (1 - t) ** 3;
      const next = t < 1 ? { ...values } : values;
      if (t < 1) {
        for (const key of keys) next[key] = mix(from[key], values[key], ease);
        id = requestAnimationFrame(tick);
      }
      current.current = next;
      setFrame(next);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [values, visible, animate]);

  const props = { values: animate ? frame : values, dpr, quality, visible };
  if (offscreen && !reduced) return <WorkerWaves {...props} onFallback={fallback} onLoss={onLoss} />;
  return <GradientWaves {...props.values} dpr={dpr} quality={quality} intro paused={!visible} />;
}

export default function LandingWaves({ values, step, visible, animate = false }) {
  const ref = useRef(null);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  const losses = useRef(0);
  const onLoss = useCallback(() => {
    losses.current++;
    setFailed(true);
  }, []);
  const [area, setArea] = useState(900000);
  const dpr = Math.min(step.dpr, Math.sqrt(step.pixels / area));

  useEffect(() => {
    if (!visible || started) return;
    // Let the page paint first, then start the same shader on every WebGL device.
    const start = () => setStarted(true);
    if (window.requestIdleCallback) {
      const id = window.requestIdleCallback(start, { timeout: 200 });
      return () => window.cancelIdleCallback(id);
    }
    const id = requestAnimationFrame(start);
    return () => cancelAnimationFrame(id);
  }, [visible, started]);

  useEffect(() => {
    if (!failed || !visible || losses.current > 3) return undefined;
    const timer = window.setTimeout(() => setFailed(false), 1000 * losses.current);
    return () => window.clearTimeout(timer);
  }, [failed, visible]);

  useEffect(() => {
    const node = ref.current;
    const observer = new ResizeObserver(([{ contentRect }]) => {
      if (contentRect.width && contentRect.height) setArea(contentRect.width * contentRect.height);
    });
    observer.observe(node);
    node.addEventListener('webglcontextlost', onLoss, true);
    return () => {
      observer.disconnect();
      node.removeEventListener('webglcontextlost', onLoss, true);
    };
  }, [onLoss]);

  return (
    <div
      className="ln-waves"
      data-fallback={failed || undefined}
      ref={ref}
      style={{ '--horizon': values.horizonColor, '--wave': values.waveColor }}
    >
      <Suspense fallback={null}>
        {started && !failed && (
          <Waves values={values} dpr={dpr} quality={step.quality} visible={visible} animate={animate} onLoss={onLoss} />
        )}
      </Suspense>
    </div>
  );
}

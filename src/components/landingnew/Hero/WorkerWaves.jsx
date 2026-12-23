import { useEffect, useRef } from 'react';
import '../../../content/Backgrounds/GradientWaves/GradientWaves.css';

export default function WorkerWaves({ values, dpr, quality, visible, onFallback, onLoss }) {
  const host = useRef(null);
  const workerRef = useRef(null);

  useEffect(() => {
    const node = host.current;
    const canvas = document.createElement('canvas');
    canvas.className = 'gradient-waves-canvas';
    let worker;
    try {
      worker = new Worker(new URL('./waves.worker.js', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }) => (data === 'lost' ? onLoss() : onFallback());
      worker.onerror = onFallback;
      const surface = canvas.transferControlToOffscreen();
      worker.postMessage({ canvas: surface }, [surface]);
    } catch {
      worker?.terminate();
      onFallback();
      return;
    }
    workerRef.current = worker;
    node.appendChild(canvas);
    const observer = new ResizeObserver(([{ contentRect }]) => {
      worker.postMessage({
        size: [Math.round(contentRect.width), Math.round(contentRect.height), window.devicePixelRatio || 1]
      });
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      workerRef.current = null;
      worker.terminate();
      canvas.remove();
    };
  }, [onFallback, onLoss]);

  useEffect(() => {
    workerRef.current?.postMessage({ values, quality, dpr });
  }, [values, quality, dpr]);

  useEffect(() => {
    const worker = workerRef.current;
    if (!worker) return;
    worker.postMessage({ visible });
    if (!visible) return;

    const pointAt = event => {
      const rect = host.current.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      return { x, y, inside: x >= 0 && x <= 1 && y >= 0 && y <= 1 };
    };
    const move = event => worker.postMessage({ point: pointAt(event) });
    const leave = () => worker.postMessage({ point: null });
    const down = event => {
      if (event.button !== 0 || event.target.closest?.('a, button, input, textarea, select, label, [role="button"]'))
        return;
      const ripple = pointAt(event);
      if (ripple.inside) worker.postMessage({ ripple });
    };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', down);
    document.documentElement.addEventListener('pointerleave', leave);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', down);
      document.documentElement.removeEventListener('pointerleave', leave);
    };
  }, [visible]);

  return <div ref={host} className="gradient-waves-container" />;
}

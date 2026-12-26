import { useEffect, useRef, useState } from 'react';
import useInView from '../../../hooks/useInView';
import { createDots, MOBILE_FADE_END, MOBILE_WIDTH } from './hero-dots';

function waveStyle({ horizonColor, waveColor, lightMode, speed, amplitude }) {
  const horizon = parseInt(horizonColor.slice(1), 16);
  const wave = parseInt(waveColor.slice(1), 16);
  const color = [16, 8, 0].map(shift => {
    const base = (horizon >> shift) & 255;
    return base + (((wave >> shift) & 255) - base) * (lightMode ? 0.18 : 0.63);
  });
  return { color, speed, amplitude };
}

export default function HeroDots({ values, hover, motion, lite }) {
  const [ref, visible] = useInView('0px');
  const [offscreen, setOffscreen] = useState(() =>
    Boolean(window.Worker && HTMLCanvasElement.prototype.transferControlToOffscreen)
  );
  const send = useRef(null);

  useEffect(() => {
    if (!motion) return;
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'display:block;width:100%;height:100%';
    let worker;
    // Keep the smaller touch field on a regular canvas. A failed offscreen
    // composite can otherwise leave a white layer behind the entire intro.
    if (hover && offscreen) {
      try {
        worker = new Worker(new URL('./dots.worker.js', import.meta.url), { type: 'module' });
        worker.onerror = worker.onmessage = () => setOffscreen(false);
        const surface = canvas.transferControlToOffscreen();
        worker.postMessage({ canvas: surface, hover }, [surface]);
        send.current = data => worker.postMessage(data);
      } catch {
        worker?.terminate();
        setOffscreen(false);
        return;
      }
    } else {
      const readBackground = () => getComputedStyle(canvas).getPropertyValue('--landing-bg').trim();
      send.current = createDots(canvas, hover, hover ? null : readBackground);
    }

    ref.current.appendChild(canvas);
    return () => {
      worker?.terminate();
      canvas.remove();
      send.current = null;
    };
  }, [ref, hover, motion, offscreen]);

  useEffect(() => {
    send.current?.({ style: waveStyle(values) });
  }, [values, hover, motion, offscreen]);

  useEffect(() => {
    send.current?.({ lite });
  }, [lite, hover, motion, offscreen]);

  useEffect(() => {
    const update = send.current;
    if (!update || !visible) return;
    const host = ref.current;
    const stage = host.parentElement.querySelector('.lh-stage');
    let top = 0;
    let band = 0;
    const observer = new ResizeObserver(() => {
      const rect = host.getBoundingClientRect();
      band = stage.offsetTop;
      top = rect.top + window.scrollY;
      let surface = rect.height;
      if (!hover) {
        surface = rect.width <= MOBILE_WIDTH ? Math.min(band, MOBILE_FADE_END) : band;
        host.style.height = surface + 'px';
      }
      update({
        size: { width: rect.width, band, surface, dpr: window.devicePixelRatio || 1 },
        offset: -rect.top
      });
    });
    observer.observe(host.parentElement);

    const move = event => {
      if (event.pointerType === 'touch') return;
      update({ point: { x: event.clientX, y: event.clientY, time: event.timeStamp } });
    };
    const leave = () => update({ point: null });
    const pulse = event => {
      const y = event.pageY - top;
      if (event.button !== 0 || y < 0 || y > band || event.pointerType === 'touch') return;
      update({ wave: { x: event.clientX, y } });
    };
    const scroll = () => update({ offset: window.scrollY - top });
    if (hover) {
      window.addEventListener('pointermove', move, { passive: true });
      window.addEventListener('pointerdown', pulse, { passive: true });
      window.addEventListener('scroll', scroll, { passive: true });
      window.addEventListener('blur', leave);
      document.documentElement.addEventListener('pointerleave', leave);
    }
    update({ visible: true });
    return () => {
      update({ visible: false });
      observer.disconnect();
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', pulse);
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('blur', leave);
      document.documentElement.removeEventListener('pointerleave', leave);
    };
  }, [ref, hover, visible, motion, offscreen]);

  return <div className="lh-dots" ref={ref} hidden={!motion} aria-hidden="true" />;
}

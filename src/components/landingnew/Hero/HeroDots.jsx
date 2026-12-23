import { useEffect, useRef } from 'react';
import useInView from '../../../hooks/useInView';

const DRIFTS = [
  { center: 0.18, rate: 0.47, phase: 0 },
  { center: 0.82, rate: 0.39, phase: 3.2 },
  { center: 0.5, rate: 0.53, phase: 1.65 }
];

const smooth = value => {
  const x = Math.max(0, Math.min(1, value));
  return x * x * x * (x * (x * 6 - 15) + 10);
};

function falloff(x, y, radius) {
  const d2 = x * x + y * y;
  return d2 < radius * radius ? smooth(1 - Math.sqrt(d2) / radius) : 0;
}

function waveStyle({ horizonColor, waveColor, lightMode, speed, amplitude }) {
  const horizon = parseInt(horizonColor.slice(1), 16);
  const wave = parseInt(waveColor.slice(1), 16);
  const color = [16, 8, 0].map(shift => {
    const base = (horizon >> shift) & 255;
    return base + (((wave >> shift) & 255) - base) * (lightMode ? 0.18 : 0.63);
  });
  return { color, speed, amplitude };
}

export default function HeroDots({ values, hover, motion }) {
  const [canvasRef, visible] = useInView('0px');
  const intro = useRef(null);
  const phase = useRef(0);
  const target = useRef(null);

  useEffect(() => {
    target.current = waveStyle(values);
  }, [values]);

  useEffect(() => {
    if (!visible || !motion) return;
    const canvas = canvasRef.current;
    // Keep the tiny 2D fills on a CPU surface so they don't queue behind the ray marcher.
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const stage = canvas.parentElement.querySelector('.lh-stage');
    const pointer = { x: 0, y: 0, time: -Infinity, vx: 0, vy: 0 };
    const waves = [];
    let width, top, band, surface, radius, spots, mobile, span;
    const reveal = { x: 0, y: 0, opacity: 0 };
    let dots = [];
    let { speed: flow, amplitude } = target.current;
    const color = [...target.current.color];
    let previous = 0;
    let frame = 0;

    const layout = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      band = stage.offsetTop;
      surface = hover ? rect.height : band;
      mobile = width <= 768;
      span = mobile ? 228 : band;
      top = rect.top + window.scrollY;
      if (!width || !band || !surface) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(2700000 / (width * band)));
      if (!hover) canvas.style.height = band + 'px';
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(surface * dpr);
      radius = Math.max(160, Math.min(288, width * 0.26));
      spots = DRIFTS.slice(0, width < 1024 ? 2 : 3).map(spot => ({ ...spot }));
      const cell = mobile ? 8 : 11;
      const cols = Math.ceil(Math.min(2400, width + 140) / cell);
      const rows = mobile ? 28 : 42;
      const reach = Math.min(960, width * 0.5);
      // Continue the original rows down past the card without extending the wave above it.
      const gap = (0.6 * span) / (rows - 1);
      const padding = hover ? Math.max(0, Math.ceil((width / cell - cols) / 2)) : 0;
      dots = [];
      for (let col = -padding; col < cols + padding; col++) {
        const offset = (col - (cols - 1) / 2) * cell;
        const u = offset / reach;
        const edge = Math.abs(u);
        const lift = mobile ? smooth(u + 0.3) : smooth((edge - 0.12) / 0.95);
        const center = mobile ? 0.42 + 0.24 * u * u : 0.89 - 0.31 * lift;
        const start = span * (center - 0.3);
        const last = hover ? Math.ceil((surface + span * 0.24 - start) / gap) : rows - 1;
        for (let row = 0; row <= last; row++) {
          const v = (2 * row) / (rows - 1) - 1;
          const depth = Math.min(1, v);
          // Ease out the fan without a kink at the last row of the wave.
          const perspective = depth + Math.log1p(v - depth);
          const x = width / 2 + offset * (1 + perspective * 0.049);
          if (x < -40 || x > width + 40) continue;
          const y = span * (center + 0.3 * v);
          dots.push({
            x,
            y,
            depth,
            phase: (mobile ? 5 : 9.2) * u + perspective * 1.5,
            swell: 5.3 * u - 0.7 * perspective,
            dx: 0,
            dy: 0,
            vx: 0,
            vy: 0,
            base: 0.3 + 0.13 * lift,
            fade: smooth((1 - Math.abs(depth)) / 0.84) * smooth((1.22 - edge) / 0.28),
            introDistance: Math.hypot(offset, y - span / 2)
          });
        }
      }
    };

    const move = event => {
      if (event.pointerType === 'touch') return;
      const dt = event.timeStamp - pointer.time;
      const scale = dt > 0 && dt < 100 ? 1000 / Math.max(dt, 4) : 0;
      pointer.vx = (event.clientX - pointer.x) * scale;
      pointer.vy = (event.clientY - pointer.y) * scale;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.time = event.timeStamp;
    };
    const leave = () => {
      pointer.time = -Infinity;
    };
    const pulse = event => {
      const y = event.pageY - top;
      if (event.button !== 0 || y < 0 || y > band || event.pointerType === 'touch') return;
      if (waves.length >= 3) waves.shift();
      waves.push({ x: event.clientX, y, start: event.timeStamp });
    };

    // The spotlight, burst, and pointer all affect the same resting points.
    // Only the final displaced position of each point is painted.
    const draw = now => {
      frame = requestAnimationFrame(draw);
      if (!dots.length) return;
      intro.current ??= now;
      const dt = Math.min(0.033, (now - previous) / 1000);
      previous = now;
      const ease = 1 - Math.exp(-dt / 0.2);
      const next = target.current;
      flow += (next.speed - flow) * ease;
      amplitude += (next.amplitude - amplitude) * ease;
      phase.current += dt * flow;
      const t = phase.current;
      const height = span * (0.8 + 0.08 * amplitude);
      for (let i = 0; i < 3; i++) color[i] += (next.color[i] - color[i]) * ease;
      const age = Math.min(1, (now - intro.current) / 1650);
      const front = Math.max(320, Math.min(1100, width * 0.57)) * (1 - (1 - age) ** 3);
      const burst = smooth(age * 7) * (1 - smooth((age - 0.32) / 0.68));
      const sway = 0.045 * Math.sin(t);
      for (const spot of spots) {
        const angle = t * 2.5 * spot.rate + spot.phase;
        spot.x = width * (spot.center + sway + 0.08 * Math.cos(angle));
        spot.y = span * (0.64 + 0.21 * Math.sin(angle * 1.32));
      }

      const py = pointer.y + window.scrollY - top;
      const below = pointer.time !== -Infinity && py >= band && py <= surface;
      if (below) {
        const follow = reveal.opacity < 0.01 ? 1 : 1 - Math.exp(-dt / 0.08);
        reveal.x += (pointer.x - reveal.x) * follow;
        reveal.y += (py - reveal.y) * follow;
      }
      reveal.opacity += ((below ? smooth((py - band) / 96) : 0) - reveal.opacity) * ease;
      const revealRadius = radius * 1.2;
      const presence = smooth((1800 - (now - pointer.time)) / 500);
      const speed = Math.hypot(pointer.vx, pointer.vy);
      const drive = (presence * 5200 * Math.tanh(speed / 900)) / Math.max(1, speed);
      while (waves.length && now - waves[0].start > 600) waves.shift();

      ctx.setTransform(canvas.width / width, 0, 0, canvas.height / surface, 0, 0);
      ctx.clearRect(0, 0, width, surface);
      ctx.fillStyle = `rgb(${color.map(Math.round).join(' ')})`;
      for (const dot of dots) {
        const { x, depth } = dot;
        if (!dot.fade && (reveal.opacity < 0.01 || Math.abs(x - reveal.x) > revealRadius)) continue;
        const fold = dot.phase + t - 0.4;
        const swell = dot.swell - t * 0.83;
        const y = dot.y + height * (0.105 * Math.sin(fold) + 0.09 * Math.cos(swell));
        if (y < 0 || y > surface) continue;
        const ridge = 0.5 - 0.5 * Math.cos(fold);
        // Below the card edge, reveal only the underlying dots. Keep the wave's
        // brightness, displacement and click pulses confined to the original band.
        if (y > band) {
          const light = reveal.opacity * falloff(x - reveal.x, y - reveal.y, revealRadius);
          const fade = smooth((y - band) / 100) * smooth((surface - y) / 140);
          const alpha = (0.11 + 0.05 * ridge) * light * fade;
          if (alpha < 0.003) continue;
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.arc(x, y, mobile ? 0.8 : 1.15, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }
        if (!dot.fade) continue;
        let alpha = dot.base * (0.68 + 0.62 * ridge);
        for (const spot of spots) {
          alpha += 0.14 * falloff(x - spot.x, y - spot.y, radius);
        }
        if (burst) {
          const ring = 1 - Math.abs(dot.introDistance - front) / (front * 0.58 + 28);
          alpha += 0.18 * burst * smooth(ring);
        }

        const influence = presence && presence * falloff(x - pointer.x, y - py, 360);
        if (influence || dot.vx || dot.vy) {
          dot.vx += (pointer.vx * drive * influence - 170 * dot.dx - 12 * dot.vx) * dt;
          dot.vy += (pointer.vy * drive * influence - 170 * dot.dy - 12 * dot.vy) * dt;
          dot.dx += dot.vx * dt;
          dot.dy += dot.vy * dt;
          if (!influence && Math.abs(dot.dx) + Math.abs(dot.dy) + Math.abs(dot.vx) + Math.abs(dot.vy) < 0.1) {
            dot.dx = dot.dy = dot.vx = dot.vy = 0;
          }
        }

        let dx = dot.dx;
        let dy = dot.dy;
        let energy = Math.min(1, (Math.abs(dot.vx) + Math.abs(dot.vy)) / 360 + 0.42 * influence);
        for (const wave of waves) {
          const distance = Math.hypot(x - wave.x, y - wave.y);
          const travel = (now - wave.start) * 0.65;
          const weight = smooth(1 - Math.abs(distance - travel) / 74) * smooth(1 - travel / 380);
          const push = (22 * weight) / Math.max(1, distance);
          dx += (x - wave.x) * push;
          dy += (y - wave.y) * push;
          energy = Math.max(energy, weight);
        }
        const mask = mobile
          ? smooth((x - width * 0.37) / (width * 0.42)) * smooth((238 - y) / 106)
          : smooth((Math.abs(x - width / 2) - 135 + (y - band * 0.72) * 0.8) / Math.min(width * 0.235, 320));
        const fade = dot.fade * smooth((band - y) / 100) * smooth((y - 44) / 70);
        alpha = (alpha * mask + energy * (0.12 + mask * 0.22)) * fade;
        if (alpha < 0.014) continue;
        ctx.globalAlpha = Math.min(1, alpha);
        ctx.beginPath();
        ctx.arc(x + dx, y + dy, (mobile ? 0.8 : 1.1) + depth * 0.34 + ridge * 0.24 + energy * 0.48, 0, Math.PI * 2);
        ctx.fill();
      }
      pointer.vx *= Math.exp(-dt / 0.08);
      pointer.vy *= Math.exp(-dt / 0.08);
    };

    const observer = new ResizeObserver(layout);
    observer.observe(canvas.parentElement);
    if (hover) {
      window.addEventListener('pointermove', move, { passive: true });
      window.addEventListener('pointerdown', pulse, { passive: true });
      window.addEventListener('blur', leave);
      document.documentElement.addEventListener('pointerleave', leave);
    }
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', pulse);
      window.removeEventListener('blur', leave);
      document.documentElement.removeEventListener('pointerleave', leave);
    };
  }, [canvasRef, hover, motion, visible]);

  return <canvas className="lh-dots" ref={canvasRef} hidden={!motion} aria-hidden="true" />;
}

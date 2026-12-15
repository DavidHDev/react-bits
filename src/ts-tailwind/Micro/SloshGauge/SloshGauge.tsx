'use client';

import React, {
  useEffect,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent
} from 'react';
export interface SloshGaugeProps {
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  interactive?: boolean;
  showValue?: boolean;
  disabled?: boolean;
  liquidColor?: string;
  glassColor?: string;
  width?: number;
  height?: number;
  radius?: number;
  ticks?: number;
  viscosity?: number;
  tilt?: number;
  splash?: number;
  unit?: string;
  ariaLabel?: string;
  className?: string;
}

interface Sim {
  pull: number;
  curl: number;
  curlRate: number;
  seconds: number;
  visible: boolean;
  x: number;
  slope: number;
  rate: number;
  v: number;
  L: number;
  raf: number;
  last: number;
}

interface Grip {
  id: number;
  rect: DOMRect;
  scale: number;
  band: boolean;
  grab: number;
  at: number;
  sent: number;
}

interface Live {
  liquidColor: string;
  disabled: boolean;
  viscosity: number;
  tilt: number;
  splash: number;
  width: number;
  height: number;
  value: number | undefined;
  onChange: ((value: number) => void) | undefined;
  unit: string;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const H = 1 / 120;
const DT_MAX = 0.05;
const REST_POS = 0.05;
const REST_VEL = 2;
const STEP = 2;
const BIG = 10;
const BAND = 14;

const rgb = (hex: string) => {
  const raw = hex.replace('#', '');
  const full = raw.length === 3 ? [...raw].map(c => c + c).join('') : raw;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const onColor = (hex: string) => {
  const [r, g, b] = rgb(hex);
  return (r * 299 + g * 587 + b * 114) / 1000 >= 150 ? '#111111' : '#ffffff';
};

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 size;
uniform vec3 ink;
uniform vec4 wave;
uniform float time;
out vec4 color;

void main() {
  vec2 uv = gl_FragCoord.xy / size;
  float y = (uv.y - wave.x) * size.y / size.x;
  float x = uv.x * 3.141593;
  float lean = wave.y;
  float kick = wave.z;
  float swell = wave.w;
  float primary = cos(x);
  float second = cos(2.0 * x);
  float third = cos(3.0 * x);
  float roll = sin(time * 1.7 + 1.1) * primary + 0.57 * sin(time * 2.43) * second;
  float drift = 0.27 * cos(time * 3.11 + 0.4) * third;
  float crest = lean * primary + kick * second + swell * (roll + drift);
  float back = 0.52 * lean * primary - kick * third - swell * (roll - drift);
  float front = crest + 0.16 * lean * third;
  float aa = max(fwidth(y - front), 1.0 / size.x) * 0.55;
  float body = smoothstep(-aa, aa, front - y);
  float ripple = smoothstep(-aa, aa, back - y);
  float alpha = mix(0.42 * ripple, 1.0, body);
  if (wave.x <= 0.0 || wave.x >= 1.0) alpha = wave.x;
  color = vec4(ink * alpha, alpha);
}`;

const createWater = (canvas: HTMLCanvasElement) => {
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false });
  if (!gl) return null;
  const program = gl.createProgram();
  if (!program) return null;
  const dispose = () => {
    gl.useProgram(null);
    gl.deleteProgram(program);
  };
  const attach = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) return;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  };
  attach(gl.VERTEX_SHADER, VERTEX);
  attach(gl.FRAGMENT_SHADER, FRAGMENT);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    dispose();
    return null;
  }
  gl.useProgram(program);
  const size = gl.getUniformLocation(program, 'size');
  const ink = gl.getUniformLocation(program, 'ink');
  const wave = gl.getUniformLocation(program, 'wave');
  const time = gl.getUniformLocation(program, 'time');
  return {
    dispose,
    configure(width: number, height: number, hex: string) {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(width * ratio));
      canvas.height = Math.max(1, Math.round(height * ratio));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(size, canvas.width, canvas.height);
      const [r, g, b] = rgb(hex);
      gl.uniform3f(ink, r / 255, g / 255, b / 255);
    },
    draw(level: number, lean: number, kick: number, swell: number, seconds: number) {
      gl.uniform4f(wave, level, lean, kick, swell);
      gl.uniform1f(time, seconds);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
};

const SloshGauge: React.FC<SloshGaugeProps> = ({
  value,
  defaultValue = 60,
  onChange,
  interactive = false,
  showValue = true,
  disabled = false,
  liquidColor = '#566d89',
  glassColor = '#1d1d20',
  width = 112,
  height = 220,
  radius = 24,
  ticks = 5,
  viscosity = 0.35,
  tilt = 0.3,
  splash = 0.2,
  unit = '%',
  ariaLabel = 'Level',
  className = ''
}) => {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const fallback = useRef<HTMLDivElement>(null);
  const water = useRef<ReturnType<typeof createWater>>(null);
  const readout = useRef<HTMLSpanElement>(null);
  const start = clamp(value ?? defaultValue, 0, 100);
  const sim = useRef<Sim>({
    pull: 0.84,
    curl: 0,
    curlRate: 0,
    seconds: 0,
    visible: true,
    x: start,
    v: 0,
    slope: 0,
    rate: 0,
    L: start,
    raf: 0,
    last: 0
  });
  const grip = useRef<Grip | null>(null);
  const reduce = useRef(false);
  const live = useRef<Live>({} as Live);
  live.current = { liquidColor, disabled, viscosity, tilt, splash, width, height, value, onChange, unit };

  const paint = () => {
    const { x, slope, curl, seconds } = sim.current;
    const { width: w, height: h, tilt, viscosity, disabled } = live.current;
    const y = h * (1 - x / 100);
    const edge = clamp(Math.min(y, h - y) / (0.22 * w), 0, 1);
    const moving = !reduce.current && viscosity > 0 && tilt > 0;
    const lean = moving ? edge * clamp(slope * 0.15, -0.22, 0.22) : 0;
    const kick = moving ? edge * clamp(curl * 0.24, -0.1, 0.1) : 0;
    const swell = moving && !disabled ? edge * Math.min(0.055, tilt * 0.12) : 0;
    if (water.current) {
      water.current.draw(x / 100, lean, kick, swell, seconds);
    } else if (fallback.current) {
      const left = y - w * (lean + kick);
      const right = y + w * (lean - kick);
      fallback.current.style.clipPath = `path("M0 ${left} C${w * 0.33} ${left + 2.67 * w * kick} ${w * 0.67} ${right + 2.67 * w * kick} ${w} ${right} V${h} H0 Z")`;
    }
    const el = root.current;
    if (el && el.style.getPropertyValue('--sg-level') !== `${y}px`) {
      el.style.setProperty('--sg-level', `${y}px`);
      el.style.setProperty('--sg-ink', h - y > Math.min(28, w * 0.25) ? 'var(--sg-on-liquid)' : 'var(--sg-on-glass)');
    }
    return !!water.current && swell > 0;
  };

  const say = () => {
    const n = Math.round(sim.current.L);
    const s = `${n}${live.current.unit}`;
    root.current?.setAttribute('aria-valuenow', String(n));
    root.current?.setAttribute('aria-valuetext', s);
    if (readout.current) readout.current.textContent = String(n);
  };

  const tick = (now: number) => {
    const s = sim.current;
    const { viscosity: vis, splash: give } = live.current;
    const dt = s.last ? Math.min((now - s.last) / 1000, DT_MAX) : H;
    s.last = now;
    if (vis <= 0 || reduce.current) {
      s.x = s.L;
      s.v = s.slope = s.rate = s.curl = s.curlRate = 0;
    } else {
      s.seconds += dt;
      const frequency = (grip.current ? 44 : 23) - 13 * clamp(vis, 0, 1);
      const k = frequency * frequency;
      const c = 2 * (grip.current ? 0.84 : 0.68) * frequency;
      const rest = give * 0.55;
      for (let n = Math.ceil(dt / H), h = dt / n; n > 0; n -= 1) {
        s.v += (k * (s.L - s.x) - c * s.v) * h;
        const force = Math.tanh(s.v / 190) * live.current.tilt;
        const tiltTarget = force * 3.2 * s.pull;
        const curlTarget = force * (2 * s.pull * s.pull - 1) * (0.9 + give);
        s.curlRate += (390 * (curlTarget - s.curl) - (10 + 8 * vis) * s.curlRate) * h;
        s.curl += s.curlRate * h;
        s.rate += (192 * (tiltTarget - s.slope) - (6 + 8 * vis) * s.rate) * h;
        s.slope += s.rate * h;
        s.x += s.v * h;
        if (s.x > 100) {
          s.x = 100;
          s.v = -s.v * rest;
        } else if (s.x < 0) {
          s.x = 0;
          s.v = -s.v * rest;
        }
      }
      if (
        Math.abs(s.L - s.x) < REST_POS &&
        Math.abs(s.v) < REST_VEL &&
        Math.abs(s.curlRate) < 0.05 &&
        Math.abs(s.curl) < 0.004 &&
        Math.abs(s.rate) < 0.05 &&
        Math.abs(s.slope) < 0.005
      ) {
        s.rate = s.slope = s.curl = s.curlRate = 0;
        s.x = s.L;
        s.v = 0;
      }
    }
    const moving = paint();
    const parked = s.x === s.L && s.v === 0 && s.rate === 0 && s.slope === 0 && s.curl === 0 && s.curlRate === 0;
    if (parked && !moving) {
      s.raf = 0;
      s.last = 0;
    } else {
      s.raf = requestAnimationFrame(tick);
    }
  };
  const wake = () => {
    if (sim.current.visible && !sim.current.raf) sim.current.raf = requestAnimationFrame(tick);
  };
  const setLevel = (L: number) => {
    const s = sim.current;
    s.L = clamp(L, 0, 100);
    if (!grip.current) s.pull = 0.84;
    if (reduce.current || live.current.viscosity <= 0) {
      s.x = s.L;
      s.v = 0;
    }
    say();
    wake();
  };

  useLayoutEffect(() => {
    if (value === undefined) return;
    if (grip.current && Math.round(sim.current.L) === value) return;
    setLevel(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  useLayoutEffect(() => {
    const el = canvas.current;
    const host = root.current;
    const fill = fallback.current;
    if (!el || !fill || !host) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const s = sim.current;
    const pause = () => {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      s.last = 0;
    };
    const sync = () => {
      reduce.current = mq.matches;
      const { width, height, liquidColor } = live.current;
      water.current?.configure(width, height, liquidColor);
      fill.hidden = !!water.current;
      el.hidden = !water.current;
      paint();
      wake();
    };
    const restore = () => {
      water.current = createWater(el);
      sync();
    };
    const lost = (event: Event) => {
      event.preventDefault();
      water.current = null;
      sync();
    };
    const observer = new IntersectionObserver(([entry]) => {
      s.visible = entry.isIntersecting;
      if (s.visible) wake();
      else pause();
    });
    observer.observe(host);
    el.addEventListener('webglcontextlost', lost);
    el.addEventListener('webglcontextrestored', restore);
    mq.addEventListener('change', sync);
    restore();
    say();
    return () => {
      pause();
      observer.disconnect();
      el.removeEventListener('webglcontextlost', lost);
      el.removeEventListener('webglcontextrestored', restore);
      mq.removeEventListener('change', sync);
      water.current?.dispose();
      water.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => {
    water.current?.configure(width, height, liquidColor);
    paint();
    wake();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, height, liquidColor]);

  useEffect(() => {
    wake();
    say();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tilt, viscosity, splash, showValue, interactive, disabled, unit]);

  const pullAt = (clientX: number, rect: DOMRect) =>
    Math.cos(Math.PI * clamp((clientX - rect.left) / rect.width, 0, 1));
  const levelAt = (clientY: number, g: Grip) =>
    clamp(((g.rect.bottom - clientY) / g.scale / (root.current?.offsetHeight || g.rect.height)) * 100, 0, 100);
  const report = () => {
    const g = grip.current;
    const n = Math.round(sim.current.L);
    if (g && n !== g.sent) {
      g.sent = n;
      live.current.onChange?.(n);
    }
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (!interactive || disabled || grip.current || e.button !== 0) return;
    const el = root.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const scale = rect.height / (el.offsetHeight || rect.height) || 1;
    el.focus({ preventScroll: true });
    const markerY = rect.top + ((100 - sim.current.L) / 100) * rect.height;
    const g: Grip = {
      id: e.pointerId,
      rect,
      scale,
      band: Math.abs(e.clientY - markerY) <= BAND * scale,
      grab: ((e.clientY - markerY) / rect.height) * 100,
      at: sim.current.L,
      sent: NaN
    };
    grip.current = g;
    sim.current.pull = pullAt(e.clientX, rect);
    try {
      el.setPointerCapture(e.pointerId);
    } catch {}
    if (!g.band) {
      setLevel(levelAt(e.clientY, g));
      report();
    }
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    sim.current.pull = pullAt(e.clientX, g.rect);
    const at = levelAt(e.clientY, g);
    setLevel(at + (g.band && at > 0 && at < 100 ? g.grab : 0));
    report();
  };
  const up = (e: { pointerId: number }, reason?: 'cancel' | 'escape') => {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    grip.current = null;
    try {
      root.current?.releasePointerCapture(e.pointerId);
    } catch {}
    if (reason === 'escape' || reason === 'cancel') {
      setLevel(g.at);
      live.current.onChange?.(Math.round(g.at));
    } else if (live.current.value !== undefined && Math.round(sim.current.L) !== live.current.value) {
      setLevel(live.current.value);
    }
    wake();
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!interactive || disabled) return;
    if (e.key === 'Escape') {
      if (grip.current) up({ pointerId: grip.current.id }, 'escape');
      return;
    }
    const L = sim.current.L;
    const d = e.shiftKey ? BIG : STEP;
    const next: number | undefined = (
      {
        ArrowUp: L + d,
        ArrowRight: L + d,
        ArrowDown: L - d,
        ArrowLeft: L - d,
        PageUp: L + BIG,
        PageDown: L - BIG,
        Home: 0,
        End: 100
      } as Record<string, number>
    )[e.key];
    if (next === undefined) return;
    e.preventDefault();
    setLevel(next);
    live.current.onChange?.(Math.round(sim.current.L));
  };

  const r = Math.min(radius, width / 2, height / 2);
  const label = Math.round(start);
  const glassInk = onColor(glassColor);
  const liquidInk = onColor(liquidColor);

  const scale =
    ticks > 0 ? (
      <svg
        aria-hidden="true"
        width="100%"
        height="100%"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      >
        {Array.from({ length: ticks * 5 - 1 }, (_, i) => {
          const major = (i + 1) % 5 === 0;
          const y = ((i + 1) * height) / (ticks * 5);
          return (
            <line
              key={i}
              x1={width - Math.min(width * 0.21, major ? 21 : 14)}
              y1={y}
              x2={width - Math.min(9, width * 0.1)}
              y2={y}
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth={major ? 1.5 : 1}
              opacity={major ? 0.58 : 0.25}
            />
          );
        })}
      </svg>
    ) : null;

  return (
    <div
      ref={root}
      className={`relative isolate box-border inline-block overflow-clip leading-none font-medium tabular-nums outline-none select-none [width:var(--sg-w)] [height:var(--sg-h)] [border-radius:var(--sg-r)] [background-color:var(--sg-glass)] [color:var(--sg-on-glass)] focus-visible:[outline:1px_solid_color-mix(in_srgb,currentColor_50%,transparent)] focus-visible:outline-offset-4 [font-size:var(--sg-font)] [-webkit-tap-highlight-color:transparent] data-[interactive=true]:cursor-ns-resize data-[interactive=true]:touch-none data-[interactive=true]:[-webkit-touch-callout:none] data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-50 ${className}`}
      role={interactive ? 'slider' : 'meter'}
      tabIndex={interactive && !disabled ? 0 : undefined}
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(start)}
      aria-orientation={interactive ? 'vertical' : undefined}
      aria-disabled={disabled || undefined}
      data-interactive={interactive ? 'true' : 'false'}
      data-disabled={disabled ? 'true' : 'false'}
      style={
        {
          '--sg-initial': `${100 - start}%`,
          '--sg-w': `${width}px`,
          '--sg-h': `${height}px`,
          '--sg-r': `${r}px`,
          '--sg-glass': glassColor,
          '--sg-inset': `${Math.min(16, width * 0.13)}px`,
          '--sg-on-glass': glassInk,
          '--sg-liquid': liquidColor,
          '--sg-on-liquid': liquidInk,
          '--sg-font': `${clamp(Math.round(width * 0.23), 12, 30)}px`
        } as CSSProperties
      }
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={e => up(e)}
      onPointerCancel={e => up(e, 'cancel')}
      onLostPointerCapture={e => up(e, 'cancel')}
      onKeyDown={key}
    >
      <div
        ref={fallback}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full [background-color:var(--sg-liquid)] [clip-path:inset(var(--sg-initial)_0_0)]"
      />
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
      {scale}
      {ticks > 0 && liquidInk !== glassInk && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full [color:var(--sg-on-liquid)] [clip-path:inset(var(--sg-level)_0_0)]"
        >
          {scale}
        </div>
      )}
      {showValue ? (
        <span
          className="pointer-events-none absolute bottom-[var(--sg-inset)] left-[var(--sg-inset)] inline-flex items-baseline gap-[0.08em] tracking-[-0.05em] [color:var(--sg-ink)]"
          aria-hidden="true"
        >
          <span ref={readout}>{label}</span>
          <span style={{ fontSize: '0.58em', letterSpacing: '-0.02em', opacity: 0.78 }}>{unit}</span>
        </span>
      ) : null}
    </div>
  );
};

export default SloshGauge;

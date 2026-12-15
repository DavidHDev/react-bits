'use client';
import {
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  useId,
  useMemo,
  type CSSProperties,
  type PointerEvent
} from 'react';

export type ActivityPoint = { label: string; value: number };
export interface ActivityRibbonProps {
  data?: ActivityPoint[];
  label?: string;
  unit?: string;
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number, point: ActivityPoint) => void;
  formatValue?: (value: number) => string;
  color?: string;
  width?: number;
  height?: number;
  strokeWidth?: number;
  showGrid?: boolean;
  showDelta?: boolean;
  rounded?: boolean;
  showRange?: boolean;
  className?: string;
}
const sample = [
  1840, 2120, 2590, 2110, 2160, 1370, 1720, 3310, 3940, 3580, 3020, 3120, 2840, 3430, 4860, 4570, 5440, 6170, 5820,
  6530, 5860, 4720, 3910, 4370, 4140, 3810, 4990, 5560, 6120, 5880, 7130, 7590, 8240, 7530, 7660, 6630, 5260, 5050,
  4720, 4860, 5490, 5300, 6530, 6670, 6220, 5170, 5580, 5910
].map((value, i) => ({ label: `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`, value }));
const format = new Intl.NumberFormat('en-US');
const clamp = (i: number, n: number) => Math.max(0, Math.min(n - 1, Math.round(i)));
function Readout({ text, index, measure }: { text: string; index: number; measure: string }) {
  const [roll, setRoll] = useState({
    from: { text, index },
    to: { text, index },
    direction: 1,
    position: 0,
    velocity: 0
  });
  const target = useRef({ text, index });
  const start = useRef(() => {});

  useLayoutEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const wheel = { from: target.current, to: target.current, direction: 1, position: 0, velocity: 0 };
    let frame = 0;
    let last = 0;
    function settle() {
      cancelAnimationFrame(frame);
      frame = 0;
      wheel.from = wheel.to = target.current;
      wheel.position = wheel.velocity = 0;
      setRoll({ ...wheel });
    }
    function tick(now: number) {
      const goal = target.current;
      const reverse = (goal.index - wheel.from.index) * wheel.direction < 0;
      const dest = goal.text === wheel.from.text ? 0 : goal.text === wheel.to.text ? 1 : reverse ? -1 : 2;
      const dt = Math.max(0, Math.min((now - last) / 1000, 0.05));
      last = now;
      const rate = dest === 2 || dest === -1 ? 18 : 27;
      const distance = wheel.position - dest;
      const slope = wheel.velocity + rate * distance;
      const decay = Math.exp(-rate * dt);
      wheel.position = dest + (distance + slope * dt) * decay;
      wheel.velocity = (wheel.velocity - rate * slope * dt) * decay;
      if (dest === 2 && wheel.position >= 1) {
        wheel.from = wheel.to;
        wheel.to = goal;
        wheel.position -= 1;
      } else if (dest === -1 && wheel.position <= 0) {
        wheel.to = wheel.from;
        wheel.from = goal;
        wheel.position += 1;
      }
      if ((dest === 0 && wheel.position < 0.002) || (dest === 1 && wheel.position > 0.998)) {
        settle();
        return;
      }
      setRoll({ ...wheel });
      frame = requestAnimationFrame(tick);
    }
    start.current = () => {
      const next = target.current;
      if (reduced.matches) {
        settle();
        return;
      }
      if (frame) {
        if (wheel.position < 0.03 && (next.index - wheel.from.index) * wheel.direction > 0) wheel.to = next;
        return;
      }
      if (next.text === wheel.from.text) {
        wheel.from = next;
        return;
      }
      wheel.direction = next.index >= wheel.from.index ? 1 : -1;
      wheel.to = next;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    reduced.addEventListener('change', settle);
    return () => {
      cancelAnimationFrame(frame);
      reduced.removeEventListener('change', settle);
    };
  }, []);
  useLayoutEffect(() => {
    target.current = { text, index };
    start.current();
  }, [text, index]);

  const before = Array.from(roll.from.text);
  const after = Array.from(roll.to.text);
  const aligned = before.length === after.length;
  const blur = Math.min(1.05, Math.abs(roll.velocity) * 0.072);
  const style = (offset: number) => {
    const y = (offset - roll.position) * roll.direction;
    return {
      transform: `translateY(${y * 84}%) scaleY(${1 - y * y * 0.15})`,
      opacity: Math.min(1, (1 - Math.abs(y)) * 2.5),
      filter: blur > 0.1 ? `blur(${blur.toFixed(2)}px)` : undefined
    };
  };
  return (
    <span
      className="text-[34px] leading-[40px] font-medium tracking-[-.055em] inline-grid whitespace-pre before:content-[attr(data-measure)] before:invisible before:[grid-area:1/1]"
      data-measure={measure}
    >
      <span className="flex [grid-area:1/1] -my-[4px] -mx-[6px] py-[4px] px-[6px] [mask-image:linear-gradient(to_bottom,transparent,#000_21%,#000_81%,transparent)]">
        {(aligned ? before : [roll.from.text]).map((char, i) => {
          const next = aligned ? after[i] : roll.to.text;
          return (
            <span className="relative" key={i}>
              {char === next ? (
                char
              ) : (
                <>
                  <span className="block" style={style(0)}>
                    {char}
                  </span>
                  <span
                    className="absolute top-0 left-0 before:content-[attr(data-in)]"
                    style={style(1)}
                    data-in={next}
                  />
                </>
              )}
            </span>
          );
        })}
      </span>
    </span>
  );
}

const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 });
function trace(data: ActivityPoint[], rounded: boolean) {
  const values = data.map(p => Math.max(0, p.value));
  const peak = values.reduce((max, v) => Math.max(v, max), 0) || 1;
  const order = 10 ** Math.floor(Math.log10(peak));
  const top = Math.ceil(peak / order) * order;
  const last = values.length - 1;
  const y = values.map(v => 100 - (v / top) * 100);
  const tangent = y.map((v, i) => {
    const left = v - y[i - 1],
      right = y[i + 1] - v;
    if (i === 0) return right;
    if (i === last) return left;
    return left * right > 0 ? (2 * left * right) / (left + right) : 0;
  });
  const step = 1000 / Math.max(1, last);
  const d = y
    .map((v, i) => {
      if (i === 0) return `M0 ${v}`;
      if (!rounded) return `L${i * step} ${v}`;
      return `C${(i - 2 / 3) * step} ${y[i - 1] + tangent[i - 1] / 3} ${(i - 1 / 3) * step} ${v - tangent[i] / 3} ${i * step} ${v}`;
    })
    .join('');
  const sampleY = (f: number) => {
    if (last < 1) return y[0] ?? 100;
    const i = Math.min(Math.floor(f * last), last - 1);
    const u = f * last - i;
    if (!rounded) return y[i] + (y[i + 1] - y[i]) * u;
    return y[i] + (y[i + 1] - y[i]) * u * u * (3 - 2 * u) + u * (1 - u) * ((1 - u) * tangent[i] - u * tangent[i + 1]);
  };
  return { d: last === 0 ? `M0 ${y[0]}H1000` : d, sampleY, top };
}

export default function ActivityRibbon({
  data = sample,
  label = 'Token usage',
  unit = 'tokens',
  index,
  defaultIndex,
  onIndexChange,
  formatValue = format.format,
  color = '#9280ff',
  width = 388,
  height = 115,
  strokeWidth = 2.25,
  rounded = true,
  showGrid = true,
  showDelta = true,
  showRange = true,
  className = ''
}: ActivityRibbonProps) {
  const n = data.length;
  const [cursor, setCursor] = useState(defaultIndex ?? Math.max(0, n - 1));
  const selected = clamp(index ?? cursor, n);
  const [engaged, setEngaged] = useState(false);

  const graphic = useMemo(() => trace(data, rounded), [data, rounded]);
  const measure = useMemo(
    () =>
      data.reduce((widest, p) => {
        const next = formatValue(p.value);
        return next.length > widest.length ? next : widest;
      }, ''),
    [data, formatValue]
  );
  const id = useId().replace(/:/g, '');
  const plot = useRef<HTMLDivElement>(null);
  const fraction = n > 1 ? selected / (n - 1) : 0.5;
  const progress = useRef(fraction);
  const layoutLabels = useRef<(fraction: number) => void>(() => {});
  useEffect(() => {
    const el = plot.current;
    const stamp = el?.querySelector<HTMLElement>('[data-stamp]');
    if (!el || !stamp || !showRange) return;
    const ticks = Array.from(el.querySelectorAll<HTMLElement>('[data-tick]'));
    const resize = () => {
      const width = el.clientWidth,
        half = stamp.offsetWidth / 2;
      const boxes = ticks.map(tick => {
        const left = Number(tick.dataset.tick) * (width - tick.offsetWidth);
        return { tick, left, right: left + tick.offsetWidth };
      });
      layoutLabels.current = f => {
        const x = Math.min(width - 12, Math.max(12, width * f));
        for (const { tick, left, right } of boxes) {
          const gap = Math.max(left - x, x - right) - half;
          tick.style.opacity = String(Math.max(0, Math.min(1, (gap - 4) / 12)));
        }
      };
      layoutLabels.current(progress.current);
    };
    const observer = new ResizeObserver(resize);
    [el, stamp, ...ticks].forEach(target => observer.observe(target));
    resize();
    return () => {
      observer.disconnect();
      layoutLabels.current = () => {};
    };
  }, [n, showRange]);
  useEffect(() => {
    const el = plot.current;
    if (!el) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const from = progress.current;
    const duration = still ? 0 : Math.min(260, 80 + Math.abs(from - fraction) * 350);
    let frame = 0;
    const start = performance.now();
    function draw(now: number) {
      const t = duration ? Math.max(0, Math.min(1, (now - start) / duration)) : 1;
      const f = fraction + (from - fraction) * (1 - t) ** 3;
      progress.current = f;
      layoutLabels.current(f);
      el?.style.setProperty('--ac-x', `${f * 100}%`);
      el?.style.setProperty('--ac-y', `${graphic.sampleY(f)}%`);
      if (t < 1 && from !== fraction) frame = requestAnimationFrame(draw);
    }
    draw(start);
    return () => cancelAnimationFrame(frame);
  }, [fraction, graphic]);
  const current = data[selected];

  if (!current) return null;
  const choose = (i: number) => {
    const next = clamp(i, n);
    if (selected === next) return;
    if (index === undefined) setCursor(next);
    onIndexChange?.(next, data[next]);
  };
  const point = (e: PointerEvent<HTMLDivElement>) => {
    const bounds = e.currentTarget.getBoundingClientRect();
    if (bounds.width) choose(((n - 1) * (e.clientX - bounds.left)) / bounds.width);
  };
  const value = formatValue(current.value);

  const prev = data[selected - 1]?.value;
  const delta = prev > 0 ? ((current.value - prev) / prev) * 100 : null;
  const scale = [graphic.top, graphic.top / 2, 0];
  const labels = [...new Set([0, Math.floor(n / 2), n - 1])];
  return (
    <div
      className={`[--ac-muted:light-dark(#686871,#a5a5af)] [--ac-base:light-dark(#fff,#19191b)] text-[color:light-dark(#171719,#fafafa)] bg-[var(--ac-base)] shadow-[0_0_0_1px_light-dark(#16161c12,transparent),0_4px_16px_light-dark(#1212200c,transparent)] max-w-full pt-[20px] px-[22px] pb-[18px] rounded-[24px] text-[14px] leading-[20px] tracking-[-.02em] tabular-nums select-none ${className}`}
      style={
        {
          width,
          '--ac-ink': color,
          '--ac-x': `${fraction * 100}%`,
          '--ac-y': `${graphic.sampleY(fraction)}%`
        } as CSSProperties
      }
    >
      <div className="flex items-center justify-between gap-[12px]">
        <span className="flex items-center gap-[8px] text-[13px] font-medium leading-[22px] [&>svg]:text-[color:var(--ac-muted)]">
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M2 12V9m4 3V4m4 8V7m4 5V2" />
          </svg>
          {label}
        </span>
        {showDelta && delta !== null && (
          <span
            className="inline-flex items-center gap-[5px] font-medium py-[3px] px-[8px] rounded-[8px] text-[12px] leading-[16px] tracking-[-.01em] text-[color:light-dark(#bf373a,#ff9093)] bg-[color-mix(in_srgb,currentColor_10%,transparent)] data-[up=true]:text-[color:light-dark(#07784e,#64d6a5)]"
            data-up={delta >= 0}
            title={`${delta.toFixed(1)}% from the previous sample`}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.65"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              style={{ transform: delta < 0 ? 'scaleY(-1)' : undefined }}
            >
              <path d={delta === 0 ? 'M2 8h12' : 'M1.5 11.5 6 7l3 3 5.5-6M10 4h4.5v4.5'} />
            </svg>
            {delta > 0 ? '+' : ''}
            {delta.toFixed(1)}%
          </span>
        )}
      </div>
      <div className="flex items-baseline gap-[8px] mt-[6px] mb-[22px] flex-wrap" aria-hidden="true">
        <Readout index={selected} text={value} measure={measure} />
        {unit && <span className="text-[color:var(--ac-muted)] text-[13px]">{unit}</span>}
      </div>
      <div className="flex gap-[13px] mb-[35px] text-[11px] leading-[14px] tracking-[-.01em]">
        <div
          role="slider"
          aria-label={label}
          aria-valuetext={`${current.label}, ${value} ${unit}`}
          aria-valuenow={selected}
          aria-valuemin={0}
          aria-valuemax={n - 1}
          tabIndex={0}
          className="group relative flex-1 min-w-0 touch-pan-y cursor-crosshair [-webkit-tap-highlight-color:transparent] rounded-[4px] focus-visible:[outline:1px_solid_#8889] outline-offset-[5px]"
          style={{ height }}
          ref={plot}
          data-engaged={engaged}
          onKeyDown={e => {
            const page = Math.max(1, Math.floor(n / 10));
            const map: Record<string, number> = {
              ArrowLeft: selected - 1,
              ArrowDown: selected - 1,
              ArrowUp: selected + 1,
              ArrowRight: selected + 1,
              Home: 0,
              End: n - 1,
              PageUp: selected + page,
              PageDown: selected - page
            };
            if (Object.prototype.hasOwnProperty.call(map, e.key)) {
              e.preventDefault();
              choose(map[e.key]);
            }
          }}
          onPointerEnter={e => {
            if (e.pointerType === 'mouse') setEngaged(true);
          }}
          onPointerMove={e => {
            if (e.pointerType === 'mouse' || e.currentTarget.hasPointerCapture(e.pointerId)) point(e);
          }}
          onPointerDown={e => {
            if (!e.isPrimary || e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            e.currentTarget.focus({ preventScroll: true });
            setEngaged(true);
            point(e);
          }}
          onPointerLeave={e => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) setEngaged(false);
          }}
          onLostPointerCapture={e => {
            if (e.pointerType !== 'mouse' || !e.currentTarget.matches(':hover')) setEngaged(false);
          }}
          onFocus={e => {
            if (e.currentTarget.matches(':focus-visible')) setEngaged(true);
          }}
          onBlur={() => setEngaged(false)}
        >
          {showGrid &&
            scale.map((v, i) => (
              <span
                aria-hidden="true"
                key={i}
                className="absolute inset-x-0 h-px opacity-[.13] bg-[repeating-linear-gradient(90deg,currentColor_0_3px,transparent_3px_7px)]"
                style={{ top: `${i * 50}%` }}
              />
            ))}
          <svg
            aria-hidden="true"
            className="absolute inset-0 size-full block overflow-visible pointer-events-none"
            viewBox="0 0 1000 100"
            preserveAspectRatio="none"
            fill="none"
          >
            <defs>
              <linearGradient id={id} x1="0" x2="0" y1="0" y2="100" gradientUnits="userSpaceOnUse">
                <stop stopColor="var(--ac-ink)" stopOpacity=".4" />
                <stop offset="1" stopColor="var(--ac-ink)" stopOpacity=".015" />
              </linearGradient>
            </defs>
            <path
              d={graphic.d}
              vectorEffect="non-scaling-stroke"
              stroke="currentColor"
              opacity=".23"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <g style={{ clipPath: 'inset(-10% calc(100% - var(--ac-x)) -10% -1%)' }}>
              <path d={graphic.d + 'L1000 100H0Z'} fill={`url(#${id})`} />
              <path
                d={graphic.d}
                vectorEffect="non-scaling-stroke"
                stroke="var(--ac-ink)"
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </svg>
          <div
            className="absolute -top-[5px] -bottom-[6px] left-[var(--ac-x)] w-px -translate-x-1/2 bg-[linear-gradient(transparent,var(--ac-ink)_32%,var(--ac-ink)_68%,transparent)] opacity-[.64] pointer-events-none"
            aria-hidden="true"
          />
          <div
            className="absolute left-[var(--ac-x)] top-[var(--ac-y)] -translate-1/2 size-[10px] rounded-full bg-[var(--ac-ink)] shadow-[0_0_0_2px_var(--ac-base),0_0_0_6px_color-mix(in_srgb,var(--ac-ink)_18%,transparent)] pointer-events-none motion-safe:[transition:width_.18s_ease-out,height_.18s_ease-out] motion-safe:group-data-[engaged=true]:size-[12px]"
            aria-hidden="true"
          />
          {showRange &&
            labels.map(i => {
              const at = n === 1 ? 0.5 : i / (n - 1);
              return (
                <span
                  aria-hidden="true"
                  data-tick={at}
                  className="absolute top-[calc(100%+13px)] py-[4px] truncate pointer-events-none text-[color:var(--ac-muted)] max-w-[26%]"
                  key={i}
                  style={{ left: `${at * 100}%`, transform: `translateX(-${at * 100}%)`, opacity: 0 }}
                >
                  {data[i].label}
                </span>
              );
            })}
          <span
            data-stamp=""
            className="absolute top-[calc(100%+13px)] py-[4px] truncate pointer-events-none left-[clamp(12px,var(--ac-x),100%_-_12px)] -translate-x-1/2 text-[color:var(--ac-base)] bg-[light-dark(#18181b,#f0f0f1)] rounded-[7px] min-w-[49px] max-w-[42%] px-[7px] text-center font-[550]"
            aria-hidden="true"
          >
            {current.label}
          </span>
        </div>
        {showGrid && (
          <div
            className="flex flex-col justify-between text-end text-[color:var(--ac-muted)] -my-[7px]"
            aria-hidden="true"
          >
            {scale.map((v, i) => (
              <span key={i}>{compact.format(v)}</span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

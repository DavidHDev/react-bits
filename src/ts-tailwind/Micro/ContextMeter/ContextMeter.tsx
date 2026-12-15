'use client';
import { useId, useState, useRef, type CSSProperties } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowDown01Icon } from '@hugeicons/core-free-icons';

export interface ContextItem {
  label: string;
  tokens: number;
  color?: string;
}
export interface ContextMeterProps {
  items?: readonly ContextItem[];
  limit?: number;
  title?: string;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSelect?: (item: ContextItem | null) => void;
  segments?: number;
  showRemaining?: boolean;
  width?: number;
  radius?: number;
  duration?: number;
  color?: string;
  surfaceColor?: string;
  className?: string;
  style?: CSSProperties;
}

const examples = [
  { label: 'Conversation', tokens: 43200 },
  { label: 'Files', tokens: 24800 },
  { label: 'Tool calls', tokens: 10800 },
  { label: 'Instructions', tokens: 3120 }
];
const palette = ['#688dff', '#3ec8ab', '#ffb254', '#c68fff'];
const amount = (n: number) => (Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0);
const format = (n: number) => n.toLocaleString('en-US');

export default function ContextMeter({
  items = examples,
  limit = 128000,
  title = 'Context window',
  defaultOpen = false,
  onOpenChange,
  onSelect,
  segments = 48,
  showRemaining = true,
  width = 320,
  radius = 22,
  duration = 360,
  surfaceColor = 'light-dark(#f5f5f6, #19191b)',
  color = 'light-dark(#18181b, #fafafa)',
  className = '',
  style
}: ContextMeterProps = {}) {
  const [open, setOpen] = useState(defaultOpen);
  const [hover, setHover] = useState(-1);
  const [focused, setFocused] = useState(-1);
  const [pinned, setPinned] = useState(-1);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  const max = Math.max(1, amount(limit));
  const count = Math.max(16, Math.min(96, amount(segments)));
  const data = items.map((item, i) => ({
    ...item,
    tokens: amount(item.tokens),
    color: item.color ?? palette[i % palette.length]
  }));
  let total = 0;
  const ends = data.map(item => {
    total += item.tokens;
    return total / max;
  });
  const current = hover >= 0 ? hover : focused >= 0 ? focused : pinned;
  const chosen = data[current];
  const percentage = (value: number) => {
    const pct = Math.round((value / max) * 100);
    return pct > 999 ? '999%+' : `${pct}%`;
  };
  const over = total > max;
  const pctText = percentage(chosen?.tokens ?? total);
  const reduce = useReducedMotion();
  const time = reduce ? 0 : Math.max(0, duration) / 1000;
  const spring = time ? { type: 'spring' as const, duration: time, bounce: 0 } : { duration: 0 };
  const fade = { duration: time * 0.55 };
  const reset = () => {
    setHover(-1);
    setFocused(-1);
    setPinned(-1);
    if (pinned !== -1) onSelect?.(null);
  };
  const toggle = () => {
    if (open) reset();
    setOpen(!open);
    onOpenChange?.(!open);
  };
  const headline = chosen?.label ?? title;
  const caption = chosen ? `${format(chosen.tokens)} tokens` : `${format(total)} / ${format(max)} tokens`;
  return (
    <div
      className={`[--cm-muted:color-mix(in_srgb,var(--cm-ink)_68%,transparent)] [--cm-empty:color-mix(in_srgb,var(--cm-ink)_14%,transparent)] [--cm-alert:light-dark(#ba3538,#ff8888)] [--cm-inner:max(4px,calc(var(--cm-radius)_-_6px))] max-w-full flex justify-center [container-type:inline-size] [font-family:inherit] [color:var(--cm-ink)] tabular-nums ${className}`}
      style={
        { width, '--cm-ink': color, '--cm-bg': surfaceColor, '--cm-radius': `${radius}px`, ...style } as CSSProperties
      }
      onKeyDown={e => {
        if (e.key === 'Escape' && open) {
          e.preventDefault();
          toggle();
          button.current?.focus({ preventScroll: true });
        }
      }}
    >
      <motion.div
        initial={false}
        animate={{ width: open ? 'calc(100% + 0px)' : 'calc(0% + 168px)' }}
        transition={spring}
        className="box-border overflow-hidden rounded-[var(--cm-radius)] [background:var(--cm-bg)] p-[6px] max-w-full [box-shadow:0_0_0_1px_light-dark(#0000000c,transparent),_0_2px_3px_#0000000a,_0_10px_24px_-10px_#00000030]"
      >
        <button
          ref={button}
          type="button"
          className="box-border cursor-pointer touch-manipulation [-webkit-tap-highlight-color:transparent] border-0 m-0 [font-family:inherit] w-full flex gap-[12px] items-center [padding:6px_9px_6px_6px] [color:inherit] bg-transparent text-left rounded-[var(--cm-inner)] focus-visible:[outline:2px_solid_color-mix(in_srgb,currentColor_40%,transparent)] focus-visible:[outline-offset:1px]"
          aria-expanded={open}
          aria-controls={id}
          onClick={toggle}
          aria-label={`${title}, ${format(total)} of ${format(max)} tokens used${over ? ', over limit' : ''}`}
        >
          <motion.span
            className="relative grid place-items-center shrink-0"
            initial={false}
            animate={{ width: open ? 68 : 32, height: open ? 68 : 32 }}
            transition={spring}
            aria-hidden="true"
          >
            <svg viewBox="0 0 80 80" width="100%" height="100%">
              {Array.from({ length: count }, (_, i) => {
                const owner = ends.findIndex(end => end > (i + 0.5) / count);
                const segment = data[owner];
                const lit = chosen && owner === current;
                return (
                  <g key={i} transform={`rotate(${(360 * i) / count} 40 40)`}>
                    <motion.line
                      x1="40"
                      y1="3"
                      x2="40"
                      y2="12"
                      stroke={segment?.color ?? 'var(--cm-empty)'}
                      strokeWidth={Math.min(5, 138 / count)}
                      strokeLinecap="round"
                      initial={false}
                      animate={{ opacity: chosen && !lit ? 0.24 : 1, y2: lit ? 15 : open ? 12 : 14 }}
                      transition={{ duration: time * 0.5, delay: lit ? (time * 0.18 * i) / count : 0 }}
                    />
                  </g>
                );
              })}
            </svg>
            <motion.span
              className="absolute text-[13px] font-[600] tracking-[-.03em]"
              initial={false}
              animate={{ opacity: open ? 1 : 0, scale: open ? 1 : 0.6 }}
              transition={spring}
              style={{ color: over && !chosen ? 'var(--cm-alert)' : undefined }}
            >
              {pctText}
            </motion.span>
          </motion.span>
          <span className="relative grid items-center min-w-0 flex-1 tabular-nums">
            <motion.span
              className="absolute block [width:calc(100cqw_-_136px)]"
              initial={false}
              animate={{ opacity: open ? 1 : 0 }}
              transition={{ duration: time * 0.36, delay: open ? time * 0.26 : 0 }}
            >
              <span className="block font-[570] text-[14px] tracking-[-.025em] whitespace-nowrap leading-[20px] overflow-hidden text-ellipsis">
                {headline}
              </span>
              <span className="block overflow-hidden whitespace-nowrap text-ellipsis text-[12px] mt-[3px] [color:var(--cm-muted)] tracking-[-.016em] leading-[18px]">
                {caption}
              </span>
            </motion.span>
            <motion.span
              className="block font-[570] text-[14px] tracking-[-.025em] whitespace-nowrap leading-[20px] overflow-hidden text-ellipsis absolute max-w-full"
              style={{ color: over ? 'var(--cm-alert)' : undefined }}
              initial={false}
              animate={{ opacity: open ? 0 : 1 }}
              transition={{ duration: time * 0.24, delay: open ? 0 : time * 0.32 }}
            >
              {percentage(total)} used
            </motion.span>
          </span>
          <motion.span
            className="grid place-items-center shrink-0 [color:var(--cm-muted)]"
            initial={false}
            animate={{ rotate: open ? 180 : 0 }}
            transition={spring}
          >
            <HugeiconsIcon icon={ArrowDown01Icon} size={17} strokeWidth={1.85} aria-hidden="true" />
          </motion.span>
        </button>
        <motion.div
          className="grid [grid-template-columns:minmax(0,1fr)] overflow-hidden"
          aria-hidden={!open}
          id={id}
          initial={false}
          animate={{ gridTemplateRows: open ? '1fr' : '0fr', opacity: open ? 1 : 0 }}
          transition={{ ...spring, opacity: fade }}
          inert={!open}
        >
          <div className="overflow-hidden min-h-[0]">
            <div
              className="grid box-border gap-[2px] max-h-[232px] overflow-y-auto p-[5px] [width:calc(100cqw_-_12px)] rounded-[var(--cm-inner)] [background:light-dark(#fff,#101012)] mt-[5px] [box-shadow:inset_0_0_0_1px_light-dark(#0000000a,transparent)]"
              onPointerLeave={() => setHover(-1)}
            >
              {data.map((item, i) => (
                <button
                  key={i}
                  type="button"
                  className="box-border cursor-pointer touch-manipulation [-webkit-tap-highlight-color:transparent] border-0 m-0 [font-family:inherit] flex items-center gap-[9px] [padding:0_10px] min-w-0 h-[36px] [border-radius:max(3px,calc(var(--cm-inner)_-_5px))] [color:inherit] bg-transparent tracking-[-.01em] text-[13px] text-left tabular-nums motion-safe:[transition:background_160ms_ease] data-[active]:[background:color-mix(in_srgb,var(--cm-ink)_7%,transparent)] focus-visible:[outline:2px_solid_color-mix(in_srgb,currentColor_40%,transparent)] focus-visible:[outline-offset:1px]"
                  data-active={current === i ? '' : undefined}
                  aria-pressed={pinned === i}
                  onPointerMove={e => {
                    if (e.pointerType === 'mouse') setHover(i);
                  }}
                  onFocus={e => {
                    if (e.currentTarget.matches(':focus-visible')) setFocused(i);
                  }}
                  onBlur={() => setFocused(-1)}
                  onClick={() => {
                    const next = pinned === i ? -1 : i;
                    setPinned(next);
                    onSelect?.(items[next] ?? null);
                  }}
                >
                  <span className="w-[9px] h-[9px] shrink-0 rounded-[3px]" style={{ background: item.color }} />
                  <span className="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap flex-1">{item.label}</span>
                  <span className="flex w-[24%] h-[5px] rounded-[5px] [background:var(--cm-empty)] overflow-hidden">
                    <motion.span
                      initial={false}
                      animate={{
                        width: open ? `${Math.min(100, (item.tokens / max) * 100)}%` : '0%',
                        opacity: chosen && current !== i ? 0.45 : 1
                      }}
                      className="block h-full [border-radius:inherit]"
                      style={{ background: item.color }}
                      transition={{ ...spring, delay: open ? time * 0.045 * Math.min(i, 5) : 0 }}
                    />
                  </span>
                  <span className="min-w-[52px] [text-align:right] text-[12px] font-[500] tracking-[-.02em]">
                    {format(item.tokens)}
                  </span>
                </button>
              ))}
              {(!data.length || showRemaining || over) && (
                <div
                  className="flex justify-between items-center gap-[8px] [padding:9px_10px_8px] text-[12px] leading-[16px] [color:var(--cm-muted)]"
                  onPointerEnter={() => setHover(-1)}
                  style={{ color: over ? 'var(--cm-alert)' : undefined }}
                >
                  <span>{over ? 'Over limit' : 'Available'}</span>
                  <span>{format(Math.abs(max - total))} tokens</span>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}

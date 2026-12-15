'use client';
import { useId, useState, useRef, type CSSProperties } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowDown01Icon } from '@hugeicons/core-free-icons';
import './ContextMeter.css';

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
      className={`context-meter ${className}`}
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
        className="context-meter__panel"
      >
        <button
          ref={button}
          type="button"
          className="context-meter__toggle"
          aria-expanded={open}
          aria-controls={id}
          onClick={toggle}
          aria-label={`${title}, ${format(total)} of ${format(max)} tokens used${over ? ', over limit' : ''}`}
        >
          <motion.span
            className="context-meter__dial"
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
              className="context-meter__percent"
              initial={false}
              animate={{ opacity: open ? 1 : 0, scale: open ? 1 : 0.6 }}
              transition={spring}
              style={{ color: over && !chosen ? 'var(--cm-alert)' : undefined }}
            >
              {pctText}
            </motion.span>
          </motion.span>
          <span className="context-meter__reading">
            <motion.span
              className="context-meter__detail"
              initial={false}
              animate={{ opacity: open ? 1 : 0 }}
              transition={{ duration: time * 0.36, delay: open ? time * 0.26 : 0 }}
            >
              <span className="context-meter__name">{headline}</span>
              <span className="context-meter__sub">{caption}</span>
            </motion.span>
            <motion.span
              className="context-meter__name context-meter__compact"
              style={{ color: over ? 'var(--cm-alert)' : undefined }}
              initial={false}
              animate={{ opacity: open ? 0 : 1 }}
              transition={{ duration: time * 0.24, delay: open ? 0 : time * 0.32 }}
            >
              {percentage(total)} used
            </motion.span>
          </span>
          <motion.span
            className="context-meter__chevron"
            initial={false}
            animate={{ rotate: open ? 180 : 0 }}
            transition={spring}
          >
            <HugeiconsIcon icon={ArrowDown01Icon} size={17} strokeWidth={1.85} aria-hidden="true" />
          </motion.span>
        </button>
        <motion.div
          className="context-meter__clip"
          aria-hidden={!open}
          id={id}
          initial={false}
          animate={{ gridTemplateRows: open ? '1fr' : '0fr', opacity: open ? 1 : 0 }}
          transition={{ ...spring, opacity: fade }}
          inert={!open}
        >
          <div className="context-meter__body">
            <div className="context-meter__list" onPointerLeave={() => setHover(-1)}>
              {data.map((item, i) => (
                <button
                  key={i}
                  type="button"
                  className="context-meter__row"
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
                  <span className="context-meter__swatch" style={{ background: item.color }} />
                  <span className="context-meter__item">{item.label}</span>
                  <span className="context-meter__bar">
                    <motion.span
                      initial={false}
                      animate={{
                        width: open ? `${Math.min(100, (item.tokens / max) * 100)}%` : '0%',
                        opacity: chosen && current !== i ? 0.45 : 1
                      }}
                      className="context-meter__fill"
                      style={{ background: item.color }}
                      transition={{ ...spring, delay: open ? time * 0.045 * Math.min(i, 5) : 0 }}
                    />
                  </span>
                  <span className="context-meter__count">{format(item.tokens)}</span>
                </button>
              ))}
              {(!data.length || showRemaining || over) && (
                <div
                  className="context-meter__remaining"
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

'use client';
import { useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion, useSpring, useTransform } from 'motion/react';

export interface Chapter {
  title: string;
  start: number;
  thumbnail?: string;
}
export interface ChapterRailProps {
  chapters?: readonly Chapter[];
  duration?: number;
  value?: number;
  defaultValue?: number;
  onChange?: (seconds: number) => void;
  onCommit?: (seconds: number) => void;
  accentColor?: string;
  surfaceColor?: string;
  inkColor?: string;
  height?: number;
  gap?: number;
  thumbSize?: number;
  previewWidth?: number;
  showPreview?: boolean;
  showTime?: boolean;
  snap?: boolean;
  step?: number;
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
}
const sample: Chapter[] = [
  { title: 'First light', start: 0 },
  { title: 'In bloom', start: 30 },
  { title: 'Along the coast', start: 82 },
  { title: 'Blue hour', start: 128 },
  { title: 'After dark', start: 184 },
  { title: 'Moonrise', start: 212 }
];
const clock = (s: number) =>
  [
    Math.floor(s / 60),
    Math.floor(s % 60)
      .toString()
      .padStart(2, '0')
  ].join(':');
const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

export default function ChapterRail({
  chapters = sample,
  duration = 240,
  value,
  defaultValue = 53,
  onChange,
  onCommit,
  accentColor = '#91caff',
  surfaceColor = '#19191b',
  inkColor = '#fafafa',
  height = 7,
  gap = 4,
  thumbSize = 14,
  previewWidth = 148,
  showPreview = true,
  showTime = true,
  snap = true,
  step = 1,
  ariaLabel = 'Playback position',
  disabled = false,
  className = ''
}: ChapterRailProps) {
  const total = Math.max(0.001, duration);
  const size = Math.max(0.001, step);
  const parts = useMemo(() => {
    const list = chapters.filter(c => c.start >= 0 && c.start < total).sort((a, b) => a.start - b.start);
    if (!list.length || list[0].start > 0) list.unshift({ title: 'Intro', start: 0 });
    return list.filter((chapter, i) => !i || chapter.start !== list[i - 1].start);
  }, [chapters, total]);
  const [local, setLocal] = useState(defaultValue);
  const [hover, setHover] = useState<number | null>(null);
  const [focus, setFocus] = useState(false);
  const drag = useRef<number | null>(null);
  const reduced = useReducedMotion();
  const time = clamp(value ?? local, 0, total);
  const at = (s: number) => parts.reduce((current, c, i) => (c.start <= s ? i : current), 0);
  const index = at(time);
  const peek = clamp(hover ?? time, 0, total);
  const peekIndex = at(peek);
  const preview = parts[peekIndex];
  const visible = showPreview && !disabled && (hover !== null || focus);
  const follow = useSpring(0, { stiffness: 580, damping: 39, mass: 0.72 });
  const left = useTransform(follow, v => `clamp(var(--chapter-half), ${v}%, 100% - var(--chapter-half))`);
  const previewAt = (seconds: number) => {
    const percent = (100 * seconds) / total;
    if (reduced || hover === null) follow.jump(percent);
    else follow.set(percent);
    setHover(seconds);
  };
  const seek = (seconds: number, done: boolean) => {
    if (value === undefined) setLocal(seconds);
    if (seconds !== time) onChange?.(seconds);
    if (done) onCommit?.(seconds);
  };
  const locate = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = clamp((event.clientX - rect.left) / rect.width, 0, 1) * total;
    if (x === total || x === 0) return x;
    const near = snap && parts.find(c => (Math.abs(x - c.start) * rect.width) / total < 5);
    return near ? near.start : clamp(+(Math.round(x / size) * size).toFixed(5), 0, total);
  };
  const keyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const keys: Record<string, number> = {
      ArrowLeft: time - size,
      ArrowRight: time + size,
      ArrowUp: time + size,
      ArrowDown: time - size,
      Home: 0,
      End: total,
      PageUp: parts[Math.min(parts.length - 1, index + 1)].start,
      PageDown: parts[Math.max(index - 1, 0)].start
    };
    if (event.key === 'Escape') {
      setFocus(false);
      setHover(null);
      return;
    }
    if (!Object.prototype.hasOwnProperty.call(keys, event.key)) return;
    event.preventDefault();
    const next = clamp(+keys[event.key].toFixed(5), 0, total);
    setHover(null);
    setFocus(true);
    seek(next, true);
  };
  return (
    <div
      className={`relative box-border w-full max-w-[366px] outline-offset-2 has-[:focus-visible]:[outline:1px_solid_color-mix(in_srgb,var(--chapter-ink)_36%,transparent)] select-none rounded-[21px] px-[18px] pt-[15px] pb-[6px] bg-[var(--chapter-surface)] [color:var(--chapter-ink)] tabular-nums [font-family:inherit] shadow-[inset_0_0_0_1px_light-dark(#0001,transparent),0_4px_14px_#0001] ${className}`}
      style={
        {
          '--chapter-ink': inkColor,
          '--chapter-surface': surfaceColor,
          '--chapter-accent': accentColor,
          '--chapter-width': `${previewWidth}px`,
          '--chapter-half': `min(50%, ${previewWidth / 2}px)`,
          opacity: disabled ? 0.48 : 1
        } as CSSProperties
      }
    >
      <AnimatePresence>
        {visible && (
          <motion.div
            key="preview"
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[calc(100%+9px)] z-[1] box-border w-[var(--chapter-width)] max-w-full -translate-x-1/2 origin-bottom rounded-[15px] bg-[var(--chapter-surface)] p-[5px] shadow-[inset_0_0_0_1px_light-dark(#0001,transparent),0_6px_18px_#0002]"
            initial={{ opacity: 0, y: reduced ? 0 : 6, scale: reduced ? 1 : 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: reduced ? 0 : 4, scale: reduced ? 1 : 0.97 }}
            transition={{ duration: reduced ? 0 : 0.15, ease: 'easeOut' }}
            style={{
              left:
                hover === null
                  ? `clamp(var(--chapter-half), ${(100 * time) / total}%, 100% - var(--chapter-half))`
                  : left
            }}
          >
            {preview.thumbnail && (
              <div className="aspect-video overflow-hidden rounded-[10px]">
                <motion.img
                  className="block size-full object-cover"
                  key={preview.thumbnail}
                  alt=""
                  src={preview.thumbnail}
                  initial={{ opacity: 0.35, scale: reduced ? 1 : 1.04 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: reduced ? 0 : 0.18 }}
                />
              </div>
            )}
            <div className="flex items-center gap-[5px] px-[6px] pt-[8px] pb-[4px] text-[12px] leading-[1.25] tracking-[-0.018em]">
              <span className="flex-1 truncate font-[540]">{preview.title}</span>
              <span className="whitespace-nowrap text-[0.93em] font-[450]">{clock(peek)}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="flex items-center gap-[10px] text-[14px] leading-[1.25] tracking-[-0.02em]">
        {parts[index].thumbnail ? (
          <img
            className="block h-[30px] w-[44px] shrink-0 rounded-[8px] object-cover"
            alt=""
            src={parts[index].thumbnail}
          />
        ) : (
          <span className="grid size-[30px] place-items-center rounded-[8px] text-[12px] font-semibold [background:color-mix(in_srgb,var(--chapter-ink)_8%,transparent)]">
            {String(index + 1).padStart(2, '0')}
          </span>
        )}
        <motion.span
          className="flex-1 truncate font-[540]"
          key={index}
          initial={{ opacity: reduced ? 1 : 0.5, y: reduced ? 0 : 3 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduced ? 0 : 0.16 }}
        >
          {parts[index].title}
        </motion.span>
        {showTime && (
          <span className="whitespace-nowrap text-[0.93em] font-[450]">
            {clock(time)}
            <span className="opacity-60"> / {clock(total)}</span>
          </span>
        )}
      </div>
      <div
        className="relative flex h-[42px] cursor-pointer touch-pan-y items-center rounded-[10px] outline-none aria-disabled:cursor-not-allowed"
        role="slider"
        aria-label={ariaLabel}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={time}
        aria-valuetext={`${parts[index].title}, ${clock(time)} of ${clock(total)}`}
        aria-disabled={disabled}
        tabIndex={disabled ? -1 : 0}
        onKeyDown={keyDown}
        onFocus={e => setFocus(e.currentTarget.matches(':focus-visible'))}
        onBlur={() => setFocus(false)}
        onPointerDown={e => {
          if (disabled || !e.isPrimary || e.button !== 0) return;
          drag.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          e.currentTarget.focus({ preventScroll: true });
          setFocus(false);
          const next = locate(e);
          previewAt(next);
          seek(next, false);
        }}
        onPointerMove={e => {
          if (disabled || !e.isPrimary) return;
          const next = locate(e);
          if (e.pointerType !== 'touch' || drag.current === e.pointerId) previewAt(next);
          if (drag.current === e.pointerId) seek(next, false);
        }}
        onPointerLeave={() => {
          if (drag.current === null) setHover(null);
        }}
        onPointerUp={e => {
          if (drag.current !== e.pointerId) return;
          drag.current = null;
          if (!disabled) seek(locate(e), true);
          if (e.pointerType !== 'mouse') setHover(null);
        }}
        onLostPointerCapture={e => {
          if (drag.current === e.pointerId) {
            drag.current = null;
            setHover(null);
          }
        }}
      >
        <div className="flex w-full items-center">
          {parts.map((part, i) => {
            const span = (parts[i + 1]?.start ?? total) - part.start;
            const hot = !disabled && (hover !== null || focus) && peekIndex === i;
            return (
              <motion.span
                className="absolute min-w-0 overflow-hidden rounded-full [background:color-mix(in_srgb,var(--chapter-ink)_16%,transparent)]"
                key={part.start}
                initial={false}
                animate={{ height: height + (hot ? 4 : 0) }}
                transition={{ duration: reduced ? 0 : 0.14 }}
                style={{
                  left: `${(100 * part.start) / total}%`,
                  width: `${(100 * span) / total}%`,
                  clipPath: `inset(0 ${i === parts.length - 1 ? 0 : gap / 2}px 0 ${i === 0 ? 0 : gap / 2}px round 99px)`
                }}
              >
                <span
                  className="absolute inset-y-0 left-0 bg-[var(--chapter-accent)]"
                  style={{ width: `${100 * clamp((time - part.start) / span, 0, 1)}%` }}
                />
                {hot && (
                  <span
                    className="absolute inset-y-0 left-0 bg-[var(--chapter-ink)] opacity-[0.22]"
                    style={{ width: `${100 * clamp((peek - part.start) / span, 0, 1)}%` }}
                  />
                )}
              </motion.span>
            );
          })}
        </div>
        <motion.span
          className="pointer-events-none absolute -translate-x-1/2 rounded-full bg-[var(--chapter-accent)] shadow-[0_1px_4px_#0003]"
          style={{ width: thumbSize, height: thumbSize, left: `${(100 * time) / total}%` }}
          initial={false}
          animate={{ scale: !reduced && !disabled && (hover !== null || focus) ? 1.21 : 1 }}
          transition={{ type: 'spring', stiffness: 470, damping: 27 }}
        />
        {hover !== null && !disabled && (
          <span
            className="pointer-events-none absolute w-[2px] -translate-x-1/2 rounded-full bg-[var(--chapter-ink)]"
            style={{ left: `${(100 * peek) / total}%`, height: height + 5 }}
          />
        )}
      </div>
    </div>
  );
}

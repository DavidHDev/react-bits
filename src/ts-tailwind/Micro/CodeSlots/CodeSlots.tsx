'use client';

import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  animate,
  motion,
  motionValue,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionStyle,
  type MotionValue
} from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Tick02Icon } from '@hugeicons/core-free-icons';

const STYLE = '@keyframes code-slots-blink{0%,42%,100%{opacity:1}56%,86%{opacity:0}}';

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];
const CHECK_RISE = 6;
const SINK_FADE = 0.6;

export type CodeSlotsStatus = 'idle' | 'error' | 'success';

export interface CodeSlotsProps {
  length?: number;
  value?: string;
  defaultValue?: string;
  onChange?: (code: string) => void;
  onComplete?: (code: string) => void;
  status?: CodeSlotsStatus;
  mask?: boolean;
  caret?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  accentColor?: string;
  inkColor?: string;
  slotColor?: string;
  digitColor?: string;
  dangerColor?: string;
  slotSize?: number;
  gap?: number;
  radius?: number;
  bounce?: number;
  settle?: number;
  rise?: number;
  cascade?: number;
  ariaLabel?: string;
  className?: string;
}

interface Live {
  settle: number;
  bounce: number;
  cascade: number;
  reduce: boolean | null;
}

interface SlotProps {
  mv: MotionValue<number>;
  merge: MotionValue<number>;
  delay: number;
  char: string;
  active: boolean;
  rise: number;
  sink: number;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const digitsOf = (raw: string | undefined) => String(raw ?? '').replace(/\D/g, '');
const toSlots = (raw: string | undefined, n: number) => {
  const d = digitsOf(raw).slice(0, n);
  return Array.from({ length: n }, (_, i) => d[i] ?? '');
};
const firstEmptyOf = (slots: string[]) => {
  const i = slots.indexOf('');
  return i === -1 ? slots.length - 1 : i;
};
const isFull = (slots: string[]) => slots.every(Boolean);

const CodeSlots: React.FC<CodeSlotsProps> = ({
  length = 6,
  value,
  defaultValue = '',
  onChange,
  onComplete,
  status = 'idle',
  mask = false,
  caret = true,
  disabled = false,
  autoFocus = false,
  accentColor = '#76dcb4',
  inkColor = '#f5f5f5',
  slotColor = '#171719',
  digitColor = '#fafafa',
  dangerColor = '#ff8585',
  slotSize = 44,
  gap = 5,
  radius = 12,
  bounce = 0.2,
  settle = 0.3,
  rise = 8,
  cascade = 20,
  ariaLabel = 'One-time code',
  className = ''
}) => {
  const uid = useId();
  const reduce = useReducedMotion();
  const inputRef = useRef<HTMLInputElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const [slots, setSlots] = useState(() => toSlots(value ?? defaultValue, length));
  const [active, setActive] = useState(() => firstEmptyOf(slots));
  const [focused, setFocused] = useState(false);
  const [veiled, setVeiled] = useState(status === 'success');
  const activeMv = useMotionValue(active);
  const openMv = useMotionValue(status === 'success' ? 1 : 0);
  const checkMv = useMotionValue(status === 'success' ? 1 : 0);
  const glide = useRef<Set<number>>(new Set());
  const target = useRef<number[]>([]);
  const draining = useRef(false);
  const statusRef = useRef(status);
  const emitted = useRef(digitsOf(value ?? defaultValue).slice(0, length));
  const slotsRef = useRef(slots);
  slotsRef.current = slots;
  const live = useRef<Live>({} as Live);
  live.current = { settle, bounce, cascade, reduce };

  const mvs = useMemo(() => Array.from({ length }, (_, i) => motionValue(slotsRef.current[i] ? 1 : 0)), [length]);
  const shake = useMotionValue(0);
  const pitch = slotSize + gap;
  const height = Math.round(slotSize * 1.18);
  const drive = useCallback(
    (i: number, to: number, delayMs = 0) => {
      const mv = mvs[i];
      if (!mv) return;
      target.current[i] = to;
      const L = live.current;
      if (L.reduce) {
        mv.jump(to);
        return;
      }
      animate(mv, to, { type: 'spring', duration: L.settle, bounce: L.bounce, delay: delayMs / 1000 });
    },
    [mvs]
  );
  const land = useCallback(
    (i: number, delayMs = 0) => {
      if (mvs[i].get() > 0) mvs[i].jump(0);
      drive(i, 1, delayMs);
    },
    [mvs, drive]
  );
  const moveActive = useCallback(
    (next: number, crossed: number[]) => {
      crossed.forEach(j => glide.current.add(j));
      activeMv.jump(next);
      setActive(next);
    },
    [activeMv]
  );
  const jumpActive = useCallback(
    (next: number) => {
      glide.current.clear();
      activeMv.jump(next);
      setActive(next);
    },
    [activeMv]
  );

  const caretX = useTransform(() => {
    const a = activeMv.get();
    let x = a;
    for (let j = 0; j < mvs.length; j++) {
      const h = clamp01(mvs[j].get());
      if (!glide.current.has(j)) continue;
      const to = target.current[j];
      if (to === undefined || h === clamp01(to)) {
        glide.current.delete(j);
        continue;
      }
      x += j < a ? h - 1 : h;
    }
    return Math.min(Math.max(x, 0), mvs.length - 1);
  });
  const caretLeft = useTransform(
    caretX,
    (x: number) => `calc((100% + var(--cs-gap)) * ${(x + 0.5) / length} - var(--cs-gap) / 2 - 0.75px)`
  );
  const cellsOpacity = useTransform(openMv, [0, 0.52, 1], [1, 1, 0]);
  const cellGap = useTransform(openMv, t => `calc(var(--cs-gap) * ${1 - clamp01(t)})`);
  const checkTransform = useTransform(
    checkMv,
    (c: number) => `translateY(${(1 - c) * CHECK_RISE}px) scale(${0.85 + 0.15 * Math.max(c, 0)})`
  );
  const checkOpacity = useTransform(checkMv, clamp01);

  const commit = useCallback(
    (next: string[]) => {
      const prev = slotsRef.current;
      slotsRef.current = next;
      setSlots(next);
      const code = next.join('');
      emitted.current = code;
      onChange?.(code);
      if (!isFull(prev) && isFull(next)) onComplete?.(code);
    },
    [onChange, onComplete]
  );

  const insert = (raw: string, from = active) => {
    if (isFull(slotsRef.current)) return;
    const digits = digitsOf(raw);
    if (!digits) return;
    const next = [...slotsRef.current];
    const crossed: number[] = [];
    const step = reduce ? 0 : cascade;
    let i = from;
    for (const ch of digits) {
      if (i >= length) break;
      next[i] = ch;
      land(i, (i - from) * step);
      crossed.push(i);
      i += 1;
    }
    if (!crossed.length) return;
    commit(next);
    moveActive(Math.min(i, length - 1), crossed);
  };
  const clearSlot = (i: number, stepBack = false) => {
    if (!slotsRef.current[i]) {
      if (stepBack) jumpActive(i);
      return;
    }
    const next = [...slotsRef.current];
    next[i] = '';
    drive(i, 0);
    commit(next);
    if (stepBack) moveActive(i, [i]);
  };

  const busy = disabled || status === 'success';
  const backspace = () => {
    if (slots[active]) clearSlot(active);
    else if (active > 0) clearSlot(active - 1, true);
  };
  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (busy || draining.current || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (/^[0-9]$/.test(k)) {
      e.preventDefault();
      insert(k);
    } else if (k === 'Backspace') {
      e.preventDefault();
      backspace();
    } else if (k === 'Delete') {
      e.preventDefault();
      clearSlot(active);
    } else if (k === 'ArrowLeft') {
      e.preventDefault();
      jumpActive(Math.max(active - 1, 0));
    } else if (k === 'ArrowRight') {
      e.preventDefault();
      jumpActive(Math.min(active + 1, length - 1));
    } else if (k === 'Home') {
      e.preventDefault();
      jumpActive(0);
    } else if (k === 'End') {
      e.preventDefault();
      jumpActive(length - 1);
    }
  };
  const onPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    if (busy || draining.current) return;
    e.preventDefault();
    const digits = digitsOf(e.clipboardData.getData('text'));
    insert(digits, digits.length >= length ? 0 : active);
  };
  const onInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (busy || draining.current) return;
    const input = e.nativeEvent as InputEvent;
    if (input.inputType === 'deleteContentBackward') return backspace();
    if (input.inputType === 'deleteContentForward') return clearSlot(active);
    const digits = digitsOf(input.data ?? e.target.value);
    insert(digits, digits.length >= length ? 0 : active);
  };
  const onRowMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.preventDefault();
    const row = rowRef.current;
    if (row && !draining.current && status !== 'success') {
      const rect = row.getBoundingClientRect();
      const zoom = rect.width / (row.offsetWidth || rect.width) || 1;
      const slotPitch = (row.offsetWidth + gap) / length;
      const i = Math.floor(((e.clientX - rect.left) / zoom + gap / 2) / slotPitch);
      jumpActive(Math.max(0, Math.min(i, firstEmptyOf(slotsRef.current))));
    }
    inputRef.current?.focus();
  };

  useLayoutEffect(() => {
    glide.current.clear();
    target.current = [];
    const next = Array.from({ length }, (_, i) => slotsRef.current[i] ?? '');
    slotsRef.current = next;
    setSlots(next);
    jumpActive(firstEmptyOf(next));
    const code = next.join('');
    if (code !== emitted.current) {
      emitted.current = code;
      onChange?.(code);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [length]);

  useLayoutEffect(() => {
    if (value === undefined) return;
    const clean = digitsOf(value).slice(0, length);
    if (clean === emitted.current) return;
    emitted.current = clean;
    const prev = slotsRef.current;
    const next = toSlots(clean, length);
    const hidden = statusRef.current === 'success';
    const landing: number[] = [];
    const leaving: number[] = [];
    next.forEach((ch, i) => {
      if (ch === prev[i]) return;
      (ch ? landing : leaving).push(i);
    });
    const step = live.current.reduce || hidden ? 0 : live.current.cascade;
    landing.forEach((i, k) => land(i, k * step));
    leaving.reverse().forEach((i, k) => {
      if (hidden) {
        target.current[i] = 0;
        mvs[i].jump(0);
      } else drive(i, 0, k * step);
    });
    slotsRef.current = next;
    setSlots(next);
    moveActive(firstEmptyOf(next), [...landing, ...leaving]);
    if (!isFull(prev) && isFull(next)) onComplete?.(clean);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, length]);

  useLayoutEffect(() => {
    const success = status === 'success';
    statusRef.current = status;
    const goal = success ? 1 : 0;
    if (reduce || (openMv.get() === goal && checkMv.get() === goal)) {
      openMv.jump(goal);
      checkMv.jump(goal);
      setVeiled(success);
      return;
    }
    setVeiled(true);
    const check = animate(
      checkMv,
      goal,
      success
        ? { type: 'spring', duration: 0.36, bounce: live.current.bounce, delay: 0.22 }
        : { duration: 0.12, ease: EASE_OUT }
    );
    const merge = animate(openMv, goal, {
      duration: success ? 0.34 : 0.22,
      ease: success ? [0.4, 0, 0.2, 1] : EASE_OUT,
      delay: success ? 0 : 0.04,
      onComplete: () => setVeiled(success)
    });
    return () => {
      merge.stop();
      check.stop();
    };
  }, [status, reduce, openMv, checkMv]);

  useLayoutEffect(() => {
    if (status !== 'error') return;
    const filled = slotsRef.current
      .map((c, i) => (c ? i : -1))
      .filter(i => i >= 0)
      .reverse();
    if (!filled.length) return;
    draining.current = true;
    const { reduce, cascade, settle } = live.current;
    const hold = reduce ? 300 : 180;
    if (!reduce) {
      animate(shake, [0, -4, 3, -2, 1, 0], { duration: 0.28, ease: 'easeInOut' });
      filled.forEach((i, k) => drive(i, 0, hold + k * cascade));
    }
    jumpActive(0);
    const timer = setTimeout(
      () => {
        draining.current = false;
        filled.forEach(i => mvs[i].jump(0));
        commit(Array.from({ length }, () => ''));
      },
      hold + (reduce ? 0 : (filled.length - 1) * cascade + settle * 1000)
    );
    return () => {
      clearTimeout(timer);
      shake.jump(0);
      if (!draining.current) return;
      draining.current = false;
      mvs.forEach((mv, i) => mv.jump(slotsRef.current[i] ? 1 : 0));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, length]);
  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  const view = slots.length === length ? slots : Array.from({ length }, (_, i) => slots[i] ?? '');
  const editing = focused && !busy && !veiled && status === 'idle';
  const showCaret = caret && editing && !view[active];

  return (
    <motion.div
      className={`relative inline-block max-w-[calc(100%-24px)] box-border p-[5px] rounded-[calc(var(--cs-radius)+5px)] [background:color-mix(in_srgb,var(--cs-slot)_94%,var(--cs-ink)_6%)] shadow-[inset_0_0_0_1px_light-dark(rgb(0_0_0/6%),transparent),0_3px_8px_rgb(0_0_0/6%)] data-[focused]:[outline:1px_solid_color-mix(in_srgb,var(--cs-ink)_18%,transparent)] data-[focused]:outline-offset-1 data-[disabled]:opacity-50 data-[disabled]:cursor-not-allowed ${className}`}
      data-focused={editing ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      style={
        {
          width: length * pitch - gap + 10,
          x: shake,
          '--cs-accent': accentColor,
          '--cs-ink': inkColor,
          '--cs-slot': slotColor,
          '--cs-digit': digitColor,
          '--cs-danger': dangerColor,
          '--cs-height': `${height}px`,
          '--cs-gap': `${gap}px`,
          '--cs-radius': `${Math.min(radius, slotSize / 2)}px`,
          '--cs-font': `${Math.round(slotSize * 0.5)}px`
        } as MotionStyle
      }
    >
      <style>{STYLE}</style>
      <div
        ref={rowRef}
        className="group/row relative isolate overflow-hidden rounded-[var(--cs-radius)] cursor-text touch-manipulation [-webkit-tap-highlight-color:transparent] data-[status=success]:cursor-default data-[disabled]:cursor-not-allowed"
        data-status={status}
        data-disabled={disabled ? '' : undefined}
        onMouseDown={onRowMouseDown}
      >
        <input
          ref={inputRef}
          className="absolute inset-0 z-[4] w-full m-0 cursor-[inherit] appearance-none border-0 bg-transparent p-0 text-[16px] text-transparent opacity-0 outline-0 [caret-color:transparent]"
          type={mask ? 'password' : 'text'}
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          value={view.join('')}
          aria-label={ariaLabel}
          aria-invalid={status === 'error'}
          aria-describedby={`${uid}-count`}
          disabled={disabled}
          readOnly={status === 'success' || isFull(view)}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          onChange={onInput}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
        <motion.div className="flex gap-[var(--cs-gap)]" style={{ opacity: cellsOpacity, gap: cellGap }}>
          {view.map((ch, i) => (
            <Slot
              key={i}
              mv={mvs[i]}
              merge={openMv}
              delay={(0.28 * i) / Math.max(length - 1, 1)}
              char={mask && ch ? '•' : ch}
              active={editing && i === active}
              rise={rise}
              sink={Math.round(height * 0.36)}
            />
          ))}
        </motion.div>
        <motion.span
          className="pointer-events-none absolute inset-0 grid place-items-center [background:color-mix(in_srgb,var(--cs-accent)_9%,var(--cs-slot))] [color:var(--cs-accent)]"
          aria-hidden="true"
          style={{ opacity: openMv }}
        >
          <motion.span className="grid place-items-center" style={{ transform: checkTransform, opacity: checkOpacity }}>
            <HugeiconsIcon icon={Tick02Icon} size={Math.round(slotSize * 0.6)} strokeWidth={2.2} />
          </motion.span>
        </motion.span>
        <motion.span
          className="pointer-events-none absolute top-[28%] h-[44%] w-[1.5px] opacity-0 data-[show]:opacity-100"
          aria-hidden="true"
          data-show={showCaret ? '' : undefined}
          style={{ left: caretLeft }}
        >
          <span
            key={active}
            className="block h-full w-full bg-[var(--cs-ink)] animate-[code-slots-blink_1s_linear_infinite] motion-reduce:animate-none"
          />
        </motion.span>
      </div>
      <span id={`${uid}-count`} className="sr-only" aria-live="polite">
        {status === 'success'
          ? 'Code accepted'
          : status === 'error'
            ? 'Code rejected. Try again.'
            : `${view.filter(Boolean).length} of ${length} digits entered`}
      </span>
    </motion.div>
  );
};

function Slot({ mv, merge, delay, char, active, rise, sink }: SlotProps) {
  const [shown, setShown] = useState(char);
  if (char && char !== shown) setShown(char);
  const drop = useTransform(() => clamp01((merge.get() - delay) / (1 - delay)));
  const lift = useTransform(() => `translateY(${(1 - mv.get()) * rise + drop.get() * sink}px)`);
  const ink = useTransform(() => clamp01(mv.get()) * (1 - clamp01(drop.get() / SINK_FADE)));
  return (
    <span
      className="relative h-[var(--cs-height)] min-w-0 flex-1 overflow-hidden rounded-[var(--cs-radius)] select-none shadow-[inset_0_0_0_1px_light-dark(rgb(0_0_0/7%),transparent)] bg-[var(--cs-slot)] [color:var(--cs-digit)] [transition:background-color_140ms_ease,color_100ms_ease] motion-reduce:transition-none data-[filled]:[background-color:color-mix(in_srgb,var(--cs-ink)_1%,var(--cs-slot))] data-[active]:[background-color:color-mix(in_srgb,var(--cs-ink)_11%,var(--cs-slot))] group-data-[status=error]/row:[background-color:color-mix(in_srgb,var(--cs-danger)_12%,var(--cs-slot))] group-data-[status=error]/row:[color:var(--cs-danger)]"
      data-active={active ? '' : undefined}
      data-filled={char && !active ? '' : undefined}
      aria-hidden="true"
    >
      {!active && !char && (
        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[22%] h-[2px] rounded-[2px] bg-[var(--cs-ink)] opacity-[0.24]" />
      )}
      {shown ? (
        <motion.span
          className="absolute inset-0 grid place-items-center text-[length:var(--cs-font)] leading-none font-[550] tabular-nums [font-family:inherit]"
          style={{ transform: lift, opacity: ink }}
        >
          {shown}
        </motion.span>
      ) : null}
    </span>
  );
}

export default CodeSlots;

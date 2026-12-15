'use client';
import { useState, useRef, useMemo, useLayoutEffect, type CSSProperties } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Undo02Icon,
  Tick02Icon,
  Cancel01Icon,
  QuillWrite01Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon
} from '@hugeicons/core-free-icons';

export interface RewriteDiffProps {
  original?: string;
  suggestion?: string;
  title?: string;
  onChange?: (text: string, remaining: number) => void;
  onComplete?: (text: string) => void;
  addedColor?: string;
  removedColor?: string;
  surfaceColor?: string;
  color?: string;
  width?: number;
  radius?: number;
  duration?: number;
  fontSize?: number;
  strikeThrough?: boolean;
  className?: string;
  style?: CSSProperties;
}

type Edit = { id: number; accept: boolean };
type Part = { before: string; after: string; id: number };

const tokens = (text: string) => text.match(/\s+|[\p{L}\p{N}\p{M}]+(?:['’][\p{L}\p{N}\p{M}]+)*|[^\s]/gu) ?? [];

function compare(original: string, suggestion: string) {
  const a = tokens(original),
    b = tokens(suggestion);
  const parts: Part[] = [];
  let count = 0;
  const push = (before: string, after: string) => {
    const changed = before !== after;
    const last = parts[parts.length - 1];
    if (last && (changed ? last.id >= 0 : last.id < 0)) {
      last.before += before;
      last.after += after;
    } else if (changed && last && parts.length > 1 && !last.before.trim()) {
      const prev = parts[parts.length - 2];
      prev.before += last.before + before;
      prev.after += last.before + after;
      parts.pop();
    } else {
      parts.push({ before, after, id: changed ? count++ : -1 });
    }
  };
  let i = 0,
    j = 0,
    m = a.length,
    n = b.length;
  while (i < m && j < n && a[i] === b[j]) {
    i++;
    j++;
  }
  if (i) push(a.slice(0, i).join(''), b.slice(0, j).join(''));
  while (m > i && n > j && a[m - 1] === b[n - 1]) {
    m--;
    n--;
  }
  const cols = n - j + 1,
    rows = m - i + 1;
  if (rows * cols > 1000000 || i === m || j === n) {
    if (i < m || j < n) push(a.slice(i, m).join(''), b.slice(j, n).join(''));
  } else {
    const lengths = new Uint32Array(rows * cols);
    const at = (x: number, y: number) => (m - x) * cols + n - y;
    for (let x = m - 1; x >= i; x--) {
      for (let y = n - 1; y >= j; y--) {
        lengths[at(x, y)] =
          a[x] === b[y] ? 1 + lengths[at(x + 1, y + 1)] : Math.max(lengths[at(x + 1, y)], lengths[at(x, y + 1)]);
      }
    }
    while (i < m || j < n) {
      if (i < m && j < n && a[i] === b[j]) push(a[i++], b[j++]);
      else if (j === n || (i < m && lengths[at(i + 1, j)] >= lengths[at(i, j + 1)])) push(a[i++], '');
      else push('', b[j++]);
    }
  }
  if (m < a.length) push(a.slice(m).join(''), b.slice(n).join(''));
  return { parts, count };
}

export default function RewriteDiff({
  original = 'We can meet on Friday to review the design.',
  suggestion = 'We can meet on Thursday to finalize the design.',
  title = 'Suggested edits',
  onChange,
  onComplete,
  addedColor = 'light-dark(#08714b, #70e1ac)',
  removedColor = 'light-dark(#b82838, #fc8d92)',
  surfaceColor = 'light-dark(#f5f5f6, #19191b)',
  color = 'light-dark(#18181b, #fafafa)',
  width = 408,
  radius = 22,
  duration = 260,
  fontSize = 16,
  strikeThrough = true,
  className = '',
  style
}: RewriteDiffProps = {}) {
  const { parts, count } = useMemo(() => compare(original, suggestion), [original, suggestion]);
  const [review, setReview] = useState<{ parts: Part[]; history: Edit[]; active: number }>({
    parts,
    history: [],
    active: 0
  });
  if (review.parts !== parts) setReview({ parts, history: [], active: 0 });
  const { history, active } = review;
  const decisions = new Map(history.map(edit => [edit.id, edit.accept]));
  const pending = Array.from({ length: count }, (_, i) => i).filter(i => !decisions.has(i));
  const index = pending.indexOf(active);
  const complete = pending.length === 0;
  const reduced = useReducedMotion();
  const time = reduced ? 0 : Math.max(duration, 0) / 1000;
  const spring = time ? { type: 'spring' as const, duration: time, bounce: 0.09 } : { duration: 0 };
  const fade = { duration: time * 0.55 };
  const undo = useRef<HTMLButtonElement>(null);
  const accept = useRef<HTMLButtonElement>(null);
  const focus = useRef(false);
  useLayoutEffect(() => {
    if (!focus.current) return;
    focus.current = false;
    (complete ? undo : accept).current?.focus({ preventScroll: true });
  }, [complete, history]);

  const move = (id: number) => setReview({ ...review, active: id });
  const step = (dir: number) => move(pending[(index + dir + pending.length) % pending.length]);
  const commit = (next: Edit[], id: number) => {
    const accepted = new Set(next.filter(edit => edit.accept).map(edit => edit.id));
    const text = parts.map(part => (accepted.has(part.id) ? part.after : part.before)).join('');
    focus.current = next.length === count || next.length === 0 || complete;
    setReview({ parts, history: next, active: id });
    onChange?.(text, count - next.length);
    if (next.length === count) onComplete?.(text);
  };
  const decide = (accept: boolean) => {
    if (complete) return;
    commit([...history, { id: active, accept }], pending[index + 1] ?? pending[0]);
  };
  const revert = () => {
    const last = history[history.length - 1];
    if (last) commit(history.slice(0, -1), last.id);
  };
  const icon = (glyph: typeof Tick02Icon, size = 17) => (
    <HugeiconsIcon icon={glyph} size={size} strokeWidth={1.85} aria-hidden="true" />
  );
  return (
    <div
      className={`[--rd-inner:max(4px,calc(var(--rd-radius)_-_6px))] [--rd-soft:light-dark(#fff,#2c2c30)] [--rd-muted:color-mix(in_srgb,var(--rd-ink)_68%,transparent)] box-border max-w-full p-[6px] rounded-[var(--rd-radius)] [background:var(--rd-bg)] [box-shadow:0_0_0_1px_light-dark(#0000000c,transparent),_0_2px_3px_#0000000a,_0_10px_24px_-10px_#00000030] [color:var(--rd-ink)] [font-family:inherit] leading-[1.4] tracking-[-.015em] ${className}`}
      style={
        {
          '--rd-bg': surfaceColor,
          '--rd-ink': color,
          '--rd-added': addedColor,
          '--rd-removed': removedColor,
          '--rd-radius': `${radius}px`,
          width,
          ...style
        } as CSSProperties
      }
      role="group"
      aria-label={title}
      onKeyDown={e => {
        if (!complete && pending.length > 1 && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
          e.preventDefault();
          step(e.key === 'ArrowRight' ? 1 : -1);
        }
      }}
    >
      <div className="flex items-center justify-between gap-[6px] [padding:3px_4px_8px_11px] min-h-[32px]">
        <span
          className="flex gap-[7px] items-center text-[14px] font-[550] tracking-[-.02em] [overflow-wrap:anywhere]"
          role="status"
        >
          {icon(complete ? Tick02Icon : QuillWrite01Icon, 18)}{' '}
          {complete ? (count ? 'Edits reviewed' : 'No changes') : title}
        </span>
        {!complete && (
          <div className="flex items-center [color:var(--rd-muted)]">
            <button
              type="button"
              className="box-border cursor-pointer touch-manipulation [-webkit-tap-highlight-color:transparent] p-0 border-0 m-0 [font-family:inherit] flex items-center justify-center gap-[5px] font-[530] tracking-[-.015em] text-[13px] motion-safe:[transition:filter_140ms_ease,_transform_150ms_ease,_color_180ms_ease,_background_180ms_ease] hover:[filter:brightness(1.09)] motion-safe:active:[transform:scale(.965)] focus-visible:[outline:2px_solid_color-mix(in_srgb,currentColor_40%,transparent)] focus-visible:[outline-offset:1px] focus-visible:[outline-color:color-mix(in_srgb,var(--rd-ink)_46%,transparent)] bg-transparent rounded-[11px] [color:inherit] w-[31px] h-[32px] hover:[background:var(--rd-soft)] hover:[color:var(--rd-ink)] disabled:opacity-[.42] disabled:cursor-default"
              disabled={pending.length < 2}
              aria-label="Previous edit"
              onClick={() => step(-1)}
            >
              {icon(ArrowLeft01Icon, 15)}
            </button>
            <span
              className="text-[12px] leading-[18px] font-[500] min-w-[34px] text-center whitespace-nowrap tabular-nums"
              aria-live="polite"
            >
              {index + 1} / {pending.length}
            </span>
            <button
              type="button"
              className="box-border cursor-pointer touch-manipulation [-webkit-tap-highlight-color:transparent] p-0 border-0 m-0 [font-family:inherit] flex items-center justify-center gap-[5px] font-[530] tracking-[-.015em] text-[13px] motion-safe:[transition:filter_140ms_ease,_transform_150ms_ease,_color_180ms_ease,_background_180ms_ease] hover:[filter:brightness(1.09)] motion-safe:active:[transform:scale(.965)] focus-visible:[outline:2px_solid_color-mix(in_srgb,currentColor_40%,transparent)] focus-visible:[outline-offset:1px] focus-visible:[outline-color:color-mix(in_srgb,var(--rd-ink)_46%,transparent)] bg-transparent rounded-[11px] [color:inherit] w-[31px] h-[32px] hover:[background:var(--rd-soft)] hover:[color:var(--rd-ink)] disabled:opacity-[.42] disabled:cursor-default"
              disabled={pending.length < 2}
              aria-label="Next edit"
              onClick={() => step(1)}
            >
              {icon(ArrowRight01Icon, 15)}
            </button>
          </div>
        )}
        {complete && count > 0 && (
          <button
            type="button"
            className="box-border cursor-pointer touch-manipulation [-webkit-tap-highlight-color:transparent] border-0 m-0 [font-family:inherit] flex items-center justify-center gap-[5px] font-[530] tracking-[-.015em] text-[13px] motion-safe:[transition:filter_140ms_ease,_transform_150ms_ease,_color_180ms_ease,_background_180ms_ease] hover:[filter:brightness(1.09)] motion-safe:active:[transform:scale(.965)] focus-visible:[outline:2px_solid_color-mix(in_srgb,currentColor_40%,transparent)] focus-visible:[outline-offset:1px] focus-visible:[outline-color:color-mix(in_srgb,var(--rd-ink)_46%,transparent)] bg-transparent rounded-[11px] [padding:0_10px] h-[32px] [margin-right:auto] [color:var(--rd-muted)] hover:[color:var(--rd-ink)] disabled:opacity-[.5] disabled:cursor-default"
            ref={undo}
            style={{ marginRight: 0 }}
            onClick={revert}
          >
            {icon(Undo02Icon, 16)} Undo
          </button>
        )}
      </div>
      <div
        className="[padding:14px_16px] box-border leading-[1.9] tracking-[-.018em] whitespace-pre-wrap [overflow-wrap:anywhere] [background:light-dark(#fff,#101012)] [box-shadow:inset_0_0_0_1px_light-dark(#0000000a,transparent)] rounded-[var(--rd-inner)]"
        style={{ fontSize }}
      >
        {parts.map(({ before, after, id }, i) => {
          if (id === -1) {
            if (reduced || original.length > 900) return before;
            return before.split(/(\s+)/).map((word, w) =>
              word.trim() ? (
                <motion.span
                  key={`${i}:${w}`}
                  layout="position"
                  transition={spring}
                  className="inline-block max-w-full [vertical-align:baseline] whitespace-pre-wrap [overflow-wrap:anywhere]"
                >
                  {word}
                </motion.span>
              ) : (
                word
              )
            );
          }
          const chosen = decisions.get(id);
          if (chosen !== undefined) {
            const value = chosen ? after : before;
            return (
              <motion.span
                key={i}
                className="inline-block max-w-full [vertical-align:baseline] whitespace-pre-wrap [overflow-wrap:anywhere]"
                layout={reduced ? false : 'position'}
                initial={reduced ? false : { opacity: 0.3, y: chosen ? 3 : -3, filter: 'blur(3px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ ...spring, opacity: fade }}
              >
                {value}
              </motion.span>
            );
          }
          const del = before.trim(),
            ins = after.trim();
          return (
            <motion.button
              type="button"
              key={i}
              layout={reduced ? false : 'position'}
              className="box-border cursor-pointer touch-manipulation [-webkit-tap-highlight-color:transparent] p-0 border-0 m-0 [font-family:inherit] inline-block max-w-full [vertical-align:baseline] leading-[1.65] [color:inherit] [font-size:inherit] [font-weight:inherit] [letter-spacing:inherit] text-start [overflow-wrap:anywhere] bg-transparent rounded-[6px] focus-visible:[outline:2px_solid_color-mix(in_srgb,currentColor_40%,transparent)] focus-visible:[outline-offset:1px] aria-pressed:[box-shadow:0_2px_0_-1px_color-mix(in_srgb,var(--rd-ink)_58%,transparent)]"
              data-edit={id}
              aria-pressed={id === active}
              aria-label={
                del && ins
                  ? `Replace ${del} with ${ins}`
                  : del
                    ? `Remove ${del}`
                    : ins
                      ? `Insert ${ins}`
                      : 'Change spacing'
              }
              onClick={() => move(id)}
              onFocus={() => move(id)}
              initial={false}
              animate={{ opacity: id === active ? 1 : 0.84 }}
              transition={{ ...spring, opacity: fade }}
            >
              {(del || (!del && before)) && (
                <span
                  className="[color:var(--rd-removed)] [background:color-mix(in_srgb,var(--rd-removed)_13%,transparent)] [padding:2px_4px] rounded-[5px] [box-decoration-break:clone]"
                  style={{ textDecorationLine: strikeThrough ? 'line-through' : 'none' }}
                >
                  {del || '␣'}
                </span>
              )}
              {before && after ? ' ' : null}
              {(ins || (!ins && after)) && (
                <span className="[color:var(--rd-added)] [background:color-mix(in_srgb,var(--rd-added)_15%,transparent)] [padding:2px_4px] rounded-[5px] [box-decoration-break:clone]">
                  {ins || '␣'}
                </span>
              )}
            </motion.button>
          );
        })}
      </div>
      <motion.div
        inert={complete}
        aria-hidden={complete}
        className="overflow-hidden"
        initial={false}
        animate={{ height: complete ? 0 : 'auto', opacity: complete ? 0 : 1 }}
        transition={{ ...spring, opacity: fade }}
      >
        <div className="flex items-center gap-[6px] [padding:6px_0_0]">
          <button
            type="button"
            className="box-border cursor-pointer touch-manipulation [-webkit-tap-highlight-color:transparent] border-0 m-0 [font-family:inherit] flex items-center justify-center gap-[5px] font-[530] tracking-[-.015em] text-[13px] motion-safe:[transition:filter_140ms_ease,_transform_150ms_ease,_color_180ms_ease,_background_180ms_ease] hover:[filter:brightness(1.09)] motion-safe:active:[transform:scale(.965)] focus-visible:[outline:2px_solid_color-mix(in_srgb,currentColor_40%,transparent)] focus-visible:[outline-offset:1px] focus-visible:[outline-color:color-mix(in_srgb,var(--rd-ink)_46%,transparent)] bg-transparent rounded-[11px] [padding:0_10px] h-[32px] [margin-right:auto] [color:var(--rd-muted)] hover:[color:var(--rd-ink)] disabled:opacity-[.5] disabled:cursor-default"
            disabled={!history.length}
            onClick={revert}
          >
            {icon(Undo02Icon, 16)} Undo
          </button>
          <button
            type="button"
            className="box-border cursor-pointer touch-manipulation [-webkit-tap-highlight-color:transparent] border-0 m-0 [font-family:inherit] flex items-center justify-center gap-[5px] font-[530] tracking-[-.015em] text-[13px] motion-safe:[transition:filter_140ms_ease,_transform_150ms_ease,_color_180ms_ease,_background_180ms_ease] hover:[filter:brightness(1.09)] motion-safe:active:[transform:scale(.965)] focus-visible:[outline:2px_solid_color-mix(in_srgb,currentColor_40%,transparent)] focus-visible:[outline-offset:1px] focus-visible:[outline-color:color-mix(in_srgb,var(--rd-ink)_46%,transparent)] min-w-0 [background:var(--rd-soft)] [color:var(--rd-ink)] [box-shadow:0_0_0_1px_light-dark(#00000010,transparent),_0_1px_2px_#0000000f,_0_2px_5px_-2px_#00000014] h-[38px] rounded-[var(--rd-inner)] [padding:0_13px] focus-visible:[outline-offset:-4px]"
            onClick={() => decide(false)}
          >
            {icon(Cancel01Icon, 15)}Reject
          </button>
          <button
            type="button"
            ref={accept}
            className="box-border cursor-pointer touch-manipulation [-webkit-tap-highlight-color:transparent] border-0 m-0 [font-family:inherit] flex items-center justify-center gap-[5px] font-[530] tracking-[-.015em] text-[13px] motion-safe:[transition:filter_140ms_ease,_transform_150ms_ease,_color_180ms_ease,_background_180ms_ease] hover:[filter:brightness(1.09)] motion-safe:active:[transform:scale(.965)] focus-visible:[outline:2px_solid_color-mix(in_srgb,currentColor_40%,transparent)] focus-visible:[outline-offset:1px] focus-visible:[outline-color:color-mix(in_srgb,var(--rd-ink)_46%,transparent)] min-w-0 [background:var(--rd-ink)] [color:var(--rd-bg)] h-[38px] rounded-[var(--rd-inner)] [padding:0_13px] focus-visible:[outline-offset:-4px] focus-visible:[outline-color:var(--rd-bg)]"
            onClick={() => decide(true)}
          >
            {icon(Tick02Icon, 17)}Accept
          </button>
        </div>
      </motion.div>
    </div>
  );
}

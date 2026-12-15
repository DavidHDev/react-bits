'use client';
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { motion, useMotionValue, useReducedMotion } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowRight02Icon, ScissorsIcon } from '@hugeicons/core-free-icons';

export type TrimPoints = [number, number];
export interface TrimRangeProps {
  audioBuffer?: AudioBuffer;
  samples?: readonly number[] | Float32Array;
  value?: TrimPoints;
  defaultValue?: TrimPoints;
  duration?: number;
  minLength?: number;
  step?: number;
  onChange?: (points: TrimPoints) => void;
  onCommit?: (points: TrimPoints) => void;
  accentColor?: string;
  mutedColor?: string;
  inkColor?: string;
  surfaceColor?: string;
  trackColor?: string;
  bars?: number;
  height?: number;
  barRadius?: number;
  handleWidth?: number;
  moveSelection?: boolean;
  showTimes?: boolean;
  showRuler?: boolean;
  showPreview?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
}
type Part = 0 | 1 | 'range';
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(v, lo));
const round = (v: number) => +v.toFixed(6);
const pct = (v: number) => `${v * 100}%`;
const clock = (s: number, precision: number) => {
  const n = Number(s.toFixed(precision));
  return `${Math.floor(n / 60)}:${(n % 60).toFixed(precision).padStart(precision ? 3 + precision : 2, '0')}`;
};

const notes = [
  196, 293.66, 392, 493.88, 440, 392, 329.63, 293.66, 164.81, 246.94, 329.63, 392, 493.88, 392, 329.63, 246.94
];
const envelope = (t: number) => {
  const beat = Math.floor(t / 0.375);
  const elapsed = t - beat * 0.375;
  const velocity =
    0.15 +
    0.7 * Math.abs(Math.sin(beat * 0.185 + 0.15) * Math.cos(beat * 0.352 - 1.6)) +
    0.15 * Math.sin(beat * 2.71) ** 2;
  return velocity * Math.min(1, elapsed * 90, (0.375 - elapsed) * 60) * Math.exp(-elapsed * 6);
};
const demoPeaks = Array.from({ length: 3000 }, (_, i) => envelope(i / 100));
function demoAudio(context: AudioContext) {
  const buffer = context.createBuffer(1, 12000 * 30, 12000);
  const pcm = buffer.getChannelData(0);
  for (let i = 0; i < pcm.length; i++) {
    const t = i / buffer.sampleRate;
    const phase = t * 2 * Math.PI * notes[Math.floor(t / 0.375) % notes.length];
    pcm[i] = 0.22 * envelope(t) * (Math.sin(phase) + 0.2 * Math.sin(2 * phase));
  }
  return buffer;
}

export default function TrimRange({
  audioBuffer,
  samples,
  value,
  defaultValue,
  duration = 30,
  minLength = 1,
  step = 0.1,
  onChange,
  onCommit,
  accentColor = '#9acbff',
  mutedColor = '#525259',
  inkColor = '#f7f7f8',
  surfaceColor = '#1b1b1e',
  trackColor = '#0e0e10',
  bars = 128,
  height = 78,
  barRadius = 2,
  handleWidth = 14,
  moveSelection = true,
  showTimes = true,
  showRuler = true,
  showPreview = true,
  disabled = false,
  ariaLabel = 'Trim audio',
  className = ''
}: TrimRangeProps) {
  const total = Math.max(audioBuffer?.duration ?? duration, 0.001);
  const minimum = clamp(minLength, 0, total);
  const increment = Math.max(step, 0.001);
  const precision = Math.min(3, String(increment).split('.')[1]?.length ?? 0);
  const [local, setLocal] = useState<TrimPoints | undefined>(defaultValue);
  const [a, b] = value ?? local ?? [total * 0.2, total * 0.75];
  const start = clamp(a, 0, total - minimum);
  const finish = clamp(b, start + minimum, total);
  const [active, setActive] = useState<Part | null>(null);
  const drag = useRef<{ id: number; part: Part; x: number; initial: TrimPoints; last: TrimPoints } | null>(null);
  const reduced = useReducedMotion();
  const playable = showPreview && (!!audioBuffer || (!samples && total === 30));
  const context = useRef<AudioContext | null>(null);
  const example = useRef<AudioBuffer | null>(null);
  const player = useRef<AudioBufferSourceNode | null>(null);
  const frame = useRef(0);
  const resumeTime = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [cursor, setCursor] = useState<number | null>(null);
  const playhead = useMotionValue('0%');
  const [unavailable, setUnavailable] = useState(false);

  const stop = useCallback(() => {
    cancelAnimationFrame(frame.current);
    if (player.current) {
      player.current.onended = null;
      player.current.stop();
      player.current.disconnect();
      player.current = null;
    }
  }, []);
  useEffect(
    () => () => {
      stop();
      void context.current?.close();
      context.current = null;
    },
    [stop]
  );
  useEffect(() => {
    stop();
    setPlaying(false);
    setCursor(null);
    setUnavailable(false);
  }, [start, finish, playable, audioBuffer, disabled, stop]);

  const toggle = () => {
    if (disabled || !playable || finish <= start) return;
    if (player.current) {
      stop();
      setPlaying(false);
      setCursor(resumeTime.current);
      return;
    }
    const at = cursor === null || resumeTime.current >= finish ? start : resumeTime.current;
    try {
      const ctx = (context.current ??= new AudioContext());
      const source = ctx.createBufferSource();
      source.buffer = audioBuffer ?? (example.current ??= demoAudio(ctx));
      const volume = ctx.createGain();
      source.connect(volume).connect(ctx.destination);
      const begin = ctx.currentTime;
      const end = begin + finish - at;
      const fade = Math.min((end - begin) / 2, 0.008);
      volume.gain.setValueAtTime(0, begin);
      volume.gain.linearRampToValueAtTime(1, begin + fade);
      volume.gain.setValueAtTime(1, end - fade);
      volume.gain.linearRampToValueAtTime(0, end);
      source.onended = () => {
        if (player.current !== source) return;
        stop();
        setPlaying(false);
        setCursor(null);
      };
      void ctx.resume().catch(() => {
        if (player.current !== source) return;
        stop();
        setPlaying(false);
        setUnavailable(true);
      });
      source.start(begin, at, finish - at);
      player.current = source;
      setPlaying(true);
      setUnavailable(false);
      const update = () => {
        const seconds = clamp(at + ctx.currentTime - begin, start, finish);
        playhead.set(pct(seconds / total));
        resumeTime.current = seconds;
        setCursor(+seconds.toFixed(precision));
        frame.current = requestAnimationFrame(update);
      };
      update();
    } catch {
      stop();
      setPlaying(false);
      setUnavailable(true);
    }
  };
  const cue = (time: number) => {
    stop();
    setPlaying(false);
    const target = clamp(time, start, finish);
    resumeTime.current = target;
    playhead.set(pct(target / total));
    setCursor(target === start ? null : target);
  };
  const transportKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const offset = cursor ?? start;
    if (e.key === 'Home') cue(start);
    else if (e.key === 'ArrowLeft') cue(offset - increment);
    else if (e.key === 'ArrowRight') cue(Math.min(finish - increment, offset + increment));
    else return;
    e.preventDefault();
  };
  const peaks = useMemo(() => {
    const data = samples ?? audioBuffer?.getChannelData(0) ?? demoPeaks;
    const count = clamp(Math.round(bars), 8, 300);
    const levels = Array.from({ length: count }, (_, i) => {
      const from = Math.floor((i * data.length) / count);
      const to = Math.max(from + 1, Math.floor(((i + 1) * data.length) / count));
      let peak = 0;
      for (let k = from; k < to; k++) peak = Math.max(peak, Math.abs(data[k] ?? 0));
      return peak;
    });
    const max = Math.max(0.001, ...levels);
    return levels.map(peak => clamp(peak / max, 0.035, 1));
  }, [samples, audioBuffer, bars]);
  const waveform = useMemo(
    () =>
      peaks.map((p, i) => (
        <span key={i} style={{ height: pct(p), borderRadius: barRadius, flex: 1, background: 'currentColor' }} />
      )),
    [peaks, barRadius]
  );
  const interval =
    [0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 20, 30, 60, 120, 300, 600, 900, 1800].find(v => v >= total / 6) ??
    Math.ceil(total / 3600) * 600;
  const ticks = useMemo(
    () =>
      Array.from({ length: Math.floor((total * 5) / interval) + 1 }, (_, i) => {
        const t = (i * interval) / 5;
        return (
          <span
            key={i}
            className="absolute bottom-0 w-px bg-current -translate-x-1/2"
            style={{ left: pct(t / total), height: i % 5 ? 4 : 8, opacity: i % 5 ? 0.22 : 0.64 }}
          >
            {i % 5 === 0 && (
              <span className="absolute left-1/2 -translate-x-1/2 bottom-[13px] text-[clamp(9px,2.9cqw,11px)] leading-none font-[470] tracking-[-0.015em]">
                {clock(t, interval < 1 ? 1 : 0)}
              </span>
            )}
          </span>
        );
      }),
    [total, interval]
  );
  const gap = `min(1.3px,${38 / peaks.length}%)`;
  const grip = clamp(handleWidth, 10, 28);
  const shift = ([lo, hi]: TrimPoints, part: Part, delta: number): TrimPoints => {
    const snap = (n: number) => round(Math.round(n / increment) * increment);
    if (part === 0) return [round(clamp(snap(lo + delta), 0, hi - minimum)), hi];
    if (part === 1) return [lo, round(clamp(snap(hi + delta), lo + minimum, total))];
    const offset = clamp(snap(delta), -lo, total - hi);
    return [round(lo + offset), round(hi + offset)];
  };
  const apply = (points: TrimPoints, last: TrimPoints) => {
    if (points[0] === last[0] && points[1] === last[1]) return;
    if (value === undefined) setLocal(points);
    onChange?.(points);
  };
  const keyDown = (e: KeyboardEvent<HTMLButtonElement>, i: 0 | 1) => {
    if (disabled) return;
    const keys: Record<string, number> = {
      ArrowLeft: -increment,
      ArrowRight: increment,
      ArrowDown: -increment,
      ArrowUp: increment,
      PageDown: -increment * 10,
      PageUp: increment * 10,
      Home: -total - increment,
      End: total + increment
    };
    if (!Object.prototype.hasOwnProperty.call(keys, e.key)) return;
    e.preventDefault();
    const previous: TrimPoints = [start, finish];
    const next = shift(previous, e.shiftKey && moveSelection ? 'range' : i, keys[e.key]);
    apply(next, previous);
    onCommit?.(next);
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || !e.isPrimary || e.button !== 0 || drag.current) return;
    const box = e.currentTarget.getBoundingClientRect();
    const where = ((e.clientX - box.left) / box.width) * total;
    const handle = (e.target as HTMLElement).closest('button');
    const part: Part = handle
      ? handle.dataset.trim === 'start'
        ? 0
        : 1
      : moveSelection && where >= start && where <= finish
        ? 'range'
        : where < (start + finish) / 2
          ? 0
          : 1;
    e.currentTarget.setPointerCapture(e.pointerId);
    const previous: TrimPoints = [start, finish];
    const next = handle || part === 'range' ? previous : shift(previous, part, where - previous[part]);
    drag.current = { id: e.pointerId, part, x: e.clientX, initial: next, last: next };
    setActive(part);
    apply(next, previous);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || disabled) return;
    const next = shift(d.initial, d.part, ((e.clientX - d.x) / e.currentTarget.getBoundingClientRect().width) * total);
    apply(next, d.last);
    d.last = next;
  };
  const release = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current || drag.current.id !== e.pointerId) return;
    const d = drag.current;
    if (
      !disabled &&
      playable &&
      d.part === 'range' &&
      e.type === 'pointerup' &&
      Math.abs(e.clientX - d.x) < 3 &&
      d.last[0] === d.initial[0]
    ) {
      const box = e.currentTarget.getBoundingClientRect();
      cue(((e.clientX - box.left) / box.width) * total);
    } else if (!disabled) onCommit?.(d.last);
    drag.current = null;
    setActive(null);
  };

  return (
    <div
      className={`box-border w-full max-w-[412px] select-none tabular-nums [font-family:inherit] p-[7px] rounded-[23px] shadow-[inset_0_0_0_1px_light-dark(#0001,transparent),0_6px_18px_#0001] [container-type:inline-size] ${className}`}
      role="group"
      aria-label={ariaLabel}
      dir="ltr"
      style={{ background: surfaceColor, color: inkColor, opacity: disabled ? 0.48 : 1 }}
    >
      {(showTimes || playable) && (
        <div className="flex items-center min-h-[34px] gap-[clamp(7px,3cqw,12px)] pt-[5px] pr-[12px] pb-[12px] pl-[6px] text-[clamp(11px,4cqw,14px)] leading-none font-[510] tracking-[-0.025em]">
          {playable && (
            <motion.button
              type="button"
              className="inline-grid shrink-0 size-[34px] place-items-center rounded-full m-0 p-0 border-0 [color:inherit] bg-[color-mix(in_srgb,currentColor_10%,transparent)] hover:enabled:bg-[color-mix(in_srgb,currentColor_16%,transparent)] cursor-pointer disabled:cursor-not-allowed focus-visible:[outline:1px_solid_color-mix(in_srgb,currentColor_48%,transparent)] outline-offset-2"
              disabled={disabled || finish <= start}
              aria-label={playing ? 'Pause preview' : cursor === null ? 'Play selection' : 'Resume preview'}
              onClick={toggle}
              onKeyDown={transportKey}
              initial={false}
              whileTap={!disabled && !reduced ? { scale: 0.91 } : undefined}
              whileHover={!disabled && !reduced ? { scale: 1.04 } : undefined}
              transition={{ type: 'spring', stiffness: 530, damping: 26 }}
            >
              <svg viewBox="0 0 20 20" fill="currentColor" width={18} height={18} aria-hidden="true">
                <motion.path
                  initial={false}
                  animate={{
                    d: playing
                      ? 'M4 4Q4 3 5 3L7 3Q8 3 8 4L8 16Q8 17 7 17L5 17Q4 17 4 16Z'
                      : 'M5 4Q5 2 7 3L11 5.5Q11 5.5 11 5.5L11 14.5Q11 14.5 11 14.5L7 17Q5 18 5 16Z'
                  }}
                  transition={{ duration: reduced ? 0 : 0.17 }}
                />
                <motion.path
                  initial={false}
                  animate={{
                    d: playing
                      ? 'M12 4Q12 3 13 3L15 3Q16 3 16 4L16 16Q16 17 15 17L13 17Q12 17 12 16Z'
                      : 'M10.5 5.2Q10.5 5.2 10.5 5.2L16.5 9Q18 10 16.5 11L16.5 11Q16.5 11 16.5 11L10.5 14.8Q10.5 14.8 10.5 14.8Z'
                  }}
                  transition={{ duration: reduced ? 0 : 0.17 }}
                />
              </svg>
            </motion.button>
          )}
          {unavailable ? (
            <span role="alert">Preview unavailable</span>
          ) : (
            showTimes && (
              <>
                <div className="flex items-center gap-[clamp(3px,1.8cqw,8px)]" aria-hidden="true">
                  <span style={{ color: active === 0 || playing ? accentColor : undefined }}>
                    {clock(cursor ?? start, precision)}
                  </span>
                  <HugeiconsIcon icon={ArrowRight02Icon} size={15} strokeWidth={1.75} style={{ opacity: 0.55 }} />
                  <span style={{ color: active === 1 ? accentColor : undefined }}>{clock(finish, precision)}</span>
                </div>
                <motion.span
                  className="ml-auto inline-flex items-center gap-[5px] text-[0.94em] font-[550] origin-right"
                  style={{ color: accentColor }}
                  initial={false}
                  animate={{ scale: !reduced && active !== null ? 1.04 : 1 }}
                  transition={{ type: 'spring', stiffness: 520, damping: 32 }}
                >
                  <HugeiconsIcon icon={ScissorsIcon} size={16} strokeWidth={1.9} aria-hidden="true" />
                  {round(finish - start).toFixed(precision)}s
                </motion.span>
              </>
            )
          )}
        </div>
      )}
      <div
        className="rounded-[16px] py-[12px] shadow-[inset_0_0_0_1px_light-dark(#0001,transparent)]"
        style={{ paddingInline: grip + 10, background: trackColor }}
      >
        {showRuler && (
          <div className="relative h-[24px] mb-[9px] pointer-events-none" aria-hidden="true">
            {ticks}{' '}
          </div>
        )}
        <div
          className="relative touch-pan-y [-webkit-tap-highlight-color:transparent]"
          aria-disabled={disabled}
          style={{
            height,
            cursor: disabled
              ? 'not-allowed'
              : active === 'range'
                ? 'grabbing'
                : active !== null
                  ? 'ew-resize'
                  : 'pointer'
          }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={release}
          onLostPointerCapture={release}
        >
          <div
            className="pointer-events-none absolute inset-x-0 inset-y-[10%] flex items-center"
            aria-hidden="true"
            style={{ gap, color: mutedColor }}
          >
            {waveform}
          </div>
          <div
            className="absolute inset-y-0 shadow-[inset_0_1.5px_currentColor,inset_0_-1.5px_currentColor]"
            style={{
              left: pct(start / total),
              width: pct((finish - start) / total),
              color: accentColor,
              cursor: !disabled && moveSelection && active === null ? 'grab' : 'inherit'
            }}
          >
            <motion.span
              className="absolute inset-0 bg-current"
              initial={false}
              animate={{ opacity: active === null ? 0.115 : 0.2 }}
              transition={{ duration: reduced ? 0 : 0.15 }}
            />
          </div>
          <div
            className="pointer-events-none absolute inset-x-0 inset-y-[10%] flex items-center"
            aria-hidden="true"
            style={{ gap, color: accentColor, clipPath: `inset(0 ${pct(1 - finish / total)} 0 ${pct(start / total)})` }}
          >
            {waveform}
          </div>
          {([0, 1] as const).map(i => {
            const point = i ? finish : start;
            const held = active === i || active === 'range';
            return (
              <button
                type="button"
                className="absolute inset-y-0 m-0 flex h-full p-0 border-0 bg-transparent cursor-ew-resize rounded-[8px] disabled:cursor-not-allowed group/trim focus-visible:outline-none"
                key={i}
                data-trim={i ? 'end' : 'start'}
                role="slider"
                aria-label={i ? 'End time' : 'Start time'}
                disabled={disabled}
                aria-valuemin={i ? round(start + minimum) : 0}
                aria-valuemax={i ? total : round(finish - minimum)}
                aria-valuenow={point}
                aria-valuetext={clock(point, precision)}
                onKeyDown={e => keyDown(e, i)}
                style={{
                  left: pct(point / total),
                  translate: i ? '0' : '-100%',
                  width: Math.max(grip, 24),
                  color: accentColor,
                  justifyContent: i ? 'flex-start' : 'flex-end'
                }}
              >
                <motion.span
                  className="group-focus-visible/trim:[outline:1px_solid_color-mix(in_srgb,currentColor_65%,transparent)] outline-offset-2 grid h-full place-items-center bg-current"
                  initial={false}
                  style={{
                    width: grip,
                    borderRadius: i ? '0 8px 8px 0' : '8px 0 0 8px',
                    transformOrigin: i ? 'left' : 'right'
                  }}
                  animate={{ scaleX: held && !reduced ? 1.16 : 1 }}
                  whileHover={disabled || reduced ? undefined : { scaleX: 1.16 }}
                  transition={{ type: 'spring', stiffness: 560, damping: 32 }}
                >
                  <motion.span
                    className="block w-[3px] rounded-full opacity-75"
                    style={{ background: trackColor }}
                    initial={false}
                    animate={{ height: held && !reduced ? 24 : 17 }}
                    transition={{ duration: reduced ? 0 : 0.16 }}
                  />
                </motion.span>
              </button>
            );
          })}
          {cursor !== null && (
            <motion.span
              className="pointer-events-none absolute -inset-y-[4px] w-[2px] -translate-x-1/2 rounded-full bg-current shadow-[0_0_3px_#0003]"
              aria-hidden="true"
              style={{ left: playhead }}
            >
              <span className="absolute left-1/2 top-[-1px] -translate-x-1/2 rounded-[2px] w-[9px] h-[10px] bg-current [clip-path:polygon(0_0,100%_0,100%_60%,50%_100%,0_60%)]" />
            </motion.span>
          )}
        </div>
      </div>
    </div>
  );
}

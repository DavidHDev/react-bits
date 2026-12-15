'use client';
import { useState, useRef, useEffect, type CSSProperties } from 'react';
import { motion, useReducedMotion } from 'motion/react';

export interface FoldSendProps {
  onSend?: () => void | Promise<void>;
  onSuccess?: () => void;
  onError?: (reason: unknown) => void;
  label?: string;
  pendingLabel?: string;
  successLabel?: string;
  retryLabel?: string;
  color?: string;
  background?: string;
  successColor?: string;
  errorColor?: string;
  width?: number;
  height?: number;
  radius?: number;
  foldDuration?: number;
  flightDuration?: number;
  resetDelay?: number;
  disabled?: boolean;
  className?: string;
}

type Stage = 'ready' | 'fold' | 'wait' | 'fly' | 'done' | 'error';

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

const folds = [
  [
    'M4 12 Q2 11 4 10.4 L26 3.8 Q29 3 28 6 L21 28 Q20.4 30 19.3 28 L14 18 Q13.8 17.5 13.2 17.2 Z',
    'M4 11 Q2 10 4 10 L28 9 Q30 9 28 11 L9 23 Q7 24 8 22 L12 16 Q12.5 15 11 14.5 Z',
    'M4 9 Q2 7 5 7.4 L29 11 Q31 11.4 29 13 L9 27 Q7 28 8 26 L11 16 Q11.2 15.4 10.5 15 Z'
  ],
  ['M14 18 L27.5 4.5', 'M12 15 L28 10', 'M11 15.5 L29 12'],
  ['M14 18 L14 18 L14 18', 'M12 15 L9 22 L15 18', 'M11 15.5 L16 22 L17 14.5']
];

export default function FoldSend({
  onSend,
  onSuccess,
  onError,
  label = 'Send message',
  pendingLabel = 'Sending',
  successLabel = 'Sent',
  retryLabel = 'Try again',
  background = '#242426',
  color = '#fafafa',
  successColor = '#8cd8b6',
  errorColor = '#f29b91',
  width = 166,
  height = 50,
  radius = 15,
  foldDuration = 480,
  flightDuration = 570,
  resetDelay = 1700,
  disabled = false,
  className = ''
}: FoldSendProps) {
  const reduce = useReducedMotion();
  const [stage, setStage] = useState<Stage>('ready');
  const lock = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const version = useRef(0);
  useEffect(
    () => () => {
      version.current++;
      clearTimeout(timer.current);
    },
    []
  );
  const pending = stage === 'fold' || stage === 'wait' || stage === 'fly';
  const done = stage === 'done',
    failed = stage === 'error',
    flying = stage === 'fly';
  const text = done ? successLabel : failed ? retryLabel : pending ? pendingLabel : label;
  const fold = reduce ? 0 : Math.max(0, foldDuration);
  const flight = reduce ? 0 : Math.max(0, flightDuration);
  const send = () => {
    if (disabled || lock.current) return;
    lock.current = true;
    const token = ++version.current;
    const active = () => token === version.current;
    const later = (ms: number, fn: () => void) => {
      timer.current = setTimeout(() => {
        if (active()) fn();
      }, ms);
    };
    const finish = () => {
      setStage('done');
      later(Math.max(0, resetDelay), () => {
        setStage('ready');
        lock.current = false;
      });
      onSuccess?.();
    };
    let folded = false;
    let result: 'pending' | 'sent' | 'failed' = 'pending';
    let error: unknown;
    const settle = () => {
      if (!active() || !folded) return;
      if (result === 'pending') {
        setStage('wait');
        return;
      }
      if (result === 'failed') {
        lock.current = false;
        setStage('error');
        onError?.(error);
        return;
      }
      if (!flight) {
        finish();
        return;
      }
      setStage('fly');
      later(flight, finish);
    };
    setStage('fold');
    later(fold, () => {
      folded = true;
      settle();
    });
    Promise.resolve()
      .then(() => {
        if (active()) return onSend?.();
      })
      .then(
        () => {
          result = 'sent';
          settle();
        },
        reason => {
          error = reason;
          result = 'failed';
          settle();
        }
      );
  };
  const glyph = Math.round(height * 0.46);
  const weight = reduce ? 0 : Math.min(fold / 1000, 0.32);
  const collapseDelay = pending ? weight * 0.22 : 0;
  const waiting = stage === 'wait' && !reduce;
  const travel = Math.min(width * 0.78, height * 2.35);
  return (
    <motion.button
      type="button"
      className={`relative inline-flex items-center justify-center max-w-full box-border [padding:0_12px] border-0 bg-transparent [outline-offset:3px] appearance-none [font-family:inherit] font-medium leading-none tracking-[-.02em] select-none [touch-action:manipulation] isolate focus-visible:[outline:1px_solid_color-mix(in_srgb,currentColor_45%,transparent)] ${className ? ` ${className}` : ''}`}
      data-state={stage}
      disabled={disabled}
      aria-label={failed ? `Send failed. ${retryLabel}` : text}
      aria-disabled={disabled || pending || done}
      aria-busy={pending}
      onClick={send}
      style={
        {
          color,
          width,
          height,
          borderRadius: Math.min(height / 2, radius),
          fontSize: Math.min(18, Math.max(13, height * 0.295)),
          cursor: disabled ? 'not-allowed' : pending ? 'progress' : done ? 'default' : 'pointer',
          opacity: disabled ? 0.5 : 1
        } as CSSProperties
      }
      initial={false}
      whileTap={disabled || pending || done || reduce ? undefined : { scale: 0.965 }}
      transition={{ scale: { type: 'spring', stiffness: 520, damping: 27 } }}
    >
      <motion.span
        aria-hidden="true"
        className="absolute h-full max-w-full pointer-events-none [box-shadow:0_1px_2px_#0000000a,0_0_0_1px_light-dark(#0000000e,transparent)]"
        style={{ background }}
        initial={false}
        animate={{
          width: pending
            ? height + 12
            : done
              ? Math.min(width, height + 37 + successLabel.length * height * 0.145)
              : width,
          borderRadius: pending ? Math.min(height / 2, radius + 4) : Math.min(height / 2, radius)
        }}
        transition={{ duration: weight, ease, delay: collapseDelay }}
      />
      <span
        className="relative flex items-center justify-center min-w-0 max-w-full pointer-events-none"
        aria-hidden="true"
      >
        <span
          className="relative grid place-items-center shrink-0 [perspective:160px]"
          style={{ width: glyph, height: glyph }}
        >
          {failed || done ? (
            <motion.svg
              key="status"
              className="block w-full h-full [overflow:visible]"
              viewBox="0 0 32 32"
              fill="none"
              stroke={failed ? errorColor : successColor}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2.6"
              initial={reduce ? false : { scale: 0.65, rotate: failed ? -120 : -10, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              transition={{ duration: weight, ease }}
            >
              {failed ? (
                <path d="M5 11 A12 12 0 1 1 5 21 M5 4 V12 H13" />
              ) : (
                <motion.path
                  d="M5.5 16 L12.5 23 L26.5 9"
                  initial={reduce ? false : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: weight, ease }}
                />
              )}
            </motion.svg>
          ) : (
            <>
              {flying && !reduce && (
                <svg
                  aria-hidden="true"
                  className="block absolute inset-0 w-full h-full [overflow:visible]"
                  viewBox="0 0 32 32"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                >
                  {[0, 1].map(i => (
                    <motion.path
                      key={i}
                      d={i ? 'M2 23 Q45 22 103 -42' : 'M-6 17 Q55 14 148 -114'}
                      initial={{ pathLength: 0, pathOffset: 0, opacity: 0 }}
                      animate={{
                        pathLength: [0, 0.16, 0.28, 0],
                        pathOffset: [0, 0, 0.24, 0.98],
                        opacity: [0, 0.5, 0.36, 0]
                      }}
                      transition={{ duration: flight / 1000, times: [0, 0.4, 0.7, 1], ease: 'easeIn' }}
                      strokeWidth={i ? 1.5 : 2}
                    />
                  ))}
                </svg>
              )}
              <motion.span
                key="plane"
                className="absolute inset-0 block [transform-style:preserve-3d]"
                initial={reduce ? false : { scale: 0.86, opacity: 0 }}
                animate={
                  flying && !reduce
                    ? {
                        x: [0, -6, travel * 0.15, travel * 0.57, travel],
                        y: [0, 2, -height * 0.1, -height * 0.76, -height * 2.2],
                        rotate: [0, 6, -6, -23, -43],
                        rotateX: [0, 23, 4, -24, -55],
                        scale: [1, 0.94, 1.1, 0.94, 0.55],
                        opacity: [1, 1, 1, 0.92, 0]
                      }
                    : waiting
                      ? { y: [0, -2, 0], rotate: [0, -4, 0] }
                      : { scale: 1, opacity: 1, x: 0, y: 0, rotate: 0, rotateX: 0 }
                }
                transition={
                  flying
                    ? { duration: flight / 1000, times: [0, 0.18, 0.46, 0.74, 1], ease: 'easeIn' }
                    : waiting
                      ? { duration: 1.15, ease: 'easeInOut', repeat: Infinity }
                      : { duration: reduce ? 0 : 0.18 }
                }
              >
                <motion.svg
                  className="block w-full h-full [overflow:visible]"
                  viewBox="0 0 32 32"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.15"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={false}
                  animate={
                    stage === 'fold' && !reduce
                      ? { scale: [1, 0.86, 1], rotate: [0, -16, 0], rotateX: [0, 58, -10, 0], rotateY: [0, 20, 0] }
                      : { scale: 1, rotate: 0, rotateX: 0, rotateY: 0 }
                  }
                  transition={{ duration: fold / 1000, ease: 'easeInOut' }}
                >
                  {folds.map(([start, mid, end], i) => (
                    <motion.path
                      key={i}
                      initial={false}
                      fill="currentColor"
                      fillOpacity={i === 2 ? 0.29 : 0}
                      strokeWidth={i === 2 ? 1.45 : 2.15}
                      animate={{
                        d: stage === 'fold' && !reduce ? [start, mid, end] : pending ? end : start,
                        opacity: i === 2 ? (pending ? 0.85 : 0) : 1
                      }}
                      transition={{ duration: stage === 'fold' ? fold / 1000 : 0, ease: 'easeInOut' }}
                    />
                  ))}
                </motion.svg>
              </motion.span>
            </>
          )}
        </span>
        <motion.span
          className="block min-w-0 overflow-hidden"
          initial={false}
          animate={{
            width: pending ? 0 : 'auto',
            opacity: pending ? 0 : 1,
            x: pending ? -6 : 0,
            filter: pending && !reduce ? 'blur(3px)' : 'blur(0px)'
          }}
          transition={{
            duration: weight,
            ease,
            width: { duration: weight, ease, delay: collapseDelay },
            opacity: { duration: weight * (pending ? 0.22 : 0.58), delay: pending ? 0 : weight * 0.35 }
          }}
        >
          <motion.span
            className="block pl-[9px] whitespace-nowrap overflow-hidden text-ellipsis leading-[1.4]"
            style={{ width: 'max-content', maxWidth: Math.max(0, width - glyph - 24) }}
            key={done || failed ? text : label}
            initial={reduce || pending ? false : { opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: weight * 0.8, ease }}
          >
            {done || failed ? text : label}
          </motion.span>
        </motion.span>
      </span>
      <span className="absolute w-[1px] h-[1px] overflow-hidden [clip-path:inset(50%)] whitespace-nowrap" role="status">
        {pending ? pendingLabel : done ? successLabel : failed ? 'Send failed' : ''}
      </span>
    </motion.button>
  );
}

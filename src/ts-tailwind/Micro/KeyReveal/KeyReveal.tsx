'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { motion, useReducedMotion, AnimatePresence } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Key01Icon, ViewIcon, ViewOffIcon, Copy01Icon, Tick02Icon, Cancel01Icon } from '@hugeicons/core-free-icons';

export interface KeyRevealProps {
  value?: string;
  label?: string;
  mode?: 'hold' | 'toggle';
  hideAfter?: number;
  prefix?: number;
  suffix?: number;
  copyable?: boolean;
  showIcon?: boolean;
  onCopy?: () => void;
  onCopyError?: (error: unknown) => void;
  disabled?: boolean;
  width?: number;
  radius?: number;
  background?: string;
  color?: string;
  accent?: string;
  stagger?: number;
  className?: string;
}

export default function KeyReveal({
  value = 'rb_demo_9Vx2Lm74',
  label = 'API key',
  mode = 'hold',
  hideAfter = 5000,
  prefix = 3,
  suffix = 4,
  copyable = true,
  showIcon = true,
  onCopy,
  onCopyError,
  disabled = false,
  width = 352,
  radius = 18,
  background = '#19191b',
  color = '#fafafa',
  accent = '#91dfbf',
  stagger = 16,
  className = ''
}: KeyRevealProps) {
  const reduce = useReducedMotion();
  const [exposed, setExposed] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const key = useRef<string | null>(null);
  const pointer = useRef<number | null>(null);
  const copies = useRef({ serial: 0 });
  const locked = disabled || !value;
  const visible = exposed === value && !locked;
  const hide = () => {
    key.current = null;
    pointer.current = null;
    setExposed(null);
  };
  useEffect(() => {
    hide();
    setMessage('');
    const requests = copies.current;
    window.addEventListener('blur', hide);
    document.addEventListener('visibilitychange', hide);
    return () => {
      requests.serial++;
      window.removeEventListener('blur', hide);
      document.removeEventListener('visibilitychange', hide);
    };
  }, [value, mode, locked]);
  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(hide, Math.max(300, hideAfter));
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') hide();
    };
    window.addEventListener('keydown', escape);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', escape);
    };
  }, [visible, hideAfter]);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(''), 1400);
    return () => clearTimeout(timer);
  }, [message]);

  const copy = async () => {
    if (locked) return;
    const request = ++copies.current.serial;
    setMessage('');
    try {
      await navigator.clipboard.writeText(value);
    } catch (error) {
      if (copies.current.serial === request) {
        setMessage('Copy failed');
        onCopyError?.(error);
      }
      return;
    }
    if (copies.current.serial === request) {
      setMessage('Copied');
      onCopy?.();
    }
  };
  const chars = Array.from(value);
  const start = Math.min(Math.max(0, Math.floor(prefix)), Math.max(0, chars.length - 1));
  const end = Math.max(start + 1, chars.length - Math.max(0, Math.floor(suffix)));
  const title = visible ? 'Hide ' + label : (mode === 'hold' ? 'Hold to reveal ' : 'Reveal ') + label;
  return (
    <div
      className={`relative flex items-center [padding:7px_7px_7px_16px] box-border gap-[5px] max-w-full [font-family:inherit] text-[14px] leading-none [box-shadow:0_2px_6px_#0000000a,0_0_0_1px_light-dark(#00000010,transparent)] data-[disabled=true]:opacity-[.5] ${className ? ` ${className}` : ''}`}
      data-disabled={locked}
      style={
        {
          width,
          borderRadius: radius,
          background,
          color,
          '--kr-accent': accent,
          '--kr-button': `${Math.max(6, radius - 7)}px`
        } as CSSProperties
      }
    >
      {showIcon && (
        <motion.span
          aria-hidden="true"
          className="flex items-center justify-center shrink-0 pointer-events-none"
          animate={{
            rotate: visible && !reduce ? -12 : 0,
            color: visible ? accent : color,
            opacity: visible ? 1 : 0.6
          }}
          transition={{ duration: reduce ? 0 : 0.18 }}
        >
          <HugeiconsIcon icon={Key01Icon} size={19} strokeWidth={1.8} />
        </motion.span>
      )}
      <span
        className="flex items-center flex-wrap min-w-0 flex-1 [padding:6px] leading-[20px] tracking-0 [font-family:ui-monospace,SFMono-Regular,Consolas,monospace] text-[14px] select-none"
        aria-hidden="true"
      >
        {chars.map((char, i) => {
          const secret = i >= start && i < end;
          const delay = reduce ? 0 : Math.min(0.3, ((i - start) * stagger) / 1000);
          return (
            <span className="flex items-center justify-center w-[1.04ch] h-[20px]" key={i}>
              {!secret ? (
                char
              ) : visible ? (
                <motion.span
                  key="digit"
                  className="block"
                  initial={reduce ? false : { opacity: 0, y: 7, filter: 'blur(3px)', color: accent }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)', color }}
                  transition={{ duration: reduce ? 0 : 0.21, delay, ease: [0.18, 0.85, 0.25, 1] }}
                >
                  {char}
                </motion.span>
              ) : (
                <motion.span
                  className="block w-[4px] h-[4px] [background:currentColor] rounded-full opacity-[.63]"
                  key="dot"
                  initial={reduce ? false : { scale: 0.55 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 0.15, delay: delay * 0.45 }}
                />
              )}
            </span>
          );
        })}
      </span>
      <span className="absolute w-[1px] h-[1px] overflow-hidden [clip-path:inset(50%)] whitespace-nowrap">
        {visible ? `${label}: ${value}` : `${label} hidden`}
      </span>
      <button
        className="relative grid place-items-center shrink-0 cursor-pointer w-[36px] h-[36px] p-0 [outline-offset:3px] [background:color-mix(in_srgb,currentColor_6%,transparent)] [transition:background_.15s] border-0 rounded-[var(--kr-button)] text-inherit touch-none select-none [-webkit-touch-callout:none] hover:[background:color-mix(in_srgb,currentColor_12%,transparent)] active:[background:color-mix(in_srgb,currentColor_17%,transparent)] focus-visible:[outline:1px_solid_color-mix(in_srgb,currentColor_45%,transparent)]"
        type="button"
        aria-label={title}
        aria-pressed={visible}
        disabled={locked}
        onPointerDown={e => {
          if (mode !== 'hold' || e.button !== 0 || !e.isPrimary || key.current) return;
          pointer.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          setExposed(value);
        }}
        onPointerUp={e => {
          if (pointer.current === e.pointerId) hide();
        }}
        onPointerCancel={hide}
        onLostPointerCapture={e => {
          if (pointer.current === e.pointerId) hide();
        }}
        onContextMenu={e => e.preventDefault()}
        onBlur={hide}
        onKeyDown={e => {
          if (mode !== 'hold' || (e.key !== ' ' && e.key !== 'Enter')) return;
          e.preventDefault();
          if (!e.repeat && pointer.current === null) {
            key.current = e.key;
            setExposed(value);
          }
        }}
        onKeyUp={e => {
          if (mode === 'hold' && (e.key === ' ' || e.key === 'Enter')) {
            e.preventDefault();
            if (key.current === e.key) hide();
          }
        }}
        onClick={e => {
          if (mode === 'toggle' || e.detail === 0) setExposed(v => (v === value ? null : value));
        }}
      >
        <AnimatePresence initial={false}>
          {visible && !reduce && (
            <motion.svg
              className="absolute inset-0 w-full h-full pointer-events-none opacity-[.7]"
              aria-hidden="true"
              viewBox="0 0 36 36"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.rect
                x="1"
                y="1"
                width="34"
                height="34"
                rx={Math.max(5, Math.min(17, radius - 8))}
                fill="none"
                stroke={accent}
                strokeWidth="1.5"
                initial={{ pathLength: 1 }}
                animate={{ pathLength: 0 }}
                transition={{ duration: Math.max(0.3, hideAfter / 1000), ease: 'linear' }}
              />
            </motion.svg>
          )}
        </AnimatePresence>
        <motion.span
          className="flex items-center justify-center shrink-0 pointer-events-none"
          key={String(visible)}
          initial={reduce ? false : { scale: 0.8 }}
          animate={{ scale: 1 }}
          transition={{ duration: reduce ? 0 : 0.16 }}
        >
          <HugeiconsIcon icon={visible ? ViewOffIcon : ViewIcon} size={18} strokeWidth={1.85} />
        </motion.span>
      </button>
      {copyable && (
        <button
          type="button"
          className="relative grid place-items-center shrink-0 cursor-pointer w-[36px] h-[36px] p-0 [outline-offset:3px] [background:color-mix(in_srgb,currentColor_6%,transparent)] [transition:background_.15s] border-0 rounded-[var(--kr-button)] text-inherit touch-none select-none [-webkit-touch-callout:none] hover:[background:color-mix(in_srgb,currentColor_12%,transparent)] active:[background:color-mix(in_srgb,currentColor_17%,transparent)] focus-visible:[outline:1px_solid_color-mix(in_srgb,currentColor_45%,transparent)]"
          disabled={locked}
          aria-label={'Copy ' + label}
          onClick={copy}
        >
          <motion.span
            className="flex items-center justify-center shrink-0 pointer-events-none"
            key={message}
            initial={reduce ? false : { scale: 0.78, rotate: -12 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ duration: reduce ? 0 : 0.18 }}
            style={{ color: message === 'Copied' ? accent : undefined }}
          >
            <HugeiconsIcon
              icon={message === 'Copied' ? Tick02Icon : message ? Cancel01Icon : Copy01Icon}
              size={17}
              strokeWidth={1.9}
            />
          </motion.span>
        </button>
      )}
      <span className="flex absolute right-0 bottom-[calc(100%_+_7px)] pointer-events-none" role="status">
        <AnimatePresence>
          {message && (
            <motion.span
              className="block [padding:9px_12px] rounded-[10px] text-[12px] font-medium [box-shadow:0_4px_14px_#00000012]"
              key={message}
              initial={{ opacity: 0, y: reduce ? 0 : 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reduce ? 0 : 4 }}
              transition={{ duration: reduce ? 0 : 0.15 }}
              style={{ background }}
            >
              {message}
            </motion.span>
          )}
        </AnimatePresence>
      </span>
    </div>
  );
}

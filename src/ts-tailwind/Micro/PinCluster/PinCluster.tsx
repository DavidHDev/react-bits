'use client';
import { useId, useRef, useState, type ReactNode, type KeyboardEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Camera01Icon,
  Coffee02Icon,
  Restaurant01Icon,
  BookOpen01Icon,
  FlowerIcon,
  Location01Icon,
  Cancel01Icon,
  Tick02Icon
} from '@hugeicons/core-free-icons';

export interface ClusterPin {
  id: string;
  title: string;
  detail?: string;
  color?: string;
  icon?: ReactNode;
}
export interface PinClusterProps {
  pins?: readonly ClusterPin[];
  children?: ReactNode;
  value?: string;
  defaultValue?: string;
  onChange?: (id: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  radius?: number;
  pinSize?: number;
  rotation?: number;
  stagger?: number;
  bounce?: number;
  surfaceColor?: string;
  inkColor?: string;
  showLines?: boolean;
  showDetails?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
}
const places: ClusterPin[] = [
  {
    id: 'cafe',
    title: 'Sunroom Coffee',
    detail: 'Café · 2 min walk',
    color: '#ff9c6a',
    icon: <HugeiconsIcon icon={Coffee02Icon} size={19} />
  },
  {
    id: 'garden',
    title: 'Rose Garden',
    detail: 'Public garden · 4 min walk',
    color: '#77d5a5',
    icon: <HugeiconsIcon icon={FlowerIcon} size={19} />
  },
  {
    id: 'gallery',
    title: 'Northlight',
    detail: 'Photo gallery · 7 min walk',
    color: '#96c5ff',
    icon: <HugeiconsIcon icon={Camera01Icon} size={19} />
  },
  {
    id: 'dinner',
    title: 'Marlow',
    detail: 'Restaurant · 5 min walk',
    color: '#ff93ae',
    icon: <HugeiconsIcon icon={Restaurant01Icon} size={19} />
  },
  {
    id: 'books',
    title: 'Paper Street',
    detail: 'Bookshop · 3 min walk',
    color: '#ffcf69',
    icon: <HugeiconsIcon icon={BookOpen01Icon} size={19} />
  }
];
const symbol = (p: ClusterPin) => p.icon ?? <HugeiconsIcon icon={Location01Icon} size={18} />;
const paint = (p: ClusterPin) => p.color ?? '#96c5ff';

export default function PinCluster({
  pins = places,
  children,
  value,
  defaultValue,
  onChange,
  open,
  defaultOpen = false,
  onOpenChange,
  radius = 74,
  pinSize = 38,
  rotation = 0,
  stagger = 0.024,
  bounce = 0.2,
  surfaceColor = '#19191b',
  inkColor = '#fafafa',
  showLines = true,
  showDetails = true,
  disabled = false,
  ariaLabel = 'Nearby places',
  className = ''
}: PinClusterProps) {
  const uid = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const [expanded, setExpanded] = useState(defaultOpen);
  const [local, setLocal] = useState(defaultValue);
  const [peek, setPeek] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const reduced = useReducedMotion();
  const active = open ?? expanded;
  const selected = value ?? local;
  const chosen = pins.find(p => p.id === selected);
  const stack = chosen ? [chosen, ...pins.filter(pin => pin.id !== selected)] : pins;
  const size = Math.min(7, pins.length);
  const pages = Math.ceil(pins.length / 7);
  const start = pages > 1 ? (page % pages) * 7 : 0;
  const visible = pins.slice(start, start + size);
  const preview = visible.find(p => p.id === peek) ?? visible.find(p => p.id === selected);
  const spring = reduced ? { duration: 0 } : { type: 'spring' as const, duration: 0.42, bounce };
  const shift = (next: boolean) => {
    if (disabled || next === active) return;
    setPeek(null);
    if (open === undefined) setExpanded(next);
    onOpenChange?.(next);
    if (!next) trigger.current?.focus({ preventScroll: true });
  };
  const keyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled || !active) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      shift(false);
      return;
    }
    const buttons = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('button[data-place]'));
    const current = buttons.indexOf(e.target as HTMLButtonElement);
    const next: Record<string, number> = {
      ArrowRight: current + 1,
      ArrowDown: current + 1,
      ArrowLeft: current <= 0 ? buttons.length - 1 : current - 1,
      ArrowUp: current <= 0 ? buttons.length - 1 : current - 1,
      Home: 0,
      End: buttons.length - 1
    };
    if (!Object.prototype.hasOwnProperty.call(next, e.key)) return;
    e.preventDefault();
    buttons[next[e.key] % buttons.length]?.focus();
  };
  return (
    <div
      className={`relative isolate box-border h-[282px] w-full max-w-[354px] select-none overflow-hidden rounded-[24px] [font-family:inherit] shadow-[inset_0_0_0_1px_light-dark(#0001,transparent),0_5px_16px_#0001] ${className}`}
      role="group"
      aria-label={ariaLabel}
      onKeyDown={keyDown}
      style={{ color: inkColor, background: surfaceColor, opacity: disabled ? 0.55 : 1 }}
      onClick={e => {
        if (!(e.target as HTMLElement).closest('button')) shift(false);
      }}
    >
      <div className="absolute inset-[5px] overflow-hidden rounded-[19px]">{children ?? <StreetMap />}</div>
      {pins.length > 0 && (
        <div className="absolute top-[40%] left-1/2">
          <motion.button
            type="button"
            className="absolute z-[4] grid place-items-center -translate-x-1/2 -translate-y-1/2 cursor-pointer overflow-hidden border-0 rounded-full p-0 text-inherit shadow-[0_6px_18px_#0003,0_1px_3px_#0002] disabled:cursor-not-allowed focus-visible:[outline:1px_solid_light-dark(rgb(0_0_0/65%),rgb(255_255_255/65%))] outline-offset-2"
            disabled={disabled}
            aria-label={active ? 'Close places' : `Show ${pins.length} places`}
            aria-expanded={active}
            aria-controls={uid}
            ref={trigger}
            onClick={() => shift(!active)}
            initial={false}
            animate={{ width: active ? 32 : 68 + Math.min(3, pins.length) * 17, height: active ? 32 : 46 }}
            whileTap={disabled || reduced ? undefined : { scale: 0.93 }}
            transition={spring}
            style={{ background: surfaceColor }}
          >
            <AnimatePresence initial={false}>
              {active ? (
                <motion.span
                  className="pointer-events-none absolute flex items-center justify-center gap-[12px]"
                  key="close"
                  initial={{ opacity: 0, rotate: reduced ? 0 : -45 }}
                  animate={{ opacity: 1, rotate: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduced ? 0 : 0.14 }}
                >
                  <HugeiconsIcon icon={Cancel01Icon} size={17} strokeWidth={2} />
                </motion.span>
              ) : (
                <motion.span
                  className="pointer-events-none absolute flex items-center justify-center gap-[12px]"
                  key="count"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduced ? 0 : 0.14 }}
                >
                  <span className="flex pl-[9px]">
                    {stack.slice(0, 3).map(p => (
                      <span
                        className="grid size-[30px] -ml-[9px] place-items-center rounded-full text-[#171719]"
                        key={p.id}
                        style={{ background: paint(p), boxShadow: `0 0 0 2px ${surfaceColor}` }}
                      >
                        {symbol(p)}
                      </span>
                    ))}
                  </span>
                  <span className="pr-[4px] text-[15px] font-semibold [font-family:inherit]">{pins.length}</span>
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
          <div id={uid}>
            {visible.map((pin, i) => {
              const angle = ((rotation - 90) / 180) * Math.PI + (i * Math.PI * 2) / visible.length;
              const x = Math.cos(angle) * radius;
              const y = Math.sin(angle) * radius;
              const hot = preview?.id === pin.id;
              const isChosen = selected === pin.id;
              const transition = { ...spring, delay: active && !reduced ? stagger * i : 0 };
              return (
                <div key={pin.id}>
                  {showLines && (
                    <motion.span
                      className="pointer-events-none absolute h-[2px] origin-left -translate-y-1/2"
                      aria-hidden="true"
                      style={{ width: radius, rotate: `${angle}rad`, background: surfaceColor }}
                      initial={false}
                      animate={{ scaleX: active ? 1 : 0, opacity: active ? (hot ? 1 : 0.58) : 0 }}
                      transition={transition}
                    />
                  )}
                  <motion.button
                    type="button"
                    data-place={pin.id}
                    className="absolute grid -translate-x-1/2 -translate-y-1/2 place-items-center cursor-pointer border-0 rounded-full p-0 text-[#171719] shadow-[0_3px_8px_#0003,0_1px_2px_#0002] disabled:cursor-not-allowed focus-visible:[outline:1px_solid_light-dark(rgb(0_0_0/65%),rgb(255_255_255/65%))] outline-offset-2"
                    aria-label={pin.title}
                    aria-pressed={isChosen}
                    aria-hidden={!active}
                    disabled={disabled || !active}
                    initial={false}
                    animate={{
                      x: active ? x : 0,
                      y: active ? y : 0,
                      opacity: active ? 1 : 0,
                      scale: !active ? 0.5 : hot ? 1.13 : 1
                    }}
                    transition={{ ...transition, scale: spring }}
                    whileTap={reduced || disabled ? undefined : { scale: 0.94 }}
                    style={{
                      background: paint(pin),
                      width: pinSize,
                      height: pinSize,
                      pointerEvents: active ? 'auto' : 'none',
                      zIndex: hot ? 3 : 2
                    }}
                    onPointerEnter={e => {
                      if (!disabled && e.pointerType !== 'touch') setPeek(pin.id);
                    }}
                    onPointerLeave={() => setPeek(null)}
                    onFocus={() => setPeek(pin.id)}
                    onBlur={() => setPeek(null)}
                    onClick={() => {
                      if (value === undefined) setLocal(pin.id);
                      onChange?.(pin.id);
                      setPeek(pin.id);
                    }}
                  >
                    {symbol(pin)}
                    {isChosen && (
                      <span
                        className="absolute right-[-3px] bottom-[-3px] grid size-[17px] place-items-center rounded-full shadow-[0_2px_4px_#0003]"
                        style={{ background: surfaceColor, color: inkColor }}
                      >
                        <HugeiconsIcon icon={Tick02Icon} size={12} strokeWidth={2.5} />
                      </span>
                    )}
                  </motion.button>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {active && pages > 1 && (
        <button
          type="button"
          className="absolute top-[12px] left-[12px] rounded-[10px] border-0 text-inherit cursor-pointer px-[10px] py-[7px] text-[11px]"
          style={{ background: surfaceColor }}
          disabled={disabled}
          onClick={() => {
            setPage((page + 1) % pages);
            setPeek(null);
          }}
        >
          More places
        </button>
      )}
      <AnimatePresence>
        {active && showDetails && preview && (
          <motion.div
            key="detail"
            className="pointer-events-none absolute z-[5] bottom-[12px] left-1/2 -translate-x-1/2 box-border flex w-[214px] max-w-[calc(100%-24px)] items-center gap-[10px] rounded-[15px] p-[8px] shadow-[0_4px_14px_#0002]"
            role="status"
            style={{ background: surfaceColor }}
            initial={{ opacity: 0, y: reduced ? 0 : 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduced ? 0 : 8 }}
            transition={{ duration: reduced ? 0 : 0.16 }}
          >
            <span
              className="grid size-[34px] shrink-0 place-items-center rounded-full text-[#171719]"
              style={{ background: paint(preview) }}
            >
              {symbol(preview)}
            </span>
            <motion.div
              key={preview.id}
              className="flex min-w-0 flex-col gap-[3px] text-left leading-[1.2] tracking-[-0.012em]"
              initial={{ opacity: reduced ? 1 : 0.45, x: reduced ? 0 : 4 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: reduced ? 0 : 0.14 }}
            >
              <span className="truncate text-[13px] font-[550]">{preview.title}</span>
              {preview.detail && <span className="truncate text-[11px] opacity-70">{preview.detail}</span>}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function StreetMap() {
  const pattern = useId();
  return (
    <svg viewBox="0 0 360 270" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <pattern id={pattern} width="94" height="68" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
          <rect width="94" height="68" fill="light-dark(#fff,#333538)" />
          <path fill="light-dark(#e8e7e4,#212226)" d="M2 3h49v24H2zM55 3h37v24H55zM2 31h30v34H2zM36 31h56v34H36z" />
          <path
            fill="light-dark(#dddcd8,#292a2e)"
            d="M5 6h12v17H5zM21 6h26v8H21zM59 6h21v6H59zM83 6h6v17h-6zM39 45h11v16H39zM54 34h35v27H54zM5 34h21v14H5z"
          />
        </pattern>
      </defs>
      <rect width="360" height="270" fill={`url(#${pattern})`} />
      <path fill="light-dark(#c2dfc0,#233930)" d="M166 64 292 8l37 83-126 56zM0 192l43-19 28 62-71 32z" />
      <g fill="none" strokeLinecap="round">
        <path
          stroke="light-dark(#e5f1cf,#364d40)"
          strokeWidth="2"
          d="M181 65q116-20 89 30t-78-11m74-56q12 53-61 111M8 246q27-50 37-57"
        />
        <path stroke="light-dark(#acd7f4,#1d374a)" strokeWidth="36" d="M-20 35C95 130 23 186 170 200s129-47 220-32" />
        <path
          stroke="light-dark(#fff,#383b3c)"
          strokeWidth="8"
          d="M39 -10l133 297M121 -30l154 322M-10 138L338 -17M-30 252l400-178M298 -10l86 192"
        />
        <path stroke="light-dark(#ffefb5,#51504a)" strokeWidth="5" d="M39 -10l133 297M-30 252l400-178" />
      </g>
      <g fill="light-dark(#777977,#858987)" fontSize="8.5" fontFamily="sans-serif" letterSpacing=".4">
        <text transform="translate(15 114) rotate(-24)">Park Lane</text>
        <text transform="translate(258 116) rotate(-24)">Kingsway</text>
        <text transform="translate(69 21) rotate(66)">Broad St</text>
      </g>
    </svg>
  );
}

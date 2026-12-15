'use client';
import { useState, useRef, useEffect, type ReactNode, type CSSProperties } from 'react';

export type RelayAgent = {
  id: string;
  name: string;
  task?: string;
  color?: string;
  icon?: ReactNode;
  disabled?: boolean;
};
export interface AgentRelayProps {
  agents?: RelayAgent[];
  value?: string;
  defaultValue?: string;
  onChange?: (id: string) => void;
  label?: string;
  width?: number;
  spacing?: number;
  duration?: number;
  showTasks?: boolean;
  colored?: boolean;
  disabled?: boolean;
  className?: string;
}
const segments = [0.36, 0.22, 0.11, 0.04];
const team: RelayAgent[] = [
  { id: 'scout', name: 'Scout', task: 'Research', color: '#46bfa6' },
  { id: 'studio', name: 'Studio', task: 'Design', color: '#a689ff' },
  { id: 'forge', name: 'Forge', task: 'Engineering', color: '#fc995c' }
];

function Mark({ index }: { index: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" width="22" height="22" aria-hidden="true">
      {index % 3 === 0 ? (
        <>
          {Array.from({ length: 10 }, (_, i) => (
            <rect key={i} x="10.65" y="1" width="2.7" height="7.9" rx="1.35" transform={`rotate(${i * 36} 12 12)`} />
          ))}
        </>
      ) : index % 3 === 1 ? (
        <path d="M12 12A10 10 0 0 1 2 2h10zm0 0a10 10 0 0 1 10-10v10zm0 0a10 10 0 0 1 10 10H12zm0 0A10 10 0 0 1 2 22V12z" />
      ) : (
        <path d="m1 18 7-13h4l-7 13zm6 0 7-13h4l-7 13zm6 0 5.2-9.6L23 18z" />
      )}
    </svg>
  );
}

export default function AgentRelay({
  agents = team,
  value,
  defaultValue,
  onChange,
  label = 'Router',
  width = 356,
  spacing = 12,
  duration = 720,
  showTasks = true,
  colored = true,
  disabled = false,
  className = ''
}: AgentRelayProps) {
  const [local, setLocal] = useState(defaultValue ?? agents.find(a => !a.disabled)?.id);
  const available = agents.filter(a => !a.disabled);
  const selected = agents.find(a => a.id === (value ?? local)) ?? available[0];
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const pulse = useRef<SVGGElement>(null);
  const hub = useRef<SVGSVGElement>(null);
  const target = useRef<HTMLSpanElement>(null);
  const speed = useRef(duration);
  useEffect(() => {
    speed.current = duration;
  }, [duration]);
  useEffect(() => {
    if (
      !pulse.current ||
      !hub.current ||
      !target.current ||
      !speed.current ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return;
    const ms = Math.max(100, speed.current);
    const trail = Array.from(pulse.current.children).map((path, i) => {
      const len = segments[i];
      return path.animate(
        [
          { strokeDashoffset: String(0.08 + len), opacity: 0 },
          { strokeDashoffset: String(len - 0.31), opacity: 1, offset: 0.26 },
          { strokeDashoffset: String(len - 0.94), opacity: 1, offset: 0.72 },
          { strokeDashoffset: String(len - 1.42), opacity: 0 }
        ],
        { duration: ms, easing: 'cubic-bezier(.36,0,.26,1)' }
      );
    });
    const spin = hub.current.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(90deg)' }], {
      duration: ms * 0.84,
      easing: 'cubic-bezier(.2,.82,.22,1)'
    });
    const arrival = target.current.animate(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(0.9)', offset: 0.28 },
        { transform: 'scale(1.09)', offset: 0.58 },
        { transform: 'scale(1)' }
      ],
      { delay: ms * 0.5, duration: ms * 0.63 }
    );
    return () => [...trail, spin, arrival].forEach(a => a.cancel());
  }, [selected?.id]);
  if (!agents.length) return null;
  const choose = (agent: RelayAgent) => {
    if (disabled || agent.disabled || selected?.id === agent.id) return;
    if (value === undefined) setLocal(agent.id);
    onChange?.(agent.id);
  };
  const gap = Math.max(0, spacing);
  const height = showTasks ? 56 : 46;
  const step = height + gap;
  const total = agents.length * step - gap;
  const wire = (i: number) => {
    const y = i * step + height / 2;
    return `M0 ${total / 2} C68 ${total / 2} 52 ${y} 120 ${y}`;
  };
  const d = selected ? wire(agents.indexOf(selected)) : '';
  const styleFor = (a?: RelayAgent) =>
    ({ '--ar-tint': colored && a?.color ? a.color : 'var(--ar-fg)' }) as CSSProperties;
  return (
    <div
      className={`[--ar-card:light-dark(#fff,#19191b)] [--ar-fg:light-dark(#19191b,#fafafa)] [--ar-mute:light-dark(#69696f,#a6a6ae)] [--ar-shadow:0_0_0_1px_light-dark(#14142110,transparent),0_2px_6px_light-dark(#14142109,transparent)] text-[color:var(--ar-fg)] flex items-center max-w-full text-[14px] tracking-[-.02em] ${className}`}
      style={{ width, gap: 0, ...styleFor(selected) }}
      role="radiogroup"
      aria-label="Assign to agent"
      aria-disabled={disabled}
    >
      <div className="relative grid place-items-center shrink-0 size-[58px] rounded-[20px] shadow-[var(--ar-shadow)] bg-[var(--ar-card)] text-[color:var(--ar-tint)] motion-safe:[transition:background-color_.24s,color_.24s,scale_.25s_cubic-bezier(.15,.8,.2,1.3),opacity_.2s]">
        <svg
          viewBox="0 0 28 28"
          width="28"
          height="28"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          ref={hub}
          aria-hidden="true"
        >
          {[0, 90, 180, 270].map(angle => (
            <path key={angle} d="M14 14C14 3 19 1 22 4C26 8 20 14 14 14Z" transform={`rotate(${angle} 14 14)`} />
          ))}
        </svg>
        {label && (
          <span className="absolute top-[calc(100%+8px)] text-[12px] leading-[16px] font-medium max-w-full truncate text-[color:var(--ar-mute)]">
            {label}
          </span>
        )}
      </div>
      <svg
        className="block flex-1 min-w-0"
        viewBox={`0 0 120 ${total}`}
        style={{ height: total }}
        preserveAspectRatio="none"
        aria-hidden="true"
        fill="none"
      >
        {agents.map((a, i) => (
          <path
            key={a.id}
            d={wire(i)}
            stroke="currentColor"
            opacity=".14"
            strokeWidth="1.4"
            vectorEffect="non-scaling-stroke"
          />
        ))}
        {selected && (
          <g stroke="var(--ar-tint)" strokeWidth="1.6" strokeLinecap="round">
            <path d={d} opacity=".82" vectorEffect="non-scaling-stroke" />
            <g ref={pulse}>
              {segments.map((len, i) => (
                <path
                  key={len}
                  d={d}
                  pathLength="1"
                  stroke={i === 3 ? 'white' : undefined}
                  strokeOpacity={i === 3 ? 0.9 : 0.34 + i * 0.25}
                  strokeWidth={4 - i * 0.62}
                  strokeDasharray={`${len} 2`}
                  strokeDashoffset=".45"
                  opacity="0"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </g>
          </g>
        )}
      </svg>
      <div className="grid flex-[0_0_54%] min-w-0" style={{ gap }}>
        {agents.map((a, i) => {
          const active = selected?.id === a.id;
          return (
            <button
              type="button"
              ref={node => {
                refs.current[i] = node;
              }}
              key={a.id}
              role="radio"
              aria-checked={active}
              tabIndex={active || (selected?.disabled && available[0] === a) ? 0 : -1}
              disabled={disabled || a.disabled}
              className="group flex items-center min-w-0 gap-[10px] py-[5px] pr-[15px] pl-[6px] text-inherit bg-[var(--ar-card)] border-0 shadow-[var(--ar-shadow)] rounded-[17px] tracking-[inherit] text-start cursor-pointer [-webkit-tap-highlight-color:transparent] enabled:hover:bg-[color-mix(in_srgb,var(--ar-card),var(--ar-fg)_4%)] aria-checked:bg-[color-mix(in_srgb,var(--ar-card),var(--ar-tint)_11%)] focus-visible:[outline:1px_solid_#8889] outline-offset-3 disabled:opacity-50 disabled:cursor-default motion-safe:enabled:active:scale-[.975] motion-safe:[transition:background-color_.24s,color_.24s,scale_.25s_cubic-bezier(.15,.8,.2,1.3),opacity_.2s]"
              style={{ ...styleFor(a), height }}
              onClick={() => choose(a)}
              onKeyDown={e => {
                const keys = ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'Home', 'End'];
                if (!keys.includes(e.key)) return;
                e.preventDefault();

                const delta = keys.indexOf(e.key) < 2 ? 1 : -1;
                const next =
                  e.key === 'Home'
                    ? available[0]
                    : e.key === 'End'
                      ? available[available.length - 1]
                      : available[(available.indexOf(a) + delta + available.length) % available.length];
                if (!next) return;
                refs.current[agents.indexOf(next)]?.focus();
                choose(next);
              }}
            >
              <span
                className="grid place-items-center h-[calc(100%-2px)] aspect-square rounded-[12px] text-[color:color-mix(in_srgb,var(--ar-tint),var(--ar-fg)_18%)] bg-[color-mix(in_srgb,var(--ar-tint)_12%,light-dark(#fff,#101012))] shrink-0 group-aria-checked:bg-[var(--ar-tint)] group-aria-checked:text-[color:light-dark(#fff,#131315)] motion-safe:[transition:background-color_.24s,color_.24s,scale_.25s_cubic-bezier(.15,.8,.2,1.3),opacity_.2s]"
                ref={active ? target : undefined}
                aria-hidden="true"
              >
                {a.icon ?? <Mark index={i} />}
              </span>
              <span className="min-w-0 truncate leading-[18px] font-medium">
                {a.name}
                {showTasks && a.task && (
                  <span className="block truncate text-[12px] font-normal leading-[16px] text-[color:var(--ar-mute)] tracking-[-.01em] mt-px">
                    {a.task}
                  </span>
                )}
              </span>
              <span
                className="ms-auto size-[6px] rounded-full bg-[var(--ar-tint)] opacity-0 scale-[.4] shrink-0 group-aria-checked:opacity-100 group-aria-checked:scale-100 motion-safe:[transition:background-color_.24s,color_.24s,scale_.25s_cubic-bezier(.15,.8,.2,1.3),opacity_.2s]"
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}

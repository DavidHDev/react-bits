import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import ArrowUpRight01Icon from '@hugeicons/core-free-icons/ArrowUpRight01Icon';
import Copy01Icon from '@hugeicons/core-free-icons/Copy01Icon';
import Tick02Icon from '@hugeicons/core-free-icons/Tick02Icon';
import { useColorMode } from '../../setup/color-mode';
import useAdaptiveQuality from '../../../hooks/useAdaptiveQuality';
import useInView from '../../../hooks/useInView';
import useReducedMotion from '../../../hooks/useReducedMotion';
import LandingWaves from './LandingWaves';
import { buildStudioUrl } from '../../common/Preview/studio-url';
import { LOOK, PRESET_OPTIONS, presetProps } from '../../../demo/Backgrounds/presets/GradientWaves';
import HeroIntro from './HeroIntro';
import HeroDots from './HeroDots';
import './HeroFrame.css';

const ORDER = ['ocean', 'dune', 'dusk', 'silk', 'aurora'];
const OPTIONS = ORDER.map(value => PRESET_OPTIONS.find(option => option.value === value));
const FIRST = 'dusk';
const STAGE = { tilt: 40 };
const INSTALL = 'npx shadcn@latest add @react-bits/GradientWaves-TS-TW';
const FIELDS = [
  { name: 'waveColor', type: 'color', label: 'Wave color' },
  { name: 'amplitude', min: 0, max: 5, step: 0.05, label: 'Amplitude' },
  { name: 'swell', min: 0, max: 40, step: 0.5, label: 'Swell' },
  { name: 'lightAngle', min: -180, max: 180, step: 1, label: 'Light angle' },
  { name: 'speed', min: 0, max: 1.5, step: 0.01, label: 'Speed' }
];
const HINTS = ['amplitude', 'swell'];
const SWATCHES = {
  dark: ['#fb923c', '#f9a8d4', '#c4b5fd', '#38bdf8', '#34d399', '#fde68a', '#e4e4e7'],
  light: ['#fb923c', '#e879f9', '#a78bfa', '#38bdf8', '#34d399', '#facc15', '#a1a1aa']
};

const lookFor = (preset, light) => ({ ...presetProps(preset, { light, defaults: LOOK }), ...STAGE });

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const decimals = step => (String(step).split('.')[1] || '').length;

const roundTo = (value, step) => Number((Math.round(value / step) * step).toFixed(decimals(step)));

function useDismiss(ref, open, close) {
  useEffect(() => {
    if (!open) return undefined;
    const onDown = event => {
      if (!ref.current?.contains(event.target)) close();
    };
    const onKey = event => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [ref, open, close]);
}

function ScrubNumber({ value, field, onChange }) {
  const drag = useRef(null);
  const [active, setActive] = useState(false);
  const range = field.max - field.min;

  const down = event => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, value };
    setActive(true);
  };
  const move = event => {
    if (!drag.current) return;
    const delta = ((event.clientX - drag.current.x) / 260) * range;
    onChange(roundTo(clamp(drag.current.value + delta, field.min, field.max), field.step));
  };
  const up = () => {
    drag.current = null;
    setActive(false);
  };
  const key = event => {
    const direction = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
    if (!direction) return;
    event.preventDefault();
    const amount = field.step * (event.shiftKey ? 10 : 1) * direction;
    onChange(roundTo(clamp(value + amount, field.min, field.max), field.step));
  };

  return (
    <span
      className="lh-scrub lh-value"
      role="slider"
      tabIndex={0}
      aria-label={field.label}
      aria-valuemin={field.min}
      aria-valuemax={field.max}
      aria-valuenow={value}
      data-active={active ? '' : undefined}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={key}
    >
      {roundTo(value, field.step)}
    </span>
  );
}

function ScrubColor({ value, swatches, label, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  return (
    <span className="lh-color" ref={ref}>
      <button
        type="button"
        className="lh-scrub lh-value"
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen(current => !current)}
      >
        <i style={{ background: value }} />
        {`"${value}"`}
      </button>
      {open && (
        <span className="lh-swatches">
          {swatches.map(color => (
            <button
              key={color}
              type="button"
              aria-label={color}
              aria-pressed={color.toLowerCase() === String(value).toLowerCase()}
              style={{ '--swatch': color }}
              onClick={() => onChange(color)}
            />
          ))}
        </span>
      )}
    </span>
  );
}

function Window({ title, className, status, action, depth, children, ...rest }) {
  const offset = useRef({ x: 0, y: 0 });
  const drag = useRef(null);

  const down = event => {
    if (event.button !== 0 || event.target.closest('button')) return;
    if (window.matchMedia('(max-width: 768px)').matches) return;
    drag.current = { x: event.clientX - offset.current.x, y: event.clientY - offset.current.y };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const move = event => {
    if (!drag.current) return;
    const x = event.clientX - drag.current.x;
    const y = event.clientY - drag.current.y;
    offset.current = { x, y };
    event.currentTarget.parentElement.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  };
  const up = () => {
    drag.current = null;
  };

  return (
    <div {...rest} className={`lh-window ${className}`} data-depth={depth}>
      <div className="lh-window-bar" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        {title}
        {action}
      </div>
      <div className="lh-well">{children}</div>
      {status && <div className="lh-window-status">{status}</div>}
    </div>
  );
}

const OUTPUT = ['✔ Checking registry.', '✔ Created 2 files.'];

function CopyCommand() {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(INSTALL);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };
  return (
    <button type="button" className="lh-window-action" onClick={copy} aria-label="Copy install command">
      <HugeiconsIcon icon={copied ? Tick02Icon : Copy01Icon} size={13} strokeWidth={1.8} />
    </button>
  );
}

function Terminal({ reduced }) {
  const [ref, visible] = useInView('0px');
  const started = useRef(false);
  const [typed, setTyped] = useState(reduced ? INSTALL.length : 0);
  const [shown, setShown] = useState(reduced ? OUTPUT.length : 0);
  const done = shown >= OUTPUT.length;

  useEffect(() => {
    if (done) return undefined;
    if (reduced || (!visible && started.current)) {
      setTyped(INSTALL.length);
      setShown(OUTPUT.length);
      return undefined;
    }
    if (!visible) return undefined;
    started.current = true;
    let timer = 0;
    const later = (fn, ms) => {
      timer = window.setTimeout(fn, ms);
    };
    const reveal = count => {
      setShown(count);
      if (count < OUTPUT.length) later(() => reveal(count + 1), 560);
    };
    const type = count => {
      setTyped(count);
      if (count < INSTALL.length) later(() => type(count + 1), 18 + ((count * 37) % 29));
      else later(() => reveal(1), 480);
    };
    later(() => type(1), 1500);
    return () => window.clearTimeout(timer);
  }, [done, reduced, visible]);

  const typing = typed < INSTALL.length;

  return (
    <div className="lh-term" ref={ref}>
      <div className="lh-term-line">
        <span className="lh-term-prompt">$</span> {INSTALL.slice(0, typed)}
        {typing && typed > 0 && <span className="lh-caret" />}
        <span className="lh-term-rest">{INSTALL.slice(typed)}</span>
      </div>
      {OUTPUT.map((line, index) => (
        <div key={line} className="lh-term-line lh-term-out" data-shown={index < shown ? '' : undefined}>
          <span className="lh-term-ok">{line.slice(0, 1)}</span>
          {line.slice(1)}
          {done && visible && index === OUTPUT.length - 1 && <span className="lh-caret lh-caret--idle" />}
        </div>
      ))}
    </div>
  );
}

const CYCLE_MS = 6000;

function useParallax(stageRef, enabled) {
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !enabled) return undefined;
    const desktop = window.matchMedia('(min-width: 769px)');
    const layers = Array.from(stage.querySelectorAll('[data-depth]'), node => ({
      node,
      x: Number(node.dataset.depth),
      y: Number(node.dataset.depthY ?? node.dataset.depth)
    }));
    let frame = 0;
    let last = 0;
    let x = 0;
    let y = 0;
    let tx = 0;
    let ty = 0;
    const tick = now => {
      const dt = last ? Math.min(64, now - last) : 16;
      const ease = 1 - Math.exp(-dt / 220);
      x += (tx - x) * ease;
      y += (ty - y) * ease;
      for (const layer of layers) {
        layer.node.style.translate = `${(x * layer.x).toFixed(2)}px ${(y * layer.y).toFixed(2)}px`;
      }
      const moving = Math.abs(tx - x) + Math.abs(ty - y) > 0.002;
      last = moving ? now : 0;
      frame = moving ? requestAnimationFrame(tick) : 0;
    };
    const move = event => {
      if (event.pointerType === 'touch' || !desktop.matches) return;
      tx = event.clientX / window.innerWidth - 0.5;
      ty = event.clientY / window.innerHeight - 0.5;
      if (!frame) frame = requestAnimationFrame(tick);
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      window.removeEventListener('pointermove', move);
      cancelAnimationFrame(frame);
      for (const layer of layers) layer.node.style.translate = '';
    };
  }, [stageRef, enabled]);
}

const Hero = () => {
  const { resolvedTheme } = useColorMode();
  const light = resolvedTheme === 'light';
  const [preset, setPreset] = useState(FIRST);
  const [edits, setEdits] = useState(null);
  const values = useMemo(() => ({ ...lookFor(preset, light), ...edits }), [preset, light, edits]);
  const [stageRef, visible] = useInView('0px');
  const [hover] = useState(() => window.matchMedia('(hover: hover) and (pointer: fine)').matches);
  const reduced = useReducedMotion();
  const step = useAdaptiveQuality(visible && !reduced);
  const [auto, setAuto] = useState(true);
  const [hold, setHold] = useState(false);
  useParallax(stageRef, visible && hover && !reduced && !step.lite);

  const pick = value => {
    setAuto(false);
    setEdits(null);
    setPreset(value);
  };

  const set = (name, value) => {
    setAuto(false);
    setEdits(current => ({ ...current, [name]: value }));
  };

  useEffect(() => {
    if (!auto || hold || !visible || reduced) return undefined;
    const timer = window.setTimeout(() => {
      const index = OPTIONS.findIndex(option => option.value === preset);
      setPreset(OPTIONS[(index + 1) % OPTIONS.length].value);
    }, CYCLE_MS);
    return () => window.clearTimeout(timer);
  }, [auto, hold, visible, preset, reduced]);

  const presets = useMemo(
    () =>
      OPTIONS.map(option => {
        const look = lookFor(option.value, light);
        return {
          ...option,
          colors: [look.horizonColor, look.waveColor, look.crestColor],
          hint: HINTS.map(name => `${name} ${look[name]}`).join(' · ')
        };
      }),
    [light]
  );

  const activeIndex = edits ? -1 : OPTIONS.findIndex(option => option.value === preset);

  const studioUrl = buildStudioUrl(
    'gradient-waves',
    Object.fromEntries(FIELDS.map(field => [field.name, values[field.name]]).concat([['tilt', STAGE.tilt]])),
    LOOK
  );

  return (
    <section className="ln-hero lh" style={{ '--lh-accent': values.waveColor }}>
      <HeroDots motion={!reduced && !step.lite} hover={hover} values={values} />
      <div className="lh-inner">
        <HeroIntro />

        <div className="lh-stage" ref={stageRef}>
          <div className="lh-art" data-depth="-12" data-depth-y="-9" aria-hidden="true">
            <LandingWaves
              key={String(reduced)}
              values={values}
              step={step}
              visible={visible}
              animate={!edits && !reduced}
            />
          </div>

          <Window depth={10} title="Terminal" className="lh-terminal" action={<CopyCommand />}>
            <Terminal reduced={reduced} />
          </Window>

          <Window depth={14} title="Hero.jsx" className="lh-code">
            <pre className="lh-pre">
              <code>
                <span className="lh-line">
                  <span className="lh-kw">import</span> GradientWaves <span className="lh-kw">from</span>{' '}
                  <span className="lh-str">&apos;./GradientWaves&apos;</span>;
                </span>
                <span className="lh-line"> </span>
                <span className="lh-line">
                  <span className="lh-kw">export default function</span> Hero() {'{'}
                </span>
                <span className="lh-line">
                  {'  '}
                  <span className="lh-kw">return</span> (
                </span>
                <span className="lh-line">{'    '}&lt;GradientWaves</span>
                {FIELDS.map(field => (
                  <span className="lh-line" key={field.name}>
                    {'      '}
                    <span className="lh-attr">{field.name}</span>
                    <span className="lh-punc">=</span>
                    {field.type === 'color' ? (
                      <ScrubColor
                        value={values[field.name]}
                        label={field.label}
                        swatches={SWATCHES[light ? 'light' : 'dark']}
                        onChange={value => set(field.name, value)}
                      />
                    ) : (
                      <>
                        <span className="lh-punc">{'{'}</span>
                        <ScrubNumber
                          value={values[field.name]}
                          field={field}
                          onChange={value => set(field.name, value)}
                        />
                        <span className="lh-punc">{'}'}</span>
                      </>
                    )}
                  </span>
                ))}
                <span className="lh-line">{'    '}/&gt;</span>
                <span className="lh-line">{'  '});</span>
                <span className="lh-line">{'}'}</span>
              </code>
            </pre>
          </Window>

          <Window
            depth={22}
            title="Presets"
            className="lh-presets"
            onPointerEnter={() => setHold(true)}
            onPointerLeave={() => setHold(false)}
            status={
              <Link to={studioUrl} className="lh-studio">
                Open in Background Studio
                <HugeiconsIcon icon={ArrowUpRight01Icon} size={14} strokeWidth={1.8} />
              </Link>
            }
          >
            <div className="lh-preset-list" role="radiogroup" aria-label="Presets">
              <span
                className="lh-preset-thumb"
                aria-hidden="true"
                data-hidden={activeIndex < 0 ? '' : undefined}
                style={{ '--i': Math.max(0, activeIndex) }}
              />
              {presets.map(option => (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={!edits && preset === option.value}
                  className="lh-preset"
                  onClick={() => pick(option.value)}
                >
                  <span className="lh-preset-swatches" aria-hidden="true">
                    {option.colors.map((color, index) => (
                      <i key={`${color}-${index}`} style={{ background: color }} />
                    ))}
                  </span>
                  <span className="lh-preset-name">{option.label}</span>
                  <span className="lh-preset-hint">{option.hint}</span>
                </button>
              ))}
            </div>
          </Window>
        </div>
      </div>
    </section>
  );
};

export default Hero;

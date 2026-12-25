import { useEffect, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Cancel01Icon, FavouriteIcon, Home09Icon, MusicNote03Icon, User02Icon } from '@hugeicons/core-free-icons';
import GlassSurface, { GlassGroup, GlassLens } from '../../../content/Components/GlassSurface/GlassSurface';
import Backdrop from './Backdrop';
import { bounce, clamp, keepsInk, materialOf, mix, photoOf, useSteadySpring } from './scene';

const TABS = [
  { label: 'Home', icon: Home09Icon, photo: 'lake', vivid: ['#44d5ff', '#0067d4'], solid: true },
  { label: 'Listen', icon: MusicNote03Icon, photo: 'coast', vivid: ['#23b4ff', '#005ec8'] },
  { label: 'Saved', icon: FavouriteIcon, photo: 'catalina', vivid: ['#17a8ff', '#0066d3'], solid: true },
  { label: 'Profile', icon: User02Icon, photo: 'mojave', vivid: ['#20b1ff', '#0065d1'], solid: true }
];

const LAST = TABS.length - 1;
const TALL = 62;
const SHORT = 48;
const GAP = 8;
const PAD = 4;
const EDGE = 67;
const MORPH = bounce(0.3, 0.8);
const TRAIL = bounce(0.36, 0.9);
const SPLIT = bounce(0.5, 0.88);

const measure = width => {
  const full = Math.min(360, width - 24);
  const bar = full - TALL - GAP;
  const room = bar - PAD * 2;
  const tab = Math.round(76 - (282 - room) * 0.3);
  const wide = width >= 640;
  const place = { top: wide ? '29%' : 0, transform: wide ? 'scale(1.25)' : 'none' };
  return { full, bar, tab, step: (room - tab) / LAST, place };
};

const ease = value => value * value * (3 - 2 * value);

const blurOf = (shown, most = 2.5) =>
  shown > 0.995 || shown < 0.005 ? 'none' : `blur(${((1 - shown) * most).toFixed(2)}px)`;

const send = (target, type, x, y) =>
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, pointerId: -7, pointerType: 'touch', clientX: x, clientY: y })
  );

const Icon = ({ icon, solid }) => (
  <HugeiconsIcon icon={icon} size={32} strokeWidth={2} fill={solid ? 'currentColor' : 'none'} />
);

const Magnifier = () => (
  <svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" aria-hidden="true">
    <path d="M20.2 11.8a8.2 8.2 0 1 1-16.4 0 8.2 8.2 0 0 1 16.4 0Z" strokeWidth="2.15" />
    <path d="m18.3 18.1 5.5 5.7" strokeWidth="3.1" strokeLinecap="round" />
  </svg>
);

const TabBar = ({ glass, merge, width, light, still, showFps }) => {
  const { full, bar, tab, step, place } = measure(width);
  const calm = useReducedMotion();
  const rowRef = useRef(null);
  const findRef = useRef(null);
  const inputRef = useRef(null);
  const timers = useRef({});
  const ghost = useRef(false);
  const finger = useRef('');
  const morph = useRef({ folds: false, opens: false, cross: 1 });
  const [index, setIndex] = useState(0);
  const [searching, setSearching] = useState(false);
  const [apart, setApart] = useState(false);
  const [lensed, setLensed] = useState(true);
  const [stand, setStand] = useState('');
  const [moving, setMoving] = useState(false);
  const [touched, setTouched] = useState(false);
  const [beat, setBeat] = useState(0);

  const open = useSteadySpring(0, MORPH);
  const trail = useSteadySpring(0, TRAIL);
  const split = useSteadySpring(0, SPLIT);
  const closeScale = useSteadySpring(1, SPLIT);
  const pillShown = useMotionValue(1);
  const lensShown = useMotionValue(1);
  const byLaw = (fold, fan) => v => (morph.current.folds ? fold(v) : fan(v));

  const height = useTransform(open, v => mix(TALL, SHORT, v));
  const y = useTransform(height, h => (TALL - h) / 2);
  const barX = useTransform(open, v => 7 * v);
  const barWidth = useTransform(open, v => mix(bar, SHORT, v));
  const rowScale = useTransform(open, v => mix(1, SHORT / (morph.current.folds ? TALL : bar), v));
  const rowShown = useTransform(
    open,
    byLaw(
      v => clamp(1 - v) ** 1.2,
      v => clamp(1 - v / 0.85)
    )
  );
  const rowBlur = useTransform(rowShown, v => blurOf(v));
  const pillOpacity = useTransform([pillShown, rowShown], ([own, row]) => own * row);
  const iconX = useTransform(open, v => mix(PAD + step * index + tab / 2, SHORT / 2, v) - 16);
  const iconShown = useTransform(
    open,
    byLaw(
      () => 1,
      v => 1 - clamp(v) ** 1.7
    )
  );

  const fieldX = useTransform(open, v => mix(full - TALL, EDGE, v));
  const fieldWidth = useTransform([fieldX, trail], ([x, v]) => full - EDGE * v - x);
  const findX = useTransform(open, v => -9 * v);
  const findScale = useTransform(open, v => 1 - 0.27 * v);
  const findColor = useTransform(open, v => {
    const { folds, opens } = morph.current;
    const tone = folds && opens ? 1 - ease(clamp((v - 0.03) / 0.73)) : 0;
    return tone ? `color-mix(in srgb, var(--vivid) ${(tone * 100).toFixed(1)}%, currentColor)` : 'inherit';
  });
  const textX = useTransform(
    open,
    byLaw(
      v => (v - 1) * (full - TALL - EDGE) * 0.17,
      () => 0
    )
  );
  const textScale = useTransform(fieldWidth, w => (morph.current.folds ? 1 : w / (full - EDGE * 2)));
  const textShown = useTransform(
    open,
    byLaw(
      v => (morph.current.opens ? clamp((v - 0.47) / 0.53) : clamp((v - 0.36) / 0.56)),
      v => clamp(v) ** 2.5
    )
  );
  const textBlur = useTransform(textShown, v => blurOf(v, morph.current.opens ? 2.5 : 1.1));

  const closeSize = useTransform(closeScale, v => SHORT * Math.max(v, 0.02));
  const closeX = useTransform([split, fieldX, closeSize], ([v, x, size]) => {
    return Math.max(mix(full - 142, full - 31, v), x + SHORT / 2) - size / 2;
  });
  const closeY = useTransform(closeSize, size => (TALL - size) / 2);
  const crossShown = useTransform([split, closeScale], ([v, size]) =>
    morph.current.opens ? clamp((v - 0.27) / 0.5) : clamp((size - 0.65) / 0.35)
  );
  const crossScale = useTransform([open, closeScale], ([v, size]) => (morph.current.opens ? Math.min(v, 1) : size));
  const crossOpacity = useTransform(crossShown, v => v * (morph.current.opens ? 1 : morph.current.cross));
  const crossBlur = useTransform(crossShown, v => blurOf(v));

  const later = (name, run, wait) => {
    clearTimeout(timers.current[name]);
    timers.current[name] = setTimeout(run, wait);
  };

  const letGo = type => {
    if (!ghost.current) return;
    ghost.current = false;
    send(window, type, 0, 0);
  };

  const land = fade => {
    clearTimeout(timers.current.land);
    setLensed(true);
    lensShown.jump(fade ? 0 : 1);
    if (fade) animate(lensShown, 1, { duration: 0.12, ease: 'linear' });
    else setStand('');
    later('stand', () => setStand(''), fade ? 160 : 0);
  };

  const search = (next, { typing = false, keyed = false, cross = 1 } = {}) => {
    const { folds } = morph.current;
    const turns = next ? open.get() < 0.05 : open.get() > 0.72;
    Object.assign(morph.current, { folds: turns ? next : folds, opens: next, cross });
    letGo('pointercancel');
    setTouched(true);
    setMoving(true);
    setSearching(next);
    setLensed(false);
    setStand(morph.current.folds ? 'fold' : 'fan');
    clearTimeout(timers.current.stand);
    pillShown.jump(morph.current.folds ? 1 : 0);
    if (!morph.current.folds) animate(pillShown, 1, { delay: 0.045, duration: 0.155, ease: 'linear' });
    if (next && !apart) {
      split.place(0);
      closeScale.place(1);
    }
    open.set(next ? 1 : 0);
    if (next) split.set(1);
    closeScale.set(next ? 1 : 0);
    clearTimeout(timers.current.trail);
    if (next) later('trail', () => trail.set(1, TRAIL), 64);
    else trail.set(0, MORPH);
    if (next) setApart(true);
    later('apart', () => !next && setApart(false), 320);
    later('land', () => !next && land(true), 420);
    later('moving', () => setMoving(false), 700);
    later('focus', () => typing && inputRef.current?.focus({ preventScroll: true }), 320);
    if (next) return;
    if (keyed) findRef.current.focus({ preventScroll: true });
    else inputRef.current.blur();
  };

  useEffect(() => {
    const pending = timers.current;
    return () => {
      letGo('pointercancel');
      Object.values(pending).forEach(clearTimeout);
    };
  }, []);

  useEffect(() => {
    for (const { photo } of TABS) new Image().src = photoOf(photo, light);
  }, [light]);

  useEffect(() => {
    if (touched || still || calm) return undefined;
    const ends = new AbortController();
    const rest = ({ isTrusted }) => isTrusted && setTouched(true);
    const wait = setTimeout(() => {
      const next = rowRef.current?.children[(index + 1) % TABS.length];
      if (!next) return;
      const box = next.getBoundingClientRect();
      setBeat(beat + 1);
      if (box.top < 0 || box.bottom > window.innerHeight) return;
      ghost.current = true;
      send(next, 'pointerdown', box.left + box.width / 2, box.top + box.height / 2);
      later('ghost', () => letGo('pointerup'), 110);
    }, 3200);
    for (const name of ['pointerdown', 'keydown']) {
      window.addEventListener(name, rest, { capture: true, signal: ends.signal });
    }
    return () => {
      ends.abort();
      clearTimeout(wait);
    };
  }, [touched, still, calm, index, beat]);

  const onTouch = ({ isTrusted, pointerType }) => {
    if (!isTrusted) return;
    finger.current = pointerType;
    letGo('pointercancel');
    setTouched(true);
    if (stand && !searching) land(false);
  };

  const onKeyDown = event => {
    const spot = { ArrowRight: index + 1, ArrowLeft: index + LAST, Home: 0, End: LAST }[event.key];
    if (spot === undefined) return;
    event.preventDefault();
    const next = spot % TABS.length;
    letGo('pointercancel');
    setTouched(true);
    setIndex(next);
    rowRef.current.children[next].focus({ preventScroll: true });
  };

  const onEscape = event => {
    if (event.key !== 'Escape' || !searching) return;
    event.stopPropagation();
    search(false, { keyed: true });
  };

  const reachable = active => ({ tabIndex: active ? 0 : -1, inert: active ? undefined : true });
  const round = { ...glass, adaptive: !keepsInk(glass), width: '100%', height: '100%', borderRadius: TALL / 2 };
  const { icon, solid, label, photo, vivid } = TABS[index];
  const coined = stand === 'fold';
  const pill = coined
    ? { left: 7, top: 7, width: SHORT, height: SHORT }
    : { left: PAD + step * index, top: PAD, width: tab, height: TALL - PAD * 2 };

  return (
    <Backdrop photo={photo} light={light}>
      <GlassGroup
        {...materialOf(glass)}
        merge={moving ? 0 : merge}
        showFps={showFps}
        className="glass-tabs"
        style={{ ...place, width: full, height: TALL, '--vivid': vivid[light ? 1 : 0] }}
        onPointerDownCapture={onTouch}
        onKeyDown={onEscape}
      >
        <motion.div className="glass-tabs__piece" style={{ x: barX, y, width: barWidth, height }}>
          <GlassSurface {...round}>
            {stand && (
              <motion.span
                className="glass-tabs__pill"
                style={{
                  ...pill,
                  scale: rowScale,
                  opacity: pillOpacity,
                  transformOrigin: `${-pill.left}px ${-pill.top}px`
                }}
              />
            )}
            <div className="glass-tabs__clip">
              <motion.div
                className="glass-tabs__row"
                data-moving={stand || undefined}
                style={{ width: bar, opacity: rowShown, filter: rowBlur, scale: rowScale }}
              >
                {coined && (
                  <span className="glass-tabs__coin" data-lit>
                    <span className="glass-tabs__tab" style={{ left: PAD - 7, width: tab }}>
                      <Icon {...TABS[0]} />
                      <span>{TABS[0].label}</span>
                    </span>
                  </span>
                )}
                <div
                  ref={rowRef}
                  className="glass-tabs__list"
                  role="tablist"
                  aria-label="Sections"
                  inert={searching || undefined}
                  onKeyDown={onKeyDown}
                >
                  {TABS.map((item, i) => (
                    <button
                      key={item.label}
                      type="button"
                      className="glass-tabs__tab"
                      role="tab"
                      aria-selected={i === index}
                      tabIndex={i === index ? 0 : -1}
                      data-lit={(stand === 'fan' && i === index) || undefined}
                      data-cut={(coined && !i) || undefined}
                      style={{ left: PAD + step * i, width: tab, zIndex: TABS.length - i }}
                      onClick={() => setIndex(i)}
                    >
                      {(i !== index || (coined && !i)) && <Icon {...item} />}
                      <span>{item.label}</span>
                    </button>
                  ))}
                </div>
              </motion.div>
              <motion.span
                className="glass-tabs__current"
                data-lit={stand === 'fan' || undefined}
                style={{ x: iconX, opacity: iconShown }}
              >
                <Icon icon={icon} solid={solid} />
              </motion.span>
            </div>
            <button
              type="button"
              className="glass-tabs__back"
              aria-label={`Back to ${label}`}
              {...reachable(searching)}
              onClick={({ detail }) => search(false, { keyed: !detail })}
            />
            <motion.div
              className="glass-tabs__lens"
              style={{ opacity: lensShown, visibility: lensed ? 'visible' : 'hidden' }}
            >
              <GlassLens value={index} vibrant onChange={setIndex}>
                <div className="glass-tabs__copy" style={{ width: bar }}>
                  {TABS.map((item, i) => (
                    <span key={item.label} className="glass-tabs__tab" style={{ left: PAD + step * i, width: tab }}>
                      <Icon {...item} />
                      <span>{item.label}</span>
                    </span>
                  ))}
                </div>
              </GlassLens>
            </motion.div>
          </GlassSurface>
        </motion.div>
        <motion.div className="glass-tabs__piece" style={{ x: fieldX, y, width: fieldWidth, height, zIndex: 1 }}>
          <GlassSurface {...round} introDelay={0.08}>
            <div className="glass-tabs__field">
              <motion.button
                ref={findRef}
                type="button"
                className="glass-tabs__find"
                aria-label="Search"
                aria-expanded={searching}
                tabIndex={searching ? -1 : 0}
                style={{ x: findX, scale: findScale, color: findColor }}
                onClick={({ detail }) =>
                  searching
                    ? inputRef.current.focus({ preventScroll: true })
                    : search(true, { typing: !detail || finger.current !== 'touch' })
                }
              >
                <Magnifier />
              </motion.button>
              <motion.input
                ref={inputRef}
                placeholder="Search"
                aria-label="Search"
                {...reachable(searching)}
                style={{ x: textX, scale: textScale, opacity: textShown, filter: textBlur }}
              />
            </div>
          </GlassSurface>
        </motion.div>
        {apart && (
          <motion.div
            className="glass-tabs__piece"
            style={{ x: closeX, y: closeY, width: closeSize, height: closeSize }}
          >
            <GlassSurface {...round} intro={false}>
              <motion.button
                type="button"
                className="glass-tabs__close"
                aria-label="Close search"
                {...reachable(searching)}
                style={{ scale: crossScale, opacity: crossOpacity, filter: crossBlur }}
                onClick={({ detail }) => search(false, { keyed: !detail, cross: detail ? 0.37 : 1 })}
              >
                <HugeiconsIcon icon={Cancel01Icon} size={30} strokeWidth={1.7} />
              </motion.button>
            </GlassSurface>
          </motion.div>
        )}
      </GlassGroup>
    </Backdrop>
  );
};

export default TabBar;

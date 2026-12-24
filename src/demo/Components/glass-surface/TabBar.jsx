import { useEffect, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useSpring, useTransform, useVelocity } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Cancel01Icon,
  FavouriteIcon,
  Home09Icon,
  MusicNote03Icon,
  Search01Icon,
  UserIcon
} from '@hugeicons/core-free-icons';
import GlassSurface, { GlassGroup } from '../../../content/Components/GlassSurface/GlassSurface';
import Backdrop from './Backdrop';
import { clamp, holdPointer, materialOf, photoOf } from './scene';

const TABS = [
  { label: 'Home', icon: Home09Icon, photo: 'lake', solid: true },
  { label: 'Listen', icon: MusicNote03Icon, photo: 'coast' },
  { label: 'Saved', icon: FavouriteIcon, photo: 'catalina', solid: true },
  { label: 'Profile', icon: UserIcon, photo: 'mojave', solid: true }
];

const LAST = TABS.length - 1;
const PAD = 6;
const MELT = 30;
const MORPH = { stiffness: 260, damping: 27, mass: 0.9 };
const GLIDE = { stiffness: 520, damping: 40 };
const LIFT = { stiffness: 630, damping: 46 };
const STRETCH = { stiffness: 176, damping: 17 };
const GROW = 24;
const ICON = { size: 28, strokeWidth: 2 };

const Tabs = ({ tab, index, small, iconOpacity, scale = 1 }) =>
  TABS.map(({ label, icon, solid }, i) => (
    <motion.span
      key={label}
      className="glass-tabs__tab"
      role="tab"
      aria-label={label}
      aria-selected={i === index}
      style={{ width: tab, fontSize: Math.min(12, tab / 4), scale }}
    >
      <motion.span style={{ opacity: i === index ? iconOpacity : 1 }}>
        <HugeiconsIcon icon={icon} {...ICON} fill={solid ? 'currentColor' : 'none'} />
      </motion.span>
      {!small && label}
    </motion.span>
  ));

const TabBar = ({ glass, width, light, still, showFps }) => {
  const small = width < 560;
  const height = small ? 60 : 84;
  const gap = small ? 10 : 12;
  const tab = Math.min(106, Math.floor((width - (small ? 20 : 32) - height - gap - PAD * 2) / TABS.length));
  const row = tab * TABS.length;
  const full = row + PAD * 2;
  const round = { width: '100%', height: '100%', borderRadius: height / 2 };

  const rowRef = useRef(null);
  const inputRef = useRef(null);
  const timers = useRef({});
  const [index, setIndex] = useState(0);
  const [searching, setSearching] = useState(false);
  const [melting, setMelting] = useState(false);
  const [touched, setTouched] = useState(false);

  const at = useSpring(0, GLIDE);
  const lift = useSpring(0, LIFT);
  const open = useSpring(0, MORPH);
  const spot = useMotionValue(0);
  const barWidth = useTransform(open, v => full + (height - full) * v);
  const fieldWidth = useTransform(open, v => height + (full - height) * v);
  const fieldOpacity = useTransform(open, [0.5, 0.95], [0, 1]);
  const tabsOpacity = useTransform(open, [0, 0.28], [1, 0]);
  const backOpacity = useTransform(open, [0, 0.02], [0, 1]);
  const iconOpacity = useTransform(backOpacity, v => 1 - v);
  const backX = useTransform(open, v => (PAD + (index + 0.5) * tab - height / 2) * (1 - v));
  const backY = useTransform(open, v => (small ? 0 : (v - 1) * 8));
  const magnify = useTransform(lift, v => 1 + v * 0.16);
  const lensOpacity = useTransform(lift, v => clamp(v * 1.8));
  const pillColor = useTransform(
    lensOpacity,
    v => `color-mix(in srgb, var(--lifted) ${(v * 100).toFixed(1)}%, var(--resting))`
  );
  const speed = useVelocity(at);
  const rush = useTransform(speed, v => Math.min(1, (Math.abs(v) * tab) / 900));
  const stretch = useSpring(rush, STRETCH);
  const lens = useTransform([at, lift, stretch], ([x, l, s]) => {
    const past = x - Math.min(LAST, Math.max(0, x));
    const w = (tab + l * GROW) * (1 + s * l * 0.13) - Math.abs(past) * tab * 0.5;
    const h = (height - PAD * 2 + l * GROW) * (1 - s * l * 0.14) + Math.abs(past) * tab * 0.12;
    return { x: (x - past * 0.5 + 0.5) * tab - w / 2, y: (height - h) / 2, w, h };
  });
  const lensX = useTransform(lens, ({ x }) => x);
  const lensY = useTransform(lens, ({ y }) => y);
  const lensWidth = useTransform(lens, ({ w }) => w);
  const lensHeight = useTransform(lens, ({ h }) => h);
  const inside = useTransform(
    lens,
    ({ x, y, w, h }) => `inset(${y}px ${row - x - w}px ${height - y - h}px ${x}px round ${h / 2}px)`
  );
  const outside = useTransform(lens, ({ x, y, w, h }) => {
    const r = h / 2;
    return `path(evenodd, "M-20 -20H${row + 20}V${height + 20}H-20ZM${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z")`;
  });

  const later = (name, run, wait) => {
    clearTimeout(timers.current[name]);
    timers.current[name] = setTimeout(run, wait);
  };

  const raise = () => {
    clearTimeout(timers.current.settle);
    lift.set(1);
  };

  const settle = (next, wait = 220) => {
    setIndex(next);
    at.set(next);
    later('settle', () => lift.set(0), wait);
  };

  useEffect(() => {
    const pending = timers.current;
    return () => Object.values(pending).forEach(clearTimeout);
  }, []);

  useEffect(() => {
    for (const { photo } of TABS) new Image().src = photoOf(photo, light);
  }, [light]);

  useEffect(() => {
    if (touched || still) return undefined;
    let glide;
    const wait = setTimeout(() => {
      const next = (index + 1) % TABS.length;
      raise();
      glide = animate(index, next, {
        delay: 0.2,
        duration: 0.5 + Math.abs(next - index) * 0.25,
        ease: [0.6, 0, 0.3, 1],
        onUpdate: value => at.set(value),
        onComplete: () => settle(next, 320)
      });
    }, 3200);
    return () => {
      clearTimeout(wait);
      glide?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [touched, still, index]);

  const onPointerDown = event => {
    if (event.button !== 0 || searching) return;
    const { left } = rowRef.current.getBoundingClientRect();
    const nearest = () => Math.min(LAST, Math.max(0, Math.round(spot.get())));
    const move = ({ clientX }) => {
      const raw = (clientX - left) / tab - 0.5;
      const held = Math.min(LAST, Math.max(0, raw));
      spot.set(held + ((raw - held) * 0.3) / (1 + Math.abs(raw - held) * 2.2));
      at.set(spot.get());
      setIndex(nearest());
    };
    setTouched(true);
    raise();
    move(event);
    holdPointer(event, move, () => settle(nearest()));
  };

  const onKeyDown = event => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    setTouched(true);
    raise();
    settle((index + step + TABS.length) % TABS.length);
  };

  const search = next => {
    setTouched(true);
    setSearching(next);
    setMelting(true);
    open.set(next ? 1 : 0);
    later('melt', () => setMelting(false), 420);
    if (next) later('focus', () => inputRef.current?.focus({ preventScroll: true }), 320);
  };

  const reachable = active => ({ tabIndex: active ? 0 : -1, inert: active ? undefined : true });

  return (
    <Backdrop photo={TABS[index].photo} light={light}>
      <GlassGroup
        {...materialOf(glass)}
        showFps={showFps}
        merge={melting ? Math.max(MELT, glass.merge) : glass.merge}
        className="glass-tabs"
        style={{ height, gap }}
      >
        <motion.div style={{ width: barWidth, height }}>
          <GlassSurface {...glass} {...round} elasticity={glass.elasticity * 0.5} interactive={!searching}>
            <motion.div
              ref={rowRef}
              className="glass-tabs__row"
              role="tablist"
              aria-label="Sections"
              {...reachable(!searching)}
              style={{ width: row, opacity: tabsOpacity }}
              onPointerDown={onPointerDown}
              onKeyDown={onKeyDown}
            >
              <motion.div
                className="glass-tabs__pill"
                style={{
                  x: lensX,
                  y: lensY,
                  width: lensWidth,
                  height: lensHeight,
                  backgroundColor: pillColor
                }}
              />
              <motion.div className="glass-tabs__layer" style={{ clipPath: outside }}>
                <Tabs tab={tab} index={index} small={small} iconOpacity={iconOpacity} />
              </motion.div>
              <motion.div
                className="glass-tabs__layer"
                aria-hidden="true"
                style={{ clipPath: inside, color: 'var(--accent)' }}
              >
                <Tabs tab={tab} index={index} small={small} iconOpacity={iconOpacity} scale={magnify} />
              </motion.div>
              <motion.div
                className="glass-tabs__lens"
                style={{ x: lensX, y: lensY, width: lensWidth, height: lensHeight, opacity: lensOpacity }}
              >
                <GlassSurface
                  {...glass}
                  cutout
                  width="100%"
                  height="100%"
                  borderRadius={80}
                  interactive={false}
                  adaptive={false}
                  intro={false}
                  frost={0}
                  tintOpacity={0}
                  saturation={glass.saturation * 1.5}
                  depth={14}
                  refraction={glass.refraction * 0.55}
                  shadow={glass.shadow * 0.5}
                  zoom={1}
                >
                  <span className="glass-tabs__shade" />
                </GlassSurface>
              </motion.div>
            </motion.div>
            <motion.button
              type="button"
              className="glass-tabs__back"
              aria-label={`Back to ${TABS[index].label}`}
              {...reachable(searching)}
              style={{ width: height, x: backX, y: backY, opacity: backOpacity, color: 'var(--accent)' }}
              onClick={() => search(false)}
            >
              <HugeiconsIcon icon={TABS[index].icon} {...ICON} fill={TABS[index].solid ? 'currentColor' : 'none'} />
            </motion.button>
          </GlassSurface>
        </motion.div>
        <motion.div style={{ width: fieldWidth, height }}>
          <GlassSurface {...glass} {...round} introDelay={0.12}>
            <div className="glass-tabs__field" onClick={() => !searching && search(true)}>
              <button
                type="button"
                className="glass-tabs__icon"
                style={{ width: height }}
                aria-label="Search"
                aria-expanded={searching}
              >
                <HugeiconsIcon icon={Search01Icon} {...ICON} strokeWidth={2.4} />
              </button>
              <motion.input
                ref={inputRef}
                placeholder="Search"
                aria-label="Search"
                {...reachable(searching)}
                style={{ opacity: fieldOpacity }}
                onKeyDown={event => event.key === 'Escape' && search(false)}
              />
              <motion.button
                type="button"
                className="glass-tabs__clear"
                aria-label="Close search"
                {...reachable(searching)}
                style={{ opacity: fieldOpacity }}
                onClick={event => {
                  event.stopPropagation();
                  search(false);
                }}
              >
                <HugeiconsIcon icon={Cancel01Icon} size={22} strokeWidth={1.8} />
              </motion.button>
            </div>
          </GlassSurface>
        </motion.div>
      </GlassGroup>
    </Backdrop>
  );
};

export default TabBar;

import { useEffect, useId, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform } from 'motion/react';
import GlassSurface, { GlassGroup } from '../../../content/Components/GlassSurface/GlassSurface';
import Backdrop from './Backdrop';
import { bounce, clamp, keepsInk, materialOf, mix, photoOf, useSteadySpring } from './scene';

const PLACES = [
  { name: 'Lake Tahoe', photo: 'lake' },
  { name: 'Golden Gate', photo: 'golden-gate' },
  { name: 'Catalina', photo: 'catalina' },
  { name: 'Mojave', photo: 'mojave' },
  { name: 'Sequoia', photo: 'sequoia' }
];

const LAST = PLACES.length - 1;
const WIDE = 180;
const TALL = 48;
const MENU = 250;
const ROW = 42;
const PAD = 10;
const DEEP = PAD * 2 + ROW * PLACES.length;
const SEED = 24;
const DOT = 12;
const DROP = 47;
const ROUND = 32;
const OPEN = [0.35, 0.75];
const SHUT = [0.49, 0.8];
const NARROW = [0.205, 0.96];
const WIDEN = [0.54, 0.74];
const SLIDE = bounce(0.22, 0.9);

const trackOf = points => {
  const end = points.at(-1)[0];
  return [
    points.map(([, value]) => value),
    { duration: end, times: points.map(([time]) => time / end), ease: 'linear' }
  ];
};

const DIP = trackOf([
  [0, null],
  [0.033, 7.8],
  [0.067, 28.4],
  [0.083, 39.7],
  [0.1, 48.2],
  [0.117, 51.6],
  [0.133, 50.5],
  [0.15, 46],
  [0.183, 32],
  [0.217, 18],
  [0.25, 7.7],
  [0.283, 1.7],
  [0.317, -1.1],
  [0.367, -2],
  [0.433, -1.1],
  [0.533, 0]
]);
const DUCK = trackOf([
  [0, null],
  [0.017, 15.6],
  [0.034, 33.2],
  [0.05, 45.8],
  [0.067, 50.9],
  [0.084, 50.1],
  [0.1, 45.5],
  [0.134, 32],
  [0.167, 19.6],
  [0.2, 10.9],
  [0.25, 4],
  [0.3, 1.4],
  [0.4, 0]
]);
const HOP = trackOf([
  [0, null],
  [0.034, -0.8],
  [0.067, -3.8],
  [0.1, -9.1],
  [0.117, -11.8],
  [0.134, -13.8],
  [0.167, -15.3],
  [0.2, -14.4],
  [0.234, -12],
  [0.267, -9.1],
  [0.3, -6.4],
  [0.35, -3.2],
  [0.4, -1.2],
  [0.45, -0.2],
  [0.55, 0]
]);

const FOG = trackOf([
  [0, null],
  [0.03, 1.05],
  [0.06, 1.8],
  [0.09, 2.8],
  [0.12, 2.9],
  [0.16, 2.1],
  [0.21, 1],
  [0.29, 0.1],
  [0.32, 0]
]);
const HAZE = trackOf([
  [0, null],
  [0.02, 1.05],
  [0.05, 2.4],
  [0.08, 2.6],
  [0.11, 2],
  [0.15, 1.3],
  [0.2, 0.5],
  [0.27, 0]
]);

const loosen = ([response, ratio], soft) => bounce(response, 1 - (1 - ratio) * soft);
const swing = ([values, options], soft) => {
  const strength = soft > 1 ? 1 + (soft - 1) * 0.3 : soft;
  return [values.map(value => value && value * strength), options];
};

const seedOf = grown => SEED * clamp(grown / 0.15);

const mistOf = ([shown, fog, scale]) => {
  const size = Math.hypot((1 - shown) * 4, fog / Math.max(scale, 0.2));
  return size < 0.05 || shown < 0.005 ? 'none' : `blur(${size.toFixed(2)}px)`;
};

const Rounded = ({ radius, children, ...props }) => {
  const [corner, setCorner] = useState(radius.get());
  useMotionValueEvent(radius, 'change', value => setCorner(Math.round(value * 2) / 2));

  return (
    <GlassSurface {...props} borderRadius={corner}>
      {children}
    </GlassSurface>
  );
};

const Melted = ({ blend, children, ref, ...props }) => {
  const [merge, setMerge] = useState(blend.get());
  useMotionValueEvent(blend, 'change', value => setMerge(Math.round(value * 10) / 10));

  return (
    <GlassGroup ref={ref} {...props} merge={merge}>
      {children}
    </GlassGroup>
  );
};

const Chevrons = () => (
  <svg width="11" height="15" viewBox="0 0 11 15" fill="none" stroke="currentColor" aria-hidden="true">
    <path
      d="m1.7 5.2 3.8-3.7 3.8 3.7M1.7 9.8l3.8 3.7 3.8-3.7"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const Check = () => (
  <svg width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="currentColor" aria-hidden="true">
    <path d="m1.7 7.6 3.3 3.9 5.9-9.7" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const Select = ({ glass, merge, light, showFps }) => {
  const id = useId();
  const soft = useReducedMotion() ? 0 : glass.elasticity;
  const groupRef = useRef(null);
  const triggerRef = useRef(null);
  const listRef = useRef(null);
  const timers = useRef({});
  const press = useRef(null);
  const opened = useRef(false);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [active, setActive] = useState(-1);
  const [marked, setMarked] = useState(0);
  const [covered, setCovered] = useState(false);

  const grown = useSteadySpring(0, loosen(OPEN, 1));
  const girth = useSteadySpring(0, loosen(NARROW, 1));
  const dip = useMotionValue(0);
  const hop = useMotionValue(0);
  const fog = useMotionValue(0);
  const radius = useMotionValue(DEEP / 2);
  const row = useSteadySpring(0, SLIDE);

  const buttonWidth = useTransform(girth, v => Math.max(mix(WIDE, DOT, v), 1));
  const buttonHeight = useTransform(grown, v => Math.max(mix(TALL, DOT, v), 1));
  const buttonX = useTransform(buttonWidth, w => (MENU - w) / 2);
  const buttonY = useTransform([grown, hop], ([v, extra]) => mix(TALL / 2, DROP, v) + extra - mix(TALL, DOT, v) / 2);
  const labelShown = useTransform(grown, v => clamp(1 - v));
  const labelScale = useTransform(buttonHeight, h => h / TALL);
  const labelMist = useTransform([labelShown, fog, labelScale], mistOf);

  const menuWidth = useTransform(grown, v => Math.max(mix(seedOf(v), MENU, v), 1));
  const menuHeight = useTransform(grown, v => Math.max(mix(seedOf(v), DEEP, v), 1));
  const menuX = useTransform(menuWidth, w => (MENU - w) / 2);
  const menuY = useTransform(
    [grown, dip],
    ([v, extra]) => mix(TALL / 2, DEEP / 2, v) + extra - Math.max(mix(seedOf(v), DEEP, v), 1) / 2
  );
  const listShown = useTransform(grown, v => clamp(v) ** 1.6);
  const listScale = useTransform(menuWidth, w => w / MENU);
  const listMist = useTransform([listShown, fog, listScale], mistOf);
  const rowY = useTransform(row, v => v * ROW);
  useMotionValueEvent(grown, 'change', v => setCovered(v > 0.9));
  const blend = useTransform(grown, v => merge * clamp(Math.min(v / 0.2, (1 - v) / 0.1)));

  useMotionValueEvent(grown, 'change', value => {
    if (value <= 0 && !opened.current) setMounted(false);
  });

  const later = (name, run, wait) => {
    clearTimeout(timers.current[name]);
    timers.current[name] = setTimeout(run, wait);
  };

  const point = next => {
    if (next === active) return;
    if (active < 0 && next >= 0) row.place(next);
    else if (next >= 0) row.set(next);
    setActive(next);
  };

  const show = keyed => {
    setMounted(true);
    setOpen(true);
    setActive(-1);
    if (keyed) point(index);
    setMarked(index);
    opened.current = true;
    grown.set(1, loosen(OPEN, soft));
    girth.set(1, loosen(NARROW, soft));
    animate(fog, ...FOG);
    hop.stop();
    hop.set(0);
    animate(dip, ...swing(DIP, soft));
    radius.stop();
    if (grown.get() < 0.05) radius.set(DEEP / 2);
    animate(radius, ROUND, { delay: 0.17, duration: 0.14, ease: [0.3, 0, 0.4, 1] });
  };

  const hide = keyed => {
    press.current = null;
    setOpen(false);
    setActive(-1);
    grown.set(0, loosen(SHUT, soft));
    girth.set(0, loosen(WIDEN, soft));
    animate(fog, ...HAZE);
    animate(dip, ...swing(DUCK, Math.min(soft, 1)));
    animate(hop, ...swing(HOP, soft));
    radius.stop();
    animate(radius, DEEP / 2, { duration: 0.2, ease: 'linear' });
    opened.current = false;
    if (keyed) triggerRef.current.focus({ preventScroll: true });
  };

  const choose = (next, keyed) => {
    if (next >= 0) setIndex(next);
    hide(keyed);
  };

  useEffect(() => {
    const pending = timers.current;
    return () => Object.values(pending).forEach(clearTimeout);
  }, []);

  useEffect(() => {
    for (const { photo } of PLACES) new Image().src = photoOf(photo, light);
  }, [light]);

  useEffect(() => {
    if (open) listRef.current?.focus({ preventScroll: true });
  }, [open]);

  const rowAt = event => {
    const box = groupRef.current.getBoundingClientRect();
    const [x, y] = [event.clientX - box.left, event.clientY - box.top];
    const spot = Math.floor((y - PAD) / ROW);
    return x < 0 || x > MENU || spot < 0 || spot > LAST ? -1 : spot;
  };

  const actions = useRef({});
  actions.current = { rowAt, point, choose, hide, open };

  useEffect(() => {
    const ends = new AbortController();
    const on = (name, run, options) => window.addEventListener(name, run, { signal: ends.signal, ...options });
    on(
      'pointerdown',
      ({ target }) => {
        if (actions.current.open && !groupRef.current.contains(target)) actions.current.hide();
      },
      { capture: true }
    );
    on('pointermove', event => {
      const { current: held } = press;
      if (!actions.current.open) return;
      if (!held || held.id !== event.pointerId) {
        if (event.pointerType === 'mouse' && !held) actions.current.point(actions.current.rowAt(event));
        return;
      }
      if (Math.hypot(event.clientX - held.x, event.clientY - held.y) > 10) held.moved = true;
      if (held.moved) actions.current.point(actions.current.rowAt(event));
    });
    on('pointerup', event => {
      const { current: held } = press;
      if (held?.id !== event.pointerId) return;
      press.current = null;
      if (!actions.current.open) return;
      const next = actions.current.rowAt(event);
      if (held.row || held.moved) {
        if (next >= 0) actions.current.choose(next);
        else if (held.moved) actions.current.point(-1);
      }
    });
    on('pointercancel', event => {
      if (press.current?.id !== event.pointerId) return;
      press.current = null;
      clearTimeout(timers.current.open);
      actions.current.point(-1);
    });
    return () => ends.abort();
  }, []);

  const onTrigger = event => {
    if (event.button || open) return;
    press.current = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
    later('open', show, 110);
  };

  const onRow = event => {
    if (event.button || !open) return;
    press.current = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false, row: true };
    const spot = rowAt(event);
    later('light', () => press.current?.row && !press.current.moved && actions.current.point(spot), 120);
  };

  const onTriggerKey = event => {
    if (!['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    if (!event.repeat && !open) show(true);
  };

  const onListKey = event => {
    const { key } = event;
    if (key === 'Tab') return hide();
    const from = active < 0 ? index : active;
    const spot = {
      ArrowDown: Math.min(from + (active < 0 ? 0 : 1), LAST),
      ArrowUp: Math.max(from - (active < 0 ? 0 : 1), 0),
      Home: 0,
      End: LAST
    }[key];
    const typed = key.length === 1 && key !== ' ' ? PLACES.findIndex(({ name }) => name[0].toLowerCase() === key) : -1;
    if (spot !== undefined || typed >= 0) point(spot ?? typed);
    else if (key === 'Enter' || key === ' ') choose(active, true);
    else if (key === 'Escape') hide(true);
    else return undefined;
    event.stopPropagation();
    return event.preventDefault();
  };

  const round = { ...glass, adaptive: !keepsInk(glass), width: '100%', height: '100%' };

  return (
    <Backdrop photo={PLACES[index].photo} light={light}>
      <Melted
        ref={groupRef}
        {...materialOf(glass)}
        blend={blend}
        showFps={showFps}
        className="glass-select"
        style={{ width: MENU, height: TALL }}
      >
        <motion.div
          className="glass-select__piece"
          style={{ x: buttonX, y: buttonY, width: buttonWidth, height: buttonHeight }}
        >
          <GlassSurface {...round} bare={covered} borderRadius={TALL / 2}>
            <button
              ref={triggerRef}
              type="button"
              className="glass-select__trigger"
              aria-haspopup="listbox"
              aria-expanded={open}
              aria-controls={open ? id : undefined}
              aria-label={`Place, ${PLACES[index].name}`}
              tabIndex={open ? -1 : 0}
              onPointerDown={onTrigger}
              onKeyDown={onTriggerKey}
              onClick={({ detail }) => !detail && !open && show(true)}
            >
              <motion.span
                className="glass-select__label"
                style={{ x: '-50%', y: '-50%', scale: labelScale, opacity: labelShown, filter: labelMist }}
              >
                <span>{PLACES[index].name}</span>
                <Chevrons />
              </motion.span>
            </button>
          </GlassSurface>
        </motion.div>
        {mounted && (
          <motion.div
            className="glass-select__piece"
            style={{ x: menuX, y: menuY, width: menuWidth, height: menuHeight, zIndex: 1 }}
            inert={open ? undefined : true}
          >
            <Rounded {...round} radius={radius} intro={false}>
              <div className="glass-select__clip">
                <motion.div
                  ref={listRef}
                  id={id}
                  className="glass-select__list"
                  role="listbox"
                  aria-label="Place"
                  aria-activedescendant={active < 0 ? undefined : `${id}-${active}`}
                  tabIndex={-1}
                  style={{ scale: listScale, opacity: listShown, filter: listMist }}
                  onPointerDown={onRow}
                  onKeyDown={onListKey}
                >
                  <motion.span className="glass-select__light" style={{ y: rowY }} data-on={active >= 0 || undefined} />
                  {PLACES.map(({ name }, i) => (
                    <div
                      key={name}
                      id={`${id}-${i}`}
                      className="glass-select__row"
                      role="option"
                      aria-selected={i === marked}
                      onClick={({ detail }) => !detail && choose(i, true)}
                    >
                      {i === marked && <Check />}
                      <span>{name}</span>
                    </div>
                  ))}
                </motion.div>
              </div>
            </Rounded>
          </motion.div>
        )}
      </Melted>
    </Backdrop>
  );
};

export default Select;

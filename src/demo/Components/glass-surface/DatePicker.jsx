import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { animate, AnimatePresence, motion, useMotionValue, useTransform } from 'motion/react';
import GlassSurface from '../../../content/Components/GlassSurface/GlassSurface';
import Backdrop from './Backdrop';
import Wheel, { EDGE } from './Wheel';
import { useDismiss, usePop } from './pop';
import { bounce, clamp, keepsInk, mix } from './scene';

const GROW = [0.32, 0.8];
const SHRINK = [0.333, 0.864];
const PAGE = { type: 'spring', ...bounce(0.36, 1) };
const FADE = { duration: 0.2, ease: 'easeInOut' };
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WIDE = 320;
const TALL = 332;
const SEED = 50;
const SPAN = 298.67;
const DEEP = 228.33;

const MONTHS = Array.from({ length: 12 }, (_, i) =>
  new Date(2026, i, 1).toLocaleDateString('en-US', { month: 'long' })
);
const FIRST = 1900;
const YEARS = Array.from({ length: 201 }, (_, i) => String(FIRST + i));

const show = (date, options) => date.toLocaleDateString('en-US', options);
const isSame = (a, b) => a.toDateString() === b.toDateString();
const monthOf = (date, by = 0) => new Date(date.getFullYear(), date.getMonth() + by, 1);

const Chevron = ({ back, small }) => (
  <svg width={small ? 8 : 11} height={small ? 14 : 19} viewBox="0 0 11 19" fill="none" aria-hidden="true">
    <path
      d={back ? 'M9.3 1.7 1.7 9.5l7.6 7.8' : 'm1.7 1.7 7.6 7.8-7.6 7.8'}
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const Years = ({ month, onChange }) => {
  const at = useMotionValue(month.getMonth());
  const year = useMotionValue(month.getFullYear() - FIRST);

  const onSettle = () => onChange(new Date(FIRST + Math.round(year.get()), ((Math.round(at.get()) % 12) + 12) % 12, 1));

  return (
    <motion.div
      className="glass-date__years"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={FADE}
    >
      <div className="glass-date__band" style={{ inset: `${EDGE}px 16px` }} />
      <Wheel
        label="Month"
        offset={at}
        faces={MONTHS}
        zone={[16, 176]}
        edges={[153.6, 160]}
        middle={107}
        align="right"
        onSettle={onSettle}
      />
      <Wheel
        label="Year"
        offset={year}
        faces={YEARS}
        zone={[176, 304]}
        edges={[205, 202]}
        middle={230}
        align="left"
        loop={false}
        onSettle={onSettle}
      />
    </motion.div>
  );
};

const Month = ({ month, picked, today, hidden, onPick }) => {
  const first = month.getDay();
  const count = monthOf(month, 1);
  count.setDate(0);
  const total = count.getDate();
  const rows = Math.ceil((first + total) / 7);

  return (
    <div
      className="glass-date__month"
      style={{ gridTemplateRows: `repeat(${rows}, ${DEEP / rows}px)` }}
      inert={hidden || undefined}
    >
      {Array.from({ length: total }, (_, i) => {
        const day = new Date(month.getFullYear(), month.getMonth(), i + 1);
        return (
          <button
            key={i}
            type="button"
            style={i ? undefined : { gridColumnStart: first + 1 }}
            aria-label={show(day, { weekday: 'long', month: 'long', day: 'numeric' })}
            aria-pressed={isSame(day, picked)}
            data-today={isSame(day, today) || undefined}
            onClick={() => onPick(day)}
          >
            <span>{i + 1}</span>
          </button>
        );
      })}
    </div>
  );
};

const DatePicker = ({ glass: material, light, showFps }) => {
  const glass = { ...material, adaptive: !keepsInk(material) };
  const [today] = useState(() => new Date());
  const [picked, setPicked] = useState(today);
  const [month, setMonth] = useState(() => monthOf(today));
  const [open, setOpen] = useState(false);
  const [years, setYears] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const x = useMotionValue(0);
  const turn = useRef(null);
  const drag = useRef(null);
  const rest = useRef(0);
  const { shown, mounted } = usePop({ open, grow: GROW, shrink: SHRINK, elasticity: glass.elasticity });
  const scale = useTransform(shown, v => 0.2 + 0.8 * v);
  const height = useTransform(shown, v => mix(SEED, TALL, v));
  const opacity = useTransform(shown, clamp);

  const close = keyed => {
    setOpen(false);
    if (keyed) triggerRef.current.focus({ preventScroll: true });
  };

  useDismiss(rootRef, open, close);

  useLayoutEffect(() => {
    x.set(rest.current);
    rest.current = 0;
  }, [month, x]);

  useEffect(() => () => turn.current?.stop(), []);

  const land = () => {
    if (!turn.current) return month;
    const { by, stop } = turn.current;
    const from = monthOf(month, by);
    stop();
    turn.current = null;
    if (by) {
      rest.current = x.get() + by * SPAN;
      flushSync(() => setMonth(from));
    }
    return from;
  };

  const settle = (by, from = land()) => {
    const run = animate(x, -by * SPAN, {
      ...PAGE,
      onComplete: () => {
        turn.current = null;
        if (by) setMonth(monthOf(from, by));
      }
    });
    turn.current = { by, stop: () => run.stop() };
  };

  const toggle = () => {
    if (!open) setMonth(monthOf(picked));
    if (!open) setYears(false);
    setOpen(!open);
  };

  const onPointerDown = event => {
    if (event.button || !event.isPrimary) return;
    const from = land();
    drag.current = { id: event.pointerId, from, x: event.clientX, at: event.timeStamp, off: x.get(), moved: false };
  };

  const onPointerMove = event => {
    const { current: held } = drag;
    if (held?.id !== event.pointerId) return;
    const gap = event.clientX - held.x;
    if (!held.moved && Math.abs(gap) > 8) {
      held.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (held.moved) x.set(held.off + gap);
  };

  const onPointerCancel = () => {
    const { current: held } = drag;
    drag.current = null;
    if (held?.moved || held?.off) settle(0, held.from);
  };

  const onPointerUp = event => {
    const { current: held } = drag;
    drag.current = null;
    if (!held?.moved) {
      if (held?.off) settle(0, held.from);
      return;
    }
    const gap = event.clientX - held.x;
    const speed = gap / Math.max(event.timeStamp - held.at, 1);
    const far = Math.abs(held.off + gap) > SPAN / 2;
    const flung = Math.abs(speed) > 0.3;
    settle(flung ? -Math.sign(gap) : far ? -Math.sign(held.off + gap) : 0, held.from);
  };

  return (
    <Backdrop photo="coast" light={light}>
      <div ref={rootRef} className="glass-kit glass-date">
        <GlassSurface {...glass} showFps={showFps} width={148} height={44} borderRadius={22}>
          <button
            ref={triggerRef}
            type="button"
            className="glass-kit__press glass-date__pill"
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={toggle}
          >
            <span>{show(picked, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
          </button>
        </GlassSurface>
        {mounted && (
          <motion.div
            className="glass-date__card"
            role="dialog"
            aria-label="Choose a date"
            inert={open ? undefined : true}
            style={{ scale, height, opacity }}
          >
            <GlassSurface {...glass} intro={false} width={WIDE} height="100%">
              <div className="glass-kit__clip" style={{ borderRadius: glass.borderRadius }}>
                <div className="glass-date__head">
                  <button
                    type="button"
                    className="glass-date__title"
                    aria-expanded={years}
                    onClick={() => setYears(!years)}
                  >
                    <span aria-live="polite">{show(month, { month: 'long', year: 'numeric' })}</span>
                    <motion.span initial={false} animate={{ rotate: years ? 90 : 0 }} transition={FADE}>
                      <Chevron small />
                    </motion.span>
                  </button>
                </div>
                <AnimatePresence initial={false}>
                  {years ? (
                    <Years key="years" month={month} onChange={setMonth} />
                  ) : (
                    <motion.div
                      key="days"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={FADE}
                    >
                      <div className="glass-date__turn">
                        <button type="button" aria-label="Previous month" onClick={() => settle(-1)}>
                          <Chevron back />
                        </button>
                        <button type="button" aria-label="Next month" onClick={() => settle(1)}>
                          <Chevron />
                        </button>
                      </div>
                      <div className="glass-date__days" aria-hidden="true">
                        {DAYS.map(day => (
                          <span key={day}>{day}</span>
                        ))}
                      </div>
                      <div
                        className="glass-date__view"
                        onPointerDown={onPointerDown}
                        onPointerMove={onPointerMove}
                        onPointerUp={onPointerUp}
                        onPointerCancel={onPointerCancel}
                      >
                        <motion.div style={{ x }}>
                          {[-1, 0, 1].map(by => (
                            <Month
                              key={monthOf(month, by).getTime()}
                              month={monthOf(month, by)}
                              picked={picked}
                              today={today}
                              hidden={by !== 0}
                              onPick={setPicked}
                            />
                          ))}
                        </motion.div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </GlassSurface>
          </motion.div>
        )}
      </div>
    </Backdrop>
  );
};

export default DatePicker;

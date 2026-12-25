import { useEffect, useLayoutEffect, useRef } from 'react';
import { animate, useMotionValue } from 'motion/react';
import GlassSurface from '../../../content/Components/GlassSurface/GlassSurface';
import Backdrop from './Backdrop';
import { bounce, clamp, holdPointer, isGrab, keepsInk, speedOf, useSteadySpring } from './scene';

const CARD = 320;
const HEIGHT = 216;
const ROW = 32;
const BAND = 34;
const DRUM = 96.75;
const VIEW = 950;
const NIGHT = { stiffness: 60, damping: 18 };
const STEP = { duration: 0.3, ease: 'easeInOut' };
const SETTLE = { type: 'spring', restDelta: 0.001, ...bounce(0.25, 1) };
const RETURN = { type: 'spring', restDelta: 0.001, ...bounce(0.55, 1) };

const HOURS = Array.from({ length: 12 }, (_, i) => String(i || 12));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
const HALVES = ['AM', 'PM'];

const EDGE = (HEIGHT - BAND) / 2;
const LAYERS = [
  {
    reach: 4,
    size: 21,
    clip: `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, 0 ${EDGE}px, 100% ${EDGE}px, 100% ${EDGE + BAND}px, 0 ${EDGE + BAND}px, 0 ${EDGE}px)`
  },
  { reach: 1, size: 23.5, clip: `inset(${EDGE}px 0)` }
];
const ROWS = LAYERS.map(({ reach }) => Array.from({ length: reach * 2 + 1 }, (_, i) => i - reach));

const wrap = (value, count) => ((value % count) + count) % count;

const nightAt = (hour, half) => {
  const time = wrap(hour, 12) + Math.round(clamp(half)) * 12;
  return clamp((7 - Math.min(time, 24 - time)) / 2);
};

const coast = gap => {
  const time = Math.log((Math.abs(gap) * ROW * 2 + 10) / 10) / 2;
  const full = 1 - Math.exp(-2 * time);
  return { duration: time, ease: t => (1 - Math.exp(-2 * time * t)) / full };
};

const Wheel = ({ label, offset, aim, faces, zone, edges, align, loop = true }) => {
  const [start, end] = zone;
  const own = useRef({ row: Math.round(offset.get()), held: false });
  const goal = aim || own;
  const wheel = useRef(null);
  const rows = useRef(ROWS.map(() => []));
  const last = faces.length - 1;
  const lean = (edges[1] + (align === 'left' ? 15 : -15) - CARD / 2) / VIEW;

  useLayoutEffect(() => {
    const turn = value => {
      const near = Math.round(value);
      ROWS.forEach((slots, layer) =>
        slots.forEach((slot, i) => {
          const at = near + slot;
          const row = rows.current[layer][i];
          const angle = ((at - value) * ROW) / DRUM;
          const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
          const shown = Math.abs(angle) < Math.PI / 2 && (loop || (at >= 0 && at <= last));
          const face = shown ? faces[wrap(at, faces.length)] : '';
          const far = VIEW / (VIEW + DRUM * (1 - cos));
          const tall = far * cos - (far * far * DRUM * sin * sin) / VIEW;
          if (row.textContent !== face) row.textContent = face;
          row.style.transform = `matrix(${far.toFixed(5)},0,${(-lean * far * far * sin).toFixed(5)},${tall.toFixed(5)},0,${(DRUM * sin * far).toFixed(3)})`;
          if (!layer) row.style.opacity = (0.4 * Math.min(1, Math.max(0, cos) / 0.79) ** 1.2).toFixed(3);
        })
      );
      const now = loop ? wrap(near, faces.length) : Math.min(last, Math.max(0, near));
      wheel.current.setAttribute('aria-valuenow', now);
      wheel.current.setAttribute('aria-valuetext', faces[now]);
    };
    turn(offset.get());
    return offset.on('change', turn);
  }, [offset, faces, last, lean, loop]);

  const bound = value => (loop ? value : Math.min(last, Math.max(0, value)));

  const turnTo = (row, options) => {
    goal.current.row = row;
    animate(offset, row, options);
  };

  const onPointerDown = event => {
    event.stopPropagation();
    if (!isGrab(event)) return;
    const box = event.currentTarget.getBoundingClientRect();
    const { clientY: from, pointerType } = event;
    const slop = pointerType === 'mouse' ? 2 : 10;
    const spun = offset.isAnimating();
    const base = offset.get();
    let origin = null;
    offset.stop();
    goal.current.held = true;
    holdPointer(
      event,
      ({ clientY }) => {
        if (origin === null) {
          if (Math.abs(clientY - from) < slop) return;
          origin = from + Math.sign(clientY - from) * slop;
        }
        const raw = base - (clientY - origin) / ROW;
        const past = Math.abs(raw - bound(raw)) * ROW;
        const give = (HEIGHT * (1 - 1 / ((past * 0.55) / HEIGHT + 1))) / ROW;
        goal.current.row = Math.round(bound(raw));
        offset.set(bound(raw) + Math.sign(raw - bound(raw)) * give);
      },
      ({ clientY }, lost) => {
        const at = offset.get();
        goal.current.held = false;
        if (origin === null) {
          const angle = Math.asin(Math.min(1, Math.max(-1, (clientY - box.top - box.height / 2) / DRUM)));
          const rests = spun || lost;
          turnTo(bound(Math.round(at + (rests ? 0 : (angle * DRUM) / ROW))), rests ? SETTLE : STEP);
          return;
        }
        if (bound(at) !== at) {
          turnTo(bound(at), RETURN);
          return;
        }
        const velocity = lost ? 0 : Math.min(250, Math.max(-250, speedOf(offset)));
        const row = bound(Math.round(at + velocity / 2));
        const flies = Math.abs(velocity) > 1 && (row - at) * velocity > 0;
        turnTo(row, flies ? coast(row - at) : { ...SETTLE, velocity });
      }
    );
  };

  const onKeyDown = event => {
    const { row } = goal.current;
    const page = Math.ceil(faces.length / 6);
    const first = row - wrap(row, faces.length);
    const next = {
      ArrowUp: row + 1,
      ArrowRight: row + 1,
      ArrowDown: row - 1,
      ArrowLeft: row - 1,
      PageUp: row + page,
      PageDown: row - page,
      Home: first,
      End: first + last
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    if (!goal.current.held) turnTo(bound(next), SETTLE);
  };

  return (
    <div
      ref={wheel}
      className="glass-picker__wheel"
      role="spinbutton"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={last}
      style={{ left: start, width: end - start }}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
    >
      {LAYERS.map(({ size, clip }, layer) => (
        <div key={size} className="glass-picker__layer" aria-hidden="true" style={{ clipPath: clip, fontSize: size }}>
          {ROWS[layer].map((slot, i) => (
            <span
              key={slot}
              ref={node => {
                rows.current[layer][i] = node;
              }}
              style={{
                textAlign: align,
                [align]: align === 'left' ? edges[layer] - start : end - edges[layer],
                transformOrigin: `calc(${align === 'left' ? 0 : 100}% + ${CARD / 2 - edges[layer]}px) 50%`
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
};

const Picker = ({ glass, width, light, showFps }) => {
  const now = light ? 0 : 1;
  const hour = useMotionValue(9);
  const minute = useMotionValue(41);
  const half = useMotionValue(now);
  const night = useSteadySpring(now, NIGHT);
  const aim = useRef({ row: now, held: false });
  const card = Math.min(CARD, width - 24);
  const trim = (CARD - card) / 2;

  useEffect(() => {
    let lap = Math.floor(Math.round(hour.get()) / 12);
    const shade = () => night.set(nightAt(hour.get(), half.get()));
    const stops = [
      half.on('change', shade),
      hour.on('change', value => {
        const next = Math.floor(Math.round(value) / 12);
        if ((next - lap) % 2) {
          aim.current.row = 1 - aim.current.row;
          if (!aim.current.held) animate(half, aim.current.row, STEP);
        }
        lap = next;
        shade();
      })
    ];
    return () => stops.forEach(stop => stop());
  }, [hour, half, night]);

  useEffect(() => {
    if (aim.current.row === now) return;
    aim.current.row = now;
    if (!aim.current.held) animate(half, now, STEP);
  }, [half, now]);

  return (
    <Backdrop photo="mojave" night={night}>
      <div className="glass-picker">
        <GlassSurface {...glass} showFps={showFps} adaptive={!keepsInk(glass)} width={card} height={HEIGHT}>
          <div className="glass-picker__drum">
            <div className="glass-picker__band" style={{ inset: `${EDGE}px ${trim + 9}px` }} />
            <Wheel label="Hour" offset={hour} faces={HOURS} zone={[trim, 117]} edges={[95.3, 98.8]} align="right" />
            <Wheel
              label="Minute"
              offset={minute}
              faces={MINUTES}
              zone={[117, 184]}
              edges={[167.3, 169.7]}
              align="right"
            />
            <Wheel
              label="AM or PM"
              offset={half}
              aim={aim}
              faces={HALVES}
              zone={[184, CARD - trim]}
              edges={[202, 200]}
              align="left"
              loop={false}
            />
          </div>
        </GlassSurface>
      </div>
    </Backdrop>
  );
};

export default Picker;

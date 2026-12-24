import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { animate, useMotionValue } from 'motion/react';
import GlassSurface from '../../../content/Components/GlassSurface/GlassSurface';
import Backdrop from './Backdrop';
import { clamp, holdPointer, speedOf, useSteadySpring } from './scene';

const HEIGHT = 268;
const ROW = 46;
const LENS = 56;
const RADIUS = 118;
const REACH = 3;
const SLOTS = Array.from({ length: REACH * 2 + 1 }, (_, i) => i - REACH);
const SNAP = { type: 'spring', stiffness: 260, damping: 30 };
const SPIN = { type: 'spring', stiffness: 60, damping: 16, restDelta: 0.001 };

const HOURS = Array.from({ length: 12 }, (_, i) => String(i || 12));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
const HALVES = ['AM', 'PM'];

const wrap = (value, count) => ((value % count) + count) % count;

const nightAt = ({ hour, half }) => {
  const time = hour + Math.round(half) * 12;
  const fromMidnight = Math.min(time, 24 - time);
  return clamp((7 - fromMidnight) / 2);
};

const Wheel = ({ name, label, start, faces, width, loop = true, onTurn }) => {
  const rows = useRef([]);
  const wheel = useRef(null);
  const offset = useMotionValue(start);
  const last = faces.length - 1;

  useLayoutEffect(() => {
    const turn = value => {
      const near = Math.round(value);
      SLOTS.forEach((slot, i) => {
        const at = near + slot;
        const angle = ((at - value) * ROW) / RADIUS;
        const hidden = !loop && (at < 0 || at > last);
        for (const row of [rows.current[i], rows.current[i + SLOTS.length]]) {
          row.textContent = hidden ? '' : faces[wrap(at, faces.length)];
          row.style.transform = `translateY(${(Math.sin(angle) * RADIUS).toFixed(2)}px) scaleY(${Math.max(0, Math.cos(angle)).toFixed(4)})`;
          row.style.opacity = Math.max(0, Math.cos(angle * 1.25)).toFixed(3);
        }
      });
      wheel.current.setAttribute('aria-valuenow', wrap(near, faces.length));
      wheel.current.setAttribute('aria-valuetext', faces[wrap(near, faces.length)]);
      onTurn(name, wrap(value, faces.length));
    };
    turn(offset.get());
    return offset.on('change', turn);
  }, [offset, faces, last, loop, name, onTurn]);

  useEffect(() => {
    if (Math.round(offset.get()) === start) return undefined;
    const spin = animate(offset, start, SPIN);
    return () => spin.stop();
  }, [offset, start]);

  const bound = value => (loop ? value : Math.min(last, Math.max(0, value)));

  const onPointerDown = event => {
    if (event.button !== 0) return;
    event.stopPropagation();
    const box = event.currentTarget.getBoundingClientRect();
    const from = offset.get();
    const { clientY: y } = event;
    let moved = 0;
    offset.stop();
    holdPointer(
      event,
      next => {
        moved = Math.max(moved, Math.abs(next.clientY - y));
        const raw = from - (next.clientY - y) / ROW;
        const past = raw - bound(raw);
        offset.set(bound(raw) + past / (1 + Math.abs(past) * 2));
      },
      ({ clientY }) => {
        if (moved < 4) {
          const angle = Math.asin(Math.min(1, Math.max(-1, (clientY - box.top - box.height / 2) / RADIUS)));
          animate(offset, bound(Math.round(from + (angle * RADIUS) / ROW)), { ...SNAP, velocity: speedOf(offset) });
          return;
        }
        const velocity = Math.min(40, Math.max(-40, speedOf(offset)));
        animate(offset, bound(Math.round(offset.get() + velocity * 0.22)), { ...SPIN, velocity });
      }
    );
  };

  const onKeyDown = event => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    animate(offset, bound(Math.round(offset.get()) + step), { ...SNAP, velocity: speedOf(offset) });
  };

  const top = (HEIGHT - LENS) / 2;
  const layers = [
    { clip: `path(evenodd, "M0 0H${width}V${HEIGHT}H0ZM-40 ${top}H${width + 40}V${top + LENS}H-40Z")`, scale: 1 },
    { clip: `inset(${top}px -40px)`, scale: 1.14 }
  ];

  return (
    <div
      ref={wheel}
      className="glass-picker__wheel"
      role="spinbutton"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={last}
      style={{ width }}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
    >
      {layers.map(({ clip, scale }, layer) => (
        <div key={scale} className="glass-picker__layer" aria-hidden="true" style={{ clipPath: clip }}>
          <div className="glass-picker__layer" style={{ scale }}>
            {SLOTS.map((slot, i) => (
              <span
                key={slot}
                ref={node => {
                  rows.current[i + layer * SLOTS.length] = node;
                }}
                style={{ top: (HEIGHT - ROW) / 2, height: ROW, lineHeight: `${ROW}px` }}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

const Picker = ({ glass, width, light, showFps }) => {
  const half = light ? 0 : 1;
  const time = useRef({ hour: 9, minute: 41, half });
  const night = useSteadySpring(half, { stiffness: 60, damping: 18 });
  const card = Math.min(348, width - 32);

  const onTurn = useCallback(
    (name, value) => {
      time.current[name] = value;
      night.set(nightAt(time.current));
    },
    [night]
  );

  const wheel = { width: Math.floor((card - 48) / 3), onTurn };

  return (
    <Backdrop photo="mojave" night={night}>
      <GlassSurface
        {...glass}
        showFps={showFps}
        width={card}
        height={HEIGHT}
        borderRadius={glass.borderRadius}
        elasticity={glass.elasticity * 0.6}
      >
        <div className="glass-picker">
          <Wheel {...wheel} name="hour" label="Hour" start={9} faces={HOURS} />
          <Wheel {...wheel} name="minute" label="Minute" start={41} faces={MINUTES} />
          <Wheel {...wheel} name="half" label="AM or PM" start={half} faces={HALVES} loop={false} />
        </div>
        <div className="glass-picker__lens" style={{ height: LENS }}>
          <GlassSurface
            {...glass}
            width="100%"
            height="100%"
            borderRadius={LENS / 2}
            interactive={false}
            zoom={1}
            frost={0}
            depth={12}
            refraction={glass.refraction * 0.36}
            tint="#ffffff"
            tintOpacity={light ? 0.3 : 0.1}
            shadow={glass.shadow * 0.5}
          />
        </div>
      </GlassSurface>
    </Backdrop>
  );
};

export default Picker;

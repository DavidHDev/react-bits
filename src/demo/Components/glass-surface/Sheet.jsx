import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useTransform } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Search01Icon } from '@hugeicons/core-free-icons';
import GlassSurface from '../../../content/Components/GlassSurface/GlassSurface';
import Backdrop from './Backdrop';
import { bounce, clamp, holdPointer, isGrab, keepsInk, mix, photoOf, useSteadySpring } from './scene';

const PLACES = [
  { name: 'Lake Tahoe', region: 'California, Nevada', photo: 'lake' },
  { name: 'Big Sur', region: 'California', photo: 'coast' },
  { name: 'Catalina Island', region: 'California', photo: 'catalina' },
  { name: 'Mojave Desert', region: 'California, Nevada', photo: 'mojave' },
  { name: 'Sequoia', region: 'California', photo: 'sequoia' }
];
const HIGH = 500;
const STOPS = [84, 250, 440];
const EDGE = 8;
const ROUND = 38;
const SETTLE = bounce(0.34, 1);
const REACH = 0.18;

const nearest = high => STOPS.reduce((best, stop) => (Math.abs(stop - high) < Math.abs(best - high) ? stop : best));

const resist = high => {
  const top = STOPS.at(-1);
  if (high <= top) return high;
  const over = high - top;
  return top + (1 - 1 / ((over * 0.55) / HIGH + 1)) * HIGH;
};

const Sheet = ({ glass: material, width, light, showFps }) => {
  const glass = { ...material, adaptive: !keepsInk(material) };
  const still = useReducedMotion();
  const wide = Math.min(402, width);
  const floats = width > 402;
  const [index, setIndex] = useState(0);
  const [stop, setStop] = useState(STOPS[1]);
  const high = useSteadySpring(STOPS[1] / HIGH, SETTLE);
  const drag = useRef(null);
  const moved = useRef(false);
  const full = useTransform(high, v => clamp((v * HIGH - STOPS[1]) / (STOPS[2] - STOPS[1])));
  const edge = useTransform(full, v => (floats ? EDGE : mix(EDGE, 0, v)));
  const sheetWidth = useTransform(edge, v => wide - v * 2);
  const sunk = useTransform(edge, v => (floats ? 0 : ROUND * (1 - v / EDGE)));
  const sheetHeight = useTransform([high, edge, sunk], ([v, gap, under]) => v * HIGH - gap + under);
  const sheetY = useTransform([edge, sunk], ([gap, under]) => under - gap);
  const solid = useTransform(full, [0.55, 0.95], [0, 1]);

  useEffect(() => {
    for (const { photo } of PLACES) new Image().src = photoOf(photo, light);
  }, [light]);

  const settle = next => {
    setStop(next);
    if (still) high.place(next / HIGH);
    else high.set(next / HIGH);
  };

  const onPointerDown = event => {
    if (!isGrab(event)) return;
    const from = high.get() * HIGH + event.clientY;
    drag.current = [{ y: event.clientY, at: event.timeStamp }];
    moved.current = false;
    holdPointer(
      event,
      next => {
        if (Math.abs(next.clientY - event.clientY) > 6) moved.current = true;
        if (!moved.current) return;
        drag.current = [...drag.current.slice(-4), { y: next.clientY, at: next.timeStamp }];
        high.place(Math.max(60, resist(from - next.clientY)) / HIGH);
      },
      (last, lost) => {
        if (!moved.current) {
          if (!lost) event.target.closest('button')?.click();
          return;
        }
        setTimeout(() => (moved.current = false));
        const [first] = drag.current;
        const time = last.timeStamp - first.at;
        const speed = lost || time < 1 ? 0 : ((first.y - last.clientY) / time) * 1000;
        high.speed.set(speed / HIGH);
        settle(nearest(high.get() * HIGH + speed * REACH));
      }
    );
  };

  const onKeyDown = event => {
    const step = { ArrowUp: 1, ArrowDown: -1 }[event.key];
    const next = STOPS[STOPS.indexOf(stop) + (step ?? 0)];
    if (!step) return;
    event.preventDefault();
    if (next) settle(next);
  };

  const pick = i => {
    if (!moved.current) setIndex(i);
  };

  return (
    <Backdrop photo={PLACES[index].photo} light={light}>
      <motion.div
        className="glass-kit glass-drawer"
        style={{ y: sheetY, width: sheetWidth, height: sheetHeight }}
        onPointerDown={onPointerDown}
      >
        <GlassSurface {...glass} showFps={showFps} interactive={false} width="100%" height="100%">
          <div className="glass-kit__clip" style={{ borderRadius: glass.borderRadius }}>
            <motion.div className="glass-drawer__solid" style={{ opacity: solid }} />
            <div className="glass-drawer__body" style={{ width: wide - EDGE * 2 }}>
              <div
                className="glass-drawer__grip"
                role="slider"
                tabIndex={0}
                aria-label="Sheet height"
                aria-orientation="vertical"
                aria-valuemin={0}
                aria-valuemax={2}
                aria-valuenow={STOPS.indexOf(stop)}
                aria-valuetext={['Small', 'Medium', 'Large'][STOPS.indexOf(stop)]}
                onKeyDown={onKeyDown}
              />
              <button type="button" className="glass-drawer__search" onClick={() => !moved.current && settle(STOPS[2])}>
                <HugeiconsIcon icon={Search01Icon} size={20} strokeWidth={2.2} aria-hidden="true" />
                Search Places
              </button>
              <ul inert={stop === STOPS[0] || undefined}>
                {PLACES.map(({ name, region, photo }, i) => (
                  <li key={name}>
                    <button type="button" aria-pressed={index === i} onClick={() => pick(i)}>
                      <img src={photoOf(photo, light)} alt="" draggable={false} />
                      <span>
                        {name}
                        <small>{region}</small>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </GlassSurface>
      </motion.div>
    </Backdrop>
  );
};

export default Sheet;

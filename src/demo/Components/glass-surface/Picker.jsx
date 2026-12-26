import { useEffect, useRef } from 'react';
import { animate, useMotionValue } from 'motion/react';
import GlassSurface from '../../../content/Components/GlassSurface/GlassSurface';
import Backdrop from './Backdrop';
import Wheel, { CARD, EDGE, HEIGHT, STEP, wrap } from './Wheel';
import { clamp, keepsInk, useSteadySpring } from './scene';

const NIGHT = { stiffness: 60, damping: 18 };

const HOURS = Array.from({ length: 12 }, (_, i) => String(i || 12));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
const HALVES = ['AM', 'PM'];

const nightAt = (hour, half) => {
  const time = wrap(hour, 12) + Math.round(clamp(half)) * 12;
  return clamp((7 - Math.min(time, 24 - time)) / 2);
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

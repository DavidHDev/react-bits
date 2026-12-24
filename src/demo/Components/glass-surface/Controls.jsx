import { useState } from 'react';
import { motion, useTransform } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  AirdropIcon,
  Airplane01Icon,
  BluetoothIcon,
  Camera01Icon,
  Moon02Icon,
  Sun03Icon,
  Timer01Icon,
  VolumeHighIcon,
  Wifi01Icon
} from '@hugeicons/core-free-icons';
import GlassSurface, { GlassGroup } from '../../../content/Components/GlassSurface/GlassSurface';
import Backdrop from './Backdrop';
import { clamp, holdPointer, materialOf, useSteadySpring } from './scene';

const TOGGLES = [
  { label: 'Airplane mode', icon: Airplane01Icon },
  { label: 'AirDrop', icon: AirdropIcon },
  { label: 'Wi-Fi', icon: Wifi01Icon },
  { label: 'Bluetooth', icon: BluetoothIcon }
];

const ROUNDS = [
  { label: 'Timer', icon: Timer01Icon },
  { label: 'Camera', icon: Camera01Icon }
];

const RIM = 6;
const LEVEL = { stiffness: 600, damping: 50 };
const PULL = { stiffness: 340, damping: 19 };

const Level = ({ glass, label, icon, level, height, radius, size, area }) => {
  const [value, setValue] = useState(level.get());
  const pull = useSteadySpring(0, PULL);
  const top = useTransform(pull, v => -Math.max(v, 0));
  const bottom = useTransform(pull, v => Math.min(v, 0));
  const side = useTransform(pull, v => Math.abs(v) * 0.14);
  const fill = useTransform(level, v => `inset(${(1 - v) * 100}% 0 0)`);

  const change = next => {
    setValue(clamp(next));
    level.set(clamp(next));
  };

  const onPointerDown = event => {
    if (event.button !== 0) return;
    const from = level.get() * height + event.clientY;
    holdPointer(
      event,
      ({ clientY }) => {
        const raw = from - clientY;
        const past = raw > height ? raw - height : Math.min(raw, 0);
        change(raw / height);
        pull.set((past * glass.elasticity * 0.6) / (1 + Math.abs(past) / 90));
      },
      () => pull.set(0)
    );
  };

  const onKeyDown = event => {
    const step = { ArrowUp: 0.1, ArrowRight: 0.1, ArrowDown: -0.1, ArrowLeft: -0.1 }[event.key];
    if (!step) return;
    event.preventDefault();
    change(value + step);
  };

  return (
    <div className="glass-controls__cell" style={{ gridArea: area }}>
      <motion.div
        className="glass-controls__level"
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-orientation="vertical"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value * 100)}
        style={{ top, bottom, left: side, right: side, borderRadius: radius }}
        onPointerDown={onPointerDown}
        onKeyDown={onKeyDown}
      >
        <GlassSurface {...glass} width="100%" height="100%" borderRadius={radius} interactive={false} introDelay={0.08}>
          <div className="glass-controls__track" style={{ inset: RIM, borderRadius: radius - RIM }}>
            <HugeiconsIcon icon={icon} size={size} strokeWidth={2} />
            <motion.div className="glass-controls__fill" style={{ clipPath: fill }}>
              <HugeiconsIcon icon={icon} size={size} strokeWidth={2} />
            </motion.div>
          </div>
        </GlassSurface>
      </motion.div>
    </div>
  );
};

const Controls = ({ glass, width, light, showFps, photo = 'sequoia' }) => {
  const gap = width < 420 ? 10 : 14;
  const unit = Math.min(92, Math.floor((width - 32 - gap * 3) / 4));
  const double = unit * 2 + gap;
  const radius = Math.round(unit * 0.44);
  const size = Math.round(unit * 0.3);
  const [on, setOn] = useState({ 'Wi-Fi': true, Bluetooth: true });
  const bright = useSteadySpring(0.72, LEVEL);
  const volume = useSteadySpring(0.36, LEVEL);
  const dim = useTransform(bright, [0, 1], [0.72, 0]);
  const level = { glass, height: double - RIM * 2, radius, size };

  const flip = label => setOn(now => ({ ...now, [label]: !now[label] }));

  return (
    <Backdrop photo={photo} light={light} dim={dim}>
      <GlassGroup
        {...materialOf(glass)}
        showFps={showFps}
        merge={glass.merge}
        className="glass-controls"
        style={{ gap, gridTemplateColumns: `repeat(4, ${unit}px)`, gridAutoRows: unit }}
      >
        <GlassSurface
          {...glass}
          width={double}
          height={double}
          borderRadius={radius}
          style={{ gridArea: '1 / 1 / 3 / 3' }}
        >
          <div className="glass-controls__quad" style={{ padding: gap, gap }}>
            {TOGGLES.map(({ label, icon }) => (
              <motion.button
                key={label}
                type="button"
                className="glass-controls__toggle"
                aria-label={label}
                aria-pressed={Boolean(on[label])}
                data-on={Boolean(on[label])}
                whileTap={{ scale: 0.92 }}
                onClick={() => flip(label)}
              >
                <HugeiconsIcon icon={icon} size={size} strokeWidth={2} />
              </motion.button>
            ))}
          </div>
        </GlassSurface>
        <Level {...level} label="Brightness" icon={Sun03Icon} level={bright} area="1 / 3 / 3 / 4" />
        <Level {...level} label="Volume" icon={VolumeHighIcon} level={volume} area="1 / 4 / 3 / 5" />
        <GlassSurface
          {...glass}
          width={double}
          height={unit}
          borderRadius={unit / 2}
          introDelay={0.12}
          style={{ gridArea: '3 / 1 / 4 / 3' }}
        >
          <button
            type="button"
            className="glass-controls__focus"
            aria-pressed={Boolean(on.Focus)}
            style={{ padding: gap * 0.7, gap: gap * 0.85 }}
            onClick={() => flip('Focus')}
          >
            <span className="glass-controls__toggle" data-on={Boolean(on.Focus)}>
              <HugeiconsIcon icon={Moon02Icon} size={size} strokeWidth={2} />
            </span>
            Focus
          </button>
        </GlassSurface>
        {ROUNDS.map(({ label, icon }, i) => (
          <GlassSurface
            key={label}
            {...glass}
            width={unit}
            height={unit}
            borderRadius={unit / 2}
            introDelay={0.16 + i * 0.04}
            tint={on[label] ? '#ffffff' : glass.tint}
            tintOpacity={on[label] ? 1 : glass.tintOpacity}
          >
            <button
              type="button"
              className="glass-controls__round"
              aria-label={label}
              aria-pressed={Boolean(on[label])}
              data-on={Boolean(on[label])}
              onClick={() => flip(label)}
            >
              <HugeiconsIcon icon={icon} size={size} strokeWidth={2} />
            </button>
          </GlassSurface>
        ))}
      </GlassGroup>
    </Backdrop>
  );
};

export default Controls;

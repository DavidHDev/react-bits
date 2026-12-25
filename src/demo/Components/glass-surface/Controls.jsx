import { useEffect, useState } from 'react';
import { motion, useReducedMotion, useTransform } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  AirdropIcon,
  AirplaneModeIcon,
  AirplayLineIcon,
  BluetoothIcon,
  Calculator01Icon,
  Camera01Icon,
  CellularNetworkIcon,
  FlashlightIcon,
  HotspotIcon,
  MirroringScreenIcon,
  Moon02Icon,
  SatelliteIcon,
  ScreenLockRotationIcon,
  Sun03Icon,
  Timer01Icon,
  VolumeHighIcon,
  Wifi01Icon
} from '@hugeicons/core-free-icons';
import GlassSurface, { GlassGroup } from '../../../content/Components/GlassSurface/GlassSurface';
import Backdrop from './Backdrop';
import Crossfade from './Crossfade';
import Transport from './Transport';
import { bounce, clamp, coverOf, holdPointer, isGrab, materialOf, seek, TRACKS, useSteadySpring } from './scene';

const BLUE = '#0091ff';
const GREEN = '#30d158';
const ORANGE = '#ff9230';
const INDIGO = '#6d7cff';
const RED = '#ff4245';

const RADIOS = [
  { label: 'Airplane mode', icon: AirplaneModeIcon, tint: ORANGE, solid: true },
  { label: 'AirDrop', icon: AirdropIcon, tint: BLUE },
  { label: 'Wi-Fi', icon: Wifi01Icon, tint: BLUE }
];

const LINKS = [
  { label: 'Cellular data', icon: CellularNetworkIcon, tint: GREEN },
  { label: 'Bluetooth', icon: BluetoothIcon, tint: BLUE },
  { label: 'Hotspot', icon: HotspotIcon, tint: GREEN },
  { label: 'Satellite', icon: SatelliteIcon, tint: GREEN }
];

const UPPER = [
  { label: 'Rotation lock', icon: ScreenLockRotationIcon, tint: RED, area: '3 / 1' },
  { label: 'Screen mirroring', icon: MirroringScreenIcon, area: '3 / 2' }
];

const LOWER = [
  { label: 'Flashlight', icon: FlashlightIcon, tint: BLUE, area: '5 / 1' },
  { label: 'Timer', icon: Timer01Icon, area: '5 / 2' },
  { label: 'Calculator', icon: Calculator01Icon, area: '5 / 3' },
  { label: 'Camera', icon: Camera01Icon, area: '5 / 4' }
];

const PULL = bounce(0.35, 0.6);
const GRIP = bounce(0.3, 0.75);
const TAP = { scale: 0.88 };

const stop = event => event.stopPropagation();

const Glyph = ({ icon, size, solid }) => (
  <HugeiconsIcon icon={icon} size={size} strokeWidth={1.8} fill={solid ? 'currentColor' : 'none'} />
);

const Radio = ({ label, icon, tint, solid, size, on, onFlip }) => (
  <motion.button
    type="button"
    className="glass-controls__radio"
    aria-label={label}
    aria-pressed={on}
    style={{ '--on': tint }}
    whileTap={TAP}
    onPointerDown={stop}
    onClick={() => onFlip(label)}
  >
    <Glyph icon={icon} size={size} solid={solid} />
  </motion.button>
);

const Level = ({ glass, label, icon, level, height, radius, size, area }) => {
  const soft = useReducedMotion() ? 0 : glass.elasticity;
  const [value, setValue] = useState(level.get());
  const pull = useSteadySpring(0, PULL);
  const grip = useSteadySpring(0, GRIP);
  const top = useTransform([grip, pull], ([g, p]) => -g * 4 - Math.max(p, 0) - Math.min(p, 0) * 0.12);
  const bottom = useTransform([grip, pull], ([g, p]) => -g * 4 + Math.min(p, 0) + Math.max(p, 0) * 0.12);
  const side = useTransform([grip, pull], ([g, p]) => -g * 2.5 + Math.abs(p) * 0.16);
  const fill = useTransform(level, v => `inset(${((1 - v) * 100).toFixed(3)}% 0 0)`);

  const change = next => {
    setValue(clamp(next));
    level.set(clamp(next));
  };

  const onPointerDown = event => {
    if (!isGrab(event)) return;
    const from = level.get() * height + event.clientY;
    grip.set(soft);
    holdPointer(
      event,
      ({ clientY }) => {
        const raw = from - clientY;
        const past = raw > height ? raw - height : Math.min(raw, 0);
        change(raw / height);
        pull.set((past * soft * 0.3) / (1 + Math.abs(past) / 80));
      },
      () => {
        pull.set(0);
        grip.set(0);
      }
    );
  };

  const onKeyDown = event => {
    const next = seek(event, value, 0.1);
    if (next !== null) change(next);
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
        <GlassSurface {...glass} width="100%" height="100%" borderRadius={radius} interactive={false} introDelay={0.1}>
          <div className="glass-controls__track" style={{ borderRadius: radius }}>
            <Glyph icon={icon} size={size} solid />
            <motion.div className="glass-controls__fill" style={{ clipPath: fill }}>
              <Glyph icon={icon} size={size} solid />
            </motion.div>
          </div>
        </GlassSurface>
      </motion.div>
    </div>
  );
};

const Controls = ({ glass: material, merge, width, light, showFps, photo = 'sequoia' }) => {
  const glass = { ...material, adaptive: material.tintOpacity >= 0.3 };
  const scale = Math.min(1, (width - 24) / 326);
  const unit = 70 * scale;
  const gap = (46 / 3) * scale;
  const double = unit * 2 + gap;
  const [on, setOn] = useState({ 'Wi-Fi': true, 'Cellular data': true, Bluetooth: true });
  const [track, setTrack] = useState(0);
  const [playing, setPlaying] = useState(true);
  const bright = useSteadySpring(0.68, bounce(0.18, 1));
  const volume = useSteadySpring(0.42, bounce(0.18, 1));
  const dim = useTransform(bright, [0, 0.7, 1], [0.75, 0.08, 0]);
  const level = { glass, height: double, radius: unit / 2, size: 34 * scale };
  const { title, artist, photo: cover } = TRACKS[track];

  useEffect(() => {
    for (const { photo: next } of TRACKS) new Image().src = coverOf(next, light);
  }, [light]);

  const flip = label =>
    setOn(now => {
      const flies = label === 'Airplane mode' && !now[label];
      const data = now['Cellular data'];
      return {
        ...now,
        ...(label === 'Airplane mode' && { 'Cellular data': !flies && (data || now.kept), kept: flies && data }),
        [label]: !now[label]
      };
    });

  const skip = step => {
    setTrack((track + step + TRACKS.length) % TRACKS.length);
    setPlaying(true);
  };

  const radio = { onFlip: flip, size: 34 * scale };
  const focused = Boolean(on.Focus);
  const lit = active => active && { tint: '#ffffff', tintOpacity: 0.87 };

  const tileOf = ({ label, icon, tint, area }, i) => (
    <GlassSurface
      key={label}
      {...glass}
      {...lit(on[label])}
      width={unit}
      height={unit}
      borderRadius={unit / 2}
      introDelay={0.08 + i * 0.02}
      style={{ gridArea: area }}
    >
      <button
        type="button"
        className="glass-controls__tile"
        aria-label={label}
        aria-pressed={tint ? Boolean(on[label]) : undefined}
        style={{ '--on': tint }}
        onClick={() => tint && flip(label)}
      >
        <Glyph icon={icon} size={40 * scale} />
      </button>
    </GlassSurface>
  );

  return (
    <Backdrop photo={photo} light={light} dim={dim} veiled>
      <GlassGroup
        {...materialOf(glass)}
        showFps={showFps}
        merge={merge}
        className="glass-controls"
        style={{ gap, gridTemplateColumns: `repeat(4, ${unit}px)`, gridAutoRows: unit, '--scale': scale }}
      >
        <GlassSurface
          {...glass}
          width={double}
          height={double}
          borderRadius={42 * scale}
          style={{ gridArea: '1 / 1 / 3 / 3' }}
        >
          <div className="glass-controls__quad">
            {RADIOS.map(item => (
              <Radio key={item.label} {...item} {...radio} on={Boolean(on[item.label])} />
            ))}
            <div className="glass-controls__links">
              {LINKS.map(item => (
                <Radio key={item.label} {...item} {...radio} size={16 * scale} on={Boolean(on[item.label])} />
              ))}
            </div>
          </div>
        </GlassSurface>
        <GlassSurface
          {...glass}
          width={double}
          height={double}
          borderRadius={42 * scale}
          introDelay={0.04}
          style={{ gridArea: '1 / 3 / 3 / 5' }}
        >
          <div className="glass-controls__media">
            <div className="glass-controls__art">
              <Crossfade src={coverOf(cover, light)} duration={0.3} />
            </div>
            <HugeiconsIcon icon={AirplayLineIcon} size={20 * scale} strokeWidth={2} aria-hidden="true" />
            <div className="glass-controls__song">
              <span>{title}</span>
              <span>{artist}</span>
            </div>
            <div className="glass-controls__transport">
              <Transport playing={playing} size={32 * scale} onPlay={() => setPlaying(!playing)} onSkip={skip} />
            </div>
          </div>
        </GlassSurface>
        {UPPER.map(tileOf)}
        <Level {...level} label="Brightness" icon={Sun03Icon} level={bright} area="3 / 3 / 5 / 4" />
        <Level {...level} label="Volume" icon={VolumeHighIcon} level={volume} area="3 / 4 / 5 / 5" />
        <GlassSurface
          {...glass}
          {...lit(focused)}
          width={double}
          height={unit}
          borderRadius={unit / 2}
          introDelay={0.12}
          style={{ gridArea: '4 / 1 / 5 / 3' }}
        >
          <button
            type="button"
            className="glass-controls__tile glass-controls__focus"
            aria-pressed={focused}
            style={{ '--on': INDIGO }}
            onClick={() => flip('Focus')}
          >
            <Glyph icon={Moon02Icon} size={43.5 * scale} solid />
            <span>
              Focus
              {focused && <span>On</span>}
            </span>
          </button>
        </GlassSurface>
        {LOWER.map(tileOf)}
      </GlassGroup>
    </Backdrop>
  );
};

export default Controls;

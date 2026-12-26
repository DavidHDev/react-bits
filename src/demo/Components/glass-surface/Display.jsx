import { useEffect, useState } from 'react';
import { useTransform } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Sun01Icon, Sun03Icon } from '@hugeicons/core-free-icons';
import GlassSurface from '../../../content/Components/GlassSurface/GlassSurface';
import Backdrop from './Backdrop';
import { Segments, Slider, Switch } from './Parts';
import { bounce, keepsInk, useSteadySpring } from './scene';

const MODES = ['Light', 'Dark', 'Auto'];
const EDGE = 20;
const FADE = { stiffness: 60, damping: 18 };

const Display = ({ glass, width, light, showFps, photo = 'coast' }) => {
  const card = Math.min(354, width - 24);
  const inner = card - EDGE * 2;
  const [mode, setMode] = useState(2);
  const [level, setLevel] = useState(0.72);
  const [warm, setWarm] = useState(1);
  const dark = mode === 2 ? !light : mode === 1;
  const night = useSteadySpring(dark ? 1 : 0, FADE);
  const bright = useSteadySpring(level, bounce(0.18, 1));
  const dim = useTransform(bright, [0, 0.7, 1], [0.72, 0.08, 0]);

  useEffect(() => night.set(dark ? 1 : 0), [night, dark]);
  useEffect(() => bright.set(level), [bright, level]);

  return (
    <Backdrop photo={photo} night={night} dim={dim} warm={Boolean(warm)}>
      <div className="glass-display" data-dark={dark || undefined}>
        <GlassSurface {...glass} showFps={showFps} adaptive={!keepsInk(glass)} width={card} height={174}>
          <div className="glass-display__body">
            <Segments
              glass={glass}
              width={inner}
              label="Appearance"
              names={MODES}
              value={mode}
              dark={dark}
              onChange={setMode}
            />
            <div className="glass-display__row">
              <HugeiconsIcon icon={Sun01Icon} size={20} strokeWidth={2} aria-hidden="true" />
              <Slider glass={glass} width={inner - 72} label="Brightness" value={level} onChange={setLevel} />
              <HugeiconsIcon icon={Sun03Icon} size={26} strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="glass-display__row">
              <span>True Tone</span>
              <Switch glass={glass} label="True Tone" value={warm} onChange={setWarm} />
            </div>
          </div>
        </GlassSurface>
      </div>
    </Backdrop>
  );
};

export default Display;

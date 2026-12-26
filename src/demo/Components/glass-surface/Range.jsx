import { useEffect, useState } from 'react';
import { useTransform } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Sun01Icon, Sun03Icon } from '@hugeicons/core-free-icons';
import GlassSurface from '../../../content/Components/GlassSurface/GlassSurface';
import Backdrop from './Backdrop';
import { Slider } from './Parts';
import { bounce, growOf, keepsInk, useSteadySpring } from './scene';

const Range = ({ glass, width, light, showFps }) => {
  const wide = Math.min(320, width - 32);
  const [level, setLevel] = useState(0.6);
  const bright = useSteadySpring(level, bounce(0.18, 1));
  const dim = useTransform(bright, [0, 0.6, 1], [0.75, 0.12, 0]);

  useEffect(() => bright.set(level), [bright, level]);

  return (
    <Backdrop photo="golden-gate" light={light} dim={dim}>
      <div className="glass-kit" data-dark={!light || undefined} style={{ transform: `scale(${growOf(width)})` }}>
        <GlassSurface
          {...glass}
          showFps={showFps}
          adaptive={!keepsInk(glass)}
          width={wide}
          height={52}
          borderRadius={26}
        >
          <div className="glass-row">
            <HugeiconsIcon icon={Sun01Icon} size={20} strokeWidth={2} aria-hidden="true" />
            <Slider glass={glass} width={wide - 108} label="Brightness" value={level} onChange={setLevel} />
            <HugeiconsIcon icon={Sun03Icon} size={26} strokeWidth={2} aria-hidden="true" />
          </div>
        </GlassSurface>
      </div>
    </Backdrop>
  );
};

export default Range;

import { useEffect, useState } from 'react';
import GlassSurface from '../../../content/Components/GlassSurface/GlassSurface';
import Backdrop from './Backdrop';
import { Switch } from './Parts';
import { growOf, keepsInk, useSteadySpring } from './scene';

const FADE = { stiffness: 60, damping: 18 };

const Toggle = ({ glass, width, light, showFps }) => {
  const [on, setOn] = useState(light ? 0 : 1);
  const night = useSteadySpring(on, FADE);

  useEffect(() => night.set(on), [night, on]);

  return (
    <Backdrop photo="catalina" night={night}>
      <div className="glass-kit" data-dark={on === 1 || undefined} style={{ transform: `scale(${growOf(width)})` }}>
        <GlassSurface
          {...glass}
          showFps={showFps}
          adaptive={!keepsInk(glass)}
          width={240}
          height={52}
          borderRadius={26}
        >
          <div className="glass-row">
            <span>Dark Mode</span>
            <Switch glass={glass} label="Dark Mode" value={on} onChange={setOn} />
          </div>
        </GlassSurface>
      </div>
    </Backdrop>
  );
};

export default Toggle;

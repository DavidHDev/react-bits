import { useEffect, useState } from 'react';
import GlassSurface from '../../../content/Components/GlassSurface/GlassSurface';
import Backdrop from './Backdrop';
import Floating from './Floating';

const Logo = ({ glass, width, light, stageRef, still, shape, showFps, photo = 'golden-gate' }) => {
  const [logo, setLogo] = useState(null);
  const ratio = logo?.ratio ?? 1;
  const across = Math.min(560, width - 48, 300 * ratio);

  useEffect(() => {
    const image = new Image();
    image.onload = () => setLogo({ shape, ratio: image.naturalWidth / image.naturalHeight || 1 });
    image.src = shape;
    return () => {
      image.onload = null;
    };
  }, [shape]);

  return (
    <Backdrop photo={photo} light={light}>
      <Floating stageRef={stageRef} still={still}>
        {logo && (
          <GlassSurface
            {...glass}
            showFps={showFps}
            brightness={glass.brightness * (light ? 1 : 1.75)}
            shape={logo.shape}
            width={across}
            height={across / ratio}
          />
        )}
      </Floating>
    </Backdrop>
  );
};

export default Logo;

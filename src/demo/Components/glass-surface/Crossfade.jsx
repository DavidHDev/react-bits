import { useEffect, useState } from 'react';
import { animate, motion, useMotionValue } from 'motion/react';
import { loadPhoto } from './scene';

const Layer = ({ src, position, first, duration, onShown }) => {
  const opacity = useMotionValue(first ? 1 : 0);

  useEffect(() => {
    const fade = animate(opacity, 1, { duration, ease: [0.4, 0, 0.2, 1], onComplete: onShown });
    return () => fade.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <motion.img src={src} alt="" draggable={false} style={{ objectPosition: position, opacity }} />;
};

const Crossfade = ({ src, position = '50% 50%', duration = 0.6 }) => {
  const [layers, setLayers] = useState([]);

  useEffect(() => {
    let late = false;
    loadPhoto(src).then(() => !late && setLayers(list => [...list, { id: (list.at(-1)?.id ?? 0) + 1, src, position }]));
    return () => {
      late = true;
    };
  }, [src, position]);

  return layers.map(({ id, ...layer }) => (
    <Layer
      key={id}
      {...layer}
      first={id === 1}
      duration={duration}
      onShown={() => setLayers(list => list.filter(other => other.id >= id))}
    />
  ));
};

export default Crossfade;

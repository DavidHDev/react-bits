import { useEffect, useRef, useState } from 'react';
import { animate, motion, useMotionValue } from 'motion/react';
import { loadPhoto } from './scene';

const EASE = [0.4, 0, 0.2, 1];
const HURRY = 0.14;

const Layer = ({ src, position, first, rushed, duration, onShown }) => {
  const opacity = useMotionValue(first ? 1 : 0);
  const shown = useRef(onShown);
  shown.current = onShown;

  useEffect(() => {
    const options = rushed ? { duration: HURRY * (1 - opacity.get()), ease: 'linear' } : { duration, ease: EASE };
    const fade = animate(opacity, 1, { ...options, onComplete: () => shown.current() });
    return () => fade.stop();
  }, [opacity, duration, rushed]);

  return <motion.img src={src} alt="" draggable={false} style={{ objectPosition: position, opacity }} />;
};

const Crossfade = ({ src, position = '50% 50%', duration = 0.6 }) => {
  const [{ layers, next }, setPhotos] = useState({ layers: [], next: null });

  useEffect(() => {
    let late = false;
    loadPhoto(src).then(() => {
      if (late) return;
      setPhotos(({ layers: shown }) => {
        const photo = { id: (shown.at(-1)?.id ?? 0) + 1, src, position };
        return shown.length > 1 ? { layers: shown, next: photo } : { layers: [...shown, photo], next: null };
      });
    });
    return () => {
      late = true;
    };
  }, [src, position]);

  const onShown = id =>
    setPhotos(photos => {
      const { layers: shown, next: waiting } = photos;
      const top = shown.at(-1);
      if (id !== top.id) return photos;
      const fresh = waiting && waiting.src !== top.src;
      return { layers: fresh ? [top, waiting] : [top], next: null };
    });

  return layers.map(({ id, ...layer }, i) => (
    <Layer
      key={id}
      {...layer}
      first={id === 1}
      rushed={i > 0 && Boolean(next)}
      duration={duration}
      onShown={() => onShown(id)}
    />
  ));
};

export default Crossfade;

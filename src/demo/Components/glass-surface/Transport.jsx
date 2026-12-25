import { useState } from 'react';
import { motion } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { PauseIcon, PlayIcon } from '@hugeicons/core-free-icons';
import { bounce } from './scene';

const SHIFT = { type: 'spring', ...bounce(0.42, 0.78) };
const SWAP = { type: 'spring', ...bounce(0.32, 0.8), filter: { duration: 0.2 } };
const TRIANGLE = 'M2.4 2.1C2.4.8 3.8 0 4.9.7l10.2 6.4c1.1.6 1.1 2.2 0 2.8L4.9 16.3C3.8 17 2.4 16.2 2.4 14.9Z';
const FACES = [
  { icon: PlayIcon, played: false },
  { icon: PauseIcon, played: true }
];

const stop = event => event.stopPropagation();

const Skip = ({ label, back = false, size, onSkip }) => {
  const [turns, setTurns] = useState(0);

  const onClick = () => {
    setTurns(turns + 1);
    onSkip(back ? -1 : 1);
  };

  return (
    <button type="button" className="glass-transport" aria-label={label} onPointerDown={stop} onClick={onClick}>
      <svg
        width={size * 1.8}
        height={size}
        viewBox="0 0 30.6 17"
        fill="currentColor"
        style={{ scale: back ? '-1 1' : undefined }}
      >
        {[0, 1, 2].map(i => (
          <motion.path
            key={`${turns}-${i}`}
            d={TRIANGLE}
            initial={turns > 0 && { x: (i - 1) * 14, scale: i ? 1 : 0, opacity: i ? 1 : 0 }}
            animate={{ x: i * 14, scale: i < 2 ? 1 : 0, opacity: i < 2 ? 1 : 0 }}
            transition={SHIFT}
          />
        ))}
      </svg>
    </button>
  );
};

const Transport = ({ playing, size, onPlay, onSkip }) => (
  <>
    <Skip label="Previous" back size={size * 0.62} onSkip={onSkip} />
    <button
      type="button"
      className="glass-transport"
      aria-label={playing ? 'Pause' : 'Play'}
      onPointerDown={stop}
      onClick={onPlay}
    >
      {FACES.map(({ icon, played }) => {
        const shown = played === playing;
        return (
          <motion.span
            key={played}
            initial={false}
            animate={{ scale: shown ? 1 : 0.4, opacity: shown ? 1 : 0, filter: shown ? 'blur(0px)' : 'blur(5px)' }}
            transition={SWAP}
          >
            <HugeiconsIcon icon={icon} size={size} strokeWidth={1.6} fill="currentColor" />
          </motion.span>
        );
      })}
    </button>
    <Skip label="Next" size={size * 0.62} onSkip={onSkip} />
  </>
);

export default Transport;

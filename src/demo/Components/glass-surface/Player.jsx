import { useEffect, useState } from 'react';
import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { FavouriteIcon, NextIcon, PauseIcon, PlayIcon, PreviousIcon } from '@hugeicons/core-free-icons';
import GlassSurface from '../../../content/Components/GlassSurface/GlassSurface';
import Backdrop from './Backdrop';
import Crossfade from './Crossfade';
import { clamp, holdPointer, photoOf, speedOf, useSteadySpring } from './scene';

const TRACKS = [
  { title: 'Salt Water', artist: 'The Pier', photo: 'catalina', length: 214 },
  { title: 'Long Way Home', artist: 'Open Desert', photo: 'mojave', length: 187 },
  { title: 'Slow Bloom', artist: 'Paper Garden', photo: 'coast', length: 241 }
];

const START = 72;
const KNOB = 36;
const LIFT = { type: 'spring', stiffness: 540, damping: 29 };
const SETTLE = { type: 'spring', stiffness: 220, damping: 24 };
const STRETCH = { stiffness: 200, damping: 16 };
const TAP = { scale: 0.82 };

const timeOf = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

const Player = ({ glass, width, light, showFps }) => {
  const card = Math.min(400, width - 32);
  const pad = card < 350 ? 18 : 22;
  const reach = card - pad * 2 - KNOB;
  const side = card < 300 ? 58 : 72;
  const art = { width: side, height: side, borderRadius: Math.max(4, glass.borderRadius - pad) };
  const [index, setIndex] = useState(0);
  const [seconds, setSeconds] = useState(START);
  const [playing, setPlaying] = useState(true);
  const [liked, setLiked] = useState(true);
  const [held, setHeld] = useState(false);
  const { title, artist, photo, length } = TRACKS[index];

  const at = useSteadySpring(START / TRACKS[0].length, { stiffness: 700, damping: 60 });
  const grip = useMotionValue(0);
  const rush = useTransform(at.speed, v => Math.min(1, (Math.abs(v) * reach) / 1000));
  const stretch = useSteadySpring(rush, STRETCH);
  const knobWidth = useTransform([grip, stretch], ([v, s]) => KNOB * (1 + v * 0.58) * (1 + v * s * 0.1));
  const knobHeight = useTransform([grip, stretch], ([v, s]) => 24 * (1 + v * 0.58) * (1 - v * s * 0.1));
  const knobX = useTransform([at, knobWidth], ([v, w]) => v * reach + (KNOB - w) / 2);
  const knobY = useTransform(knobHeight, h => -h / 2);
  const played = useTransform(at, v => v * reach + KNOB / 2);

  useEffect(() => {
    if (!playing || held) return undefined;
    const beat = setInterval(() => setSeconds(now => (now + 1 > length ? 0 : now + 1)), 1000);
    return () => clearInterval(beat);
  }, [playing, held, length]);

  useEffect(() => {
    for (const track of TRACKS) new Image().src = photoOf(track.photo, light);
  }, [light]);

  useEffect(() => {
    at.set(seconds / length);
  }, [at, seconds, length]);

  const skip = step => {
    setIndex((index + step + TRACKS.length) % TRACKS.length);
    setSeconds(0);
  };

  const onPointerDown = event => {
    if (event.button !== 0) return;
    event.stopPropagation();
    const { left } = event.currentTarget.getBoundingClientRect();
    const seek = ({ clientX }) => setSeconds(clamp((clientX - left - KNOB / 2) / reach) * length);
    setHeld(true);
    animate(grip, 1, { ...LIFT, velocity: speedOf(grip) });
    seek(event);
    holdPointer(event, seek, () => {
      setHeld(false);
      animate(grip, 0, { ...SETTLE, velocity: speedOf(grip) });
    });
  };

  const onKeyDown = event => {
    const step = { ArrowRight: 5, ArrowLeft: -5 }[event.key];
    if (!step) return;
    event.preventDefault();
    setSeconds(now => Math.min(length, Math.max(0, now + step)));
  };

  return (
    <Backdrop photo={photo} light={light}>
      <GlassSurface
        {...glass}
        showFps={showFps}
        className="glass-player"
        width={card}
        height="auto"
        borderRadius={glass.borderRadius}
      >
        <div className="glass-player__body" style={{ padding: pad }}>
          <div className="glass-player__head">
            <div className="glass-player__art" style={art}>
              <Crossfade src={photoOf(photo, light)} duration={0.3} />
            </div>
            <div className="glass-player__song">
              <span>{title}</span>
              <span>{artist}</span>
            </div>
            <motion.button
              type="button"
              aria-label="Like"
              aria-pressed={liked}
              whileTap={TAP}
              onClick={() => setLiked(!liked)}
            >
              <HugeiconsIcon icon={FavouriteIcon} size={26} strokeWidth={1.7} fill={liked ? 'currentColor' : 'none'} />
            </motion.button>
          </div>
          <div>
            <div
              className="glass-player__scrub"
              role="slider"
              tabIndex={0}
              aria-label="Position"
              aria-valuemin={0}
              aria-valuemax={length}
              aria-valuenow={Math.round(seconds)}
              aria-valuetext={timeOf(seconds)}
              onPointerDown={onPointerDown}
              onKeyDown={onKeyDown}
            >
              <div className="glass-player__track">
                <motion.div style={{ width: played }} />
              </div>
              <motion.div
                className="glass-player__knob"
                style={{ x: knobX, y: knobY, width: knobWidth, height: knobHeight }}
              >
                <GlassSurface
                  {...glass}
                  width="100%"
                  height="100%"
                  borderRadius={40}
                  interactive={false}
                  frost={0}
                  depth={9}
                  refraction={held ? glass.refraction * 0.7 : 0}
                  zoom={held ? 1.15 : 1}
                  tint="#ffffff"
                  tintOpacity={held ? 0.07 : 1}
                  shadow={0.6}
                />
              </motion.div>
            </div>
            <div className="glass-player__times">
              <span>{timeOf(seconds)}</span>
              <span>-{timeOf(length - seconds)}</span>
            </div>
          </div>
          <div className="glass-player__transport">
            <motion.button type="button" aria-label="Previous" whileTap={TAP} onClick={() => skip(-1)}>
              <HugeiconsIcon icon={PreviousIcon} size={30} strokeWidth={1.8} />
            </motion.button>
            <motion.button
              type="button"
              aria-label={playing ? 'Pause' : 'Play'}
              whileTap={TAP}
              onClick={() => setPlaying(!playing)}
            >
              <HugeiconsIcon icon={playing ? PauseIcon : PlayIcon} size={42} strokeWidth={1.5} />
            </motion.button>
            <motion.button type="button" aria-label="Next" whileTap={TAP} onClick={() => skip(1)}>
              <HugeiconsIcon icon={NextIcon} size={30} strokeWidth={1.8} />
            </motion.button>
          </div>
        </div>
      </GlassSurface>
    </Backdrop>
  );
};

export default Player;

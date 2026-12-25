import { useEffect, useState } from 'react';
import { motion, useTransform } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { AirplayLineIcon, StarIcon } from '@hugeicons/core-free-icons';
import GlassSurface from '../../../content/Components/GlassSurface/GlassSurface';
import Backdrop from './Backdrop';
import Crossfade from './Crossfade';
import Transport from './Transport';
import { bounce, clamp, coverOf, holdPointer, isGrab, photoOf, seek, TRACKS, useSteadySpring } from './scene';

const START = 72;
const HOLD = bounce(0.3, 0.8);
const STAR = { type: 'spring', ...bounce(0.35, 0.55) };
const WAVE = [0.55, 0.9, 0.7, 1, 0.62, 0.8];

const timeOf = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

const Player = ({ glass, width, light, still, showFps }) => {
  const card = Math.min(374, width - 24);
  const reach = card - 114;
  const [index, setIndex] = useState(0);
  const [seconds, setSeconds] = useState(START);
  const [playing, setPlaying] = useState(true);
  const [liked, setLiked] = useState(true);
  const [held, setHeld] = useState(false);
  const { title, artist, photo, length } = TRACKS[index];

  const at = useSteadySpring(START / TRACKS[0].length, bounce(0.16, 1));
  const grip = useSteadySpring(0, HOLD);
  const tall = useTransform(grip, v => 7 + v * 5);
  const lit = useTransform(grip, v => 0.6 + v * 0.4);
  const played = useTransform(at, v => `inset(0 ${((1 - v) * 100).toFixed(3)}% 0 0)`);

  useEffect(() => {
    if (!playing || held) return undefined;
    const beat = setInterval(() => setSeconds(now => (now + 1 > length ? 0 : now + 1)), 1000);
    return () => clearInterval(beat);
  }, [playing, held, length]);

  useEffect(() => {
    for (const track of TRACKS) {
      new Image().src = photoOf(track.photo, light);
      new Image().src = coverOf(track.photo, light);
    }
  }, [light]);

  useEffect(() => {
    at.set(seconds / length);
  }, [at, seconds, length]);

  const skip = step => {
    setIndex((index + step + TRACKS.length) % TRACKS.length);
    setSeconds(0);
    setPlaying(true);
  };

  const onPointerDown = event => {
    if (!isGrab(event)) return;
    event.stopPropagation();
    const from = seconds / length - event.clientX / reach;
    setHeld(true);
    grip.set(1);
    holdPointer(
      event,
      ({ clientX }) => setSeconds(clamp(from + clientX / reach) * length),
      () => {
        setHeld(false);
        grip.set(0);
      }
    );
  };

  const onKeyDown = event => {
    const next = seek(event, seconds, 5, length);
    if (next !== null) setSeconds(next);
  };

  return (
    <Backdrop photo={photo} light={light}>
      <div className="glass-player" style={{ '--round': `${glass.borderRadius}px` }}>
        <GlassSurface {...glass} showFps={showFps} adaptive={glass.tintOpacity >= 0.3} width={card} height={166}>
          <div className="glass-player__art">
            <Crossfade src={coverOf(photo, light)} duration={0.3} />
          </div>
          <div className="glass-player__song">
            <span>{title}</span>
            <span>{artist}</span>
          </div>
          <div className="glass-player__wave" data-playing={(playing && !still) || undefined} aria-hidden="true">
            <div>
              {WAVE.map((high, i) => (
                <i
                  key={high}
                  style={{ '--high': high, animationDelay: `${i * -0.37}s`, animationDuration: `${0.6 + high / 2}s` }}
                />
              ))}
            </div>
          </div>
          <motion.div
            className="glass-player__scrub"
            role="slider"
            tabIndex={0}
            aria-label="Position"
            aria-valuemin={0}
            aria-valuemax={length}
            aria-valuenow={Math.round(seconds)}
            aria-valuetext={timeOf(seconds)}
            style={{ '--lit': lit }}
            onPointerDown={onPointerDown}
            onKeyDown={onKeyDown}
          >
            <span>{timeOf(seconds)}</span>
            <motion.div className="glass-player__track" style={{ height: tall }}>
              <motion.div style={{ clipPath: played }} />
            </motion.div>
            <span>−{timeOf(length - seconds)}</span>
          </motion.div>
          <div className="glass-player__transport">
            <button
              type="button"
              aria-label="Favourite"
              aria-pressed={liked}
              onPointerDown={event => event.stopPropagation()}
              onClick={() => setLiked(!liked)}
            >
              <motion.span key={String(liked)} initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={STAR}>
                <HugeiconsIcon icon={StarIcon} size={24} strokeWidth={1.8} fill={liked ? 'currentColor' : 'none'} />
              </motion.span>
            </button>
            <Transport playing={playing} size={40} onPlay={() => setPlaying(!playing)} onSkip={skip} />
            <button type="button" aria-label="AirPlay" onPointerDown={event => event.stopPropagation()}>
              <HugeiconsIcon icon={AirplayLineIcon} size={24} strokeWidth={1.8} />
            </button>
          </div>
        </GlassSurface>
      </div>
    </Backdrop>
  );
};

export default Player;

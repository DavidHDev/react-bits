import { useEffect, useRef, useState } from 'react';
import { animate, AnimatePresence, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Delete02Icon,
  FavouriteIcon,
  InformationCircleIcon,
  MoreHorizontalIcon,
  Share03Icon,
  SlidersHorizontalIcon
} from '@hugeicons/core-free-icons';
import GlassSurface, { GlassGroup } from '../../../content/Components/GlassSurface/GlassSurface';
import Backdrop from './Backdrop';
import { loosen, swing, trackOf } from './melt';
import { bounce, keepsInk, materialOf, mix, photoOf, useSteadySpring } from './scene';

const PLACES = [
  { name: 'Lake', photo: 'lake' },
  { name: 'Coast', photo: 'coast' },
  { name: 'Desert', photo: 'mojave' }
];
const EDIT = 62;
const TICK = 44;
const PAIR = 101;
const LEAVE = [0.38, 0.78];
const RETURN = [0.34, 0.7];
const NARROW = [0.42, 1];
const WAIT = 100;
const PAUSE = 42;
const DRAIN = [
  [25, 0.75],
  [60, 0.5],
  [100, 0.28],
  [135, 0]
];
const TITLE = { type: 'spring', ...bounce(0.4, 0.9) };
const GONE = { opacity: 0, scale: 0.8, filter: 'blur(4px)' };
const HERE = { opacity: 1, scale: 1, filter: 'blur(0px)' };
const FACES = {
  edit: {
    initial: GONE,
    animate: { ...HERE, transition: { delay: 0.1, duration: 0.15 } },
    exit: { ...GONE, transition: { duration: 0.1 } }
  },
  tick: {
    initial: GONE,
    animate: { ...HERE, transition: { delay: 0.07, duration: 0.12 } },
    exit: { ...GONE, transition: { delay: 0.04, duration: 0.12 } }
  }
};
const ICONS = {
  edit: { opacity: 1, filter: 'blur(0px)', transition: { delay: 0.08, duration: 0.15 } },
  tick: { opacity: 0, filter: 'blur(5px)', transition: { delay: 0.14, duration: 0.07 } }
};
const BUMP = trackOf([
  [0, 0],
  [0.017, 2.5],
  [0.033, 4.5],
  [0.067, 7],
  [0.1, 9],
  [0.117, 9],
  [0.15, 7],
  [0.183, 5],
  [0.217, 2.5],
  [0.27, 0]
]);
const REBOUND = trackOf([
  [0, 0],
  [0.05, 0],
  [0.083, 4],
  [0.117, 6],
  [0.167, 6],
  [0.2, 4.2],
  [0.233, 1.5],
  [0.25, 0],
  [0.3, -1.8],
  [0.367, -1.8],
  [0.42, 0]
]);
const WIDEN = trackOf([
  [0, null],
  [0.05, TICK],
  [0.1, 51],
  [0.15, 60],
  [0.2, 67],
  [0.25, 70],
  [0.333, 69],
  [0.35, 67],
  [0.367, 66],
  [0.42, 63.6],
  [0.5, EDIT]
]);

const Item = ({ label, icon, bold = 1.9, filled, pressed, onPress }) => (
  <button type="button" aria-label={label} aria-pressed={pressed} onClick={onPress}>
    <HugeiconsIcon
      icon={icon}
      size={24}
      strokeWidth={bold}
      fill={filled ? 'currentColor' : 'none'}
      aria-hidden="true"
    />
  </button>
);

const Toolbar = ({ glass: material, merge, width, light, showFps }) => {
  const glass = { ...material, adaptive: !keepsInk(material) };
  const soft = useReducedMotion() ? 0 : glass.elasticity;
  const [index, setIndex] = useState(0);
  const [editing, setEditing] = useState(false);
  const [liked, setLiked] = useState(false);
  const [wash, setWash] = useState(0);
  const timers = useRef([]);
  const { name, photo } = PLACES[index];
  const gone = useSteadySpring(0, loosen(LEAVE, 1));
  const bump = useMotionValue(0);
  const side = useMotionValue(0);
  const wide = useMotionValue(EDIT);
  const mainWidth = useTransform([wide, side], ([w, v]) => w + v);
  const mainX = useTransform(side, v => v / 2);
  const mainHeight = useTransform(bump, v => TICK + v);
  const mainY = useTransform(bump, v => v / -2);
  const pairWidth = useTransform(gone, v => Math.max(mix(PAIR, 5, v), 1));
  const pairHeight = useTransform(gone, v => Math.max(mix(TICK, 17, v), 1));
  const pairX = useTransform(gone, v => 38 * v + Math.max(v - 0.8, 0) * 120);
  const pairY = useTransform(pairHeight, v => (TICK - v) / 2);
  const pairScale = useTransform(pairWidth, v => v / PAIR);

  useEffect(() => {
    for (const place of PLACES) new Image().src = photoOf(place.photo, light);
  }, [light]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const step = by => setIndex((index + by + PLACES.length) % PLACES.length);

  const toggle = () => {
    const next = !editing;
    const later = (run, wait) => timers.current.push(setTimeout(run, wait));
    setEditing(next);
    timers.current.forEach(clearTimeout);
    timers.current = [];
    later(() => gone.set(next ? 1 : 0, loosen(next ? LEAVE : RETURN, soft)), next ? WAIT : PAUSE);
    if (next) setWash(1);
    else DRAIN.forEach(([wait, level]) => later(() => setWash(level), wait));
    if (next || !soft) animate(wide, next ? TICK : EDIT, { type: 'spring', ...loosen(NARROW, 1) });
    else animate(wide, ...WIDEN);
    if (!soft) return;
    animate(bump, ...swing(next ? BUMP : REBOUND, soft));
    if (next) animate(side, ...swing(BUMP, soft));
  };

  const accent = wash > 0 && { tint: light ? '#0088ff' : '#0091ff', tintOpacity: wash };
  const centered = editing || width >= 640;

  return (
    <Backdrop photo={photo} light={light}>
      <GlassGroup {...materialOf(glass)} merge={merge} showFps={showFps} className="glass-kit glass-bar">
        <div className="glass-bar__top">
          <GlassSurface {...glass} width={44} height={44} borderRadius={22}>
            <button type="button" className="glass-kit__press" aria-label="Previous photo" onClick={() => step(-1)}>
              <svg width="13" height="21" viewBox="0 0 13 21" fill="none" aria-hidden="true">
                <path
                  d="M10.6 2.2 2.6 10.5l8 8.3"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </GlassSurface>
          <motion.strong
            className="glass-bar__title"
            initial={false}
            animate={centered ? { left: '50%', x: '-50%' } : { left: '56px', x: '0%' }}
            transition={TITLE}
          >
            {name}
          </motion.strong>
          <motion.div
            className="glass-bar__piece glass-bar__pair"
            inert={editing || undefined}
            style={{ x: pairX, y: pairY, width: pairWidth, height: pairHeight }}
          >
            <GlassSurface {...glass} {...accent} width="100%" height="100%" borderRadius={22}>
              <motion.div
                className="glass-bar__items"
                initial={false}
                animate={ICONS[editing ? 'tick' : 'edit']}
                style={{ width: PAIR, scale: pairScale }}
              >
                <Item label="Share" icon={Share03Icon} />
                <Item label="More" icon={MoreHorizontalIcon} bold={2.6} />
              </motion.div>
            </GlassSurface>
          </motion.div>
          <motion.div
            className="glass-bar__piece glass-bar__main"
            style={{ x: mainX, y: mainY, width: mainWidth, height: mainHeight }}
          >
            <GlassSurface {...glass} {...accent} width="100%" height="100%" borderRadius={27}>
              <button
                type="button"
                className="glass-kit__press"
                aria-label={editing ? 'Done' : 'Edit'}
                aria-pressed={editing}
                onClick={toggle}
              >
                <AnimatePresence initial={false}>
                  <motion.span
                    key={String(editing)}
                    className="glass-bar__face"
                    data-lit={editing || undefined}
                    {...FACES[editing ? 'tick' : 'edit']}
                  >
                    {editing ? (
                      <svg width="19" height="18" viewBox="0 0 19 18" fill="none" aria-hidden="true">
                        <path
                          d="m2 10.2 5 5.8L17 2"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    ) : (
                      'Edit'
                    )}
                  </motion.span>
                </AnimatePresence>
              </button>
            </GlassSurface>
          </motion.div>
        </div>
        <div className="glass-bar__bottom">
          <GlassSurface {...glass} width={164} height={48} borderRadius={24}>
            <div className="glass-bar__items">
              <Item
                label="Favorite"
                icon={FavouriteIcon}
                filled={liked}
                pressed={liked}
                onPress={() => setLiked(!liked)}
              />
              <Item label="Info" icon={InformationCircleIcon} />
              <Item label="Adjust" icon={SlidersHorizontalIcon} pressed={editing} onPress={toggle} />
            </div>
          </GlassSurface>
          <GlassSurface {...glass} width={48} height={48} borderRadius={24}>
            <button type="button" className="glass-kit__press" aria-label="Delete" onClick={() => step(1)}>
              <HugeiconsIcon icon={Delete02Icon} size={24} strokeWidth={1.9} aria-hidden="true" />
            </button>
          </GlassSurface>
        </div>
      </GlassGroup>
    </Backdrop>
  );
};

export default Toolbar;

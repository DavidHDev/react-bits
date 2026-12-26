import { useEffect, useId, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Files01Icon,
  LayerAddIcon,
  Delete02Icon,
  FavouriteIcon,
  MoreHorizontalIcon,
  Pen01Icon,
  Share03Icon
} from '@hugeicons/core-free-icons';
import GlassSurface from '../../../content/Components/GlassSurface/GlassSurface';
import Backdrop from './Backdrop';
import { Melted, Rounded } from './Melted';
import { trackOf, useMelt } from './melt';
import { useRows } from './rows';
import { bounce, keepsInk, materialOf, photoOf } from './scene';

const PHOTOS = ['catalina', 'lake', 'sequoia', 'mojave'];
const MENU = 250;
const DEEP = 245;
const SIZE = 44;
const PACE = {
  zoom: trackOf([
    [0, 1.55],
    [0.075, 1.55],
    [0.108, 1.45],
    [0.125, 1.4],
    [0.14, 1.31],
    [0.155, 1.25],
    [0.172, 1.19],
    [0.205, 1.1],
    [0.25, 1.03],
    [0.32, 1]
  ]),
  corner: trackOf([
    [0, null],
    [0.14, 122],
    [0.155, 108],
    [0.172, 70],
    [0.19, 52],
    [0.21, 43],
    [0.25, 36],
    [0.3, 34]
  ]),
  fog: trackOf([
    [0, null],
    [0.05, 2.4],
    [0.09, 2.6],
    [0.125, 1.4],
    [0.14, 0.8],
    [0.155, 0.4],
    [0.172, 0]
  ]),
  haze: trackOf([
    [0, null],
    [0.05, 5],
    [0.1, 5],
    [0.15, 1.3],
    [0.2, 0.5],
    [0.27, 0]
  ])
};
const LAWS = { wide: SIZE, tall: SIZE, menu: MENU, deep: DEEP, round: 34, swell: 0.84, duck: 1.02, pace: PACE };
const SLIDE = { type: 'spring', ...bounce(0.22, 0.9) };
const ITEMS = [
  { name: 'Copy', icon: Files01Icon, x: 8, y: 0, cell: true },
  { name: 'Share', icon: Share03Icon, x: 86, y: 0, cell: true },
  { name: 'Favorite', icon: FavouriteIcon, x: 164, y: 0, cell: true },
  { name: 'Rename', icon: Pen01Icon, y: 88 },
  { name: 'Duplicate', icon: LayerAddIcon, y: 130 },
  { name: 'Delete', icon: Delete02Icon, y: 193, red: true }
];

const lightOf = ({ x, y, cell }) =>
  cell ? { x: x + 2, y: 6, width: 74, height: 65 } : { x: 10, y, width: 230, height: 42 };

const spotAt = (x, y) =>
  ITEMS.findIndex(({ x: left = 0, y: top, cell }) => {
    const [wide, tall] = cell ? [78, 77] : [MENU, 42];
    return x >= left && x < left + wide && y >= top && y < top + tall;
  });

const Menu = ({ glass, merge, light, showFps }) => {
  const id = useId();
  const soft = useReducedMotion() ? 0 : glass.elasticity;
  const groupRef = useRef(null);
  const triggerRef = useRef(null);
  const listRef = useRef(null);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [liked, setLiked] = useState(false);
  const [spot, setSpot] = useState(3);
  const melt = useMelt({ ...LAWS, soft, merge });

  const show = keyed => {
    setOpen(true);
    rows.setActive(keyed === true ? 0 : -1);
    melt.grow();
  };

  const hide = keyed => {
    rows.drop();
    setOpen(false);
    melt.shrink();
    if (keyed) triggerRef.current.focus({ preventScroll: true });
  };

  const choose = next => {
    if (ITEMS[next]?.name === 'Favorite') setLiked(!liked);
    if (ITEMS[next]?.name === 'Delete') setIndex((index + 1) % PHOTOS.length);
    hide(true);
  };

  const rows = useRows({ groupRef, spotAt, open, onOpen: show, onClose: hide, onChoose: choose });
  const { active } = rows;

  useEffect(() => {
    if (active >= 0) setSpot(active);
  }, [active]);

  useEffect(() => {
    for (const photo of PHOTOS) new Image().src = photoOf(photo, light);
  }, [light]);

  useEffect(() => {
    if (open) listRef.current?.focus({ preventScroll: true });
  }, [open]);

  const onTriggerKey = event => {
    if (!['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    if (!event.repeat && !open) show(true);
  };

  const onListKey = event => {
    const { key } = event;
    if (key === 'Tab') return hide();
    const last = ITEMS.length - 1;
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[key];
    if (step) rows.setActive(active < 0 ? (step > 0 ? 0 : last) : Math.min(last, Math.max(0, active + step)));
    else if (key === 'Home' || key === 'End') rows.setActive(key === 'Home' ? 0 : last);
    else if (key === 'Enter' || key === ' ') choose(active);
    else if (key === 'Escape') hide(true);
    else return undefined;
    event.stopPropagation();
    return event.preventDefault();
  };

  const round = { ...glass, adaptive: !keepsInk(glass), width: '100%', height: '100%' };
  const place = lightOf(ITEMS[spot]);

  return (
    <Backdrop photo={PHOTOS[index]} light={light}>
      <Melted
        ref={groupRef}
        {...materialOf(glass)}
        blend={melt.blend}
        showFps={showFps}
        className="glass-kit glass-menu"
        style={{ width: MENU, height: SIZE }}
      >
        <motion.div className="glass-kit__piece" style={melt.button}>
          <GlassSurface {...round} bare={melt.covered} borderRadius={SIZE / 2}>
            <button
              ref={triggerRef}
              type="button"
              className="glass-kit__press"
              aria-label="More"
              aria-haspopup="menu"
              aria-expanded={open}
              aria-controls={open ? id : undefined}
              tabIndex={open ? -1 : 0}
              onPointerDown={rows.onTrigger}
              onKeyDown={onTriggerKey}
              onClick={({ detail }) => !detail && !open && show(true)}
            >
              <motion.span className="glass-menu__dots" style={melt.label}>
                <HugeiconsIcon icon={MoreHorizontalIcon} size={26} strokeWidth={2.6} aria-hidden="true" />
              </motion.span>
            </button>
          </GlassSurface>
        </motion.div>
        {melt.mounted && (
          <motion.div className="glass-kit__piece" style={melt.menu} inert={open ? undefined : true}>
            <Rounded {...round} radius={melt.radius} intro={false}>
              <motion.div className="glass-kit__clip" style={{ borderRadius: melt.radius }}>
                <motion.div
                  ref={listRef}
                  id={id}
                  className="glass-menu__list"
                  role="menu"
                  aria-label="Photo"
                  aria-activedescendant={active < 0 ? undefined : `${id}-${active}`}
                  tabIndex={-1}
                  style={melt.list}
                  onPointerDown={rows.onRow}
                  onKeyDown={onListKey}
                >
                  <motion.span
                    className="glass-menu__light"
                    data-on={active >= 0 || undefined}
                    initial={false}
                    animate={place}
                    transition={SLIDE}
                  />
                  {ITEMS.map(({ name, icon, x = 0, y, cell, red }, i) => (
                    <div
                      key={name}
                      id={`${id}-${i}`}
                      className="glass-menu__item"
                      role="menuitem"
                      data-cell={cell}
                      data-red={red}
                      style={{ left: x, top: y }}
                      onClick={({ detail }) => !detail && choose(i)}
                    >
                      <HugeiconsIcon
                        icon={icon}
                        size={cell ? 24 : 22}
                        strokeWidth={1.5}
                        fill={name === 'Favorite' && liked ? 'currentColor' : 'none'}
                        aria-hidden="true"
                      />
                      <span>{name}</span>
                    </div>
                  ))}
                  <i style={{ top: 77 }} />
                  <i style={{ top: 182 }} />
                </motion.div>
              </motion.div>
            </Rounded>
          </motion.div>
        )}
      </Melted>
    </Backdrop>
  );
};

export default Menu;

import { useEffect, useId, useRef, useState } from 'react';
import { motion, useReducedMotion, useTransform } from 'motion/react';
import GlassSurface from '../../../content/Components/GlassSurface/GlassSurface';
import Backdrop from './Backdrop';
import { Melted, Rounded } from './Melted';
import { useMelt } from './melt';
import { useRows } from './rows';
import { bounce, keepsInk, materialOf, photoOf, useSteadySpring } from './scene';

const PLACES = [
  { name: 'Lake Tahoe', photo: 'lake' },
  { name: 'Golden Gate', photo: 'golden-gate' },
  { name: 'Catalina', photo: 'catalina' },
  { name: 'Mojave', photo: 'mojave' },
  { name: 'Sequoia', photo: 'sequoia' }
];

const LAST = PLACES.length - 1;
const WIDE = 180;
const TALL = 48;
const MENU = 250;
const ROW = 42;
const PAD = 10;
const DEEP = PAD * 2 + ROW * PLACES.length;
const ROUND = 32;
const SLIDE = bounce(0.22, 0.9);

const Chevrons = () => (
  <svg width="11" height="15" viewBox="0 0 11 15" fill="none" stroke="currentColor" aria-hidden="true">
    <path
      d="m1.7 5.2 3.8-3.7 3.8 3.7M1.7 9.8l3.8 3.7 3.8-3.7"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const Check = () => (
  <svg width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="currentColor" aria-hidden="true">
    <path d="m1.7 7.6 3.3 3.9 5.9-9.7" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const Select = ({ glass, merge, light, showFps }) => {
  const id = useId();
  const soft = useReducedMotion() ? 0 : glass.elasticity;
  const groupRef = useRef(null);
  const triggerRef = useRef(null);
  const listRef = useRef(null);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [marked, setMarked] = useState(0);
  const lit = useRef(-1);
  const row = useSteadySpring(0, SLIDE);
  const rowY = useTransform(row, v => v * ROW);
  const melt = useMelt({ wide: WIDE, tall: TALL, menu: MENU, deep: DEEP, round: ROUND, soft, merge });

  const show = keyed => {
    setOpen(true);
    rows.setActive(keyed === true ? index : -1);
    setMarked(index);
    melt.grow();
  };

  const hide = keyed => {
    rows.drop();
    setOpen(false);
    melt.shrink();
    if (keyed) triggerRef.current.focus({ preventScroll: true });
  };

  const choose = next => {
    if (next >= 0) setIndex(next);
    hide(true);
  };

  const spotAt = (x, y) => {
    const spot = Math.floor((y - PAD) / ROW);
    return x < 0 || x > MENU || spot < 0 || spot > LAST ? -1 : spot;
  };

  const rows = useRows({ groupRef, spotAt, open, onOpen: show, onClose: hide, onChoose: choose });
  const { active } = rows;

  useEffect(() => {
    if (lit.current < 0 && active >= 0) row.place(active);
    else if (active >= 0) row.set(active);
    lit.current = active;
  }, [active, row]);

  useEffect(() => {
    for (const { photo } of PLACES) new Image().src = photoOf(photo, light);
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
    const from = active < 0 ? index : active;
    const spot = {
      ArrowDown: Math.min(from + (active < 0 ? 0 : 1), LAST),
      ArrowUp: Math.max(from - (active < 0 ? 0 : 1), 0),
      Home: 0,
      End: LAST
    }[key];
    const typed = key.length === 1 && key !== ' ' ? PLACES.findIndex(({ name }) => name[0].toLowerCase() === key) : -1;
    if (spot !== undefined || typed >= 0) rows.setActive(spot ?? typed);
    else if (key === 'Enter' || key === ' ') choose(active);
    else if (key === 'Escape') hide(true);
    else return undefined;
    event.stopPropagation();
    return event.preventDefault();
  };

  const round = { ...glass, adaptive: !keepsInk(glass), width: '100%', height: '100%' };

  return (
    <Backdrop photo={PLACES[index].photo} light={light}>
      <Melted
        ref={groupRef}
        {...materialOf(glass)}
        blend={melt.blend}
        showFps={showFps}
        className="glass-select"
        style={{ width: MENU, height: TALL }}
      >
        <motion.div className="glass-select__piece" style={melt.button}>
          <GlassSurface {...round} bare={melt.covered} borderRadius={TALL / 2}>
            <button
              ref={triggerRef}
              type="button"
              className="glass-select__trigger"
              aria-haspopup="listbox"
              aria-expanded={open}
              aria-controls={open ? id : undefined}
              aria-label={`Place, ${PLACES[index].name}`}
              tabIndex={open ? -1 : 0}
              onPointerDown={rows.onTrigger}
              onKeyDown={onTriggerKey}
              onClick={({ detail }) => !detail && !open && show(true)}
            >
              <motion.span className="glass-select__label" style={melt.label}>
                <span>{PLACES[index].name}</span>
                <Chevrons />
              </motion.span>
            </button>
          </GlassSurface>
        </motion.div>
        {melt.mounted && (
          <motion.div className="glass-select__piece" style={melt.menu} inert={open ? undefined : true}>
            <Rounded {...round} radius={melt.radius} intro={false}>
              <div className="glass-select__clip">
                <motion.div
                  ref={listRef}
                  id={id}
                  className="glass-select__list"
                  role="listbox"
                  aria-label="Place"
                  aria-activedescendant={active < 0 ? undefined : `${id}-${active}`}
                  tabIndex={-1}
                  style={melt.list}
                  onPointerDown={rows.onRow}
                  onKeyDown={onListKey}
                >
                  <motion.span className="glass-select__light" style={{ y: rowY }} data-on={active >= 0 || undefined} />
                  {PLACES.map(({ name }, i) => (
                    <div
                      key={name}
                      id={`${id}-${i}`}
                      className="glass-select__row"
                      role="option"
                      aria-selected={i === marked}
                      onClick={({ detail }) => !detail && choose(i)}
                    >
                      {i === marked && <Check />}
                      <span>{name}</span>
                    </div>
                  ))}
                </motion.div>
              </div>
            </Rounded>
          </motion.div>
        )}
      </Melted>
    </Backdrop>
  );
};

export default Select;

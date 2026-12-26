import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, useTransform } from 'motion/react';
import GlassSurface from '../../../content/Components/GlassSurface/GlassSurface';
import Backdrop from './Backdrop';
import { useDismiss, usePop } from './pop';
import { clamp, keepsInk } from './scene';

const TEXT = 'It was so still that morning, the mountains seemed to float.'.split(' ');
const PAGES = [
  { width: 294, items: ['Copy', 'Look Up', 'Translate'] },
  { width: 268, items: ['Search Web', 'Share…'], back: true }
];
const GROW = [0.25, 0.92];
const SHRINK = [0.26, 0.86];
const GAP = 14;

const Arrow = ({ back }) => (
  <svg width="9" height="15" viewBox="0 0 9 15" fill="none" aria-hidden="true">
    <path
      d={back ? 'M7.4 1.5 1.6 7.5l5.8 6' : 'm1.6 1.5 5.8 6-5.8 6'}
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const Passage = ({ glass: material, width, showFps }) => {
  const glass = { ...material, adaptive: !keepsInk(material) };
  const rootRef = useRef(null);
  const wordRefs = useRef([]);
  const [word, setWord] = useState(3);
  const [open, setOpen] = useState(true);
  const [page, setPage] = useState(0);
  const [spot, setSpot] = useState(null);
  const { shown, mounted } = usePop({
    open: open && spot !== null,
    grow: GROW,
    shrink: SHRINK,
    elasticity: glass.elasticity
  });
  const scale = useTransform(shown, v => 0.2 + 0.8 * v);
  const opacity = useTransform(shown, v => clamp(v) ** 3);
  const { width: wide, items, back } = PAGES[page];

  useDismiss(rootRef, open, () => setOpen(false));

  useLayoutEffect(() => {
    const { offsetLeft, offsetTop, offsetWidth, offsetParent } = wordRefs.current[word];
    const room = offsetParent.offsetWidth;
    const middle = offsetLeft + offsetWidth / 2;
    const spare = room - wide;
    const left = spare < 0 ? spare / 2 : Math.min(spare, Math.max(0, middle - wide / 2));
    setSpot({ left, top: offsetTop - 44 - GAP, origin: middle - left });
  }, [word, wide, width]);

  useEffect(() => {
    if (!open) setPage(0);
  }, [open]);

  const select = i => {
    setWord(i);
    setPage(0);
    setOpen(!open || i !== word);
  };

  return (
    <div ref={rootRef} className="glass-kit glass-edit">
      <p>
        {TEXT.map((text, i) => (
          <span key={i}>
            <button
              ref={node => {
                wordRefs.current[i] = node;
              }}
              type="button"
              aria-pressed={i === word}
              onClick={() => select(i)}
            >
              {text}
            </button>{' '}
          </span>
        ))}
      </p>
      {mounted && (
        <motion.div
          className="glass-edit__menu"
          role="toolbar"
          aria-label="Edit"
          inert={open ? undefined : true}
          style={{ left: spot.left, top: spot.top, transformOrigin: `${spot.origin}px 100%`, scale, opacity }}
        >
          <GlassSurface {...glass} showFps={showFps} intro={false} width={wide} height={44} borderRadius={22}>
            <div className="glass-edit__items">
              {back && (
                <button type="button" className="glass-edit__more" aria-label="Back" onClick={() => setPage(0)}>
                  <Arrow back />
                </button>
              )}
              {items.map(item => (
                <button key={item} type="button" className="glass-edit__item" onClick={() => setOpen(false)}>
                  {item}
                </button>
              ))}
              {!back && (
                <button type="button" className="glass-edit__more" aria-label="More" onClick={() => setPage(1)}>
                  <Arrow />
                </button>
              )}
            </div>
          </GlassSurface>
        </motion.div>
      )}
    </div>
  );
};

const EditMenu = ({ light, ...rest }) => (
  <Backdrop photo="golden-gate" light={light}>
    <Passage {...rest} />
  </Backdrop>
);

export default EditMenu;

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import ArrowRight02Icon from '@hugeicons/core-free-icons/ArrowRight02Icon';
import useInView from '../../../hooks/useInView';
import useReducedMotion from '../../../hooks/useReducedMotion';
import { CATEGORIES } from '../../../constants/Categories';

const MICRO_COUNT = CATEGORIES.find(category => category.name === 'Micro')?.subcategories.length ?? 0;

const ITEMS = [
  { label: 'Holo Mosaic', to: '/backgrounds/holo-mosaic' },
  { label: 'React Bits 2.0', to: '/get-started/changelog' },
  { label: 'Center Stage', to: '/tools/center-stage' },
  { label: 'Sound Lab', to: '/tools/sound-lab' },
  { label: `${MICRO_COUNT} Micro components`, to: '/c/micro' }
];

const INTERVAL = 3200;

const HeroChip = () => {
  const [ref, visible] = useInView('0px');
  const reduced = useReducedMotion();
  const [{ index, previous }, setRoll] = useState({ index: 0, previous: -1 });
  const [held, setHeld] = useState(false);
  const [widths, setWidths] = useState([]);
  const labelRefs = useRef([]);

  useLayoutEffect(() => {
    const measure = () => setWidths(labelRefs.current.map(el => (el ? Math.ceil(el.scrollWidth) : 0)));
    measure();
    document.fonts?.ready.then(measure);
  }, []);

  useEffect(() => {
    if (!visible || held || reduced) return undefined;
    const id = setInterval(() => {
      setRoll(roll => ({ index: (roll.index + 1) % ITEMS.length, previous: roll.index }));
    }, INTERVAL);
    return () => clearInterval(id);
  }, [visible, held, reduced]);

  const item = ITEMS[index];

  return (
    <Link
      ref={ref}
      to={item.to}
      className="lh-chip"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <span className="lh-chip-tag">New</span>
      <span className="lh-chip-roll" style={widths[index] ? { width: widths[index] } : undefined}>
        {ITEMS.map((entry, i) => (
          <span
            key={entry.label}
            ref={el => {
              labelRefs.current[i] = el;
            }}
            aria-hidden={i !== index}
            className={`lh-chip-label${i === index ? ' is-in' : i === previous ? ' is-out' : ''}`}
          >
            {entry.label}
          </span>
        ))}
      </span>
      <HugeiconsIcon icon={ArrowRight02Icon} size={14} strokeWidth={1.8} />
    </Link>
  );
};

export default HeroChip;

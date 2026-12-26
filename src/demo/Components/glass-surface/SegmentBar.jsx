import { useEffect, useState } from 'react';
import GlassSurface, { GlassLens } from '../../../content/Components/GlassSurface/GlassSurface';
import Backdrop from './Backdrop';
import { growOf, keepsInk, photoOf } from './scene';

const PLACES = [
  { name: 'Lake', photo: 'lake' },
  { name: 'Coast', photo: 'coast' },
  { name: 'Desert', photo: 'mojave' }
];
const NAMES = PLACES.map(({ name }) => name);
const TALL = 48;
const PAD = 4;

const SegmentBar = ({ glass, width, light, showFps }) => {
  const wide = Math.min(272, width - 48);
  const [index, setIndex] = useState(1);

  useEffect(() => {
    for (const { photo } of PLACES) new Image().src = photoOf(photo, light);
  }, [light]);

  const onKeyDown = event => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (index + step + NAMES.length) % NAMES.length;
    setIndex(next);
    event.currentTarget.querySelectorAll('button')[next].focus();
  };

  return (
    <Backdrop photo={PLACES[index].photo} light={light}>
      <div className="glass-kit" style={{ transform: `scale(${growOf(width)})` }}>
        <GlassSurface
          {...glass}
          showFps={showFps}
          adaptive={!keepsInk(glass)}
          width={wide}
          height={TALL}
          borderRadius={TALL / 2}
        >
          <div className="glass-strip" role="radiogroup" aria-label="Place" onKeyDown={onKeyDown}>
            {NAMES.map((name, i) => (
              <button
                key={name}
                type="button"
                role="radio"
                aria-checked={index === i}
                tabIndex={index === i ? 0 : -1}
                onClick={() => setIndex(i)}
              >
                {name}
              </button>
            ))}
          </div>
          <GlassLens inset={PAD} value={index} onChange={setIndex}>
            <div className="glass-strip" style={{ width: wide }}>
              {NAMES.map(name => (
                <span key={name}>{name}</span>
              ))}
            </div>
          </GlassLens>
        </GlassSurface>
      </div>
    </Backdrop>
  );
};

export default SegmentBar;

import { useEffect, useState } from 'react';
import { useTransform } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Sun01Icon, Sun03Icon } from '@hugeicons/core-free-icons';
import GlassSurface, { GlassLens } from '../../../content/Components/GlassSurface/GlassSurface';
import Backdrop from './Backdrop';
import { bounce, keepsInk, materialOf, seek, useSteadySpring } from './scene';

const MODES = ['Light', 'Dark', 'Auto'];
const EDGE = 20;
const FADE = { stiffness: 60, damping: 18 };

const isOdd = key => key === ' ' || key === 'Enter';

const Display = ({ glass, width, light, showFps, photo = 'coast' }) => {
  const card = Math.min(354, width - 24);
  const inner = card - EDGE * 2;
  const [mode, setMode] = useState(2);
  const [level, setLevel] = useState(0.72);
  const [warm, setWarm] = useState(1);
  const dark = mode === 2 ? !light : mode === 1;
  const night = useSteadySpring(dark ? 1 : 0, FADE);
  const bright = useSteadySpring(level, bounce(0.18, 1));
  const dim = useTransform(bright, [0, 0.7, 1], [0.72, 0.08, 0]);
  const round = { ...materialOf(glass), elasticity: glass.elasticity, bare: true };

  useEffect(() => night.set(dark ? 1 : 0), [night, dark]);
  useEffect(() => bright.set(level), [bright, level]);

  const onSlide = event => {
    const next = seek(event, level, 0.05);
    if (next !== null) setLevel(next);
  };

  const onChoose = event => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (mode + step + MODES.length) % MODES.length;
    setMode(next);
    event.currentTarget.querySelectorAll('button')[next].focus();
  };

  const onFlip = event => {
    if (!isOdd(event.key)) return;
    event.preventDefault();
    if (!event.repeat) setWarm(1 - warm);
  };

  return (
    <Backdrop photo={photo} night={night} dim={dim} warm={Boolean(warm)}>
      <div className="glass-display" data-dark={dark || undefined}>
        <GlassSurface {...glass} showFps={showFps} adaptive={!keepsInk(glass)} width={card} height={174}>
          <div className="glass-display__body">
            <div className="glass-display__modes" role="radiogroup" aria-label="Appearance" onKeyDown={onChoose}>
              <GlassSurface {...round} width={inner} height={36} borderRadius={18}>
                <div className="glass-display__names">
                  {MODES.map((name, i) => (
                    <button
                      key={name}
                      type="button"
                      role="radio"
                      aria-checked={mode === i}
                      tabIndex={mode === i ? 0 : -1}
                      onClick={() => setMode(i)}
                    >
                      {name}
                    </button>
                  ))}
                </div>
                <GlassLens
                  control="segments"
                  value={mode}
                  tint={dark ? 'rgb(235 235 245 / 0.3)' : '#ffffff'}
                  onChange={setMode}
                >
                  <div className="glass-display__names">
                    {MODES.map(name => (
                      <span key={name}>{name}</span>
                    ))}
                  </div>
                </GlassLens>
              </GlassSurface>
            </div>
            <div className="glass-display__row">
              <HugeiconsIcon icon={Sun01Icon} size={20} strokeWidth={2} aria-hidden="true" />
              <GlassSurface
                {...round}
                width={inner - 72}
                height={44}
                borderRadius={22}
                role="slider"
                tabIndex={0}
                aria-label="Brightness"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(level * 100)}
                onKeyDown={onSlide}
              >
                <div className="glass-display__track">
                  <div />
                </div>
                <GlassLens control="slider" value={level} onChange={setLevel} />
              </GlassSurface>
              <HugeiconsIcon icon={Sun03Icon} size={26} strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="glass-display__row">
              <span>True Tone</span>
              <GlassSurface
                {...round}
                width={63}
                height={28}
                borderRadius={14}
                role="switch"
                tabIndex={0}
                aria-label="True Tone"
                aria-checked={warm === 1}
                onClick={({ detail }) => detail || setWarm(1 - warm)}
                onKeyDown={onFlip}
              >
                <div className="glass-display__groove" />
                <GlassLens control="switch" inset={2} value={warm} onChange={setWarm} />
              </GlassSurface>
            </div>
          </div>
        </GlassSurface>
      </div>
    </Backdrop>
  );
};

export default Display;

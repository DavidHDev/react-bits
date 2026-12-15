import { useState } from 'react';
import { Link } from 'react-router-dom';
import useReducedMotion from '../../../hooks/useReducedMotion';
import { ArrowUpRight } from 'lucide-react';
import { TOOLS } from '../../../constants/Tools';
import { useColorMode } from '../../setup/color-mode';
import useInView from '../../../hooks/useInView';
import './Tools.css';

const BLURBS = {
  'background-studio': 'Tune a background and export the code, a 4K image or a looping video.',
  'center-stage': 'Turn a screenshot or recording into a product shot with device mockups.',
  'shape-magic': 'Draw a mark or import your SVG, then try it in chrome, glass or neon.',
  'texture-lab': 'Layer grain, halftone and ASCII effects on a photo, video or camera feed.',
  'sound-lab': 'Tune a sound and download it or install it in your app with one command.'
};

function ToolGallery() {
  const { resolvedTheme } = useColorMode();
  const theme = resolvedTheme === 'light' ? 'light' : 'dark';
  const [ref, visible] = useInView('0px');
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const reduce = useReducedMotion();
  const playing = visible && !hovered && !focused && !reduce;

  return (
    <div className="ln-tools-gallery" ref={ref}>
      <div className="ln-tools-layout">
        <div className="ln-tools-list" onPointerLeave={() => setHovered(false)} onBlur={() => setFocused(false)}>
          {TOOLS.map(({ id, path, label, tagline, icon: Icon }, i) => (
            <Link
              key={id}
              to={path}
              className="ln-tools-card"
              data-active={active === i || undefined}
              onPointerEnter={e => {
                if (e.pointerType === 'mouse') {
                  setHovered(true);
                  setActive(i);
                }
              }}
              onFocus={() => {
                setFocused(true);
                setActive(i);
              }}
            >
              <Icon size={20} strokeWidth={1.65} aria-hidden="true" />
              <div>
                <h3>{label}</h3>
                <p className="ln-tools-desc">{BLURBS[id]}</p>
                <p className="ln-tools-tag">{tagline}</p>
              </div>
              <ArrowUpRight size={16} strokeWidth={1.7} aria-hidden="true" />
              {active === i && !reduce && (
                <span
                  className="ln-tools-progress"
                  aria-hidden="true"
                  style={{ animationPlayState: playing ? 'running' : 'paused' }}
                  onAnimationEnd={() => setActive((i + 1) % TOOLS.length)}
                />
              )}
            </Link>
          ))}
        </div>
        <div className="ln-tools-frame" aria-hidden="true">
          <div className="ln-tools-shots">
            {TOOLS.map(({ id }, i) => (
              <img
                key={id}
                className={i === active ? 'is-active' : ''}
                src={'/assets/tools/' + id + '-' + theme + '.webp'}
                alt=""
                width="1680"
                height="1040"
                loading="lazy"
                decoding="async"
                draggable="false"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Tools() {
  return (
    <section className="ln-tools-section">
      <div className="ln-tools-inner">
        <header className="ln-section-heading">
          <h2 className="ln-tools-title">Free creative tools</h2>
          <Link to="/tools">
            Explore all {TOOLS.length} tools <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </header>
        <ToolGallery />
      </div>
    </section>
  );
}

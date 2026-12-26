import GlassSurface, { GlassLens } from '../../../content/Components/GlassSurface/GlassSurface';
import { materialOf, seek } from './scene';

const isPress = key => key === ' ' || key === 'Enter';

const bareOf = glass => ({ ...materialOf(glass), elasticity: glass.elasticity, bare: true });

export const Segments = ({ glass, width, label, names, value, dark, onChange }) => {
  const onKeyDown = event => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (value + step + names.length) % names.length;
    onChange(next);
    event.currentTarget.querySelectorAll('button')[next].focus();
  };

  return (
    <div className="glass-segments" role="radiogroup" aria-label={label} onKeyDown={onKeyDown}>
      <GlassSurface {...bareOf(glass)} width={width} height={36} borderRadius={18}>
        <div className="glass-segments__names">
          {names.map((name, i) => (
            <button
              key={name}
              type="button"
              role="radio"
              aria-checked={value === i}
              tabIndex={value === i ? 0 : -1}
              onClick={() => onChange(i)}
            >
              {name}
            </button>
          ))}
        </div>
        <GlassLens
          control="segments"
          value={value}
          tint={dark ? 'rgb(235 235 245 / 0.3)' : '#ffffff'}
          onChange={onChange}
        >
          <div className="glass-segments__names">
            {names.map(name => (
              <span key={name}>{name}</span>
            ))}
          </div>
        </GlassLens>
      </GlassSurface>
    </div>
  );
};

export const Slider = ({ glass, width, label, value, onChange }) => {
  const onKeyDown = event => {
    const next = seek(event, value, 0.05);
    if (next !== null) onChange(next);
  };

  return (
    <GlassSurface
      {...bareOf(glass)}
      width={width}
      height={44}
      borderRadius={22}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      onKeyDown={onKeyDown}
    >
      <div className="glass-slider__track">
        <div />
      </div>
      <GlassLens control="slider" value={value} onChange={onChange} />
    </GlassSurface>
  );
};

export const Switch = ({ glass, label, value, onChange }) => {
  const onKeyDown = event => {
    if (!isPress(event.key)) return;
    event.preventDefault();
    if (!event.repeat) onChange(1 - value);
  };

  return (
    <GlassSurface
      {...bareOf(glass)}
      width={63}
      height={28}
      borderRadius={14}
      role="switch"
      tabIndex={0}
      aria-label={label}
      aria-checked={value === 1}
      onClick={({ detail }) => detail || onChange(1 - value)}
      onKeyDown={onKeyDown}
    >
      <div className="glass-switch__groove" />
      <GlassLens control="switch" inset={2} value={value} onChange={onChange} />
    </GlassSurface>
  );
};

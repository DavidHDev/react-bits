import { useEffect, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Bookmark02Icon, FavouriteIcon, ShuffleIcon } from '@hugeicons/core-free-icons';
import GlassSurface, { GlassGroup } from '../../../content/Components/GlassSurface/GlassSurface';
import Backdrop from './Backdrop';
import { growOf, keepsInk, materialOf, photoOf } from './scene';

const PHOTOS = ['lake', 'catalina', 'coast', 'mojave', 'sequoia'];
const CLEAR = { tint: '#ffffff', tintOpacity: 0 };

const Transport = ({ playing }) => (
  <svg width="18" height="19" viewBox="0 0 18 19" fill="currentColor" stroke="currentColor" aria-hidden="true">
    <path
      d={playing ? 'M4 2.6v13.8M13 2.6v13.8' : 'M2.2 2v15L16 9.5Z'}
      strokeWidth={playing ? 4.4 : 1.6}
      strokeLinejoin="round"
      strokeLinecap={playing ? 'round' : undefined}
    />
  </svg>
);

const Button = ({ glass, wide = 150, label, icon, filled, pressed, lit, art, children, onPress }) => (
  <GlassSurface {...glass} width={wide} height={50}>
    <button
      type="button"
      className="glass-kit__press"
      aria-label={label}
      aria-pressed={pressed}
      data-lit={lit}
      onClick={onPress}
    >
      {art}
      {icon && (
        <HugeiconsIcon
          icon={icon}
          size={24}
          strokeWidth={2}
          fill={filled ? 'currentColor' : 'none'}
          aria-hidden="true"
        />
      )}
      {children && <span>{children}</span>}
    </button>
  </GlassSurface>
);

const Buttons = ({ glass: material, merge, width, light, showFps }) => {
  const glass = { ...material, adaptive: !keepsInk(material) };
  const [index, setIndex] = useState(0);
  const [followed, setFollowed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [liked, setLiked] = useState(true);
  const [saved, setSaved] = useState(false);
  const accent = { tint: light ? '#0088ff' : '#0091ff', tintOpacity: 1 };
  const step = by => setIndex((index + by + PHOTOS.length) % PHOTOS.length);

  useEffect(() => {
    for (const photo of PHOTOS) new Image().src = photoOf(photo, light);
  }, [light]);

  return (
    <Backdrop photo={PHOTOS[index]} light={light}>
      <GlassGroup
        {...materialOf(glass)}
        merge={merge}
        showFps={showFps}
        className="glass-kit glass-buttons"
        style={{ transform: `scale(${growOf(width)})` }}
      >
        <Button glass={glass} pressed={followed} onPress={() => setFollowed(!followed)}>
          {followed ? 'Following' : 'Follow'}
        </Button>
        <Button glass={{ ...glass, ...accent }} lit onPress={() => step(1)}>
          Next Photo
        </Button>
        <Button glass={{ ...glass, ...CLEAR }} onPress={() => step(-1)}>
          Previous
        </Button>
        <Button glass={glass} art={<Transport playing={playing} />} onPress={() => setPlaying(!playing)}>
          {playing ? 'Pause' : 'Play'}
        </Button>
        <div className="glass-buttons__round">
          <Button
            glass={glass}
            wide={50}
            label="Like"
            icon={FavouriteIcon}
            filled={liked}
            pressed={liked}
            onPress={() => setLiked(!liked)}
          />
          <Button glass={glass} wide={50} label="Shuffle" icon={ShuffleIcon} onPress={() => step(2)} />
          <Button
            glass={glass}
            wide={50}
            label="Save"
            icon={Bookmark02Icon}
            filled={saved}
            pressed={saved}
            onPress={() => setSaved(!saved)}
          />
        </div>
      </GlassGroup>
    </Backdrop>
  );
};

export default Buttons;

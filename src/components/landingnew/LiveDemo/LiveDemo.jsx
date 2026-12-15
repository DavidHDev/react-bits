import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { TOTAL_COMPONENTS } from '../../../constants/Categories';
import { componentMetadata } from '../../../constants/Information';
import { useColorMode } from '../../setup/color-mode';
import useInView from '../../../hooks/useInView';
import useNearOnce from '../../../hooks/useNearOnce';
import usePreviewMediaAllowed from '../../../hooks/usePreviewMediaAllowed';
import './LiveDemo.css';

const EXCLUDED_PREVIEWS = new Set(['GlowCursor', 'DriftWall']);
const NEWEST = Object.values(componentMetadata)
  .filter(
    item =>
      item.category !== 'Micro' && !item.hidden && item.videoUrl && item.added && !EXCLUDED_PREVIEWS.has(item.name)
  )
  .sort((a, b) => b.added.localeCompare(a.added) || a.name.localeCompare(b.name));

const ROWS = [
  { speed: -0.039, start: 0.41, ranks: [17, 12, 4, 2, 10, 13, 11] },
  { speed: 0.048, start: -0.1, ranks: [16, 6, 0, 14, 15, 5, 7] },
  { speed: -0.038, start: -0.38, ranks: [20, 18, 8, 1, 3, 19, 9] },
  { speed: 0.044, start: 0.24, ranks: [26, 21, 22, 25, 23, 24, 27] }
];

const CLIPS = ROWS.flatMap(({ ranks, speed, start }, row) =>
  ranks.map((rank, index) => {
    const { name, docsUrl, videoUrl } = NEWEST[rank];
    const offset = index - Math.floor(ranks.length / 2) + start;
    const direction = Math.sign(speed);
    return {
      row,
      style: {
        '--row': row - (ROWS.length - 1) / 2,
        '--steps': ranks.length * direction,
        animationDuration: `${ranks.length / Math.abs(speed)}s`,
        animationDelay: `${-(ranks.length / 2 + offset * direction) / Math.abs(speed)}s`
      },
      label: name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2'),
      path: new URL(docsUrl).pathname,
      source: videoUrl.replace(/\.webm$/, '')
    };
  })
);

function ClipPreview({ asset }) {
  const host = useRef(null);

  useEffect(() => {
    const video = document.createElement('video');
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.tabIndex = -1;
    for (const format of ['mp4', 'webm']) {
      const source = document.createElement('source');
      source.type = `video/${format}`;
      source.src = `${asset}.${format}`;
      video.append(source);
    }

    // A visible video can clock the entire panorama at the clip's frame rate.
    // Present only decoded frames and let the orbit run at the display rate.
    const canvas = document.createElement('canvas');
    const context = video.requestVideoFrameCallback && canvas.getContext('2d', { alpha: false });
    const output = context ? canvas : video;
    host.current.append(output);
    let frame;
    if (context) {
      const draw = () => {
        if (!canvas.hasAttribute('data-ready')) {
          canvas.width = Math.min(video.videoWidth, Math.ceil(canvas.clientWidth * window.devicePixelRatio));
          canvas.height = Math.round((canvas.width * video.videoHeight) / video.videoWidth);
          canvas.dataset.ready = '';
        }
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        frame = video.requestVideoFrameCallback(draw);
      };
      frame = video.requestVideoFrameCallback(draw);
    } else {
      video.onplaying = () => (video.dataset.ready = '');
    }
    video.play().catch(() => {
      // The poster stays visible when autoplay is unavailable.
    });

    return () => {
      if (frame !== undefined) video.cancelVideoFrameCallback(frame);
      video.pause();
      video.replaceChildren();
      video.load();
      output.remove();
    };
  }, [asset]);

  return <div ref={host} aria-hidden="true" />;
}

function Panorama({ light, near }) {
  const [panel, visible] = useInView('0px');
  const [playing, setPlaying] = useState([]);
  const allowVideo = usePreviewMediaAllowed({ requirePointer: false });

  useEffect(() => {
    if (!near || typeof IntersectionObserver === 'undefined') return;
    const wall = panel.current;
    const tiles = Array.from(wall.children);
    const focus = new IntersectionObserver(
      entries => {
        for (const { target, intersectionRatio } of entries) target.tabIndex = intersectionRatio >= 0.5 ? 0 : -1;
      },
      { root: wall, threshold: 0.5 }
    );
    tiles.forEach(tile => focus.observe(tile));
    return () => focus.disconnect();
  }, [near, panel]);

  useEffect(() => {
    if (!near || !allowVideo || typeof IntersectionObserver === 'undefined') return;
    const lite = document.documentElement.hasAttribute('data-lite') || window.matchMedia('(pointer: coarse)').matches;
    const tiles = Array.from(panel.current.children);
    const centered = new Map();
    const previews = new IntersectionObserver(
      entries => {
        for (const { target, isIntersecting } of entries) {
          const index = tiles.indexOf(target);
          const { row } = CLIPS[index];
          if (isIntersecting) centered.set(row, index);
          else if (centered.get(row) === index) centered.delete(row);
        }
        setPlaying(Array.from(centered.values()));
      },
      { rootMargin: '0px -48.5%' }
    );
    CLIPS.forEach(({ row }, index) => {
      if (row === 1 || (row === 2 && !lite)) previews.observe(tiles[index]);
    });
    return () => previews.disconnect();
  }, [near, allowVideo, panel]);

  return (
    <div className="ln-demo-panorama" ref={panel} data-running={visible || undefined}>
      {near &&
        CLIPS.map(({ path, label, source, style }, i) => {
          const asset = light ? `${source}-light` : source;
          return (
            <Link className="ln-demo-tile" key={path} style={style} to={path} aria-label={label} draggable={false}>
              <img src={`${asset}.webp`} loading="lazy" decoding="async" alt="" draggable={false} />
              {visible && allowVideo && playing.includes(i) && <ClipPreview asset={asset} />}
              <span>
                {label} <ArrowUpRight size={14} aria-hidden="true" />
              </span>
            </Link>
          );
        })}
    </div>
  );
}

const LiveDemo = () => {
  const { resolvedTheme } = useColorMode();
  const [sectionRef, near] = useNearOnce('480px 0px');

  return (
    <section className="ln-demo-section" ref={sectionRef} aria-labelledby="ln-demo-title">
      <header className="ln-section-heading ln-demo-heading">
        <h2 className="ln-demo-title" id="ln-demo-title">
          See them in action
        </h2>
        <Link to="/get-started/index">
          Browse all {TOTAL_COMPONENTS} components <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </header>
      <Panorama near={near} light={resolvedTheme === 'light'} />
    </section>
  );
};

export default LiveDemo;

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Pause, Play, Volume2, VolumeX, X } from 'lucide-react';
import { PRO_NEW_COUNTS } from '../../../constants/Pro';
import usePreviewMediaAllowed from '../../../hooks/usePreviewMediaAllowed';
import useReducedMotion from '../../../hooks/useReducedMotion';
import { proUrl, trackProClick } from '../../../utils/pro';
import './AnnouncementModal.css';

const STORAGE_KEY = 'rb-pro-november-2026-release-seen';
const SHOW_DELAY = 1500;
const PROMO_VIDEO = 'https://cdn.reactbits.dev/NOVEMBER_UPDATE.mp4';
const ADDITIONS = [
  ['Components', PRO_NEW_COUNTS.components],
  ['Blocks', PRO_NEW_COUNTS.blocks],
  ['Agent Kit items', PRO_NEW_COUNTS.agentKit],
  ['Templates', PRO_NEW_COUNTS.templates]
];

function ReleaseVideo() {
  const videoRef = useRef(null);
  const autoplay = usePreviewMediaAllowed({ requirePointer: false });
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!autoplay) videoRef.current?.pause();
  }, [autoplay]);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (video.paused) video.play().catch(() => setPlaying(false));
    else video.pause();
  };

  return (
    <div className="announcement-media">
      {!failed && (
        <>
          <video
            ref={videoRef}
            src={PROMO_VIDEO}
            autoPlay={autoplay}
            loop
            muted={muted}
            playsInline
            preload="none"
            onPlaying={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onError={() => setFailed(true)}
            aria-label="React Bits Pro November update"
          />
          <div className="announcement-playback">
            <button onClick={togglePlayback} aria-label={playing ? 'Pause video' : 'Play video'}>
              {playing ? <Pause size={15} /> : <Play size={15} />}
            </button>
            <button onClick={() => setMuted(value => !value)} aria-label={muted ? 'Unmute video' : 'Mute video'}>
              {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function AnnouncementDialog({ onDismiss }) {
  const dialogRef = useRef(null);
  const reduced = useReducedMotion();

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.showModal();
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const follow = placement => {
    trackProClick(placement);
    onDismiss();
  };

  return (
    <motion.dialog
      ref={dialogRef}
      className="announcement-modal"
      aria-labelledby="announcement-title"
      aria-describedby="announcement-description"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0 : 0.16 }}
      onCancel={event => {
        event.preventDefault();
        onDismiss();
      }}
      onKeyDown={event => {
        if (event.key === '/') event.preventDefault();
      }}
      onClick={event => {
        if (event.target === event.currentTarget) onDismiss();
      }}
    >
      <motion.div
        className="announcement-card"
        initial={{ y: reduced ? 0 : 12 }}
        animate={{ y: 0 }}
        exit={{ y: reduced ? 0 : 6, transition: { duration: 0.14 } }}
        transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
      >
        <button className="announcement-close" onClick={onDismiss} aria-label="Close announcement">
          <X size={17} />
        </button>
        <ReleaseVideo />
        <div className="announcement-content">
          <div className="announcement-heading">
            <h2 id="announcement-title">What’s new in Pro</h2>
            <time dateTime="2026-11">November 2026</time>
          </div>
          <p id="announcement-description">
            Pair product mockups and interactive backgrounds with new layouts for homepages, galleries and stores.
          </p>
        </div>
        <dl className="announcement-additions" aria-label="New in this release">
          {ADDITIONS.map(([label, count]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{count}</dd>
            </div>
          ))}
        </dl>
        <div className="announcement-actions">
          <a
            href={proUrl('/changelog', 'announcement-modal-changelog')}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => follow('announcement-modal-changelog')}
          >
            Changelog
          </a>
          <a
            className="announcement-primary"
            href={proUrl('/', 'announcement-modal')}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => follow('announcement-modal')}
          >
            Explore React Bits Pro <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </div>
      </motion.div>
    </motion.dialog>
  );
}

export default function AnnouncementModal() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY)) return;
    } catch {}

    const timer = setTimeout(() => {
      if (!document.querySelector('dialog[open]')) setVisible(true);
    }, SHOW_DELAY);
    return () => clearTimeout(timer);
  }, []);

  const dismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(STORAGE_KEY, 'true');
    } catch {}
  };

  return <AnimatePresence>{visible && <AnnouncementDialog onDismiss={dismiss} />}</AnimatePresence>;
}

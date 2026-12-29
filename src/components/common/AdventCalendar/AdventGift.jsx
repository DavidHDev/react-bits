import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import usePreviewMediaAllowed from '../../../hooks/usePreviewMediaAllowed';
import useReducedMotion from '../../../hooks/useReducedMotion';
import { advAsset } from './assets';
import { currentDay, DAYS, YEAR } from './days';
import './AdventCalendar.css';

const loadCalendar = () => import('./AdventCalendar');
const loadStage = () => import('./stage');
const AdventCalendar = lazy(loadCalendar);

const LOOP = 8;
const AVOID = [
  '.sc-card',
  '.ln-sp-card',
  '.nf-categories a',
  '.lh-presets',
  '.lh-actions',
  '.lh-audience',
  '.prox-actions',
  '.prox-showcase-tabs',
  '.prox-cmp',
  '.ln-section-heading',
  '.ln-features-caption',
  '.ln-how-window',
  '.ln-how-controls',
  '.ln-how-links',
  '.ln-tools-list',
  '.browse-card-title',
  '.docs-quickstart',
  '.docs-intro-cats',
  '.docs-intro-setup',
  '.docs-intro-after',
  '.docs-intro-ai',
  '.docs-button-bar',
  '.prox-faq',
  '.prox-free-actions',
  '.ln-prospot-btn'
].join(', ');
const DISABLE_OPENING_KEY = 'rb-advent-disable-opening-animation';

const readTheme = () => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
const readGiftDay = () => currentDay({ previewAll: false });

const AdventGift = ({ showLauncher }) => {
  const { pathname, search, hash, state } = useLocation();
  const navigate = useNavigate();
  const hostRef = useRef(null);
  const mediaRef = useRef(null);
  const videoRef = useRef(null);
  const buttonRef = useRef(null);
  const openingRef = useRef(null);
  const returnFocusRef = useRef(null);
  const prepareRef = useRef(0);
  const [theme, setTheme] = useState(readTheme);
  const [day, setDay] = useState(readGiftDay);
  const [video, setVideo] = useState(false);
  const [origin, setOrigin] = useState(null);
  const [away, setAway] = useState(false);
  const [back, setBack] = useState(false);
  const [busy, setBusy] = useState(false);
  const [tucked, setTucked] = useState(false);
  const [openingAnimationDisabled, setOpeningAnimationDisabled] = useState(() => {
    try {
      return localStorage.getItem(DISABLE_OPENING_KEY) === '1';
    } catch {
      return false;
    }
  });
  const reduce = useReducedMotion();
  const allowVideo = usePreviewMediaAllowed();
  const apple = useMemo(() => /Apple/.test(navigator.vendor || ''), []);

  useEffect(() => {
    const observer = new MutationObserver(() => setTheme(readTheme()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  useEffect(
    () => () => {
      window.clearTimeout(prepareRef.current);
      openingRef.current = null;
    },
    []
  );

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    const update = () => {
      if (away || tucked || document.hidden) el.pause();
      else el.play?.().catch(() => {});
    };
    update();
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, [away, tucked, video, theme, allowVideo]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !('IntersectionObserver' in window)) return undefined;
    const watched = new Set();
    const hits = new Map();
    let observer = null;
    const update = entries => {
      entries.forEach(entry => hits.set(entry.target, entry.isIntersecting));
      setTucked([...hits.values()].some(Boolean));
    };
    const build = r => {
      observer?.disconnect();
      hits.clear();
      const inset = [r.top, window.innerWidth - r.right, window.innerHeight - r.bottom, r.left];
      const rootMargin = inset.map(v => `${Math.min(0, -Math.round(v - 10))}px`).join(' ');
      observer = new IntersectionObserver(update, { rootMargin });
      watched.forEach(el => el.isConnected && observer.observe(el));
    };
    const scan = () => {
      document.querySelectorAll(AVOID).forEach(el => {
        if (watched.has(el)) return;
        watched.add(el);
        observer?.observe(el);
      });
    };
    const locate = new IntersectionObserver(([entry]) => {
      locate.disconnect();
      build(entry.boundingClientRect);
    });
    const measure = () => {
      locate.disconnect();
      locate.observe(host);
    };
    measure();
    scan();
    const timers = [400, 1200, 3000, 6000].map(ms => window.setTimeout(scan, ms));
    window.addEventListener('resize', measure);
    return () => {
      timers.forEach(id => window.clearTimeout(id));
      window.removeEventListener('resize', measure);
      locate.disconnect();
      observer?.disconnect();
      setTucked(false);
    };
  }, [pathname]);

  const prepare = useCallback(() => {
    setDay(readGiftDay());
    if (prepareRef.current || navigator.connection?.saveData) return;
    if (allowVideo) setVideo(true);
    prepareRef.current = window.setTimeout(() => {
      loadCalendar().catch(() => {});
      if (reduce || openingAnimationDisabled) return;
      loadStage()
        .then(module => {
          module.prepareStage(readTheme());
        })
        .catch(() => {});
    }, 700);
  }, [allowVideo, reduce, openingAnimationDisabled]);

  const cancelPrepare = useCallback(() => {
    window.clearTimeout(prepareRef.current);
    prepareRef.current = 0;
  }, []);

  const leave = () => {
    cancelPrepare();
    if (!openingRef.current && !origin) setVideo(false);
  };

  const openInstantly = useCallback(() => {
    openingRef.current = null;
    cancelPrepare();
    setBusy(false);
    setOrigin(current => current ?? { theme: readTheme() });
  }, [cancelPrepare]);

  const openGift = async () => {
    if (origin || openingRef.current) return;
    returnFocusRef.current = buttonRef.current;
    if (reduce || openingAnimationDisabled) {
      openInstantly();
      return;
    }
    cancelPrepare();
    const request = Promise.all([loadStage(), loadCalendar()]);
    openingRef.current = request;
    setBusy(true);
    const theme = readTheme();
    let stageModule;
    try {
      const [module] = await request;
      if (openingRef.current !== request) return;
      if (await module.prepareStage(theme, { urgent: true }).ready) stageModule = module;
    } catch {
      stageModule = null;
    }
    if (openingRef.current !== request) return;
    if (!stageModule) {
      openInstantly();
      return;
    }
    openingRef.current = null;
    const media = mediaRef.current;
    const host = hostRef.current;
    let rect = media.getBoundingClientRect();
    if (host.classList.contains('is-tucked')) {
      const box = host.getBoundingClientRect();
      const scale = host.offsetWidth ? box.width / host.offsetWidth : 1;
      rect = {
        left: box.left + media.offsetLeft * scale,
        top: box.top + media.offsetTop * scale,
        width: media.offsetWidth * scale
      };
    }
    const el = videoRef.current;
    const time = el && el.readyState >= 2 ? el.currentTime % LOOP : 0;
    setBusy(false);
    setOrigin({ rect: { x: rect.left, y: rect.top, size: rect.width }, time, theme, stageModule });
  };

  useEffect(() => {
    if (hash !== '#advent') return;
    returnFocusRef.current = document.activeElement;
    openInstantly();
  }, [hash, openInstantly]);

  const changeOpeningAnimation = disabled => {
    setOpeningAnimationDisabled(disabled);
    try {
      localStorage.setItem(DISABLE_OPENING_KEY, disabled ? '1' : '0');
    } catch {
      return;
    }
  };

  const started = useCallback(() => setAway(true), []);

  const closed = useCallback(() => {
    if (window.location.hash === '#advent') {
      navigate({ pathname, search }, { replace: true, state, preventScrollReset: true });
    }
    setOrigin(null);
    setVideo(false);
    setAway(false);
    setBack(true);
    window.setTimeout(() => setBack(false), 720);
    requestAnimationFrame(() => {
      const trigger = returnFocusRef.current;
      const target = trigger?.isConnected && trigger !== document.body ? trigger : buttonRef.current;
      target?.focus({ preventScroll: true });
    });
  }, [navigate, pathname, search, state]);

  const calendar = origin && (
    <Suspense fallback={null}>
      <AdventCalendar
        origin={origin}
        stageModule={origin.stageModule}
        openingAnimationDisabled={openingAnimationDisabled}
        onOpeningAnimationChange={changeOpeningAnimation}
        onStarted={started}
        onClosed={closed}
      />
    </Suspense>
  );

  if (!showLauncher) return calendar;

  const poster = advAsset(`gift-${theme}.webp`);
  const showDay = day >= 1 && day <= DAYS;

  return (
    <div
      ref={hostRef}
      className={`adv-gift${away ? ' is-away' : ''}${back ? ' is-back' : ''}${busy ? ' is-busy' : ''}${
        tucked && !origin ? ' is-tucked' : ''
      }`}
    >
      <button
        ref={buttonRef}
        type="button"
        className="adv-gift-hit"
        onClick={openGift}
        onPointerEnter={prepare}
        onPointerLeave={leave}
        onBlur={leave}
        onFocus={prepare}
        aria-label={`Open the React Bits advent calendar${showDay ? `, day ${day} of ${DAYS}` : ''}`}
        aria-haspopup="dialog"
      >
        <span ref={mediaRef} className="adv-gift-media" aria-hidden="true">
          {video && allowVideo ? (
            <video
              key={theme}
              ref={videoRef}
              className="adv-gift-video"
              poster={poster}
              autoPlay
              muted
              loop
              playsInline
              disablePictureInPicture
              preload="auto"
            >
              {apple ? (
                <source src={advAsset(`gift-${theme}.mov`)} type='video/mp4; codecs="hvc1"' />
              ) : (
                <source src={advAsset(`gift-${theme}.webm`)} type="video/webm" />
              )}
            </video>
          ) : (
            <img className="adv-gift-video" src={poster} alt="" draggable="false" />
          )}
        </span>
        <span className="adv-gift-label" aria-hidden="true">
          Advent Calendar {YEAR}
          {showDay && <span className="adv-gift-day">Day {day}</span>}
        </span>
      </button>
      {calendar}
    </div>
  );
};

export default AdventGift;

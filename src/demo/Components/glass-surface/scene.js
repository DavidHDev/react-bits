import { useEffect, useState } from 'react';
import { cancelFrame, frame, isMotionValue, motionValue } from 'motion/react';

const MATERIAL = [
  'refraction',
  'depth',
  'zoom',
  'dispersion',
  'frost',
  'saturation',
  'brightness',
  'shine',
  'lightAngle',
  'shadow',
  'followPointer',
  'backdrop'
];

export const materialOf = glass => Object.fromEntries(MATERIAL.map(name => [name, glass[name]]));

export const TRACKS = [
  { title: 'Salt Water', artist: 'The Pier', photo: 'catalina', length: 214 },
  { title: 'Long Way Home', artist: 'Open Desert', photo: 'mojave', length: 187 },
  { title: 'Golden Hour', artist: 'Coastal Drive', photo: 'coast', length: 236 }
];

export const photoOf = (name, light) => `/assets/demo/glass/${name}-${light ? 'day' : 'night'}.webp`;

export const coverOf = (name, light) => `/assets/demo/glass/covers/${name}-${light ? 'day' : 'night'}.webp`;

export const loadPhoto = src => {
  const image = new Image();
  image.src = src;
  return image.decode().catch(() => {});
};

export const bounce = (response, ratio) => ({
  stiffness: ((2 * Math.PI) / response) ** 2,
  damping: (4 * Math.PI * ratio) / response
});

export const clamp = value => Math.min(1, Math.max(0, value));

export const mix = (from, to, share) => from + (to - from) * share;

export const growOf = width => (width >= 640 ? 1.25 : 1);

export const keepsInk = ({ tint, tintOpacity }) => tint === 'auto' && tintOpacity >= 0.5;

export const seek = (event, value, step, end = 1) => {
  const moves = {
    ArrowRight: step,
    ArrowUp: step,
    ArrowLeft: -step,
    ArrowDown: -step,
    PageUp: step * 4,
    PageDown: step * -4,
    Home: -Infinity,
    End: Infinity
  };
  if (!(event.key in moves)) return null;
  event.preventDefault();
  return Math.min(end, Math.max(0, value + moves[event.key]));
};

const held = new WeakSet();

export const isGrab = ({ button, currentTarget }) => !button && !held.has(currentTarget);

export const holdPointer = (event, onMove, onDrop) => {
  const { currentTarget: node, pointerId } = event;
  const ends = new AbortController();
  let last = event;
  const end = lost => {
    if (ends.signal.aborted) return;
    ends.abort();
    held.delete(node);
    onDrop?.(last, lost);
  };
  const own = run => next => {
    if (next.pointerId === pointerId) run(next);
  };
  const on = (target, name, run) => target.addEventListener(name, run, { signal: ends.signal });
  held.add(node);
  node.setPointerCapture(pointerId);
  on(
    node,
    'pointermove',
    own(next => onMove((last = next)))
  );
  on(
    node,
    'pointerup',
    own(next => end(false, (last = next)))
  );
  on(
    node,
    'pointercancel',
    own(() => end(true))
  );
  on(
    node,
    'lostpointercapture',
    own(() => end(true))
  );
  on(window, 'contextmenu', () => end(true));
  on(window, 'blur', () => end(true));
};

const settle = ({ stiffness, damping, mass = 1 }, gap, speed, time) => {
  const pull = stiffness / mass;
  const drag = damping / mass / 2;
  const fade = Math.exp(-drag * time);
  const swing = pull - drag * drag;
  const rate = Math.sqrt(Math.abs(swing));
  const [even, odd] =
    rate < 1e-4
      ? [1, time]
      : swing > 0
        ? [Math.cos(rate * time), Math.sin(rate * time) / rate]
        : [Math.cosh(rate * time), Math.sinh(rate * time) / rate];
  return {
    gap: fade * (gap * even + (speed + drag * gap) * odd),
    speed: fade * (speed * even - (pull * gap + drag * speed) * odd)
  };
};

const createSpring = (start, config) => {
  const value = motionValue(start);
  const speed = motionValue(0);
  const show = value.set.bind(value);
  let goal = start;
  let last = 0;
  const stop = () => {
    cancelFrame(step);
    last = 0;
  };
  const step = ({ timestamp }) => {
    const time = last ? Math.min(1, (timestamp - last) / 1000) : 1 / 60;
    last = timestamp;
    const next = settle(config, value.get() - goal, speed.get(), time);
    const rests = Math.abs(next.gap) < 0.0005 && Math.abs(next.speed) < 0.005;
    show(rests ? goal : goal + next.gap);
    speed.set(rests ? 0 : next.speed);
    if (rests) stop();
  };
  value.set = (next, law) => {
    goal = next;
    if (law) config = law;
    if (!last && next !== value.get()) frame.update(step, true);
  };
  const place = next => {
    stop();
    goal = next;
    speed.set(0);
    show(next);
  };
  return Object.assign(value, { speed, place, halt: stop });
};

export const useSteadySpring = (source, config) => {
  const [spring] = useState(() => createSpring(isMotionValue(source) ? source.get() : source, config));

  useEffect(() => {
    const unfollow = isMotionValue(source) ? source.on('change', next => spring.set(next)) : undefined;
    return () => {
      unfollow?.();
      spring.halt();
    };
  }, [source, spring]);

  return spring;
};

export const speedOf = value => {
  const gap = value.updatedAt - value.prevUpdatedAt;
  return value.getVelocity() * Math.min(1, 30 / Math.max(gap, 1));
};

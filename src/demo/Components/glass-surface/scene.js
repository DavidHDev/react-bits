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
  'followPointer'
];

export const materialOf = glass => Object.fromEntries(MATERIAL.map(name => [name, glass[name]]));

export const photoOf = (name, light) => `/assets/demo/glass/${name}-${light ? 'day' : 'night'}.webp`;

export const loadPhoto = src => {
  const image = new Image();
  image.src = src;
  return image.decode().catch(() => {});
};

export const clamp = value => Math.min(1, Math.max(0, value));

export const holdPointer = (event, onMove, onDrop) => {
  const node = event.currentTarget;
  const drop = last => {
    node.removeEventListener('pointermove', onMove);
    node.removeEventListener('pointerup', drop);
    node.removeEventListener('pointercancel', drop);
    onDrop?.(last);
  };
  node.setPointerCapture(event.pointerId);
  node.addEventListener('pointermove', onMove);
  node.addEventListener('pointerup', drop);
  node.addEventListener('pointercancel', drop);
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
  value.set = next => {
    goal = next;
    if (!last && next !== value.get()) frame.update(step, true);
  };
  return Object.assign(value, { speed, halt: stop });
};

export const useSteadySpring = (source, config) => {
  const [spring] = useState(() => createSpring(isMotionValue(source) ? source.get() : source, config));

  useEffect(() => {
    const unfollow = isMotionValue(source) ? source.on('change', spring.set) : undefined;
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

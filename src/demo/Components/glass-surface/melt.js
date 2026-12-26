import { useRef, useState } from 'react';
import { animate, useMotionValue, useMotionValueEvent, useTransform } from 'motion/react';
import { bounce, clamp, mix, useSteadySpring } from './scene';

const OPEN = [0.35, 0.75];
const SHUT = [0.49, 0.8];
const NARROW = [0.205, 0.96];
const WIDEN = [0.54, 0.74];

export const trackOf = points => {
  const end = points.at(-1)[0];
  return [
    points.map(([, value]) => value),
    { duration: end, times: points.map(([time]) => time / end), ease: 'linear' }
  ];
};

const DIP = trackOf([
  [0, null],
  [0.033, 7.8],
  [0.067, 28.4],
  [0.083, 39.7],
  [0.1, 48.2],
  [0.117, 51.6],
  [0.133, 50.5],
  [0.15, 46],
  [0.183, 32],
  [0.217, 18],
  [0.25, 7.7],
  [0.283, 1.7],
  [0.317, -1.1],
  [0.367, -2],
  [0.433, -1.1],
  [0.533, 0]
]);
const DUCK = trackOf([
  [0, null],
  [0.017, 15.6],
  [0.034, 33.2],
  [0.05, 45.8],
  [0.067, 50.9],
  [0.084, 50.1],
  [0.1, 45.5],
  [0.134, 32],
  [0.167, 19.6],
  [0.2, 10.9],
  [0.25, 4],
  [0.3, 1.4],
  [0.4, 0]
]);
const HOP = trackOf([
  [0, null],
  [0.034, -0.8],
  [0.067, -3.8],
  [0.1, -9.1],
  [0.117, -11.8],
  [0.134, -13.8],
  [0.167, -15.3],
  [0.2, -14.4],
  [0.234, -12],
  [0.267, -9.1],
  [0.3, -6.4],
  [0.35, -3.2],
  [0.4, -1.2],
  [0.45, -0.2],
  [0.55, 0]
]);

const FOG = trackOf([
  [0, null],
  [0.03, 1.05],
  [0.06, 1.8],
  [0.09, 2.8],
  [0.12, 2.9],
  [0.16, 2.1],
  [0.21, 1],
  [0.29, 0.1],
  [0.32, 0]
]);
const HAZE = trackOf([
  [0, null],
  [0.02, 1.05],
  [0.05, 2.4],
  [0.08, 2.6],
  [0.11, 2],
  [0.15, 1.3],
  [0.2, 0.5],
  [0.27, 0]
]);

export const loosen = ([response, ratio], soft) => bounce(response, 1 - (1 - ratio) * soft);
export const swing = ([values, options], soft) => {
  const strength = soft > 1 ? 1 + (soft - 1) * 0.3 : soft;
  return [values.map(value => value && value * strength), options];
};

const mistOf = ([shown, fog, scale]) => {
  const size = Math.hypot((1 - shown) * 4, fog / Math.max(scale, 0.2));
  return size < 0.05 || shown < 0.005 ? 'none' : `blur(${size.toFixed(2)}px)`;
};

export const useMelt = ({ wide, tall, menu, deep, round, soft, merge, swell = 1, duck = 1, pace }) => {
  const [mounted, setMounted] = useState(false);
  const [covered, setCovered] = useState(false);
  const opened = useRef(false);
  const dot = tall / 4;
  const drop = tall / 2 + (deep - tall) / 8;

  const grown = useSteadySpring(0, loosen(OPEN, 1));
  const girth = useSteadySpring(0, loosen(NARROW, 1));
  const dip = useMotionValue(0);
  const hop = useMotionValue(0);
  const fog = useMotionValue(0);
  const radius = useMotionValue(deep / 2);
  const zoom = useMotionValue(1);
  const kept = useMotionValue(1);
  const seeded = (v, size) => Math.max(mix((tall / 2) * clamp(v / 0.15), size, v), 1);

  const buttonWidth = useTransform(wide > tall ? girth : grown, v => Math.max(mix(wide, dot, v), 1));
  const buttonHeight = useTransform(grown, v => Math.max(mix(tall, dot, v), 1));
  const buttonX = useTransform(buttonWidth, w => (menu - w) / 2);
  const buttonY = useTransform([grown, hop], ([v, extra]) => mix(tall / 2, drop, v) + extra - mix(tall, dot, v) / 2);
  const labelShown = useTransform(grown, v => clamp(1 - v));
  const labelScale = useTransform(buttonHeight, h => h / tall);
  const labelMist = useTransform([labelShown, fog, labelScale], mistOf);

  const menuWidth = useTransform(grown, v => seeded(v, menu));
  const menuHeight = useTransform(grown, v => seeded(v, deep));
  const menuX = useTransform(menuWidth, w => (menu - w) / 2);
  const menuY = useTransform([grown, dip], ([v, extra]) => mix(tall / 2, deep / 2, v) + extra - seeded(v, deep) / 2);
  const listShown = useTransform([grown, kept], ([v, share]) => clamp(v) ** 1.6 * share);
  const listScale = useTransform([menuWidth, zoom], ([w, by]) => (w / menu) * by);
  const listX = useTransform([menuWidth, zoom], ([w, by]) => (w * (1 - by)) / 2);
  const listY = useTransform([menuHeight, zoom], ([h, by]) => (h * (1 - by)) / 2);
  const listMist = useTransform([listShown, fog, listScale], mistOf);
  const blend = useTransform(grown, v => merge * clamp(Math.min(v / 0.2, (1 - v) / 0.1)));

  useMotionValueEvent(grown, 'change', v => {
    setCovered(v > 0.9);
    if (v <= 0 && !opened.current) setMounted(false);
  });

  const grow = () => {
    setMounted(true);
    opened.current = true;
    grown.set(1, loosen(OPEN, soft));
    girth.set(1, loosen(NARROW, soft));
    animate(fog, ...(pace?.fog ?? FOG));
    if (pace) {
      animate(zoom, ...pace.zoom);
      animate(kept, 1, { duration: 0.05 });
    }
    hop.stop();
    hop.set(0);
    animate(dip, ...swing(DIP, soft * swell));
    radius.stop();
    if (grown.get() < 0.05) radius.set(deep / 2);
    animate(radius, ...(pace?.corner ?? [round, { delay: 0.17, duration: 0.14, ease: [0.3, 0, 0.4, 1] }]));
  };

  const shrink = () => {
    opened.current = false;
    grown.set(0, loosen(SHUT, soft));
    girth.set(0, loosen(WIDEN, soft));
    animate(fog, ...(pace?.haze ?? HAZE));
    if (pace) {
      animate(zoom, 1, { duration: 0.05 });
      animate(kept, 0, { duration: 0.06, ease: 'easeIn' });
    }
    animate(dip, ...swing(DUCK, Math.min(soft, 1) * duck));
    animate(hop, ...swing(HOP, soft));
    radius.stop();
    animate(radius, pace ? round * 1.35 : deep / 2, { duration: pace ? 0.12 : 0.2, ease: 'linear' });
  };

  return {
    mounted,
    covered,
    blend,
    radius,
    grow,
    shrink,
    button: { x: buttonX, y: buttonY, width: buttonWidth, height: buttonHeight },
    label: { x: '-50%', y: '-50%', scale: labelScale, opacity: labelShown, filter: labelMist },
    menu: { x: menuX, y: menuY, width: menuWidth, height: menuHeight, zIndex: 1 },
    list: { x: listX, y: listY, scale: listScale, opacity: listShown, filter: listMist }
  };
};

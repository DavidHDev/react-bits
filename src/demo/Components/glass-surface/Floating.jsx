import { useEffect, useRef } from 'react';
import { motion, useMotionValue, useTransform } from 'motion/react';
import { holdPointer, useSteadySpring } from './scene';

const LEAN = { x: 24, y: 16 };
const DRIFT = { stiffness: 50, damping: 14 };
const GRAB = { stiffness: 700, damping: 48 };
const MARGIN = 16;

const within = (value, limit) => Math.min(limit, Math.max(-limit, value));

const Floating = ({ stageRef, still, children }) => {
  const ref = useRef(null);
  const leanX = useSteadySpring(0, DRIFT);
  const leanY = useSteadySpring(0, DRIFT);
  const dragX = useSteadySpring(0, GRAB);
  const dragY = useSteadySpring(0, GRAB);
  const limit = useMotionValue({ x: 0, y: 0 });
  const x = useTransform([leanX, dragX, limit], ([lean, drag, edge]) => within(lean + drag, edge.x));
  const y = useTransform([leanY, dragY, limit], ([lean, drag, edge]) => within(lean + drag, edge.y));

  useEffect(() => {
    const stage = stageRef.current;
    const glass = ref.current;
    const aim = event => {
      const box = stage.getBoundingClientRect();
      leanX.set(still ? 0 : (((event.clientX - box.left) / box.width) * 2 - 1) * LEAN.x);
      leanY.set(still ? 0 : (((event.clientY - box.top) / box.height) * 2 - 1) * LEAN.y);
    };
    const leave = () => {
      leanX.set(0);
      leanY.set(0);
    };
    const fit = () =>
      limit.set({
        x: Math.max(0, (stage.clientWidth - glass.offsetWidth) / 2 - MARGIN),
        y: Math.max(0, (stage.clientHeight - glass.offsetHeight) / 2 - MARGIN)
      });
    const sizes = new ResizeObserver(fit);
    sizes.observe(stage);
    sizes.observe(glass);
    stage.addEventListener('pointermove', aim);
    stage.addEventListener('pointerleave', leave);
    return () => {
      sizes.disconnect();
      stage.removeEventListener('pointermove', aim);
      stage.removeEventListener('pointerleave', leave);
    };
  }, [stageRef, still, limit, leanX, leanY]);

  const onPointerDown = event => {
    if (event.button !== 0) return;
    const node = event.currentTarget;
    const from = { x: dragX.get() - event.clientX, y: dragY.get() - event.clientY };
    const edge = limit.get();
    node.style.cursor = 'grabbing';
    holdPointer(
      event,
      next => {
        dragX.set(within(from.x + next.clientX, edge.x));
        dragY.set(within(from.y + next.clientY, edge.y));
      },
      () => {
        node.style.cursor = '';
      }
    );
  };

  return (
    <motion.div ref={ref} className="glass-float" style={{ x, y }} onPointerDown={onPointerDown}>
      {children}
    </motion.div>
  );
};

export default Floating;

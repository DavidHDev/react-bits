import { useEffect, useRef, useState } from 'react';
import { motion, useMotionTemplate, useTransform } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Delete02Icon } from '@hugeicons/core-free-icons';
import GlassSurface from '../../../content/Components/GlassSurface/GlassSurface';
import Backdrop from './Backdrop';
import { usePop } from './pop';
import { clamp, keepsInk, photoOf } from './scene';

const PHOTOS = ['mojave', 'coast', 'catalina', 'lake'];
const GROW = [0.276, 1];
const SHRINK = [0.275, 1];

const Alert = ({ glass: material, width, light, showFps }) => {
  const glass = { ...material, adaptive: !keepsInk(material) };
  const wide = Math.min(320, width - 24);
  const triggerRef = useRef(null);
  const cancelRef = useRef(null);
  const back = useRef(false);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const { shown, mounted } = usePop({ open, grow: GROW, shrink: SHRINK, elasticity: glass.elasticity });
  const dim = useTransform(shown, v => clamp(v) * (light ? 0.2 : 0.48));
  const shade = useMotionTemplate`brightness(${useTransform(dim, v => 1 - v)})`;
  const opacity = useTransform(shown, clamp);
  const scale = useTransform(shown, v => (open ? 1.2 - 0.2 * v : 1));

  useEffect(() => {
    for (const photo of PHOTOS) new Image().src = photoOf(photo, light);
  }, [light]);

  useEffect(() => {
    if (mounted) cancelRef.current?.focus({ preventScroll: true });
  }, [mounted]);

  useEffect(() => {
    if (open || !back.current) return;
    back.current = false;
    triggerRef.current.focus({ preventScroll: true });
  }, [open]);

  const close = deletes => {
    if (deletes) setIndex((index + 1) % PHOTOS.length);
    setOpen(false);
    back.current = true;
  };

  const onKeyDown = event => {
    if (event.key === 'Escape') close();
    if (event.key !== 'Tab') return;
    event.preventDefault();
    const [first, last] = event.currentTarget.querySelectorAll('button');
    (document.activeElement === first ? last : first).focus();
  };

  return (
    <Backdrop photo={PHOTOS[index]} light={light} dim={dim}>
      <div className="glass-kit glass-alert">
        <motion.div style={{ filter: shade }} inert={open || undefined}>
          <GlassSurface {...glass} showFps={showFps} width={50} height={50} borderRadius={25}>
            <button
              ref={triggerRef}
              type="button"
              className="glass-kit__press"
              aria-label="Delete photo"
              aria-haspopup="dialog"
              onClick={() => setOpen(true)}
            >
              <HugeiconsIcon icon={Delete02Icon} size={24} strokeWidth={1.8} aria-hidden="true" />
            </button>
          </GlassSurface>
        </motion.div>
        {mounted && (
          <motion.div
            className="glass-alert__card"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="glass-alert-title"
            aria-describedby="glass-alert-text"
            inert={open ? undefined : true}
            style={{ width: wide, scale, opacity }}
            onKeyDown={onKeyDown}
          >
            <GlassSurface {...glass} intro={false} width={wide} height={172}>
              <div className="glass-alert__body">
                <strong id="glass-alert-title">Delete Photo?</strong>
                <p id="glass-alert-text">This photo will be deleted from iCloud Photos on all your devices.</p>
                <div className="glass-alert__actions">
                  <button ref={cancelRef} type="button" className="glass-kit__fill" onClick={() => close()}>
                    Cancel
                  </button>
                  <button type="button" className="glass-kit__fill" data-red="" onClick={() => close(true)}>
                    Delete
                  </button>
                </div>
              </div>
            </GlassSurface>
          </motion.div>
        )}
      </div>
    </Backdrop>
  );
};

export default Alert;

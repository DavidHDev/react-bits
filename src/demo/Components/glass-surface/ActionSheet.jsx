import { useEffect, useRef, useState } from 'react';
import { motion, useTransform } from 'motion/react';
import GlassSurface, { GlassGroup } from '../../../content/Components/GlassSurface/GlassSurface';
import Backdrop from './Backdrop';
import { useDismiss, usePop } from './pop';
import { clamp, keepsInk, materialOf } from './scene';

const GROW = [0.35, 0.8];
const SHRINK = [0.373, 0.85];
const CARD = { width: 240, height: 202 };

const ActionSheet = ({ glass: material, light, showFps }) => {
  const glass = { ...material, adaptive: !keepsInk(material) };
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const cardRef = useRef(null);
  const [open, setOpen] = useState(false);
  const { shown, mounted } = usePop({ open, grow: GROW, shrink: SHRINK, elasticity: glass.elasticity });
  const scale = useTransform(shown, v => Math.max(v, 0.01));
  const opacity = useTransform(shown, clamp);

  const close = keyed => {
    setOpen(false);
    if (keyed) triggerRef.current.focus({ preventScroll: true });
  };

  useDismiss(rootRef, open, close);

  useEffect(() => {
    if (mounted) cardRef.current?.focus({ preventScroll: true });
  }, [mounted]);

  return (
    <Backdrop photo="lake" light={light}>
      <div ref={rootRef} className="glass-kit glass-sheet">
        <GlassSurface {...glass} showFps={showFps} width={150} height={50} borderRadius={25}>
          <button
            ref={triggerRef}
            type="button"
            className="glass-kit__press"
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            <span>Close Draft</span>
          </button>
        </GlassSurface>
        {mounted && (
          <motion.div
            ref={cardRef}
            className="glass-sheet__card"
            role="dialog"
            aria-label="Unsaved changes"
            tabIndex={-1}
            inert={open ? undefined : true}
            style={{ ...CARD, scale, opacity }}
          >
            <GlassGroup {...materialOf(glass)} merge={3} style={CARD}>
              <div className="glass-sheet__arrow">
                <GlassSurface
                  {...glass}
                  intro={false}
                  interactive={false}
                  width={18}
                  height={18}
                  borderRadius={3}
                  aria-hidden="true"
                />
              </div>
              <GlassSurface {...glass} intro={false} {...CARD}>
                <div className="glass-sheet__body">
                  <p>Your changes will be lost.</p>
                  <button type="button" className="glass-kit__fill" data-red="" onClick={() => close(true)}>
                    Discard Changes
                  </button>
                  <button type="button" className="glass-kit__fill" onClick={() => close(true)}>
                    Save Draft
                  </button>
                </div>
              </GlassSurface>
            </GlassGroup>
          </motion.div>
        )}
      </div>
    </Backdrop>
  );
};

export default ActionSheet;

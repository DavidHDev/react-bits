import { useEffect, useState } from 'react';
import { animate, motion, useMotionValue } from 'motion/react';
import Crossfade from './Crossfade';
import { loadPhoto, photoOf } from './scene';

const Backdrop = ({ photo, light, dim, night, warm, veiled, children }) => {
  const [shown, setShown] = useState(false);
  const opacity = useMotionValue(0);
  const day = photoOf(photo, light || Boolean(night));
  const dark = photoOf(photo, false);
  const [first] = useState(night ? [day, dark] : [day]);

  useEffect(() => {
    let fade;
    let gone = false;
    Promise.all(first.map(loadPhoto)).then(() => {
      if (!gone)
        fade = animate(opacity, 1, { duration: 0.35, ease: [0.4, 0, 0.2, 1], onComplete: () => setShown(true) });
    });
    return () => {
      gone = true;
      fade?.stop();
    };
  }, [first, opacity]);

  return (
    <>
      <motion.div className="glass-backdrop" aria-hidden="true" style={{ opacity }}>
        <div className="glass-backdrop__photo" data-veiled={veiled}>
          <Crossfade src={day} />
          {night && <motion.img src={dark} alt="" draggable={false} style={{ opacity: night }} />}
        </div>
        {warm !== undefined && <div className="glass-backdrop__warm" style={{ opacity: warm ? 1 : 0 }} />}
        {dim && <motion.div className="glass-backdrop__dim" style={{ opacity: dim }} />}
        {veiled && <div className="glass-backdrop__veil" />}
      </motion.div>
      {shown && children}
    </>
  );
};

export default Backdrop;

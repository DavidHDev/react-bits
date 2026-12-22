import { useEffect, useState } from 'react';
import { animate, motion, useMotionValue } from 'motion/react';
import Crossfade from './Crossfade';
import { loadPhoto, photoOf } from './scene';

const Backdrop = ({ photo, light, dim, night, children }) => {
  const [shown, setShown] = useState(false);
  const opacity = useMotionValue(0);
  const day = photoOf(photo, light || Boolean(night));
  const dark = photoOf(photo, false);

  useEffect(() => {
    let fade;
    let gone = false;
    Promise.all((night ? [day, dark] : [day]).map(loadPhoto)).then(() => {
      if (!gone)
        fade = animate(opacity, 1, { duration: 0.35, ease: [0.4, 0, 0.2, 1], onComplete: () => setShown(true) });
    });
    return () => {
      gone = true;
      fade?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <motion.div className="glass-backdrop" aria-hidden="true" style={{ opacity }}>
        <Crossfade src={day} />
        {night && <motion.img src={dark} alt="" draggable={false} style={{ opacity: night }} />}
        {dim && <motion.div style={{ opacity: dim }} />}
      </motion.div>
      {shown && children}
    </>
  );
};

export default Backdrop;

import { useEffect, useState } from 'react';
import GlassSurface from '../../../content/Components/GlassSurface/GlassSurface';
import Backdrop from './Backdrop';
import Floating from './Floating';

const FACE = { width: 1240, height: 480 };
const FONT = "500 440px 'Geist', system-ui, sans-serif";

const timeNow = () => {
  const now = new Date();
  return `${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, '0')}`;
};

const drawTime = async time => {
  await document.fonts.load(FONT, time);
  const canvas = Object.assign(document.createElement('canvas'), FACE);
  const ctx = canvas.getContext('2d');
  ctx.font = FONT;
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 34;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '10px';
  const { actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } = ctx.measureText(time);
  const y = (FACE.height + up - down) / 2;
  ctx.fillText(time, FACE.width / 2, y);
  ctx.strokeText(time, FACE.width / 2, y);
  return canvas.toDataURL();
};

const Clock = ({ glass, width, light, stageRef, still, showFps, photo = 'tahoe' }) => {
  const [time, setTime] = useState(timeNow);
  const [shape, setShape] = useState(null);
  const face = Math.min(620, width - 32);

  useEffect(() => {
    const beat = setInterval(() => setTime(timeNow()), 1000);
    return () => clearInterval(beat);
  }, []);

  useEffect(() => {
    let late = false;
    drawTime(time).then(next => !late && setShape(next));
    return () => {
      late = true;
    };
  }, [time]);

  return (
    <Backdrop photo={photo} light={light}>
      <Floating stageRef={stageRef} still={still}>
        {shape && (
          <GlassSurface
            {...glass}
            showFps={showFps}
            shape={shape}
            width={face}
            height={(face * FACE.height) / FACE.width}
            role="img"
            aria-label={time}
          />
        )}
      </Floating>
    </Backdrop>
  );
};

export default Clock;

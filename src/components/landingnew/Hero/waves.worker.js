import GradientWaves from '../../../tailwind/Backgrounds/GradientWaves/GradientWaves';

const settings = { current: null };
let renderer;

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);

self.onmessage = ({ data }) => {
  if (data.canvas) {
    const { canvas } = data;
    if (typeof self.requestAnimationFrame === 'function') {
      renderer = GradientWaves.createRenderer(canvas, settings, () => false);
    }
    if (!renderer) self.postMessage('unsupported');
    else canvas.addEventListener('webglcontextlost', () => self.postMessage('lost'));
    return;
  }
  if (!renderer) return;
  if (data.values) {
    const { values, dpr, quality } = data;
    settings.current = {
      ...values,
      horizon: rgb(values.horizonColor),
      wave: rgb(values.waveColor),
      crest: rgb(values.crestColor),
      tilt: (values.tilt * Math.PI) / 180,
      lightAngle: (values.lightAngle * Math.PI) / 180,
      steps: quality === 'low' ? 56 : 84,
      intro: true,
      mouseInteraction: true,
      parallaxStrength: 0.5,
      mouseStrength: 0.6,
      swellOnClick: true,
      dpr
    };
    renderer.wake();
  } else if (data.size) renderer.resize(...data.size);
  else if ('visible' in data) renderer.setVisible(data.visible);
  else if (data.ripple) renderer.ripple(data.ripple);
  else renderer.move(data.point);
};

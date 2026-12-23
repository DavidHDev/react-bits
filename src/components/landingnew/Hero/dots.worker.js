import { createDots } from './hero-dots';

let update;
self.onmessage = ({ data }) => {
  if (data.canvas) {
    if (typeof self.requestAnimationFrame === 'function') update = createDots(data.canvas, data.hover);
    if (!update) self.postMessage('unsupported');
  } else update?.(data);
};

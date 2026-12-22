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

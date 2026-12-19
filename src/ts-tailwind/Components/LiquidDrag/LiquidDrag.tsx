'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';

export type LiquidDragItem = {
  title: string;
  image: string;
  background?: string;
  color?: string;
  imageScale?: number;
  alt?: string;
};

export type LiquidDragProps = {
  items?: LiquidDragItem[];
  initialIndex?: number;
  draggable?: boolean;
  rotateImages?: boolean;
  keyboard?: boolean;
  showArrows?: boolean;
  loop?: boolean;
  duration?: number;
  dragSensitivity?: number;
  distortion?: number;
  dispersion?: number;
  shine?: number;
  titleSize?: number;
  imageSize?: number;
  fontFamily?: string;
  fontWeight?: number;
  maxDpr?: number;
  onIndexChange?: (index: number) => void;
  className?: string;
  style?: CSSProperties;
  ariaLabel?: string;
};

const DEFAULT_ITEMS = [
  {
    title: 'iMac G3™',
    image: 'https://reactbits.dev/assets/demo/liquid-drag/imac-g3.webp',
    background: '#b7dfe7',
    color: '#0d2630',
    imageScale: 1.22
  },
  {
    title: 'iBook G3™',
    image: 'https://reactbits.dev/assets/demo/liquid-drag/ibook.webp',
    background: '#f4d0b1',
    color: '#301c15',
    imageScale: 1.16
  },
  {
    title: 'iPod™',
    image: 'https://reactbits.dev/assets/demo/liquid-drag/ipod.webp',
    background: '#c7cfee',
    color: '#171a2a',
    imageScale: 1.16
  },
  {
    title: 'Macintosh™',
    image: 'https://reactbits.dev/assets/demo/liquid-drag/macintosh.webp',
    background: '#e8decc',
    color: '#2a231c',
    imageScale: 1.2
  }
];

const vertex = `#version 300 es
out vec2 uv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv = vec2(p.x, 1.0 - p.y);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const fragment = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 fragColor;
uniform sampler2D titleA, titleB, imageA, imageB;
uniform vec3 bgA, bgB;
uniform vec2 sizes;
uniform bool rotateImages;
uniform vec3 layoutA, layoutB;
uniform vec3 effects;
uniform float aspect, progress, velocity, pointerY;

float bell(float x) { return exp(-x * x); }

vec3 layer(sampler2D tex, vec2 p, float split, vec3 base) {
  vec2 dx = dFdx(p), dy = dFdy(p);
  vec4 c = textureGrad(tex, p, dx, dy);
  if (split < 0.00005) return c.rgb + base * (1.0 - c.a);
  vec4 r = textureGrad(tex, p - vec2(split, 0.0), dx, dy);
  vec4 b = textureGrad(tex, p + vec2(split, 0.0), dx, dy);
  return vec3(r.r, c.g, b.b) + base * (1.0 - vec3(r.a, c.a, b.a));
}

vec3 slide(vec2 p, float offset, vec3 bg, sampler2D title, sampler2D product, vec3 metrics, float split) {
  float scale = min(1.0, aspect / 1.9);
  float unit = min(1.0, aspect * 0.8);
  vec2 light = (p - vec2(0.5 - offset * 0.2, 0.30)) * vec2(aspect, 1.0);
  vec3 color = bg + 0.094 * exp(-2.55 * dot(light, light));

  vec2 t = (p - vec2(0.5 - offset * 0.2422, 0.205 + 0.05 * (1.0 - scale) + 0.084 * abs(offset))) * vec2(aspect, 1.0);
  t.y += 0.07 * offset * t.x;
  float textWidth = min(0.26 * scale * metrics.x, 0.82 * aspect) * sizes.x;
  vec2 q = t / max(0.001, textWidth) * vec2(1.0, metrics.y) + 0.5;
  color = layer(title, q, split / max(0.001, textWidth), color);

  vec2 i = (p - vec2(0.5 - offset * 0.26, 0.59 + 0.02 * (1.0 - scale))) * vec2(aspect, 1.0);
  if (rotateImages) {
    float a = offset * 0.52;
    i = mat2(cos(a), -0.74 * sin(a), 1.35 * sin(a), cos(a)) * i;
  }
  float side = max(0.001, 1.094 * unit * sizes.y * metrics.z);
  return layer(product, i / side + 0.5, split / side, color);
}

void main() {
  float amount = smoothstep(0.0, 0.18, min(progress, 1.0 - progress));
  float speed = clamp(velocity, -3.0, 3.0);
  float y = uv.y - pointerY;
  float bow = bell(y * 3.45);
  float curl = cos(uv.y * 6.28 - 0.45) * 0.017;
  float edge = 1.125 - 1.25 * progress + amount * (curl + 0.035 * speed - 0.185 * tanh(speed * 0.62) * bow);
  float d = uv.x - edge;
  float w = 1.0 + 0.08 * sin(uv.y * 5.4 - progress * 4.0) - 0.16 * bow;
  float x = d / w;
  float lens = bell(x * (14.0 + 2.0 * bow));
  float band = bell(x * 6.2);
  vec2 p = uv;
  p.x += (x * 1.22 * lens - 0.004 * sin(x * 48.0) * band + 0.012 * speed * band) * amount * effects.x;
  p.y += (y * 0.023 * lens + 0.013 * sin(uv.y * 7.5 + x * 21.0) * band) * amount * effects.x;
  float split = (0.006 * lens + 0.0018 * band) * effects.y * amount;
  float mixEdge = smoothstep(-0.014, 0.014, d);
  vec3 color;
  if (mixEdge < 1.0) color = slide(p, progress, bgA, titleA, imageA, layoutA, split);
  if (mixEdge > 0.0) {
    vec3 other = slide(p, progress - 1.0, bgB, titleB, imageB, layoutB, split);
    color = mixEdge == 1.0 ? other : mix(color, other, mixEdge);
  }
  float ridge = x + 0.023 * cos(uv.y * 6.28) + 0.008 + 0.008 * sin(uv.y * 14.0);
  float glint = smoothstep(-1.25, 1.25, speed);
  float gleam = 0.19 * bell(ridge * 63.0) + 0.095 * bell(ridge * 34.0);
  gleam += mix(0.23, 0.035, glint) * bell((ridge + 0.083) * 90.0);
  gleam += mix(0.052, 0.223, glint) * bell((ridge - 0.134) * 92.0);
  gleam += 0.075 * bell((ridge - 0.207) * 52.0) + 0.061 * bell((ridge + 0.174) * 44.0);
  color += amount * effects.z * (gleam * (1.0 - color * 0.62) + 0.13 * band * (0.53 - color));
  fragColor = vec4(color, 1.0);
}`;

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

function makeProgram(gl: WebGL2RenderingContext) {
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment]
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  return program;
}

type Settings = Required<
  Pick<
    LiquidDragProps,
    | 'fontFamily'
    | 'fontWeight'
    | 'titleSize'
    | 'imageSize'
    | 'rotateImages'
    | 'distortion'
    | 'dispersion'
    | 'shine'
    | 'maxDpr'
  >
>;
type Slide = {
  title: WebGLTexture;
  product: WebGLTexture;
  image: HTMLImageElement;
  bg: number[];
  metrics: number[];
  ready: boolean;
};

function createRenderer(canvas: HTMLCanvasElement, items: LiquidDragItem[], refresh: () => void) {
  const context = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false });
  if (!context) return null;
  const gl = context;
  const program = makeProgram(gl);
  if (!program) return null;
  const uniforms: Record<string, WebGLUniformLocation | null> = {};
  for (const key of [
    'aspect',
    'progress',
    'velocity',
    'pointerY',
    'bgA',
    'bgB',
    'layoutA',
    'layoutB',
    'sizes',
    'rotateImages',
    'effects'
  ]) {
    uniforms[key] = gl.getUniformLocation(program, key);
  }
  ['titleA', 'imageA', 'titleB', 'imageB'].forEach((name, i) => gl.uniform1i(gl.getUniformLocation(program, name), i));
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  const buffer = document.createElement('canvas');
  const ctx = buffer.getContext('2d')!;
  const swatch = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  swatch.canvas.width = swatch.canvas.height = 1;
  const cache = new Map<number, Slide>();
  let lastFont = '';

  function upload(texture: WebGLTexture) {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, buffer);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  function paintTitle(index: number, entry: Slide) {
    const { title, color, background } = items[index];
    const mark = title.endsWith('™');
    const text = mark ? title.slice(0, -1) : title;
    buffer.width = Math.round(clamp(canvas.width * 1.5, 960, 1536));
    buffer.height = Math.round(buffer.width / 3);
    swatch.fillStyle = background || '#d4d7e5';
    swatch.fillRect(0, 0, 1, 1);
    entry.bg = Array.from(swatch.getImageData(0, 0, 1, 1).data.slice(0, 3), v => v / 255);
    ctx.font = lastFont;
    ctx.letterSpacing = '-8px';
    const width = ctx.measureText(text).width;
    const fullWidth = Math.max(730, width + (mark ? 132 : 48));
    const h = ctx.measureText('H').actualBoundingBoxAscent;
    const scale = buffer.width / fullWidth;
    ctx.translate(buffer.width / 2, buffer.height / 2);
    ctx.scale(scale, scale);
    ctx.fillStyle = color || '#171923';
    ctx.fillText(text, -(width + 8) / 2, h / 2);
    if (mark) {
      ctx.font = 'bold 46px Arial, sans-serif';
      ctx.letterSpacing = '0px';
      ctx.fillText('™', width / 2 + 4, -h / 2 + 32);
    }
    entry.metrics = [fullWidth / 200, buffer.width / buffer.height, items[index].imageScale ?? 1];
    upload(entry.title);
  }

  function load(index: number) {
    const cached = cache.get(index);
    if (cached) return cached;
    const image = new Image();
    const entry: Slide = {
      title: gl.createTexture()!,
      product: gl.createTexture()!,
      image,
      bg: [],
      metrics: [],
      ready: false
    };
    cache.set(index, entry);
    paintTitle(index, entry);
    image.crossOrigin = 'anonymous';
    image.decoding = 'async';
    image.onload = () => {
      const side = Math.round(clamp(canvas.width * 1.25, 768, 1280));
      buffer.width = buffer.height = side;
      const scale = (0.8 * side) / Math.max(image.naturalWidth, image.naturalHeight * 1.5);
      const w = image.naturalWidth * scale,
        h = image.naturalHeight * scale;
      ctx.shadowColor = 'rgba(0,0,0,0.28)';
      ctx.shadowBlur = side * 0.045;
      ctx.shadowOffsetY = side * 0.024;
      ctx.drawImage(image, (side - w) / 2, (side - h) / 2, w, h);
      ctx.shadowBlur = side * 0.012;
      ctx.shadowOffsetY = side * 0.013;
      ctx.shadowColor = 'rgba(0,0,0,0.18)';
      ctx.drawImage(image, (side - w) / 2, (side - h) / 2, w, h);
      upload(entry.product);
      entry.ready = true;
      refresh();
    };
    image.src = items[index].image;
    return entry;
  }

  function remove(entry: Slide, index: number) {
    entry.image.onload = null;
    gl.deleteTexture(entry.title);
    gl.deleteTexture(entry.product);
    cache.delete(index);
  }

  function bind(entry: Slide, start: number) {
    gl.activeTexture(gl.TEXTURE0 + start);
    gl.bindTexture(gl.TEXTURE_2D, entry.title);
    gl.activeTexture(gl.TEXTURE0 + start + 1);
    gl.bindTexture(gl.TEXTURE_2D, entry.product);
  }

  return {
    resetFont() {
      lastFont = '';
    },
    draw(position: number, speed: number, y: number, options: Settings, at: (n: number) => number) {
      const { distortion, dispersion, shine, titleSize, imageSize, fontFamily, fontWeight } = options;
      const font = `${fontWeight} 200px ${fontFamily}`;
      if (lastFont !== font) {
        lastFont = font;
        cache.forEach((entry, index) => paintTitle(index, entry));
      }
      const base = Math.floor(position);
      const progress = position - base;
      const current = at(base),
        next = at(base + 1),
        prev = at(base - 1);
      const a = load(current);
      const b = progress ? load(next) : a;
      if (!progress) {
        if (a.ready) {
          load(next);
          load(prev);
        }
        cache.forEach((entry, index) => {
          if (index !== current && index !== next && index !== prev) remove(entry, index);
        });
      }
      if (!a.ready || !b.ready) return false;

      bind(a, 0);
      bind(b, 2);
      gl.uniform3fv(uniforms.bgA, a.bg);
      gl.uniform3fv(uniforms.bgB, b.bg);
      gl.uniform3fv(uniforms.layoutA, a.metrics);
      gl.uniform3fv(uniforms.layoutB, b.metrics);
      gl.uniform2f(uniforms.sizes, titleSize, imageSize);
      gl.uniform1i(uniforms.rotateImages, options.rotateImages ? 1 : 0);
      gl.uniform3f(uniforms.effects, distortion, dispersion, shine);
      gl.uniform1f(uniforms.aspect, canvas.width / canvas.height);
      gl.uniform1f(uniforms.progress, progress);
      gl.uniform1f(uniforms.velocity, speed);
      gl.uniform1f(uniforms.pointerY, y);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return true;
    },
    dispose() {
      cache.forEach(remove);
      gl.deleteProgram(program);
    }
  };
}

export default function LiquidDrag({
  items = DEFAULT_ITEMS,
  initialIndex = 0,
  draggable = true,
  rotateImages = false,
  keyboard = true,
  showArrows = true,
  loop = true,
  duration = 0.85,
  dragSensitivity = 1,
  distortion = 1,
  dispersion = 1,
  shine = 1,
  titleSize = 1,
  imageSize = 1,
  fontFamily = 'Helvetica Neue, Arial, sans-serif',
  fontWeight = 500,
  maxDpr = 2,
  onIndexChange,
  className = '',
  style,
  ariaLabel = 'Product carousel'
}: LiquidDragProps) {
  const root = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLCanvasElement>(null);
  const controls = useRef<{ go: (step: number) => void; refresh: () => void } | null>(null);
  const options = {
    draggable,
    rotateImages,
    loop,
    duration,
    dragSensitivity,
    distortion,
    dispersion,
    shine,
    titleSize,
    imageSize,
    fontFamily,
    fontWeight,
    maxDpr,
    onIndexChange
  };
  const latest = useRef(options);
  const count = items.length;
  const start = clamp(Math.round(initialIndex), 0, Math.max(0, count - 1));
  const [index, setIndex] = useState(start);
  const [fallback, setFallback] = useState(true);
  const playlist = JSON.stringify(items);

  useEffect(() => {
    latest.current = options;
  });

  useEffect(() => {
    controls.current?.refresh();
  }, [loop, titleSize, imageSize, rotateImages, distortion, dispersion, shine, fontFamily, fontWeight, maxDpr]);

  useEffect(() => {
    if (!count) return;
    const host = root.current!;
    const canvas = surface.current!;
    const slides: LiquidDragItem[] = JSON.parse(playlist);
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const at = (n: number) => (latest.current.loop ? ((n % count) + count) % count : clamp(n, 0, count - 1));
    let frame = 0;
    let last = 0;
    let selected = start;
    let position = start;
    let target = start;
    let velocity = 0;
    let pointerY = 0.5;
    let drag: { id: number; x: number; origin: number; bounds: DOMRect; time: number; speed: number } | null = null;
    let tween: { from: number; to: number; start: number; length: number; momentum: number | null } | null = null;

    function refresh() {
      if (!frame) frame = requestAnimationFrame(tick);
    }

    let renderer = createRenderer(canvas, slides, refresh);
    setIndex(start);

    function tick(now: number) {
      frame = 0;
      const dt = clamp((now - last) / 1000, 0.001, 0.05);
      last = now;
      const opts = latest.current;
      const before = position;
      if (drag && renderer && !motion.matches) {
        const offset = position - target;
        const decay = Math.exp(-20 * dt);
        const travel = (velocity + 20 * offset) * dt;
        position = target + (offset + travel) * decay;
        velocity = (velocity - 20 * travel) * decay;
        if (Math.abs(target - position) < 0.0001 && Math.abs(velocity) < 0.001) {
          position = target;
          velocity = 0;
        }
      } else if (tween) {
        const t =
          !renderer || motion.matches || tween.length <= 0 ? 1 : clamp((now - tween.start) / tween.length, 0, 1);
        let ease = t * t * (3 - 2 * t);
        if (tween.momentum !== null) {
          const slope = 1 - tween.momentum;
          ease = (1 - (1 + 7 * t * slope) * Math.exp(-7 * t)) / (1 - (1 + 7 * slope) * Math.exp(-7));
        }
        position = tween.from + (tween.to - tween.from) * ease;
        velocity += ((position - before) / dt - velocity) * (1 - Math.exp(-dt / 0.035));
        if (t === 1) {
          selected = position = target = at(tween.to);
          tween = null;
          velocity = 0;
        }
      }

      const width = host.clientWidth,
        height = host.clientHeight;
      if (width && height && renderer) {
        const dpr = Math.min(
          window.devicePixelRatio || 1,
          Math.max(0.5, opts.maxDpr),
          Math.sqrt(2400000 / (width * height))
        );
        const w = Math.round(width * dpr),
          h = Math.round(height * dpr);
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        const ready = renderer.draw(position, velocity, pointerY, opts, at);
        if (!tween && !drag) setFallback(!ready);
      } else if (!renderer) setFallback(true);

      if (tween || (drag && renderer && !motion.matches && (position !== target || Math.abs(velocity) > 0.001)))
        refresh();
    }

    function animate(to: number, release: boolean) {
      const opts = latest.current;
      const lead = target - position;
      target = opts.loop ? to : at(to);
      const next = at(target);
      const distance = Math.min(1, Math.abs(target - position));
      const length = Math.max(0, opts.duration) * (release ? 800 : 1000 * Math.sqrt(distance));
      tween = {
        from: position,
        to: target,
        start: performance.now(),
        length: position === target ? 0 : length,
        momentum: release && distance > 0 ? clamp((1.38 * lead) / (target - position), 0, 1) : null
      };
      if (next !== selected) {
        selected = next;
        setIndex(next);
        opts.onIndexChange?.(next);
      }
      refresh();
    }

    function go(step: number) {
      if (count < 2 || drag) return;
      pointerY = 0.5;
      const next = (tween?.to ?? selected) + step;
      if (Math.abs(next - position) > 2 || (!latest.current.loop && at(next) !== next)) return;
      animate(next, false);
    }

    function down(e: PointerEvent) {
      if (
        !e.isPrimary ||
        e.button !== 0 ||
        !latest.current.draggable ||
        count < 2 ||
        (e.target as Element).closest('button')
      )
        return;
      const bounds = host.getBoundingClientRect();
      host.setPointerCapture(e.pointerId);
      host.style.cursor = 'grabbing';
      host.focus({ preventScroll: true });
      drag = { id: e.pointerId, x: e.clientX, origin: position, time: e.timeStamp, speed: 0, bounds };
      tween = null;
      velocity = 0;
      target = position;
      pointerY = clamp((e.clientY - bounds.top) / bounds.height, 0, 1);
    }

    function move(e: PointerEvent) {
      if (!drag || drag.id !== e.pointerId) return;
      const { bounds, origin, x } = drag;
      const delta = ((x - e.clientX) * latest.current.dragSensitivity) / bounds.width;
      const value = clamp(origin + delta, Math.ceil(origin) - 1, Math.floor(origin) + 1);
      const next = latest.current.loop ? value : at(value);
      const speed = ((next - target) * 1000) / Math.max(8, e.timeStamp - drag.time);
      drag.speed = 0.4 * drag.speed + 0.6 * speed;
      drag.time = e.timeStamp;
      pointerY = clamp((e.clientY - bounds.top) / bounds.height, 0, 1);
      target = next;
      refresh();
    }

    function up(e: PointerEvent) {
      if (!drag || drag.id !== e.pointerId) return;
      const { origin, speed, time } = drag;
      const delta = target - origin;
      const flick = e.timeStamp - time < 100 && Math.abs(speed) > 0.55 && Math.abs(delta) > 0.025;
      const advance = e.type === 'pointerup' && (Math.abs(delta) > 0.15 || flick);
      const to = advance ? (delta > 0 ? Math.floor(origin) + 1 : Math.ceil(origin) - 1) : Math.round(origin);
      drag = null;
      host.style.cursor = latest.current.draggable ? 'grab' : '';
      animate(to, true);
    }

    function lost(event: Event) {
      event.preventDefault();
      renderer?.dispose();
      renderer = null;
      setFallback(true);
    }

    function restored() {
      renderer = createRenderer(canvas, slides, refresh);
      refresh();
    }

    function fontsReady() {
      renderer?.resetFont();
      refresh();
    }

    controls.current = { go, refresh };
    const observer = new ResizeObserver(refresh);
    observer.observe(host);
    document.fonts?.addEventListener('loadingdone', fontsReady);
    host.addEventListener('pointerdown', down);
    host.addEventListener('pointermove', move);
    host.addEventListener('pointerup', up);
    host.addEventListener('pointercancel', up);
    host.addEventListener('lostpointercapture', up);
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', restored);
    refresh();
    return () => {
      controls.current = null;
      if (drag) host.style.cursor = latest.current.draggable ? 'grab' : '';
      observer.disconnect();
      document.fonts?.removeEventListener('loadingdone', fontsReady);
      host.removeEventListener('pointerdown', down);
      host.removeEventListener('pointermove', move);
      host.removeEventListener('pointerup', up);
      host.removeEventListener('pointercancel', up);
      host.removeEventListener('lostpointercapture', up);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
      cancelAnimationFrame(frame);
      renderer?.dispose();
    };
  }, [playlist, count, start]);

  if (!count) return null;
  const item = items[index] ?? items[start];
  const canDrag = draggable && count > 1;

  return (
    <div
      ref={root}
      className={`liquid-drag relative aspect-[1.9] h-full w-full select-none overflow-hidden [container-type:size] focus-visible:outline-2 focus-visible:outline-[#3478ed] focus-visible:-outline-offset-3 ${className}`}
      role="region"
      aria-label={ariaLabel}
      aria-roledescription="carousel"
      tabIndex={keyboard && count > 1 ? 0 : undefined}
      onKeyDown={e => {
        if (!keyboard || count < 2 || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          controls.current?.go(e.key === 'ArrowRight' ? 1 : -1);
        }
      }}
      style={{
        touchAction: canDrag ? 'pan-y pinch-zoom' : 'auto',
        cursor: canDrag ? 'grab' : undefined,
        background: item.background || '#d4d7e5',
        ...style
      }}
    >
      <canvas
        ref={surface}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
        style={{ visibility: fallback ? 'hidden' : 'visible' }}
      />
      {fallback && (
        <div
          className="pointer-events-none absolute inset-0 h-full w-full bg-[radial-gradient(circle_at_50%_30%,#ffffff99,transparent_75%)]"
          aria-hidden="true"
        >
          <span
            className="absolute left-1/2 top-[20.5%] -translate-x-1/2 -translate-y-1/2 whitespace-nowrap leading-none tracking-[-0.04em]"
            style={{
              fontFamily,
              fontWeight,
              color: item.color || '#171923',
              fontSize: `min(${titleSize * 13.6}cqw, ${titleSize * 26}cqh)`
            }}
          >
            {item.title}
          </span>
          <img
            className="absolute left-1/2 top-[59%] h-[59%] w-[min(71cqw,88cqh)] object-contain drop-shadow-[0_3cqh_2.5cqh_#0004]"
            alt=""
            src={item.image}
            draggable={false}
            style={{ transform: `translate(-50%, -50%) scale(${imageSize * (item.imageScale ?? 1)})` }}
          />
        </div>
      )}
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {index + 1} of {count}. {item.title} {item.alt}
      </span>
      {showArrows &&
        count > 1 &&
        ([-1, 1] as const).map(step => (
          <button
            key={step}
            type="button"
            className={`absolute top-[51%] grid aspect-square w-[clamp(30px,7.5cqh,48px)] -translate-y-1/2 cursor-pointer place-items-center rounded-full border-0 bg-[linear-gradient(white,#eee)] p-0 text-[#333] shadow-[0_2px_4px_#0002,0_1px_1px_#0001] transition-transform before:absolute before:size-[max(44px,100%)] enabled:hover:scale-105 enabled:active:scale-[0.96] disabled:cursor-default disabled:opacity-40 ${step < 0 ? 'liquid-drag__prev left-[2.4%]' : 'liquid-drag__next right-[2.4%]'}`}
            aria-label={step < 0 ? 'Previous slide' : 'Next slide'}
            disabled={!loop && (index + step < 0 || index + step >= count)}
            onClick={() => controls.current?.go(step)}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              style={{ transform: step < 0 ? 'rotate(180deg)' : undefined }}
            >
              <path d="M5 12h14m-6-6 6 6-6 6" />
            </svg>
          </button>
        ))}
    </div>
  );
}

'use client';

/* eslint-disable react-hooks/exhaustive-deps */
import { useEffect, useState, useRef, useId, type CSSProperties, type ReactNode, type RefObject } from 'react';

export type GlassSurfaceChannel = 'R' | 'G' | 'B';

export type GlassSurfaceRenderer = 'auto' | 'svg' | 'webgl' | 'mirror';

export type GlassSurfaceBackdrop = HTMLImageElement | HTMLVideoElement | HTMLCanvasElement;

interface GlassSettings {
  backdrop?: RefObject<Element | null> | Element | null;
  displace: number;
  saturation: number;
  distortionScale: number;
  redOffset: number;
  greenOffset: number;
  blueOffset: number;
}

interface GlassEngine {
  webkit: boolean;
  backdrop: boolean;
  mirror: boolean;
}

interface CalmCore {
  inset: number;
  radius: number;
  blur: number;
  level: number;
  strength: number;
}

interface MediaTwin {
  from: HTMLVideoElement | HTMLCanvasElement;
  to: HTMLCanvasElement;
  stamp: number;
}

interface PageStyles {
  sheet: CSSStyleSheet | null;
  base: CSSStyleSheet | null;
  links: string[];
  signature: string;
  checked: number;
  watcher: MutationObserver | null;
  users: number;
  nodes: number;
}

interface ShapeBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface ShapeTrace {
  box: ShapeBox;
  depth: Float32Array;
  w: number;
  h: number;
  ratio: number;
  line: string;
  glow: string;
}

interface CachedTrace extends ShapeTrace {
  image: HTMLImageElement;
  width: number;
  height: number;
}

type ShapeArt =
  | { src: string; box: ShapeBox; line: string; glow: string; failed?: false }
  | { src: string; failed: true };

export interface GlassSurfaceProps {
  children?: ReactNode;
  width?: number | string;
  height?: number | string;
  borderRadius?: number;
  borderWidth?: number;
  brightness?: number;
  opacity?: number;
  blur?: number;
  displace?: number;
  backgroundOpacity?: number;
  saturation?: number;
  distortionScale?: number;
  redOffset?: number;
  greenOffset?: number;
  blueOffset?: number;
  xChannel?: GlassSurfaceChannel;
  yChannel?: GlassSurfaceChannel;
  mixBlendMode?: CSSProperties['mixBlendMode'];
  refraction?: boolean;
  renderer?: GlassSurfaceRenderer;
  backdrop?: RefObject<Element | null> | Element | null;
  shape?: string;
  className?: string;
  style?: CSSProperties;
}

const FAR = 1e20;

const GLASS_VERTEX = `#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const GLASS_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uBackdrop;
uniform sampler2D uMap;
uniform vec2 uCanvas;
uniform vec2 uSize;
uniform vec2 uOrigin;
uniform vec2 uStep;
uniform vec3 uScale;
uniform float uSpread;
uniform float uLod;
uniform float uSaturation;
out vec4 outColor;

vec4 take(vec2 p, vec2 shift, float scale) {
  vec2 q = clamp(p + shift * scale, vec2(0.0), uSize);
  return textureLod(uBackdrop, uOrigin + q * uStep, uLod);
}

vec4 bend(vec2 p) {
  vec2 shift = texture(uMap, clamp(p / uSize, 0.0, 1.0)).rg - 0.5;
  vec4 red = take(p, shift, uScale.r);
  vec4 green = take(p, shift, uScale.g);
  vec4 blue = take(p, shift, uScale.b);
  return vec4(red.r, green.g, blue.b, 1.0 - (1.0 - red.a) * (1.0 - green.a) * (1.0 - blue.a));
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uCanvas.y - gl_FragCoord.y) / uCanvas * uSize;
  vec4 color = vec4(0.0);
  if (uSpread < 0.05) {
    color = bend(p);
  } else {
    float total = 0.0;
    for (int j = -2; j <= 2; j++) {
      for (int i = -2; i <= 2; i++) {
        vec2 offset = vec2(float(i), float(j)) * uSpread * 0.8;
        float weight = exp(-dot(offset, offset) / (2.0 * uSpread * uSpread));
        color += bend(p + offset) * weight;
        total += weight;
      }
    }
    color /= total;
  }
  vec3 rgb = color.a > 0.0 ? color.rgb / color.a : vec3(0.0);
  float s = uSaturation;
  mat3 tone = mat3(
    0.213 + 0.787 * s, 0.213 - 0.213 * s, 0.213 - 0.213 * s,
    0.715 - 0.715 * s, 0.715 + 0.285 * s, 0.715 - 0.715 * s,
    0.072 - 0.072 * s, 0.072 - 0.072 * s, 0.072 + 0.928 * s
  );
  rgb = clamp(tone * rgb, 0.0, 1.0);
  outColor = vec4(rgb * color.a, color.a);
}`;

const CHANNELS: Record<string, number> = { R: 0, G: 1, B: 2, A: 3 };

const compileGlass = (gl: WebGL2RenderingContext) => {
  const make = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    gl.deleteShader(shader);
    return null;
  };
  const vertex = make(gl.VERTEX_SHADER, GLASS_VERTEX);
  const fragment = make(gl.FRAGMENT_SHADER, GLASS_FRAGMENT);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.bindAttribLocation(program, 0, 'aPosition');
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  gl.deleteProgram(program);
  return null;
};

const backdropNode = (backdrop: GlassSurfaceProps['backdrop']): Element | null => {
  if (typeof window === 'undefined' || !backdrop) return null;
  const node = typeof backdrop === 'object' && 'current' in backdrop ? backdrop.current : backdrop;
  return node instanceof Element ? node : null;
};

const isMedia = (node: Element): node is GlassSurfaceBackdrop =>
  node instanceof HTMLImageElement || node instanceof HTMLVideoElement || node instanceof HTMLCanvasElement;

const resolveBackdrop = (backdrop: GlassSurfaceProps['backdrop']): GlassSurfaceBackdrop | null => {
  const node = backdropNode(backdrop);
  return node && isMedia(node) ? node : null;
};

const readEngine = (): GlassEngine => {
  const agent = navigator.userAgent;
  const webkit = /AppleWebKit/.test(agent) && !/Chrome|Chromium|Edg\//.test(agent);
  let backdrop = false;
  if (!webkit && !/Firefox\//.test(agent)) {
    const probe = document.createElement('div');
    probe.style.backdropFilter = 'url(#glass)';
    backdrop = probe.style.backdropFilter !== '';
  }
  const mirror =
    typeof CSSStyleSheet === 'function' &&
    'replaceSync' in CSSStyleSheet.prototype &&
    'adoptedStyleSheets' in document &&
    typeof Element.prototype.attachShadow === 'function' &&
    typeof MessageChannel === 'function';
  return { webkit, backdrop, mirror };
};

const sourceSize = (node: GlassSurfaceBackdrop): [number, number] => {
  if (node instanceof HTMLImageElement) return [node.naturalWidth, node.naturalHeight];
  if (node instanceof HTMLVideoElement) return [node.videoWidth, node.videoHeight];
  return [node.width, node.height];
};

const placeAxis = (value: string | undefined, free: number) => {
  if (!value) return free / 2;
  if (value.endsWith('%')) return (parseFloat(value) / 100) * free;
  const px = parseFloat(value);
  return Number.isFinite(px) ? px : free / 2;
};

const contentBox = (node: GlassSurfaceBackdrop) => {
  const rect = node.getBoundingClientRect();
  const [naturalWidth, naturalHeight] = sourceSize(node);
  const style = getComputedStyle(node);
  const fit = style.objectFit || 'fill';
  if (!naturalWidth || !naturalHeight || fit === 'fill') {
    return { x: rect.left, y: rect.top, width: rect.width, height: rect.height };
  }
  const contain = Math.min(rect.width / naturalWidth, rect.height / naturalHeight);
  const cover = Math.max(rect.width / naturalWidth, rect.height / naturalHeight);
  const scale = fit === 'cover' ? cover : fit === 'contain' ? contain : fit === 'none' ? 1 : Math.min(1, contain);
  const width = naturalWidth * scale;
  const height = naturalHeight * scale;
  const [px, py] = (style.objectPosition || '50% 50%').split(' ');
  return {
    x: rect.left + placeAxis(px, rect.width - width),
    y: rect.top + placeAxis(py ?? px, rect.height - height),
    width,
    height
  };
};

const distanceLine = (f: Float64Array, d: Float64Array, v: Int32Array, z: Float64Array, n: number) => {
  let k = 0;
  v[0] = 0;
  z[0] = -FAR;
  z[1] = FAR;
  for (let q = 1; q < n; q++) {
    let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) {
      k--;
      s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    }
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = FAR;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    d[q] = (q - v[k]) * (q - v[k]) + f[v[k]];
  }
};

const distanceGrid = (grid: Float32Array, w: number, h: number) => {
  const n = Math.max(w, h);
  const f = new Float64Array(n);
  const d = new Float64Array(n);
  const v = new Int32Array(n);
  const z = new Float64Array(n + 1);
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = grid[y * w + x];
    distanceLine(f, d, v, z, h);
    for (let y = 0; y < h; y++) grid[y * w + x] = d[y];
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) f[x] = grid[y * w + x];
    distanceLine(f, d, v, z, w);
    for (let x = 0; x < w; x++) grid[y * w + x] = d[x];
  }
};

const blurLine = (src: Float32Array, dst: Float32Array, offset: number, stride: number, n: number, r: number) => {
  const scale = 1 / (2 * r + 1);
  let sum = src[offset] * (r + 1);
  for (let i = 1; i <= r; i++) sum += src[offset + Math.min(i, n - 1) * stride];
  for (let i = 0; i < n; i++) {
    dst[offset + i * stride] = sum * scale;
    sum += src[offset + Math.min(i + r + 1, n - 1) * stride] - src[offset + Math.max(i - r, 0) * stride];
  }
};

const blurGrid = (grid: Float32Array, w: number, h: number, r: number) => {
  const tmp = new Float32Array(w * h);
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < h; y++) blurLine(grid, tmp, y * w, 1, w, r);
    for (let x = 0; x < w; x++) blurLine(tmp, grid, x, w, h, r);
  }
};

const settle = (x: number) => 1 / (1 + Math.exp(-1.702 * x));

const paint = (w: number, h: number, fill: (data: Uint8ClampedArray) => void) => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext('2d') as CanvasRenderingContext2D;
  const image = context.createImageData(w, h);
  fill(image.data);
  context.putImageData(image, 0, 0);
  return canvas.toDataURL();
};

const shade = (depth: Float32Array, w: number, h: number, falloff: (t: number) => number) =>
  paint(w, h, data => {
    data.fill(255);
    for (let i = 0; i < w * h; i++) data[i * 4 + 3] = 255 * (1 - falloff(depth[i]));
  });

const traceShape = (image: HTMLImageElement, width: number, height: number, ratio: number): ShapeTrace => {
  const naturalWidth = image.naturalWidth || width;
  const naturalHeight = image.naturalHeight || height;
  const fit = Math.min(width / naturalWidth, height / naturalHeight);
  const box = {
    x: (width - naturalWidth * fit) / 2,
    y: (height - naturalHeight * fit) / 2,
    width: naturalWidth * fit,
    height: naturalHeight * fit
  };
  const w = Math.max(2, Math.round(width * ratio));
  const h = Math.max(2, Math.round(height * ratio));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
  context.drawImage(image, box.x * ratio, box.y * ratio, box.width * ratio, box.height * ratio);
  const pixels = context.getImageData(0, 0, w, h).data;
  const outside = new Float32Array(w * h);
  const inside = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const edge = 0.5 - pixels[i * 4 + 3] / 255;
    outside[i] = edge >= 0.5 ? FAR : Math.max(edge, 0) ** 2;
    inside[i] = edge <= -0.5 ? FAR : Math.min(edge, 0) ** 2;
  }
  distanceGrid(outside, w, h);
  distanceGrid(inside, w, h);
  const depth = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) depth[i] = (Math.sqrt(inside[i]) - Math.sqrt(outside[i])) / ratio;
  return {
    box,
    depth,
    w,
    h,
    ratio,
    line: shade(depth, w, h, t => settle(t - 1)),
    glow: shade(depth, w, h, t => settle((t - 4) / 5))
  };
};

const bendShape = (trace: ShapeTrace, edge: number, softness: number, calm: number, level: number) => {
  const { depth, w, h, ratio } = trace;
  const reach = edge + softness * 2;
  const field = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) field[i] = Math.min(Math.max(depth[i], -6), reach);
  blurGrid(field, w, h, Math.max(1, Math.round(Math.max(1.5, softness * 0.35) * ratio)));
  return paint(w, h, data => {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const dx = field[i + (x < w - 1 ? 1 : 0)] - field[i - (x > 0 ? 1 : 0)];
        const dy = field[i + (y < h - 1 ? w : 0)] - field[i - (y > 0 ? w : 0)];
        const still = calm * settle((depth[i] - edge) / softness);
        const bend = (1 - still) * ratio * 0.25;
        const shift = still * (level - 0.5);
        data[i * 4] = 255 * (0.5 + dx * bend + shift);
        data[i * 4 + 1] = 255 * (0.5 + dy * bend + shift);
        data[i * 4 + 2] = 255 * (0.5 + shift);
        data[i * 4 + 3] = 255;
      }
    }
  });
};

const SKIPPED = new Set([
  'SCRIPT',
  'STYLE',
  'LINK',
  'META',
  'TITLE',
  'BASE',
  'HEAD',
  'NOSCRIPT',
  'TEMPLATE',
  'AUDIO',
  'OBJECT',
  'EMBED'
]);

const INHERITED = [
  'color',
  'color-scheme',
  'direction',
  'font-family',
  'font-size',
  'font-style',
  'font-weight',
  'font-feature-settings',
  'font-variation-settings',
  'letter-spacing',
  'line-height',
  'text-align',
  'text-indent',
  'text-rendering',
  'text-shadow',
  'text-transform',
  'white-space',
  'word-break',
  'word-spacing',
  'writing-mode',
  '-webkit-font-smoothing',
  '-webkit-text-fill-color'
];

const PINNED: Record<string, string> = {
  position: 'absolute',
  left: '0',
  top: '0',
  right: 'auto',
  bottom: 'auto',
  margin: '0',
  'box-sizing': 'border-box',
  'min-width': '0',
  'min-height': '0',
  'max-width': 'none',
  'max-height': 'none',
  translate: 'none',
  rotate: 'none',
  scale: 'none',
  'transform-origin': '0 0'
};

const STAGE =
  'position:absolute;inset:0;overflow:hidden;contain:strict;visibility:visible;pointer-events:none;user-select:none;-webkit-user-select:none;cursor:default';

const SHELL = '*,*::before,*::after{view-transition-name:none!important}[data-glass-shell]{display:contents!important}';

const MIRROR_LIMIT = 40000;

const pageStyles: PageStyles = {
  sheet: null,
  base: null,
  links: [],
  signature: '',
  checked: 0,
  watcher: null,
  users: 0,
  nodes: 0
};

const ruleText = (rule: CSSRule): string => {
  if (typeof CSSImportRule === 'undefined' || !(rule instanceof CSSImportRule)) return rule.cssText;
  try {
    let css = '';
    for (const inner of rule.styleSheet?.cssRules ?? []) css += ruleText(inner);
    if (rule.layerName != null) css = `@layer ${rule.layerName}{${css}}`;
    if (rule.supportsText) css = `@supports ${rule.supportsText}{${css}}`;
    const media = rule.media?.mediaText;
    return media && media !== 'all' ? `@media ${media}{${css}}` : css;
  } catch {
    return '';
  }
};

const readPageStyles = (now: number) => {
  if (pageStyles.signature && now - pageStyles.checked < 400) return;
  pageStyles.checked = now;
  const sheets = [...document.styleSheets, ...(document.adoptedStyleSheets || [])];
  let signature = '';
  for (const sheet of sheets) {
    let count = -1;
    try {
      count = sheet.cssRules.length;
    } catch {
      count = -1;
    }
    const text = sheet.ownerNode?.firstChild as CharacterData | null | undefined;
    signature += `${sheet.href || ''}:${count}:${text?.length ?? 0}:${sheet.disabled ? 0 : 1}:${sheet.media?.mediaText}|`;
  }
  if (signature === pageStyles.signature) return;
  pageStyles.signature = signature;
  let css = '';
  const links: string[] = [];
  for (const sheet of sheets) {
    if (sheet.disabled) continue;
    let rules: CSSRuleList | null = null;
    try {
      rules = sheet.cssRules;
    } catch {
      if (sheet.href) links.push(sheet.href);
      continue;
    }
    if (!rules) continue;
    let block = '';
    for (const rule of rules) block += ruleText(rule);
    const media = sheet.media?.mediaText;
    css += media && media !== 'all' ? `@media ${media}{${block}}` : block;
  }
  pageStyles.links = links;
  try {
    pageStyles.sheet?.replaceSync(css);
  } catch {
    pageStyles.sheet?.replaceSync('');
  }
};

const joinPageStyles = () => {
  const sheet = pageStyles.sheet || new CSSStyleSheet();
  const base = pageStyles.base || new CSSStyleSheet();
  if (!pageStyles.base) base.replaceSync(SHELL);
  pageStyles.sheet = sheet;
  pageStyles.base = base;
  if (!pageStyles.users++) {
    const watcher = new MutationObserver(() => {
      pageStyles.signature = '';
    });
    watcher.observe(document.head, { childList: true, subtree: true, characterData: true, attributes: true });
    pageStyles.watcher = watcher;
  }
  return [sheet, base];
};

const leavePageStyles = () => {
  if (--pageStyles.users) return;
  pageStyles.watcher?.disconnect();
  pageStyles.watcher = null;
  pageStyles.signature = '';
  pageStyles.sheet?.replaceSync('');
};

const isOpaque = (color: string) => {
  if (!color || color === 'transparent') return false;
  const slash = color.match(/\/\s*([\d.]+)(%?)\s*\)$/);
  if (slash) return parseFloat(slash[1]) / (slash[2] ? 100 : 1) > 0.9;
  const parts = color.match(/^rgba?\(([^)]+)\)$/)?.[1].split(',');
  return !parts || parts.length < 4 || parseFloat(parts[3]) > 0.9;
};

const findBackdrop = (glass: HTMLElement): HTMLElement => {
  const box = glass.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  let node = glass.parentElement;
  while (node && node !== document.body && node !== document.documentElement) {
    const style = getComputedStyle(node);
    if (style.backgroundImage !== 'none' || isOpaque(style.backgroundColor)) return node;
    for (const media of node.querySelectorAll('img, video, canvas, svg')) {
      if (glass.contains(media)) continue;
      const rect = media.getBoundingClientRect();
      if (rect.left <= x && rect.right >= x && rect.top <= y && rect.bottom >= y) return node;
    }
    node = node.parentElement;
  }
  return document.body;
};

const boxLine = (
  from: Float32Array,
  to: Float32Array,
  start: number,
  stride: number,
  count: number,
  lead: number,
  size: number
) => {
  let sum = 0;
  for (let k = Math.max(0, -lead); k < Math.min(count, size - lead); k++) sum += from[start + k * stride];
  for (let i = 0; i < count; i++) {
    to[start + i * stride] = sum / size;
    const out = i - lead;
    const into = out + size;
    if (out >= 0 && out < count) sum -= from[start + out * stride];
    if (into >= 0 && into < count) sum += from[start + into * stride];
  }
};

const calmField = (w: number, h: number, ratio: number, calm: CalmCore) => {
  const sigma = calm.blur * ratio;
  const size = Math.floor((sigma * 3 * Math.sqrt(2 * Math.PI)) / 4 + 0.5);
  const pad = sigma < 2 ? Math.ceil(sigma * 3) + 1 : Math.ceil(size * 1.5) + 2;
  const gw = w + pad * 2;
  const gh = h + pad * 2;
  const halfW = Math.max(0, w / ratio / 2 - calm.inset);
  const halfH = Math.max(0, h / ratio / 2 - calm.inset);
  const rx = Math.max(0, Math.min(calm.radius, halfW));
  const ry = Math.max(0, Math.min(calm.radius, halfH));
  const field = new Float32Array(gw * gh);
  const spare = new Float32Array(gw * gh);
  for (let j = 0; j < gh; j++) {
    const y = Math.abs((j - pad + 0.5 - h / 2) / ratio);
    for (let i = 0; i < gw; i++) {
      const x = Math.abs((i - pad + 0.5 - w / 2) / ratio);
      const px = x - (halfW - rx);
      const py = y - (halfH - ry);
      const away =
        px > 0 && py > 0 && rx > 0 && ry > 0
          ? (Math.hypot(px / rx, py / ry) - 1) * Math.min(rx, ry)
          : Math.max(x - halfW, y - halfH);
      field[j * gw + i] = Math.min(1, Math.max(0, 0.5 - away * ratio));
    }
  }
  const sweep = (lead: number, span: number) => {
    for (let j = 0; j < gh; j++) boxLine(field, spare, j * gw, 1, gw, lead, span);
    for (let i = 0; i < gw; i++) boxLine(spare, field, i, gw, gh, lead, span);
  };
  if (sigma >= 2 && size % 2) {
    for (let pass = 0; pass < 3; pass++) sweep((size - 1) / 2, size);
  } else if (sigma >= 2) {
    sweep(size / 2, size);
    sweep(size / 2 - 1, size);
    sweep(size / 2, size + 1);
  } else if (sigma > 0.05) {
    const reach = Math.ceil(sigma * 3);
    const weights: number[] = [];
    let total = 0;
    for (let k = -reach; k <= reach; k++) {
      weights.push(Math.exp(-(k * k) / (2 * sigma * sigma)));
      total += weights[k + reach];
    }
    const smooth = (from: Float32Array, to: Float32Array, dx: number, dy: number) => {
      for (let j = 0; j < gh; j++) {
        for (let i = 0; i < gw; i++) {
          let sum = 0;
          for (let k = -reach; k <= reach; k++) {
            const x = i + k * dx;
            const y = j + k * dy;
            if (x >= 0 && y >= 0 && x < gw && y < gh) sum += from[y * gw + x] * weights[k + reach];
          }
          to[j * gw + i] = sum / total;
        }
      }
    };
    smooth(field, spare, 1, 0);
    smooth(spare, field, 0, 1);
  }
  return (i: number, j: number) => field[(j + pad) * gw + i + pad];
};

const innerOffset = (child: HTMLElement, parent: HTMLElement): [number, number] | null => {
  if (child.offsetParent === parent && parent === document.body) {
    const rect = parent.getBoundingClientRect();
    return [child.offsetLeft - rect.left - window.scrollX, child.offsetTop - rect.top - window.scrollY];
  }
  if (child.offsetParent === parent) return [child.offsetLeft + parent.clientLeft, child.offsetTop + parent.clientTop];
  if (child.offsetParent && child.offsetParent === parent.offsetParent) {
    return [child.offsetLeft - parent.offsetLeft, child.offsetTop - parent.offsetTop];
  }
  return null;
};

const foldAxis = (at: number, size: number) => {
  let spot = at % (size * 2);
  if (spot < 0) spot += size * 2;
  if (spot > size) spot = size * 2 - spot;
  return Math.min(size - 0.75, Math.max(0.75, spot));
};

const lensMap = (
  url: string,
  width: number,
  height: number,
  calm: CalmCore | null,
  reach: number,
  xChannel: number,
  yChannel: number
) =>
  new Promise<string>((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      try {
        const density = window.devicePixelRatio || 1;
        const ratio = Math.min(2, density, Math.sqrt(400000 / (width * height)));
        const w = Math.max(2, Math.round(width * ratio));
        const h = Math.max(2, Math.round(height * ratio));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const context = canvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
        context.drawImage(image, 0, 0, w, h);
        const pixels = context.getImageData(0, 0, w, h);
        const data = pixels.data;
        const still = calm ? calmField(w, h, w / width, calm) : null;
        const span = reach || 1;
        for (let j = 0; j < h; j++) {
          const y = ((j + 0.5) / h) * height;
          for (let i = 0; i < w; i++) {
            const x = ((i + 0.5) / w) * width;
            const at = (j * w + i) * 4;
            let cx = data[at + xChannel];
            let cy = data[at + yChannel];
            if (still && calm) {
              const hold = calm.strength * still(i, j);
              cx = cx * (1 - hold) + calm.level * 255 * hold;
              cy = cy * (1 - hold) + calm.level * 255 * hold;
            }
            const dx = foldAxis(x + span * (cx / 255 - 0.5), width) - x;
            const dy = foldAxis(y + span * (cy / 255 - 0.5), height) - y;
            data[at] = Math.round(255 * Math.min(1, Math.max(0, dx / span + 0.5)));
            data[at + 1] = Math.round(255 * Math.min(1, Math.max(0, dy / span + 0.5)));
            data[at + 2] = 128;
            data[at + 3] = 255;
          }
        }
        context.putImageData(pixels, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      } catch (error) {
        reject(error);
      }
    };
    image.onerror = reject;
    image.src = url;
  });

const softKernel = (sigma: number) => {
  const reach = sigma > 0.9 ? 2 : 1;
  const cells = [];
  let total = 0;
  for (let j = -reach; j <= reach; j++) {
    for (let i = -reach; i <= reach; i++) {
      const weight = Math.exp(-(i * i + j * j) / (2 * sigma * sigma));
      cells.push(weight);
      total += weight;
    }
  }
  return { order: reach * 2 + 1, matrix: cells.map(value => (value / total).toFixed(5)).join(' ') };
};

const createMirror = (glass: HTMLElement, host: HTMLElement, pick: () => HTMLElement | null, fail: () => void) => {
  const shadow = host.shadowRoot || host.attachShadow({ mode: 'open' });
  const stage = document.createElement('div');
  const channel = new MessageChannel();
  let source: HTMLElement | null = null;
  let pairs = new WeakMap<Node, Node>();
  let twins = new WeakMap<Animation, Animation>();
  let extras = new Map<Animation, Animation>();
  let media: MediaTwin[] = [];
  let shells: [Element, Element][] = [];
  let links: HTMLLinkElement[] = [];
  let copy: HTMLElement | null = null;
  let frame = 0;
  let waiting = false;
  let alive = true;
  let visible = true;
  let stale = true;
  let placed = '';
  let linked = '';
  let nudge = [0, 0];
  let beat = 0;
  let tally = 0;
  let weight = 0;

  host.setAttribute('inert', '');
  stage.style.cssText = STAGE;
  shadow.replaceChildren(stage);
  shadow.adoptedStyleSheets = joinPageStyles();

  const pin = () => {
    if (!copy) return;
    for (const name in PINNED) copy.style.setProperty(name, PINNED[name], 'important');
    if (source === document.body) copy.style.setProperty('overflow', 'visible', 'important');
    placed = '';
  };

  const reflect = (item: Node): Node | null => {
    if (item.nodeType === 3) {
      const text = document.createTextNode((item as Text).data);
      pairs.set(item, text);
      return text;
    }
    const node = item as HTMLElement;
    if (node.nodeType !== 1 || SKIPPED.has(node.tagName) || node.hasAttribute('data-glass-lens')) return null;
    if (node === glass) {
      const blank = node.cloneNode(false) as HTMLElement;
      blank.style.setProperty('visibility', 'hidden', 'important');
      pairs.set(node, blank);
      return blank;
    }
    const tag = node.tagName;
    let twin: HTMLElement;
    tally++;
    if (tag === 'VIDEO') {
      twin = document.createElement('canvas');
      for (const name of ['class', 'style', 'id']) {
        if (node.hasAttribute(name)) twin.setAttribute(name, node.getAttribute(name) ?? '');
      }
    } else {
      twin = node.cloneNode(false) as HTMLElement;
      twin.removeAttribute('autofocus');
      if (tag === 'IFRAME') {
        twin.removeAttribute('src');
        twin.removeAttribute('srcdoc');
      }
    }
    pairs.set(node, twin);
    if (tag === 'VIDEO' || tag === 'CANVAS') {
      media.push({ from: node as HTMLVideoElement | HTMLCanvasElement, to: twin as HTMLCanvasElement, stamp: -1 });
    }
    if (tag === 'VIDEO' || tag === 'CANVAS' || tag === 'IFRAME') return twin;
    for (let child = node.firstChild; child; child = child.nextSibling) {
      const part = reflect(child);
      if (part) twin.appendChild(part);
    }
    if (tag === 'SELECT') (twin as HTMLSelectElement).value = (node as HTMLSelectElement).value;
    return twin;
  };

  const inherit = () => {
    const base = getComputedStyle(document.documentElement);
    for (const name of INHERITED) stage.style.setProperty(name, base.getPropertyValue(name));
    const canvas = [base.backgroundColor, getComputedStyle(document.body).backgroundColor].find(isOpaque);
    stage.style.backgroundColor = source === document.body && canvas ? canvas : 'transparent';
  };

  const build = () => {
    if (!source) return;
    stale = false;
    pairs = new WeakMap();
    twins = new WeakMap();
    for (const twin of extras.values()) twin.cancel();
    extras = new Map();
    media = [];
    shells = [];
    tally = 0;
    copy = reflect(source) as HTMLElement | null;
    pageStyles.nodes += tally - weight;
    weight = tally;
    if (pageStyles.nodes > MIRROR_LIMIT) {
      copy = null;
      fail();
    }
    if (!copy) return;
    let top: Element = copy;
    for (let node = source.parentElement; node; node = node.parentElement) {
      const shell = node.cloneNode(false) as Element;
      shell.setAttribute('data-glass-shell', '');
      shell.appendChild(top);
      shells.push([node, shell]);
      top = shell;
    }
    inherit();
    pin();
    copy.style.setProperty('width', `${source.offsetWidth}px`, 'important');
    copy.style.setProperty('height', `${source.offsetHeight}px`, 'important');
    stage.replaceChildren(top);
    nudge = [0, 0];
    for (const item of source.children) {
      const child = item as HTMLElement;
      const twin = pairs.get(child) as HTMLElement | undefined;
      if (child === glass || !twin || twin.nodeType !== 1 || !child.offsetParent) continue;
      const flow = getComputedStyle(child).position;
      if (flow !== 'static' && flow !== 'relative') continue;
      const theirs = innerOffset(child, source);
      const mine = innerOffset(twin, copy);
      if (theirs && mine) nudge = [theirs[0] - mine[0], theirs[1] - mine[1]];
      break;
    }
    for (const node of source.querySelectorAll('*')) {
      if (!node.scrollTop && !node.scrollLeft) continue;
      const twin = pairs.get(node) as Element | undefined;
      if (twin?.nodeType !== 1) continue;
      twin.scrollTop = node.scrollTop;
      twin.scrollLeft = node.scrollLeft;
    }
    placed = '';
    beat = 0;
  };

  const place = () => {
    if (!copy || !source) return null;
    const box = glass.getBoundingClientRect();
    const rect = source.getBoundingClientRect();
    const width = source.offsetWidth;
    const height = source.offsetHeight;
    if (!box.width || !box.height || !width || !height) return null;
    const key = `${box.left}|${box.top}|${box.width}|${box.height}|${rect.left}|${rect.top}|${rect.width}|${rect.height}|${width}|${height}`;
    if (key === placed) return box;
    placed = key;
    const ratio = window.devicePixelRatio || 1;
    const gx = box.width / (glass.offsetWidth || box.width);
    const gy = box.height / (glass.offsetHeight || box.height);
    const kx = rect.width / width / gx;
    const ky = rect.height / height / gy;
    const x = Math.round(((rect.left - box.left) / gx + nudge[0] * kx) * ratio) / ratio;
    const y = Math.round(((rect.top - box.top) / gy + nudge[1] * ky) * ratio) / ratio;
    copy.style.setProperty('width', `${width}px`, 'important');
    copy.style.setProperty('height', `${height}px`, 'important');
    copy.style.setProperty('transform', `translate(${x}px, ${y}px) scale(${kx}, ${ky})`, 'important');
    return box;
  };

  const paint = (box: DOMRect) => {
    if (!media.length) return;
    media = media.filter(item => item.from.isConnected && item.to.isConnected);
    for (const item of media) {
      const { from, to } = item;
      const rect = from.getBoundingClientRect();
      if (rect.right < box.left || rect.left > box.right || rect.bottom < box.top || rect.top > box.bottom) continue;
      const video = from.tagName === 'VIDEO' ? (from as HTMLVideoElement) : null;
      const still = from as HTMLCanvasElement;
      if (video && video.readyState < 2) continue;
      const stamp = video ? video.currentTime : -1;
      if (video && stamp === item.stamp) continue;
      const width = video ? video.videoWidth : still.width;
      const height = video ? video.videoHeight : still.height;
      if (!width || !height) continue;
      const fit = Math.min(1, 1600 / Math.max(width, height));
      const w = Math.max(1, Math.round(width * fit));
      const h = Math.max(1, Math.round(height * fit));
      if (to.width !== w || to.height !== h) {
        to.width = w;
        to.height = h;
      }
      const context = to.getContext('2d');
      if (!context) continue;
      item.stamp = stamp;
      try {
        context.clearRect(0, 0, w, h);
        context.drawImage(from, 0, 0, w, h);
      } catch {
        item.stamp = -1;
      }
    }
  };

  const follow = () => {
    if (!source || typeof source.getAnimations !== 'function') return;
    const seen = new Set<Animation>();
    for (const animation of source.getAnimations({ subtree: true })) {
      const effect = animation.effect as KeyframeEffect | null;
      const target = (effect?.target && effect.target !== glass ? pairs.get(effect.target) : null) as Element | null;
      if (!effect || !target || target.nodeType !== 1) continue;
      const pseudo = effect.pseudoElement || null;
      let twin: Animation | null | undefined = twins.get(animation);
      if (!twin || (twin.effect as KeyframeEffect | null)?.target !== target) {
        const name = (animation as Partial<CSSAnimation>).animationName;
        const property = (animation as Partial<CSSTransition>).transitionProperty;
        twin = null;
        if (name || property) {
          twin = target
            .getAnimations()
            .find(
              other =>
                ((other.effect as KeyframeEffect | null)?.pseudoElement || null) === pseudo &&
                (name
                  ? (other as Partial<CSSAnimation>).animationName === name
                  : (other as Partial<CSSTransition>).transitionProperty === property)
            );
        } else {
          try {
            const timing = { ...effect.getTiming(), pseudoElement: pseudo };
            twin = new Animation(new KeyframeEffect(target, effect.getKeyframes(), timing), animation.timeline);
            extras.set(animation, twin);
          } catch {
            twin = null;
          }
        }
        if (!twin) continue;
        twins.set(animation, twin);
      }
      seen.add(animation);
      try {
        if (twin.timeline !== animation.timeline) twin.timeline = animation.timeline;
        if (twin.playbackRate !== animation.playbackRate) twin.playbackRate = animation.playbackRate;
        if (animation.playState === 'paused' || animation.startTime === null) {
          if (twin.playState !== 'paused') twin.pause();
          twin.currentTime = animation.currentTime;
        } else if (twin.startTime !== animation.startTime) {
          twin.startTime = animation.startTime;
        }
      } catch {
        twins.delete(animation);
      }
    }
    for (const [animation, twin] of extras) {
      if (seen.has(animation)) continue;
      twin.cancel();
      extras.delete(animation);
    }
  };

  const relink = () => {
    const key = pageStyles.links.join('|');
    if (key === linked) return;
    linked = key;
    for (const link of links) link.remove();
    links = pageStyles.links.map(href => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      shadow.insertBefore(link, stage);
      return link;
    });
  };

  const record = (records: MutationRecord[]) => {
    if (stale || !copy) return;
    for (const entry of records) {
      const target = entry.target as HTMLElement;
      const twin = pairs.get(target) as HTMLElement | undefined;
      if (!twin) continue;
      if (entry.type === 'characterData') {
        (twin as Node as CharacterData).data = (target as Node as CharacterData).data;
        continue;
      }
      const tag = target.tagName;
      if (entry.type === 'attributes') {
        const name = entry.attributeName;
        if (!name || name === 'autofocus' || (tag === 'IFRAME' && (name === 'src' || name === 'srcdoc'))) continue;
        if (tag === 'VIDEO' && name !== 'class' && name !== 'style' && name !== 'id') continue;
        const space = entry.attributeNamespace;
        const value = space ? target.getAttributeNS(space, name) : target.getAttribute(name);
        if (value === null && space) twin.removeAttributeNS(space, name);
        else if (value === null) twin.removeAttribute(name);
        else if (space) twin.setAttributeNS(space, name, value);
        else twin.setAttribute(name, value);
        if (target === glass) twin.style.setProperty('visibility', 'hidden', 'important');
        if (target === source) pin();
        continue;
      }
      if (target === glass || tag === 'CANVAS' || tag === 'VIDEO' || tag === 'IFRAME') continue;
      for (const node of entry.removedNodes) {
        const old = pairs.get(node) as ChildNode | undefined;
        if (old && old.parentNode === twin) old.remove();
      }
      for (const node of entry.addedNodes) {
        if (node.parentNode !== target) continue;
        const old = pairs.get(node) as ChildNode | undefined;
        if (old?.parentNode) old.remove();
        const part = reflect(node);
        if (!part) continue;
        let anchor: Node | null = null;
        for (let next = node.nextSibling; next && !anchor; next = next.nextSibling) {
          const candidate = pairs.get(next);
          if (candidate && candidate.parentNode === twin) anchor = candidate;
        }
        twin.insertBefore(part, anchor);
      }
      pageStyles.signature = '';
      beat = 0;
    }
  };

  const reshell = (records: MutationRecord[]) => {
    for (const entry of records) {
      const shell = shells.find(item => item[0] === entry.target)?.[1];
      const name = entry.attributeName;
      if (!shell || !name) continue;
      const value = (entry.target as Element).getAttribute(name);
      if (value === null) shell.removeAttribute(name);
      else shell.setAttribute(name, value);
    }
    inherit();
    placed = '';
  };

  const onInput = (event: Event) => {
    const from = event.target as HTMLInputElement;
    const twin = pairs.get(from) as HTMLInputElement | undefined;
    if (!twin || twin.nodeType !== 1) return;
    if ('checked' in from) twin.checked = from.checked;
    if ('value' in from && from.type !== 'file') twin.value = from.value;
  };

  const onScroll = (event: Event) => {
    const from = event.target as Element;
    const twin = pairs.get(from) as Element | undefined;
    if (!twin || twin.nodeType !== 1) return;
    twin.scrollTop = from.scrollTop;
    twin.scrollLeft = from.scrollLeft;
  };

  const observer = new MutationObserver(record);
  const chain = new MutationObserver(reshell);

  const detach = () => {
    observer.disconnect();
    chain.disconnect();
    pageStyles.nodes -= weight;
    weight = 0;
    if (!source) return;
    source.removeEventListener('input', onInput, true);
    source.removeEventListener('change', onInput, true);
    source.removeEventListener('scroll', onScroll, true);
    source = null;
    copy = null;
  };

  const attach = (node: HTMLElement) => {
    detach();
    source = node;
    stale = true;
    observer.observe(node, { subtree: true, childList: true, attributes: true, characterData: true });
    for (let parent = node.parentElement; parent; parent = parent.parentElement) {
      chain.observe(parent, { attributes: true });
    }
    node.addEventListener('input', onInput, true);
    node.addEventListener('change', onInput, true);
    node.addEventListener('scroll', onScroll, true);
  };

  function wake() {
    if (waiting || !alive || !visible || document.hidden) return;
    waiting = true;
    channel.port2.postMessage(0);
  }

  const tick = (now: number) => {
    frame = 0;
    waiting = false;
    if (!alive || !visible || document.hidden) return;
    wake();
    if (!source?.isConnected || beat % 30 === 0) {
      const next = pick();
      if (next && next !== source) attach(next);
    }
    if (!source?.isConnected) return;
    readPageStyles(now);
    relink();
    if (stale) build();
    const box = place();
    if (!box) return;
    paint(box);
    if (beat++ % 4 === 0) follow();
  };

  const onMove = () => {
    if (alive && visible && !stale) place();
    wake();
  };

  channel.port1.onmessage = () => {
    if (alive && !frame) frame = requestAnimationFrame(tick);
  };
  const sight = new IntersectionObserver(entries => {
    visible = entries.some(entry => entry.isIntersecting);
    wake();
  });
  sight.observe(glass);
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('scroll', onMove, true);
  window.addEventListener('resize', onMove);
  wake();

  return () => {
    alive = false;
    cancelAnimationFrame(frame);
    channel.port1.onmessage = null;
    channel.port1.close();
    channel.port2.close();
    detach();
    sight.disconnect();
    document.removeEventListener('visibilitychange', wake);
    window.removeEventListener('scroll', onMove, true);
    window.removeEventListener('resize', onMove);
    for (const twin of extras.values()) twin.cancel();
    shadow.replaceChildren();
    shadow.adoptedStyleSheets = [];
    leavePageStyles();
  };
};

const WEBGL_SHADOW = [
  '0px 4px 16px rgba(17, 17, 26, 0.05)',
  '0px 8px 24px rgba(17, 17, 26, 0.05)',
  '0px 16px 56px rgba(17, 17, 26, 0.05)'
].join(', ');

const FRAME_SHADOW = [
  '0 0 2px 1px light-dark(color-mix(in oklch, black, transparent 85%), color-mix(in oklch, white, transparent 65%)) inset',
  '0 0 10px 4px light-dark(color-mix(in oklch, black, transparent 90%), color-mix(in oklch, white, transparent 85%)) inset',
  '0px 4px 16px rgba(17, 17, 26, 0.05) inset',
  '0px 8px 24px rgba(17, 17, 26, 0.05) inset',
  '0px 16px 56px rgba(17, 17, 26, 0.05) inset'
].join(', ');

const LINE = {
  svg: 'light-dark(color-mix(in oklch, black, transparent 85%), color-mix(in oklch, white, transparent 65%))',
  fallback: 'light-dark(color-mix(in oklch, black, transparent 88%), color-mix(in oklch, white, transparent 72%))'
};

const GLOW = {
  svg: 'light-dark(color-mix(in oklch, black, transparent 90%), color-mix(in oklch, white, transparent 85%))',
  fallback: 'light-dark(color-mix(in oklch, white, transparent 72%), color-mix(in oklch, white, transparent 90%))'
};

const SVG_SHADOW = [
  '0 0 2px 1px light-dark(color-mix(in oklch, black, transparent 85%), color-mix(in oklch, white, transparent 65%)) inset',
  '0 0 10px 4px light-dark(color-mix(in oklch, black, transparent 90%), color-mix(in oklch, white, transparent 85%)) inset',
  '0px 4px 16px rgba(17, 17, 26, 0.05)',
  '0px 8px 24px rgba(17, 17, 26, 0.05)',
  '0px 16px 56px rgba(17, 17, 26, 0.05)',
  '0px 4px 16px rgba(17, 17, 26, 0.05) inset',
  '0px 8px 24px rgba(17, 17, 26, 0.05) inset',
  '0px 16px 56px rgba(17, 17, 26, 0.05) inset'
].join(', ');

const FALLBACK_SHADOW = [
  'inset 0 1px 0 0 light-dark(hsl(0 0% 100% / 0.85), hsl(0 0% 100% / 0.3))',
  'inset 0 -1px 0 0 light-dark(hsl(0 0% 100% / 0.35), hsl(0 0% 100% / 0.08))',
  '0 0 2px 1px light-dark(color-mix(in oklch, black, transparent 88%), color-mix(in oklch, white, transparent 72%)) inset',
  '0 0 12px 3px light-dark(color-mix(in oklch, white, transparent 72%), color-mix(in oklch, white, transparent 90%)) inset',
  '0px 4px 16px rgba(17, 17, 26, 0.06)',
  '0px 8px 24px rgba(17, 17, 26, 0.06)',
  '0px 16px 56px rgba(17, 17, 26, 0.06)'
].join(', ');

const SHEEN =
  'linear-gradient(135deg, light-dark(hsl(0 0% 100% / 0.42), hsl(0 0% 100% / 0.14)) 0%, transparent 42%, transparent 64%, light-dark(hsl(0 0% 100% / 0.18), hsl(0 0% 100% / 0.05)) 100%)';

const RIM =
  'linear-gradient(150deg, light-dark(hsl(0 0% 100% / 0.7), hsl(0 0% 100% / 0.34)), light-dark(hsl(0 0% 100% / 0.1), hsl(0 0% 100% / 0.03)) 45%, light-dark(hsl(0 0% 100% / 0.08), hsl(0 0% 100% / 0.02)) 60%, light-dark(hsl(0 0% 100% / 0.42), hsl(0 0% 100% / 0.18)))';

const RING = 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)';

const GlassSurface = ({
  children,
  width = 200,
  height = 80,
  borderRadius = 20,
  borderWidth = 0.07,
  brightness = 50,
  opacity = 0.93,
  blur = 11,
  displace = 0,
  backgroundOpacity = 0,
  saturation = 1,
  distortionScale = -180,
  redOffset = 0,
  greenOffset = 10,
  blueOffset = 20,
  xChannel = 'R',
  yChannel = 'G',
  mixBlendMode = 'difference',
  refraction = true,
  renderer = 'auto',
  backdrop,
  shape,
  className = '',
  style = {}
}: GlassSurfaceProps) => {
  const uniqueId = useId().replace(/:/g, '-');
  const filterId = `glass-filter-${uniqueId}`;
  const redGradId = `red-grad-${uniqueId}`;
  const blueGradId = `blue-grad-${uniqueId}`;
  const softId = `soft-${uniqueId}`;

  const [engine, setEngine] = useState<GlassEngine | null>(null);
  const [kind, setKind] = useState<'none' | 'motion' | 'still' | 'element'>('none');
  const [blurSupported, setBlurSupported] = useState(true);
  const [webglFailed, setWebglFailed] = useState(false);
  const [mirrorFailed, setMirrorFailed] = useState(false);
  const [mapUrl, setMapUrl] = useState('');
  const [folded, setFolded] = useState('');
  const [density, setDensity] = useState(1);
  const [boxSize, setBoxSize] = useState<string>('');
  const [loaded, setLoaded] = useState<{ src: string; image: HTMLImageElement | null }>({ src: '', image: null });
  const [art, setArt] = useState<ShapeArt | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const feImageRef = useRef<SVGFEImageElement>(null);
  const redChannelRef = useRef<SVGFEDisplacementMapElement>(null);
  const greenChannelRef = useRef<SVGFEDisplacementMapElement>(null);
  const blueChannelRef = useRef<SVGFEDisplacementMapElement>(null);
  const gaussianBlurRef = useRef<SVGFEGaussianBlurElement>(null);
  const traceRef = useRef<CachedTrace | null>(null);
  const shapeMapRef = useRef<string>('');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const filterRef = useRef<SVGFilterElement>(null);
  const foldedRef = useRef('');
  const stampRef = useRef(0);
  const settingsRef = useRef<GlassSettings | null>(null);
  settingsRef.current = {
    backdrop,
    displace,
    saturation,
    distortionScale,
    redOffset,
    greenOffset,
    blueOffset
  };

  const generateDisplacementMap = (calm = true) => {
    const rect = containerRef.current?.getBoundingClientRect();
    const actualWidth = rect?.width || 400;
    const actualHeight = rect?.height || 200;
    const edgeSize = Math.min(actualWidth, actualHeight) * (borderWidth * 0.5);

    const svgContent = `
      <svg width="${actualWidth}" height="${actualHeight}" viewBox="0 0 ${actualWidth} ${actualHeight}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="${redGradId}" x1="100%" y1="0%" x2="0%" y2="0%">
            <stop offset="0%" stop-color="#0000"/>
            <stop offset="100%" stop-color="red"/>
          </linearGradient>
          <linearGradient id="${blueGradId}" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#0000"/>
            <stop offset="100%" stop-color="blue"/>
          </linearGradient>
          <filter id="${softId}" filterUnits="userSpaceOnUse" x="0" y="0" width="${actualWidth}" height="${actualHeight}" color-interpolation-filters="sRGB">
            <feGaussianBlur stdDeviation="${blur}" />
          </filter>
        </defs>
        <rect x="0" y="0" width="${actualWidth}" height="${actualHeight}" fill="black"></rect>
        <rect x="0" y="0" width="${actualWidth}" height="${actualHeight}" rx="${borderRadius}" fill="url(#${redGradId})" />
        <rect x="0" y="0" width="${actualWidth}" height="${actualHeight}" rx="${borderRadius}" fill="url(#${blueGradId})" style="mix-blend-mode: ${mixBlendMode}" />
        ${calm ? `<rect x="${edgeSize}" y="${edgeSize}" width="${actualWidth - edgeSize * 2}" height="${actualHeight - edgeSize * 2}" rx="${borderRadius}" fill="hsl(0 0% ${brightness}% / ${opacity})" filter="url(#${softId})" />` : ''}
      </svg>
    `;

    return `data:image/svg+xml,${encodeURIComponent(svgContent)}`;
  };

  const updateDisplacementMap = () => {
    setMapUrl(shapeMapRef.current || generateDisplacementMap());
  };

  useEffect(() => {
    updateDisplacementMap();
  }, [boxSize, width, height, borderRadius, borderWidth, brightness, opacity, blur, mixBlendMode]);

  useEffect(() => {
    if (!containerRef.current) return;

    const resizeObserver = new ResizeObserver(() => {
      const element = containerRef.current;
      if (element) setBoxSize(`${element.offsetWidth}x${element.offsetHeight}`);
    });

    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!shape) return undefined;
    let alive = true;
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.decoding = 'async';
    image.onload = () => alive && setLoaded({ src: shape, image });
    image.onerror = () => alive && setLoaded({ src: shape, image: null });
    image.src = shape;
    return () => {
      alive = false;
    };
  }, [shape]);

  const shapeImage = shape && loaded.src === shape ? loaded.image : null;

  useEffect(() => {
    const element = containerRef.current;
    const w = element?.offsetWidth || 0;
    const h = element?.offsetHeight || 0;
    let map = '';
    let trace: CachedTrace | null = null;
    if (shapeImage && w && h) {
      const ratio = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(400000 / (w * h)));
      trace = traceRef.current;
      try {
        if (!trace || trace.image !== shapeImage || trace.width !== w || trace.height !== h || trace.ratio !== ratio) {
          trace = { image: shapeImage, width: w, height: h, ...traceShape(shapeImage, w, h, ratio) };
          traceRef.current = trace;
        }
        map = bendShape(trace, Math.min(w, h) * borderWidth * 0.5, Math.max(blur, 0.5), opacity, brightness / 100);
      } catch {
        trace = null;
        traceRef.current = null;
      }
    }
    shapeMapRef.current = map;
    updateDisplacementMap();
    if (shape && trace) setArt({ src: shape, box: trace.box, line: trace.line, glow: trace.glow });
    else if (shape && loaded.src === shape) setArt({ src: shape, failed: true });
  }, [shape, loaded, boxSize, borderWidth, blur, opacity, brightness]);

  useEffect(() => {
    const measure = () => setDensity(window.devicePixelRatio || 1);
    setEngine(readEngine());
    setBlurSupported(
      CSS.supports('backdrop-filter', 'blur(1px)') || CSS.supports('-webkit-backdrop-filter', 'blur(1px)')
    );
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  useEffect(() => {
    const node = backdropNode(backdrop);
    setKind(
      !node
        ? 'none'
        : node instanceof HTMLVideoElement || node instanceof HTMLCanvasElement
          ? 'motion'
          : node instanceof HTMLImageElement
            ? 'still'
            : 'element'
    );
  });

  const canMirror = Boolean(engine?.mirror) && !mirrorFailed;
  const wantsWebgl =
    kind === 'motion' || kind === 'still'
      ? renderer === 'webgl' || (renderer === 'auto' && !engine?.backdrop && kind === 'motion')
      : false;
  const mode =
    !engine || !refraction
      ? 'frosted'
      : wantsWebgl && !webglFailed
        ? 'webgl'
        : renderer === 'mirror' && canMirror
          ? 'mirror'
          : engine.backdrop && renderer !== 'mirror'
            ? 'svg'
            : canMirror
              ? 'mirror'
              : 'frosted';
  const webgl = mode === 'webgl';
  const mirror = mode === 'mirror';
  const refractive = mode === 'svg';
  const frosted = mode === 'frosted';
  const kernel =
    mirror && engine?.webkit && displace > 0 && displace * density <= 1.7 ? softKernel(displace * density) : null;
  const reach = [redOffset, greenOffset, blueOffset]
    .map(offset => distortionScale + offset)
    .reduce((widest, value) => (Math.abs(value) > Math.abs(widest) ? value : widest), 0);

  useEffect(() => {
    if ((!mirror && !webgl) || !mapUrl) return undefined;
    const element = containerRef.current;
    const w = element?.offsetWidth || 0;
    const h = element?.offsetHeight || 0;
    if (!w || !h) return undefined;
    let alive = true;
    const traced = shapeMapRef.current;
    const calm = traced
      ? null
      : {
          inset: Math.min(w, h) * borderWidth * 0.5,
          radius: borderRadius,
          blur: Math.max(0, blur),
          level: brightness / 100,
          strength: opacity
        };
    lensMap(
      traced || generateDisplacementMap(false),
      w,
      h,
      calm,
      reach,
      CHANNELS[xChannel] ?? 0,
      CHANNELS[yChannel] ?? 1
    )
      .then(url => {
        if (!alive) return;
        foldedRef.current = url;
        setFolded(url);
      })
      .catch(() => alive && (mirror ? setMirrorFailed(true) : setWebglFailed(true)));
    return () => {
      alive = false;
    };
  }, [mirror, webgl, mapUrl, reach, xChannel, yChannel, density]);

  useEffect(() => {
    const map = mirror ? folded : mapUrl;
    const image = feImageRef.current;
    const element = containerRef.current;
    if (image && map) image.setAttribute('href', map);
    if (image) {
      image.setAttribute('width', mirror && element ? `${element.offsetWidth}` : '100%');
      image.setAttribute('height', mirror && element ? `${element.offsetHeight}` : '100%');
    }
    [
      { ref: redChannelRef, offset: redOffset },
      { ref: greenChannelRef, offset: greenOffset },
      { ref: blueChannelRef, offset: blueOffset }
    ].forEach(({ ref, offset }) => {
      if (ref.current) {
        ref.current.setAttribute('scale', (distortionScale + offset).toString());
        ref.current.setAttribute('xChannelSelector', mirror ? 'R' : xChannel);
        ref.current.setAttribute('yChannelSelector', mirror ? 'G' : yChannel);
      }
    });
    gaussianBlurRef.current?.setAttribute('stdDeviation', displace.toString());

    const filter = filterRef.current;
    if (!filter) return undefined;
    if (!mirror) {
      filter.id = filterId;
      return undefined;
    }
    const stamp = () => {
      filter.id = `${filterId}-${++stampRef.current}`;
      if (lensRef.current) {
        lensRef.current.style.filter = folded ? `url(#${filter.id}) saturate(${saturation})` : 'none';
      }
    };
    stamp();
    if (!engine?.webkit || !folded) return undefined;
    const timers = [60, 250, 700].map(delay => setTimeout(stamp, delay));
    return () => timers.forEach(clearTimeout);
  }, [
    engine,
    mirror,
    mapUrl,
    folded,
    boxSize,
    kernel?.matrix,
    displace,
    saturation,
    distortionScale,
    redOffset,
    greenOffset,
    blueOffset,
    xChannel,
    yChannel
  ]);

  useEffect(() => {
    if (!mirror) return undefined;
    const glass = containerRef.current;
    const host = lensRef.current;
    if (!glass || !host) return undefined;
    let chosen: HTMLElement | null = null;
    const pick = (): HTMLElement | null => {
      const node = backdropNode(settingsRef.current?.backdrop);
      if (node instanceof HTMLElement && !isMedia(node) && node !== glass && !glass.contains(node)) return node;
      if (!chosen || !chosen.isConnected || !chosen.contains(glass)) chosen = findBackdrop(glass);
      return chosen;
    };
    try {
      return createMirror(glass, host, pick, () => setMirrorFailed(true));
    } catch {
      setMirrorFailed(true);
      return undefined;
    }
  }, [mirror]);

  useEffect(() => {
    if (!webgl) return undefined;
    const canvas = canvasRef.current;
    const element = containerRef.current;
    const gl = canvas?.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false
    });
    const program = gl ? compileGlass(gl) : null;
    if (!canvas || !element || !gl || !program) {
      setWebglFailed(true);
      return undefined;
    }

    const uniforms: Record<string, WebGLUniformLocation | null> = {};
    ['uBackdrop', 'uMap', 'uCanvas', 'uSize', 'uOrigin', 'uStep', 'uScale', 'uSpread', 'uLod', 'uSaturation'].forEach(
      name => {
        uniforms[name] = gl.getUniformLocation(program, name);
      }
    );
    const vao = gl.createVertexArray();
    const buffer = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

    const makeTexture = () => {
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      return texture;
    };
    const backdropTexture = makeTexture();
    const mapTexture = makeTexture();
    const mapCanvas = document.createElement('canvas');
    const mapContext = mapCanvas.getContext('2d');
    const picture = {
      node: null as GlassSurfaceBackdrop | null,
      key: '',
      width: 0,
      height: 0,
      mipmapped: false,
      ready: false
    };
    const map = { url: '', ready: false };
    let frame = 0;
    let visible = true;
    let drawn = '';

    const loadMap = (url: string) => {
      map.url = url;
      const image = new Image();
      image.onload = () => {
        if (map.url !== url || !mapContext) return;
        const ratio = Math.min(2, window.devicePixelRatio || 1);
        mapCanvas.width = Math.max(1, Math.round(element.offsetWidth * ratio));
        mapCanvas.height = Math.max(1, Math.round(element.offsetHeight * ratio));
        mapContext.clearRect(0, 0, mapCanvas.width, mapCanvas.height);
        mapContext.drawImage(image, 0, 0, mapCanvas.width, mapCanvas.height);
        gl.bindTexture(gl.TEXTURE_2D, mapTexture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mapCanvas);
        map.ready = true;
        drawn = '';
      };
      image.src = url;
    };

    const upload = (node: GlassSurfaceBackdrop) => {
      const still = node instanceof HTMLImageElement;
      gl.bindTexture(gl.TEXTURE_2D, backdropTexture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, node);
      if (still) gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, still ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      [picture.width, picture.height] = sourceSize(node);
      picture.mipmapped = still;
      picture.ready = true;
    };

    const tick = () => {
      frame = 0;
      if (!visible || document.hidden) return;
      frame = requestAnimationFrame(tick);
      const s = settingsRef.current;
      if (!s) return;
      if (foldedRef.current && foldedRef.current !== map.url) loadMap(foldedRef.current);
      const node = resolveBackdrop(s.backdrop);
      if (!node) return;
      let key = '';
      if (node instanceof HTMLImageElement) key = node.complete && node.naturalWidth ? node.currentSrc || node.src : '';
      else if (node instanceof HTMLVideoElement)
        key = node.readyState >= 2 ? `${node.currentSrc}|${node.currentTime}` : '';
      else key = `${node.width}x${node.height}|${performance.now()}`;
      if (key && (node !== picture.node || key !== picture.key)) {
        try {
          upload(node);
        } catch {
          setWebglFailed(true);
          return;
        }
        picture.node = node;
        picture.key = key;
        drawn = '';
      }
      if (!picture.ready || !map.ready) return;

      const layoutWidth = element.offsetWidth;
      const layoutHeight = element.offsetHeight;
      if (!layoutWidth || !layoutHeight) return;
      const box = element.getBoundingClientRect();
      const content = contentBox(node);
      if (!content.width || !content.height) return;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const width = Math.max(1, Math.round(layoutWidth * ratio));
      const height = Math.max(1, Math.round(layoutHeight * ratio));
      const signature = [
        box.left,
        box.top,
        box.width,
        box.height,
        content.x,
        content.y,
        content.width,
        content.height,
        width,
        height,
        picture.key,
        map.url,
        s.displace,
        s.saturation,
        s.distortionScale,
        s.redOffset,
        s.greenOffset,
        s.blueOffset
      ].join('|');
      if (signature === drawn) return;
      drawn = signature;

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const scaleX = box.width / layoutWidth;
      const scaleY = box.height / layoutHeight;
      const texelsPerPixel = (picture.width / content.width) * (scaleX / ratio);
      const spreadTexels = (picture.width / content.width) * scaleX * Math.max(0, s.displace);
      const lod = picture.mipmapped
        ? Math.max(0, Math.log2(Math.max(texelsPerPixel, spreadTexels * 0.5, 0.000001)))
        : 0;
      gl.viewport(0, 0, width, height);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, backdropTexture);
      gl.uniform1i(uniforms.uBackdrop, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, mapTexture);
      gl.uniform1i(uniforms.uMap, 1);
      gl.uniform2f(uniforms.uCanvas, width, height);
      gl.uniform2f(uniforms.uSize, layoutWidth, layoutHeight);
      gl.uniform2f(uniforms.uOrigin, (box.left - content.x) / content.width, (box.top - content.y) / content.height);
      gl.uniform2f(uniforms.uStep, scaleX / content.width, scaleY / content.height);
      gl.uniform3f(
        uniforms.uScale,
        s.distortionScale + s.redOffset,
        s.distortionScale + s.greenOffset,
        s.distortionScale + s.blueOffset
      );
      gl.uniform1f(uniforms.uSpread, Math.max(0, s.displace));
      gl.uniform1f(uniforms.uLod, lod);
      gl.uniform1f(uniforms.uSaturation, s.saturation);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const wake = () => {
      if (!frame && visible && !document.hidden) frame = requestAnimationFrame(tick);
    };
    const onLost = (event: Event) => {
      event.preventDefault();
      setWebglFailed(true);
    };
    const intersection = new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting);
      wake();
    });
    intersection.observe(element);
    document.addEventListener('visibilitychange', wake);
    canvas.addEventListener('webglcontextlost', onLost);
    wake();

    return () => {
      cancelAnimationFrame(frame);
      intersection.disconnect();
      document.removeEventListener('visibilitychange', wake);
      canvas.removeEventListener('webglcontextlost', onLost);
      gl.deleteTexture(backdropTexture);
      gl.deleteTexture(mapTexture);
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
    };
  }, [webgl]);

  const outline = shape && art?.src === shape && !art.failed ? art : null;
  const maskUrl = outline ? `url("${outline.src.replace(/"/g, '%22').replace(/[\n\r]+/g, ' ')}")` : '';
  const maskPlace = outline
    ? `${outline.box.x}px ${outline.box.y}px / ${outline.box.width}px ${outline.box.height}px no-repeat`
    : '';
  const shapeStyle: CSSProperties = outline
    ? { borderRadius: 0, boxShadow: 'none', WebkitMask: `${maskUrl} ${maskPlace}`, mask: `${maskUrl} ${maskPlace}` }
    : shape && art?.src !== shape
      ? { opacity: 0, transition: 'none' }
      : {};

  const frost = blurSupported
    ? `light-dark(hsl(0 0% 100% / ${0.12 + backgroundOpacity * 0.5}), hsl(0 0% 100% / ${0.04 + backgroundOpacity * 0.3}))`
    : 'light-dark(hsl(0 0% 100% / 0.72), hsl(0 0% 12% / 0.72))';
  const fallbackFilter = `blur(12px) saturate(${saturation * 1.4}) brightness(1.04)`;

  const modeStyle: CSSProperties =
    webgl || mirror
      ? { boxShadow: WEBGL_SHADOW }
      : refractive
        ? {
            background: `light-dark(hsl(0 0% 100% / ${backgroundOpacity}), hsl(0 0% 0% / ${backgroundOpacity}))`,
            backdropFilter: `url(#${filterId}) saturate(${saturation})`,
            boxShadow: SVG_SHADOW
          }
        : {
            background: frost,
            WebkitBackdropFilter: fallbackFilter,
            backdropFilter: fallbackFilter,
            boxShadow: FALLBACK_SHADOW
          };

  const containerStyle = {
    ...style,
    width: typeof width === 'number' ? `${width}px` : width,
    height: typeof height === 'number' ? `${height}px` : height,
    borderRadius: `${borderRadius}px`,
    ...modeStyle,
    ...shapeStyle
  } as CSSProperties;

  return (
    <div
      ref={containerRef}
      className={`relative flex items-center justify-center overflow-hidden transition-opacity duration-[260ms] ease-out focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:[outline-color:light-dark(#007aff,#0a84ff)] ${className}`}
      style={containerStyle}
    >
      <svg
        className="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-0"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <filter
            ref={filterRef}
            id={filterId}
            colorInterpolationFilters="sRGB"
            x="0%"
            y="0%"
            width="100%"
            height="100%"
          >
            <feImage ref={feImageRef} x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="map" />

            <feDisplacementMap ref={redChannelRef} in="SourceGraphic" in2="map" id="redchannel" result="dispRed" />
            <feColorMatrix
              in="dispRed"
              type="matrix"
              values="1 0 0 0 0
                      0 0 0 0 0
                      0 0 0 0 0
                      0 0 0 1 0"
              result="red"
            />

            <feDisplacementMap
              ref={greenChannelRef}
              in="SourceGraphic"
              in2="map"
              id="greenchannel"
              result="dispGreen"
            />
            <feColorMatrix
              in="dispGreen"
              type="matrix"
              values="0 0 0 0 0
                      0 1 0 0 0
                      0 0 0 0 0
                      0 0 0 1 0"
              result="green"
            />

            <feDisplacementMap ref={blueChannelRef} in="SourceGraphic" in2="map" id="bluechannel" result="dispBlue" />
            <feColorMatrix
              in="dispBlue"
              type="matrix"
              values="0 0 0 0 0
                      0 0 0 0 0
                      0 0 1 0 0
                      0 0 0 1 0"
              result="blue"
            />

            <feBlend in="red" in2="green" mode="screen" result="rg" />
            <feBlend in="rg" in2="blue" mode="screen" result="output" />
            {kernel ? (
              <feConvolveMatrix
                in="output"
                order={kernel.order}
                kernelMatrix={kernel.matrix}
                divisor="1"
                edgeMode="none"
                preserveAlpha="false"
              />
            ) : (
              <feGaussianBlur ref={gaussianBlurRef} in="output" stdDeviation="0.7" />
            )}
          </filter>
        </defs>
      </svg>

      {mirror && (
        <div
          ref={lensRef}
          data-glass-lens=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full rounded-[inherit] [transform:translateZ(0)]"
        />
      )}
      {webgl && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full rounded-[inherit]"
        />
      )}
      {(webgl || mirror) && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit]"
          style={{
            background: `light-dark(hsl(0 0% 100% / ${backgroundOpacity}), hsl(0 0% 0% / ${backgroundOpacity}))`,
            boxShadow: outline ? 'none' : FRAME_SHADOW
          }}
        />
      )}
      {frosted && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit]"
          style={{ background: SHEEN }}
        />
      )}
      {frosted && !outline && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] p-[3px]"
          style={{
            background: RIM,
            WebkitMask: RING,
            WebkitMaskComposite: 'xor',
            mask: RING,
            maskComposite: 'exclude'
          }}
        />
      )}
      {outline && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: frosted ? GLOW.fallback : GLOW.svg,
            WebkitMaskImage: `url(${outline.glow})`,
            maskImage: `url(${outline.glow})`,
            WebkitMaskSize: '100% 100%',
            maskSize: '100% 100%'
          }}
        />
      )}
      {outline && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: frosted ? LINE.fallback : LINE.svg,
            WebkitMaskImage: `url(${outline.line})`,
            maskImage: `url(${outline.line})`,
            WebkitMaskSize: '100% 100%',
            maskSize: '100% 100%'
          }}
        />
      )}

      <div className="relative z-[1] flex h-full w-full items-center justify-center rounded-[inherit] p-2">
        {children}
      </div>
    </div>
  );
};

export default GlassSurface;

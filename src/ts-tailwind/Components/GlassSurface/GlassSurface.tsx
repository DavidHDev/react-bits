'use client';

import {
  Children,
  createContext,
  forwardRef,
  useContext,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject
} from 'react';

export interface GlassMaterialProps {
  refraction?: number;
  depth?: number;
  zoom?: number;
  dispersion?: number;
  frost?: number;
  saturation?: number;
  brightness?: number;
  shine?: number;
  lightAngle?: number;
  shadow?: number;
  followPointer?: boolean;
}

export interface GlassGroupProps extends GlassMaterialProps, HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
  backdrop?: RefObject<HTMLElement | null>;
  merge?: number;
  showFps?: boolean;
}

export interface GlassSurfaceProps extends GlassMaterialProps, HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
  width?: number | string;
  height?: number | string;
  borderRadius?: number;
  shape?: string;
  backdrop?: RefObject<HTMLElement | null>;
  tint?: string;
  tintOpacity?: number;
  cutout?: boolean;
  bare?: boolean;
  elasticity?: number;
  interactive?: boolean;
  adaptive?: boolean;
  intro?: boolean;
  introDelay?: number;
  showFps?: boolean;
}

export interface GlassLensProps {
  children?: ReactNode;
  control?: 'tabs' | 'segments' | 'switch' | 'slider';
  value?: number;
  width?: number;
  height?: number;
  inset?: number;
  tint?: string;
  vibrant?: boolean;
  onChange?: (value: number) => void;
}

type Matrix = [number, number, number, number];
type Ink = 'dark' | 'light';
type Context = CanvasRenderingContext2D;
type Media = HTMLImageElement | HTMLVideoElement | HTMLCanvasElement | ImageBitmap;
type Print = { url: string; source: Media | null };
type Film = { kept: Context; fresh: Context; known: boolean; lasting: boolean; turn: number; due: number };
type Values = Record<string, number | boolean>;
type Look = Required<GlassMaterialProps> & { merge: number; cutout: boolean };
type Stage = NonNullable<ReturnType<typeof createStage>>;
type Drawn = Pick<Sheet, 'canvas' | 'ctx' | 'view' | 'drawn'>;
type LayerStyle = Pick<
  CSSStyleDeclaration,
  'backgroundImage' | 'backgroundPosition' | 'backgroundRepeat' | 'backgroundSize'
> & { backgroundAttachment?: string };

interface Point {
  x: number;
  y: number;
}

interface Box extends Point {
  w: number;
  h: number;
}

interface Patch extends Box {
  mask: number;
}

interface Color {
  r: number;
  g: number;
  b: number;
  a: number;
}

interface Coat extends Color {
  deepR: number;
  deepG: number;
  deepB: number;
  even: number;
  veil: number;
  shade: number;
  solid: number;
}

interface Spring {
  value: number;
  speed: number;
  target: number;
}

type Bounce = readonly [number, number];

interface Flow {
  at: number;
  speed: number;
  slow: number;
  pace: number;
  surge: number;
}

interface Spot {
  held: boolean;
  roams: boolean;
  from: Point;
  at: Point;
  moved: number;
  lamp: Spring;
  size: Spring;
  x: Spring;
  y: Spring;
}

interface Press {
  since: number;
  size: { w: number; h: number } | null;
  trip: Point;
  sx: Spring;
  sy: Spring;
  x: Spring;
  y: Spring;
  flows: Flow[];
  wash: Spring;
  spots: Spot[];
}

interface Photo {
  image: HTMLImageElement;
  ready: boolean;
  failed: boolean;
}

interface Stop {
  color: string;
  at: number;
}

interface Fill {
  paint: CanvasGradient | CanvasPattern;
  center?: Point;
  squash?: number;
}

interface Tone {
  blur: number;
  matrix: number[];
  shift: number;
  alpha: number;
  shadows: string[];
}

interface Place extends Box {
  cx: number;
  cy: number;
  right: number;
  bottom: number;
  m: Matrix;
}

interface Clip {
  box: Place;
  path: Path2D;
  rule?: CanvasFillRule;
}

interface Mask {
  box: Place;
  image: string;
  style: CSSStyleDeclaration;
}

interface Effect {
  alpha: number;
  blend: GlobalCompositeOperation;
  tone: Tone | null;
  mask: Mask | null;
  clips: Clip[];
  active: boolean;
  isolates: boolean;
}

interface PaintState {
  m: Matrix;
  style: CSSStyleDeclaration;
  alpha: number;
  spill: number;
  ink: boolean;
  aligned: boolean;
  pinned: boolean;
  clips: Clip[];
  effects: Effect[];
  owner: Element | null;
  anchor: (x: number, y: number) => Point;
  textFill: ((ctx: Context, line: Place) => Fill['paint'] | null) | null;
}

interface Item {
  box: Place;
  reach: Box;
  state: PaintState;
  node: Element;
  live: boolean;
  sealed: boolean;
  plain: boolean;
  murky: boolean;
  draw: (ctx: Context, scale: number) => void;
}

interface Mark {
  sheet: Sheet;
  effects: Effect[];
}

interface Layer {
  z: number;
  entries: (Item | Mark)[];
}

interface Surface {
  ctx: Context;
  area: Box;
  scale: number;
  effect: Effect | null;
}

interface Visit {
  node: HTMLElement;
  style: CSSStyleDeclaration;
  mask: string;
  rect: DOMRect;
  loose: boolean;
  solid: boolean;
  cuts: boolean;
}

interface Outline {
  values: Float32Array;
  w: number;
  h: number;
  x: number;
  y: number;
  thick: number;
  url: string;
}

interface Target {
  texture: WebGLTexture;
  frame: WebGLFramebuffer;
  w: number;
  h: number;
}

interface Fade {
  node: Element;
  look: string;
  low: WebGLTexture;
  high: WebGLTexture;
}

interface Plate {
  fade: Fade | null;
  churn: number;
  canvas: HTMLCanvasElement | null;
  sharp: WebGLTexture | null;
  half: Target | null;
  soft: Target | null;
  fill: Target | null;
  area: Box | null;
  list: Item[] | null;
  lower: Map<Sheet, number>;
  live: boolean;
  cut: boolean;
  misty: boolean;
  scale: number;
  zoom: number;
  dpr: number;
  haze: number;
  version: number;
}

type Blurs = Pick<Plate, 'canvas' | 'sharp' | 'half' | 'soft' | 'fill'>;

interface Reach {
  home: Box;
  span: Box;
}

interface Page {
  root: HTMLElement;
  reaches: Map<Element, Reach>;
  bald: Set<Element>;
  shifted: boolean;
  linked: boolean;
  sheets: Set<Sheet>;
  order: Sheet[];
  entries: (Item | Mark)[];
  marks: Map<Sheet, number>;
  pinned: boolean;
  backing: string;
  scanned: Box[];
  touched: Set<Node>;
  changed: Set<Node>;
  movers: Set<Element>;
  version: number;
  stale: boolean;
  doubt: boolean;
  moving: boolean;
  next: number;
  seen: number;
  close: () => void;
}

interface PieceSettings {
  borderRadius: number;
  tint: string;
  tintOpacity: number;
  elasticity: number;
  interactive: boolean;
  adaptive: boolean;
  bare: boolean;
}

interface Piece extends Box {
  host: HTMLElement;
  content: HTMLElement;
  settings: () => PieceSettings;
  onInk: (ink: Ink) => void;
  ink: Ink | null;
  delay: number;
  age: number;
  presence: number;
  late: boolean;
  bared: Record<string, string> | null;
  radius: number;
  own: Matrix;
  flex: Matrix;
  css: string;
  glow: number;
  plain: string;
  coat: Coat;
  spot: Point;
  seen: Point | null;
  held: Point | null;
  turn: Matrix;
  bend: Matrix;
  pull: Point;
  press: Press;
  lenses: Set<Lens>;
  release: (() => void) | null;
  leave: () => void;
}

interface LensSettings {
  control: 'tabs' | 'segments' | 'switch' | 'slider';
  value?: number;
  width?: number;
  height?: number;
  inset: number;
  tint: string;
  vibrant: boolean;
  filled: boolean;
  onChange?: (value: number) => void;
}

interface Habit {
  size: readonly [number, number];
  grow: readonly [number, number];
  magnify: number;
  warp: readonly [number, number, number];
  rise: Bounce;
  fall: Bounce;
  kick: readonly [number, number];
  settle: Bounce;
  follow: Bounce;
  wait: number;
  snap?: (edge: number) => number;
}

interface Sample {
  time: number;
  x: number;
}

interface Swing extends Spring {
  bounce: Bounce;
}

interface LensMotion {
  clock: number;
  beatAt: number;
  ahead: number;
  seat: Point | null;
  first: number;
  index: number;
  asked: number;
  value: number | undefined;
  told: number;
  held: boolean;
  grabbed: boolean;
  turned: boolean;
  uneven: boolean;
  lifted: boolean;
  leaving: boolean;
  close: boolean;
  finger: number;
  origin: number;
  reach: number;
  side: number;
  trail: Sample[];
  movedAt: number;
  hurl: number;
  goal: number;
  liftAt: number;
  glideAt: number;
  liftedAt: number;
  leftAt: number;
  x: Swing;
  w: Swing;
  h: Swing;
  rest: Swing;
  out: Swing;
  face: Swing;
  magnify: Swing;
  sx: Swing;
  sy: Swing;
  drift: Swing;
  seen: number | null;
  pace: number;
  smooth: number;
  push: number;
}

interface Raster {
  canvas: HTMLCanvasElement | null;
  texture: WebGLTexture | null;
  area: Box | null;
  items: Box[];
  mark: string;
  due: boolean;
  lost: boolean;
}

interface Seat extends Box {
  off: boolean;
}

interface Lens {
  box: HTMLElement;
  face: HTMLElement;
  canvas: HTMLCanvasElement;
  ctx: Context;
  settings: () => LensSettings;
  copy: Raster;
  view: Box | null;
  sign: string;
  drawn: number;
  spots: Seat[];
  nodes: Element[];
  sizes: ResizeObserver;
  stale: boolean;
  fit: string;
  full: number;
  mark: string;
  plain: string;
  body: LensBody;
  motion: LensMotion | null;
  release: (() => void) | null;
  leave: (last: boolean) => void;
}

interface LensBody {
  x: number;
  w: number;
  h: number;
  sx: number;
  sy: number;
  rest: number;
  out: number;
  face: number;
  magnify: number;
}

interface Pace {
  gaps: number[];
  level: number;
  start: number;
  hold: number;
  retry: number;
  wait: number;
  stuck: number;
  rising: boolean;
}

interface Frame extends Box {
  m: Matrix;
  edge: number;
}

interface Sheet {
  host: HTMLElement;
  canvas: HTMLCanvasElement;
  ctx: Context;
  page: Page;
  pieces: Set<Piece>;
  bodies: Piece[];
  material: () => Look;
  look: Look;
  light: Spring;
  plate: Plate;
  panes: HTMLElement[];
  outline: (Outline & { id: number; texture: WebGLTexture }) | null;
  root: Box;
  corner: Point | null;
  map: Point & { m: Matrix };
  gain: number;
  bulk: number;
  haze: number;
  body: Box | null;
  frame: Box | null;
  view: Box | null;
  place: string;
  sign: string[];
  covers: Box[];
  visible: boolean;
  shaped: boolean;
  flat: boolean;
  shown: boolean;
  blind: boolean;
  owed: boolean;
  drawn: number;
  inkAt: number;
  inkDue: boolean;
  onPlain: (piece: Piece) => void;
  watch: () => void;
  setOutline: (outline: Outline | null, flat?: boolean) => void;
  scale: number;
  print: Target | null;
  printed: Box | null;
  destroy: () => void;
}
const MAX_PIECES = 16;
const MAX_ITEMS = 8;
const MAX_PIXELS = 8.4e6;
const UNIT: Matrix = [1, 0, 0, 1];
const PACES = [1, 2, 3, 4];

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const times = (m: Matrix, n: Matrix): Matrix => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3]
];

const isUnit = (m: Matrix) => m.every((value, i) => Math.abs(value - UNIT[i]) < 1e-5);

const inverse = (m: Matrix): Matrix => {
  const det = m[0] * m[3] - m[1] * m[2] || 1;
  return [m[3] / det, -m[1] / det, -m[2] / det, m[0] / det];
};

const turned = (angle: number): Matrix => [Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle)];

const grow = (box: Box, by: number): Box => ({ x: box.x - by, y: box.y - by, w: box.w + by * 2, h: box.h + by * 2 });

const overlap = (a: Box, b: Box): Box => {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  return { x, y, w: Math.min(a.x + a.w, b.x + b.w) - x, h: Math.min(a.y + a.h, b.y + b.h) - y };
};

const join = (a: Box, b: Box): Box => {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
};

const meets = (a: Box, b: Box) => a.x < b.x + b.w && a.y < b.y + b.h && a.x + a.w > b.x && a.y + a.h > b.y;

const holds = (a: Box, b: Box) =>
  a.x <= b.x + 0.5 && a.y <= b.y + 0.5 && a.x + a.w >= b.x + b.w - 0.5 && a.y + a.h >= b.y + b.h - 0.5;

const isSameBox = (a: Box, b: Box) =>
  Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.w - b.w) + Math.abs(a.h - b.h) < 0.1;

const spring = (value = 0): Spring => ({ value, speed: 0, target: value });

const settle = (s: Spring, stiffness: number, damping: number, dt: number) => {
  const steps = Math.max(1, Math.ceil(dt / 0.004));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    s.speed += (stiffness * (s.target - s.value) - damping * s.speed) * h;
    s.value += s.speed * h;
  }
  if (Math.abs(s.speed) > 0.002 || Math.abs(s.target - s.value) > 0.0004) return true;
  s.value = s.target;
  s.speed = 0;
  return false;
};

const glide = (now: object, next: object, dt: number) => {
  const values = now as Values;
  let busy = false;
  for (const [name, to] of Object.entries(next as Values)) {
    const gap = typeof to === 'number' ? to - Number(values[name] ?? to) : 0;
    const done = Math.abs(gap) < 0.0015;
    values[name] = done ? to : Number(to) - gap * Math.exp(-dt * 15);
    busy = busy || !done;
  }
  return busy;
};

const gainOf = (m: Matrix) => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) || 1;

const newCanvas = (width = 1, height = 1) => Object.assign(document.createElement('canvas'), { width, height });

let honest: boolean | null = null;

const canRead = () => {
  if (honest !== null) return honest;
  const ctx = newCanvas(4, 4).getContext('2d', { willReadFrequently: true })!;
  ctx.fillStyle = 'rgb(60 143 90)';
  ctx.fillRect(0, 0, 4, 4);
  honest = ctx.getImageData(0, 0, 4, 4).data.every((value, i) => value === [60, 143, 90, 255][i % 4]);
  return honest;
};

const tuckCanvas = (home: Element) => {
  const canvas = newCanvas();
  canvas.style.display = 'none';
  home.append(canvas);
  return canvas;
};

const resizeCanvas = (canvas: HTMLCanvasElement, width: number, height: number) => {
  if (canvas.width === width && canvas.height === height) return false;
  Object.assign(canvas, { width, height });
  return true;
};
const QUAD = `#version 300 es
in vec2 aPosition;
uniform vec2 uSize;
out vec2 vPos;
void main() {
  vPos = (aPosition * 0.5 + 0.5) * uSize;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const FROST = `#version 300 es
precision highp float;
in vec2 vPos;
uniform sampler2D uSource;
uniform vec2 uAxis;
uniform float uSigma;
uniform float uLod;
out vec4 outColor;
void main() {
  float size = dot(vec2(textureSize(uSource, int(uLod))), uAxis);
  float at = dot(vPos, uAxis) * size - 0.5;
  float first = floor(at);
  float sigma = max(uSigma, 0.3);
  float ease = -0.5 / (sigma * sigma);
  int reach = int(ceil(sigma * 1.6));
  float off = first - at - float(reach * 2);
  float a = exp(ease * off * off);
  float rise = exp(ease * (2.0 * off + 1.0));
  float curve = exp(2.0 * ease);
  vec4 color = vec4(0.0);
  float total = 0.0;
  for (int i = -reach; i <= reach; i++) {
    float texel = first + float(i * 2);
    float b = a * rise;
    rise *= curve;
    float weight = a + b;
    float spot = (texel + b / weight + 0.5) / size;
    color += textureLod(uSource, mix(vPos, vec2(spot), uAxis), uLod) * weight;
    total += weight;
    a = b * rise;
    rise *= curve;
  }
  outColor = color / total;
}`;

const TONE = `#version 300 es
precision highp float;
in vec2 vPos;
uniform sampler2D uSource;
uniform mat3 uTone;
uniform float uShift;
uniform float uAlpha;
out vec4 outColor;
void main() {
  vec4 color = texture(uSource, vec2(vPos.x, 1.0 - vPos.y));
  outColor = vec4(clamp(uTone * color.rgb + uShift * color.a, 0.0, color.a), color.a) * uAlpha;
}`;

const BLEND = `#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform sampler2D uOther;
uniform float uAlpha;
out vec4 outColor;
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy);
  outColor = mix(texelFetch(uSource, at, 0), texelFetch(uOther, at, 0), uAlpha);
}`;

const SEEN = `#version 300 es
precision highp float;
uniform sampler2D uSource;
out vec4 outColor;
void main() {
  ivec2 size = textureSize(uSource, 0);
  vec4 most = vec4(0.0);
  float least = 1.0;
  for (int y = 0; y < size.y; y++) {
    for (int x = 0; x < size.x; x++) {
      vec4 color = texelFetch(uSource, ivec2(x, y), 0);
      most = max(most, color);
      least = min(least, color.a);
    }
  }
  bool blank = most.a < 0.001 || (most.r + most.g + most.b < 0.001 && least > 0.5);
  outColor = vec4(blank ? 0.0 : 1.0);
}`;

const PROBE = `#version 300 es
precision highp float;
uniform sampler2D uPlate;
uniform vec4 uSpot[${MAX_PIECES}];
uniform float uLod;
out vec4 outColor;
void main() {
  vec4 spot = uSpot[int(gl_FragCoord.x)];
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 16; i++) {
    vec2 at = (vec2(i % 4, i / 4) + 0.5) / 4.0;
    sum += pow(textureLod(uPlate, spot.xy + spot.zw * at, uLod).rgb, vec3(2.2));
  }
  outColor = vec4(pow(sum / 16.0, vec3(1.0 / 2.2)), 1.0);
}`;

const SHAPE = `
const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);

float swell(float s) {
  float up = clamp((s + 0.615) / 0.708, 0.0, 1.0);
  float down = clamp((s - 0.093) / 0.635, 0.0, 1.0);
  float fall = 1.0 - down * down;
  return up * up * fall * fall * fall * fall;
}

vec3 roundBox(vec2 p, vec2 halfSize, float radius) {
  float limit = min(halfSize.x, halfSize.y);
  float r = min(radius, limit);
  vec2 side = vec2(p.x < 0.0 ? -1.0 : 1.0, p.y < 0.0 ? -1.0 : 1.0);
  vec2 q = abs(p) - halfSize + r;
  vec2 room = clamp((halfSize - r) / max(r * 0.528, 0.001), 0.0, 1.0);
  float dent = r * 0.018;
  if (q.x > 0.0 && q.y > 0.0) {
    float l = length(q);
    vec2 g = q / l;
    vec2 s = g * (1.0 + g * g / 6.0);
    return vec3(l - r + dent * (swell(s.x) * room.x + swell(s.y) * room.y), g * side);
  }
  float a = max(q.x, q.y);
  float k = clamp(-a, 0.001, limit * 0.6);
  float t = max(k - abs(q.x - q.y), 0.0) / k;
  float w = 0.5 * t * t;
  vec2 g = q.x > q.y ? vec2(1.0 - w, w) : vec2(w, 1.0 - w);
  float bulge = q.x > q.y ? swell(q.y / max(r, 0.001)) * room.y : swell(q.x / max(r, 0.001)) * room.x;
  return vec3(a + t * t * t * k / 6.0 - r + dent * bulge, normalize(g) * side);
}

float bendAt(float inside, float bevel, float amount) {
  float u = 1.0 - clamp(inside / bevel, 0.0, 1.0);
  return amount * (1.0 - sqrt(max(1.0 - u * u, 0.0)));
}

vec3 vivid(vec3 color, float amount) {
  return mix(vec3(dot(color, LUMA)), color, amount);
}

float below(float x) {
  return 1.0 / (1.0 + exp(-1.7 * x));
}

vec3 glint(vec3 color, float clear) {
  return clamp(mix(vivid(color, 1.176) * 0.9116 + 0.1471, vivid(color, 1.052) * 1.2665 + 0.2, clear), 0.0, 1.0);
}

float gleam(float depth, float along, float scale) {
  float a = degrees(acos(min(abs(along), 1.0)));
  float near = max(1.0 - a / 80.0, 0.0);
  float far = max(1.0 - a / 52.0, 0.0);
  float sharp = 1.57 * exp(-1.35 * depth) * clamp((1.0 - depth) * scale + 0.5, 0.0, 1.0);
  float soft = 0.4 * pow(max(1.0 - depth / 8.0, 0.0), 2.6);
  return sharp * near * (0.82 + 0.18 * near * near * near) + soft * far;
}

vec3 lamp(vec3 color, float wash, float spot) {
  return mix(mix(color, vivid(color, 1.2) + 0.05, wash), vec3(1.0), spot);
}
`;

const SPLINE = `
vec4 spline(sampler2D map, vec2 uv, float lod) {
  vec2 size = vec2(textureSize(map, int(lod)));
  vec2 p = uv * size - 0.5;
  vec2 f = fract(p);
  p -= f;
  vec2 f2 = f * f;
  vec2 f3 = f2 * f;
  vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0;
  vec2 w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0;
  vec2 w3 = f3 / 6.0;
  vec2 w2 = 1.0 - w0 - w1 - w3;
  vec2 a = w0 + w1;
  vec2 b = w2 + w3;
  vec2 u = (p - 0.5 + w1 / a) / size;
  vec2 v = (p + 1.5 + w3 / b) / size;
  return (textureLod(map, vec2(u.x, u.y), lod) * a.x + textureLod(map, vec2(v.x, u.y), lod) * b.x) * a.y +
    (textureLod(map, vec2(u.x, v.y), lod) * a.x + textureLod(map, vec2(v.x, v.y), lod) * b.x) * b.y;
}
`;

const GLASS = `#version 300 es
precision highp float;
in vec2 vPos;
uniform vec2 uSize;
uniform float uScale;
uniform float uLive;
uniform sampler2D uPlate;
uniform sampler2D uFrosted;
uniform sampler2D uHalf;
uniform sampler2D uFill;
uniform sampler2D uShape;
uniform vec4 uPlateRect;
uniform mat2 uPage;
uniform vec2 uPageOrigin;
uniform vec4 uShapeRect;
uniform int uCount;
uniform int uNear[${MAX_PIECES}];
uniform float uPlain;
uniform vec4 uBox[${MAX_PIECES}];
uniform vec4 uFlex[${MAX_PIECES}];
uniform vec4 uForm[${MAX_PIECES}];
uniform vec4 uMood[${MAX_PIECES}];
uniform vec4 uTint[${MAX_PIECES}];
uniform vec4 uDeep[${MAX_PIECES}];
uniform vec4 uTouch[${MAX_PIECES}];
uniform vec4 uEcho[${MAX_PIECES}];
uniform vec4 uLamp[${MAX_PIECES}];
uniform float uMerge;
uniform float uDensity;
uniform float uZoom;
uniform float uDispersion;
uniform float uHaze;
uniform vec2 uFrost;
uniform float uSaturation;
uniform float uBrightness;
uniform float uShine;
uniform float uShadow;
uniform vec2 uLight;
out vec4 outColor;
${SHAPE}${SPLINE}
float traced(vec2 q, vec2 halfSize) {
  return spline(uShape, q / (2.0 * halfSize * uShapeRect.xy) + 0.5, 0.0).r * 2.0 * halfSize.x;
}

vec3 pieceField(int i, vec2 p) {
  vec4 box = uBox[i];
  vec4 flex = uFlex[i];
  vec2 d = p - box.xy;
  vec2 q = vec2(flex.x * d.x + flex.z * d.y, flex.y * d.x + flex.w * d.y);
  if (uShapeRect.z > 0.0) {
    vec2 e = vec2(1.0, 0.0);
    vec2 g = vec2(traced(q + e.xy, box.zw) - traced(q - e.xy, box.zw), traced(q + e.yx, box.zw) - traced(q - e.yx, box.zw)) * -0.5;
    return vec3(-traced(q, box.zw), flex.x * g.x + flex.y * g.y, flex.z * g.x + flex.w * g.y) / sqrt(max(abs(flex.x * flex.w - flex.y * flex.z), 0.0001));
  }
  vec3 f = roundBox(q, box.zw, uForm[i].x);
  vec2 g = vec2(flex.x * f.y + flex.y * f.z, flex.z * f.y + flex.w * f.z);
  float k = max(length(g), 0.001);
  return vec3(f.x / k, g / k);
}

float spotAt(vec2 at, vec4 touch) {
  vec2 away = at - touch.xy;
  return touch.w * exp(-dot(away, away) / (2.5 * touch.z * touch.z));
}

vec2 localAt(int i, vec2 p) {
  vec4 flex = uFlex[i];
  vec2 d = p - uBox[i].xy;
  return vec2(flex.x * d.x + flex.z * d.y, flex.y * d.x + flex.w * d.y);
}

float outside(vec2 q, vec2 halfSize) {
  vec2 off = abs(q) - halfSize;
  return max(off.x, off.y);
}

float fallAt(vec2 p) {
  float fall = 1e4;
  for (int n = 0; n < uCount; n++) {
    int i = uNear[n];
    vec2 halfSize = uBox[i].zw;
    vec2 q = localAt(i, p);
    if (outside(q, halfSize) > 72.0) continue;
    float gap = roundBox(q, halfSize, uForm[i].x).x;
    if (uShapeRect.z > 0.0) {
      gap = 0.0;
      for (int k = 0; k < 12; k++) {
        vec2 at = q + vec2(cos(float(k) * 2.4), sin(float(k) * 2.4)) * sqrt(float(k) + 0.5) * 3.2;
        gap -= textureLod(uShape, at / (2.0 * halfSize * uShapeRect.xy) + 0.5, 0.0).r * halfSize.x / 6.0;
      }
    }
    fall = min(fall, gap);
  }
  return fall;
}

vec2 toPlate(vec2 p) {
  return (uPage * p + uPageOrigin - uPlateRect.xy) / uPlateRect.zw;
}

vec3 haloAt(vec2 p, float radius) {
  float lod = clamp(floor(log2(max(radius * uDensity, 1.0))), 0.0, 7.0);
  return spline(uPlate, clamp(toPlate(p), 0.0, 1.0), lod).rgb;
}

vec3 stain(vec3 color, vec3 light, vec4 deep) {
  return clamp(mix(deep.rgb, light, mix(vec3(dot(color, LUMA)), color, deep.a)), 0.0, 1.0);
}

float grain(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

void main() {
  vec2 p = vec2(vPos.x, uSize.y - vPos.y);
  vec3 field = vec3(1e4, 0.0, 0.0);
  vec2 center = vec2(0.0);
  vec4 tint = vec4(0.0);
  vec4 deep = vec4(0.0);
  vec3 form = vec3(0.0);
  vec4 mood = vec4(0.0);
  float wash = 0.0;
  float spot = 0.0;
  float mass = 0.0;
  float reach = max(uMerge * 3.0, 0.001);
  float beyond = 1e4;
  int nearest = uNear[0];
  for (int n = 0; n < uCount; n++) {
    int i = uNear[n];
    float apart = outside(localAt(i, p), uBox[i].zw);
    if (apart > max(uMerge * 6.0, 16.0)) {
      if (apart < beyond) nearest = i;
      beyond = min(beyond, apart);
      continue;
    }
    vec3 f = pieceField(i, p);
    float gap = max(reach - abs(field.x - f.x), 0.0) / reach;
    float w = 0.5 * gap * gap;
    bool first = f.x < field.x;
    float d = min(f.x, field.x) - gap * gap * gap * reach / 6.0;
    vec2 g = first ? mix(f.yz, field.yz, w) : mix(field.yz, f.yz, w);
    field = vec3(d, g);
    float share = exp(-max(f.x, 0.0) / max(uMerge * 0.5, 1.0)) * smoothstep(0.0, 0.05, uForm[i].y) + 1e-5;
    if (uLamp[i].x + uTouch[i].w + uEcho[i].w > 0.0) {
      vec2 d = p - uBox[i].xy;
      vec2 at = vec2(uFlex[i].x * d.x + uFlex[i].z * d.y, uFlex[i].y * d.x + uFlex[i].w * d.y);
      float own = clamp(1.0 - f.x * uScale, 0.0, 1.0);
      if (uLamp[i].z > 0.0) {
        vec2 lit = vec2(uLamp[i].y, uBox[i].w);
        float past = roundBox(at + vec2(uBox[i].z - lit.x, 0.0), lit, uForm[i].x).x;
        own *= 1.0 - smoothstep(-0.5, 0.5, past / uLamp[i].z);
      }
      wash = max(wash, uLamp[i].x * own);
      spot = max(spot, min(spotAt(at, uTouch[i]) + spotAt(at, uEcho[i]), 1.0) * own);
    }
    center += uBox[i].xy * share;
    tint += vec4(uTint[i].rgb * uTint[i].a, uTint[i].a) * share;
    deep += uDeep[i] * uTint[i].a * share;
    form += uForm[i].yzw * share;
    mood += uMood[i] * share;
    mass += share;
  }
  if (mass == 0.0) {
    mass = 1.0;
    form = uForm[nearest].yzw;
    mood = uMood[nearest];
  }
  center /= mass;
  tint /= mass;
  deep /= mass;
  form /= mass;
  mood /= mass;
  if (tint.a > 0.0) {
    tint.rgb /= tint.a;
    deep /= tint.a;
  }

  float presence = form.x;
  float veil = mood.x * presence;
  float shade = mood.y;
  float bulk = clamp((mood.z - 64.0) / 96.0, 0.0, 1.0);
  float edge = field.x * uScale;
  float cover = clamp(0.5 - edge, 0.0, 1.0);
  float side = field.y * uLight.y - field.z * uLight.x;
  side *= side;

  vec4 ground = vec4(0.0);
  if (cover < 1.0) {
    if (uShadow > 0.0) {
      float weight = 0.6 * uShadow * veil * mix(0.04, mix(0.4, 0.6, shade), bulk);
      float dropped = max(uShadow * 2.0 - 1.0, 0.0) * mix(0.3, 0.45, shade) * presence;
      float fall = fallAt(p - vec2(0.0, 8.0));
      ground.a = weight * (1.0 - below(fall / mix(2.83, 17.0, bulk))) + dropped * (1.0 - below(fall / mix(9.0, 17.0, bulk)));
      ground.a = min(ground.a, 1.0);
    }
    float rim = clamp(0.5 - edge + 0.5333 * uScale, 0.0, 1.0);
    if (rim > 0.0) {
      float dark = side * smoothstep(0.04, 0.22, side);
      float light = 0.312 + 0.688 * side * (1.1 - 0.1 * side);
      float weight = 0.9 * mix(light, dark, max(shade, 1.0 - mood.x)) * min(uShine, 1.0);
      vec3 page = uLive > 0.5 ? textureLod(uPlate, toPlate(p), 0.0).rgb : vec3(0.5);
      vec3 line = page * (0.0943 + 0.6077 * page) * (1.0 - ground.a);
      float soak = tint.a * (1.0 - shade);
      line = mix(line, stain(mix(page, line, weight), tint.rgb, deep), soak);
      weight = rim * mix(weight, 1.0, soak) * presence;
      ground = vec4(line, 1.0) * weight + ground * (1.0 - weight);
    }
  }

  if (cover <= 0.0) {
    outColor = ground;
    return;
  }

  float inside = max(-field.x, 0.0);
  float lip = clamp(1.0 - inside, 0.0, 1.0);
  float zoom = mix(1.0, uZoom, presence);
  float amount = form.z * presence;
  float shifted = bendAt(inside, form.y, amount);
  float change = bendAt(inside + 1.0 / uScale, form.y, amount) - shifted;
  vec2 shift = -field.yz * shifted;
  vec2 from = center + (p - center) / zoom;
  vec2 uv = toPlate(from);
  vec2 bend = uPage * shift / zoom / uPlateRect.zw;
  float mist = 4.75 * uFrost.x;
  float blur = 1.0 + lip * mist * 0.6 * uScale;
  vec2 dx = uPage * (vec2(1.0 / uScale, 0.0) + field.yz * field.y * change) * blur / zoom / uPlateRect.zw;
  vec2 dy = uPage * (vec2(0.0, -1.0 / uScale) - field.yz * field.z * change) * blur / zoom / uPlateRect.zw;
  vec4 glass = vec4(mix(vec3(0.94), vec3(0.1), shade), 0.0);

  if (uLive > 0.5) {
    vec3 body = vec3(0.0);
    float haze = 0.0;
    if (uHaze > 0.0) {
      float deep = clamp((inside - 1.0) / max(mood.z * 0.5 - 1.0, 1.0), 0.0, 1.0);
      float level = mix(1.43, 7.6 * bulk, veil) * uFrost.x * mix(0.5, 1.0, deep);
      haze = clamp((level * level + uFrost.y * uFrost.y) / (uHaze * uHaze), 0.0, 1.0) * presence;
    }
    if (haze < 0.25 && uPlain > 0.5 && shifted == 0.0 && change == 0.0 && lip == 0.0) {
      body = textureLod(uPlate, uv, 0.0).rgb;
    } else if (haze < 0.25) {
      int taps = uDispersion > 0.0 ? 7 : 1;
      vec3 total = vec3(0.0);
      for (int i = 0; i < taps; i++) {
        float k = taps > 1 ? float(i) - 3.0 : 0.0;
        vec3 weight = taps > 1 ? vec3(max(-k, 0.0) / 6.0, (3.0 - abs(k)) / 9.0, max(k, 0.0) / 6.0) : vec3(1.0);
        body += textureGrad(uPlate, uv + bend * (1.0 + k * 0.08 * uDispersion), dx, dy).rgb * weight;
        total += weight;
      }
      body /= total;
    }
    if (haze > 0.0) {
      float split = 0.24 * uDispersion;
      vec3 mild = vec3(0.0);
      if (haze < 1.0) mild = spline(uHalf, uv + bend, 0.0).rgb;
      if (split > 0.0 && haze < 1.0) {
        mild.r = spline(uHalf, uv + bend * (1.0 - split), 0.0).r;
        mild.b = spline(uHalf, uv + bend * (1.0 + split), 0.0).b;
      }
      if (haze < 0.25) body = mix(body, mild, haze * 4.0);
      else body = mix(mild, spline(uFrosted, uv + bend, 0.0).rgb, (haze - 0.25) / 0.75);
    }
    if (lip > 0.0 && veil > 0.0) {
      float far = bendAt(inside, 16.0 + 16.0 * bulk, 16.0 + 24.0 * bulk);
      body = mix(body, haloAt(p + field.yz * far, mist), 0.6 * lip * veil);
    }
    float fog = uFrost.x * veil;
    if (fog > 0.0) {
      vec3 fill = spline(uFill, uv, 0.0).rgb;
      body = mix(body, fill, 0.5 * fog);
      body = mix(body, mix(max(body, fill), min(body, fill), shade), 0.9 * fog);
    }
    float luma = dot(body, LUMA);
    float cap = mix(1.0, mix(0.94, mix(0.6, 0.35, clamp(bulk * 2.4, 0.0, 1.0)), shade), veil);
    float dim = 1.0 - (1.0 - cap) * luma;
    body = vec3(dim * luma) + pow(dim, 0.77) * (body - luma);
    luma *= dim;
    float white = mix(1.08, mix(1.03, 1.125, shade), veil);
    float black = mix(0.125, mix(0.4, 0.125, shade), veil);
    float keen = mix(1.06, mix(1.2, 1.3, shade), veil) * uSaturation;
    body = clamp(vec3(mix(black, white, luma)) + keen * (body - luma), 0.0, 1.0);
    body = mix(body, vec3(1.0), 0.2 * veil * (1.0 - shade));
    if (bulk > 0.0 && veil > 0.0) {
      float spread = 0.35 * mood.z;
      vec3 wide = haloAt(p + field.yz * bendAt(inside, spread, spread), 1.95 * spread);
      float glow = dot(wide, LUMA);
      vec3 bleed = vec3(mix(mix(0.9, 0.125, shade), mix(1.0, 0.5, shade), glow)) + mix(1.2, 1.0, shade) * (wide - glow);
      float drift = mix(dot(body, LUMA), 1.0 - dot(body, LUMA), shade);
      drift *= drift;
      body = mix(body, bleed, mix(0.5, 0.8, shade) * bulk * veil * drift * drift);
    }
    glass = vec4(body * uBrightness, 1.0);
  } else glass = vec4(glass.rgb, 1.0) * mix(0.16, 0.5, veil);

  float dip = inside + 8.0 * field.z;
  if (dip < 30.0) glass.rgb *= 1.0 - 0.06 * veil * (below(dip / 5.0) - below((dip - 4.0) / 5.0));
  if (tint.a > 0.0) glass = mix(glass, vec4(stain(glass.rgb, tint.rgb, deep), 1.0), tint.a * presence);
  glass = mix(glass, vec4(mix(vec3(0.97), vec3(0.11), shade), 1.0), mood.w * presence);
  glass.rgb = min(glass.rgb, 1.0);
  if (inside < 8.0) {
    float lit = gleam(inside, dot(field.yz, uLight), uScale) * uShine * presence;
    glass.rgb = clamp(glass.rgb + lit * (glint(glass.rgb, 1.0 - veil) - glass.rgb), 0.0, 1.0);
  }
  if (wash + spot > 0.0) glass.rgb = clamp(lamp(glass.rgb, wash, spot), 0.0, 1.0);
  glass.rgb += (grain(gl_FragCoord.xy) - 0.5) / 255.0 * glass.a;

  glass = vec4(clamp(glass.rgb, 0.0, 1.0), glass.a) * cover * smoothstep(0.0, 0.35, presence);
  outColor = glass + ground * (1.0 - glass.a);
}`;

const LENS = `#version 300 es
precision highp float;
in vec2 vPos;
uniform vec2 uSize;
uniform float uScale;
uniform float uLive;
uniform vec2 uOrigin;
uniform sampler2D uPlate;
uniform sampler2D uPrint;
uniform sampler2D uInk;
uniform vec4 uPlateRect;
uniform mat2 uPage;
uniform vec2 uPageOrigin;
uniform vec4 uPrintRect;
uniform vec4 uInkRect;
uniform vec2 uHalf;
uniform vec2 uCenter;
uniform vec4 uBack;
uniform vec2 uHome;
uniform vec4 uTurn;
uniform vec4 uGrid;
uniform vec4 uItems[${MAX_ITEMS}];
uniform int uCount;
uniform vec4 uWarp;
uniform vec4 uBody;
uniform vec4 uReach;
uniform vec2 uSlant;
uniform vec4 uShell;
uniform vec4 uPill;
uniform vec4 uRest;
uniform vec4 uDrop;
uniform float uInkRow;
uniform float uFine;
uniform float uShine;
uniform vec2 uRim;
uniform vec2 uLight;
out vec4 outColor;
${SHAPE}
vec2 turn(vec4 m, vec2 v) {
  return vec2(m.x * v.x + m.z * v.y, m.y * v.x + m.w * v.y);
}

vec4 printAt(vec2 h) {
  vec2 uv = (h - uPrintRect.xy) / uPrintRect.zw;
  vec2 gap = abs(uv - 0.5);
  if (max(gap.x, gap.y) > 0.5) return vec4(0.0);
  return textureLod(uPrint, vec2(uv.x, 1.0 - uv.y), 0.0);
}

vec4 inkAt(vec2 b, float row) {
  vec2 uv = (b - uInkRect.xy) / uInkRect.zw;
  vec2 gap = abs(uv - 0.5);
  if (max(gap.x, gap.y) > 0.5) return vec4(0.0);
  return textureLod(uInk, vec2(uv.x, (uv.y + row) * uInkRow), 0.0);
}

vec3 behind(vec2 q, float bare) {
  vec2 h = uHome + turn(uTurn, q);
  vec4 glass = printAt(h);
  vec3 page = vec3(0.0);
  if (glass.a < 0.999 && uLive > 0.5) {
    vec2 uv = (uPage * h + uPageOrigin - uPlateRect.xy) / uPlateRect.zw;
    page = textureLod(uPlate, uv, 0.0).rgb;
  }
  vec3 color = glass.rgb + page * (1.0 - glass.a);
  if (bare <= 0.0) return color;
  vec4 ink = inkAt(uGrid.xy + uGrid.zw * q, uReach.w) * bare;
  return ink.rgb + color * (1.0 - ink.a);
}

vec4 copyAt(vec2 q) {
  vec2 b = uGrid.xy + uGrid.zw * q;
  vec4 item = vec4(b, 1e4, 1e4);
  float least = 1e9;
  for (int i = 0; i < uCount; i++) {
    float gap = distance(b, uItems[i].xy);
    if (gap >= least) continue;
    least = gap;
    item = uItems[i];
  }
  vec2 off = (b - item.xy) / uWarp.w;
  if (abs(off.x) > item.z || abs(off.y) > item.w) return vec4(0.0);
  return inkAt(item.xy + off, 0.0);
}

vec3 pillOf(vec3 color) {
  vec3 light = vec3(
    dot(color, vec3(1.185, -0.0502, -0.005)),
    dot(color, vec3(-0.0149, 1.15, -0.0051)),
    dot(color, vec3(-0.0149, -0.05, 1.195))
  ) - 0.2;
  vec3 dark = vec3(
    dot(color, vec3(1.13, -0.2361, -0.0237)),
    dot(color, vec3(-0.0701, 0.964, -0.0238)),
    dot(color, vec3(-0.0702, -0.236, 1.176))
  ) - 0.07;
  return clamp(mix(light, dark, uShell.w), 0.0, 1.0);
}

vec3 restAt(vec2 q) {
  if (uRest.y < 0.5) return uPill.rgb;
  vec3 sum = behind(q, uShell.z) * 0.2;
  for (int i = 0; i < 12; i++) {
    float reach = sqrt((float(i) + 0.5) / 12.0);
    float a = float(i) * 2.39996;
    vec2 at = q + vec2(cos(a), sin(a)) * reach * uRest.z * 2.0;
    sum += behind(clamp(at, -uHalf, uHalf), uShell.z) * 0.8 / 12.0;
  }
  return pillOf(sum);
}

vec3 alive(vec3 tone, vec3 under) {
  float high = max(max(tone.r, tone.g), max(tone.b, 0.001));
  float low = min(min(tone.r, tone.g), tone.b);
  float range = high - low;
  float middle = dot(tone, vec3(1.0)) - high - low;
  float turnOf = range > 0.001 ? (middle - low) / range : 0.0;
  float own = 0.5 * low / high;
  vec3 gone = 1.0 - under;
  vec3 rest = 1.0 - tone;
  float still = 1.0 - turnOf;
  float dim = (0.188 - 0.036 * still * still) * dot(gone, rest) / max(dot(rest, vec3(1.0)), 0.001);
  float lift = (0.682 - 0.16 * turnOf) * range / (high * high) * dot(under, tone) / max(dot(tone, vec3(1.0)), 0.001);
  return clamp(mix(tone - dim * (1.0 + tone) - own * gone, tone + lift + own * under, uShell.w), 0.0, 1.0);
}

vec2 leaning(vec3 f, vec2 q) {
  vec2 out2 = q / uHalf;
  return normalize(mix(f.yz, out2 / max(length(out2), 0.001), 0.5));
}

float ringAt(vec2 q) {
  float lift = uBody.w;
  float blur = 1.0 + 2.0 * lift;
  float dip = -roundBox(q - vec2(0.0, 8.0 * lift), uHalf, uHalf.y).x;
  return uShell.x * lift * (below(dip / blur) - below((dip - 4.0 * lift) / blur));
}

float fallAt(vec2 q) {
  float lift = uBody.w;
  if (lift <= 0.0) return 0.0;
  float dip = -roundBox(q - vec2(0.0, 7.0 * lift), uHalf, uHalf.y).x;
  return 0.06 * lift * (1.0 - below(dip / (3.0 * lift)));
}

float outline(float edge) {
  float gap = uRim.x * uBody.w - edge;
  float band = clamp(0.5 + edge * uFine, 0.0, 1.0) - clamp(0.5 - gap * uFine, 0.0, 1.0);
  return band * (1.0 - uRim.y * clamp(gap / max(uBody.w, 0.01), 0.0, 1.0));
}

vec3 shade(vec3 color, vec2 n) {
  float side = sqrt(max(1.0 - pow(dot(n, uLight), 2.0), 0.0));
  float weight = min(uShine, 1.0) * (0.8 + 0.2 * uBody.w) * (1.0 + 1.06 * max(side - 0.5, 0.0));
  return color * (1.0 - weight * (0.6 - 0.4 * color));
}

vec3 whole(vec2 q, vec3 rest) {
  vec3 f = roundBox(q, uHalf, uHalf.y);
  float inside = max(-f.x, 0.0);
  float within = clamp(0.5 - f.x * uFine, 0.0, 1.0);
  vec3 color = rest;
  if (within > 0.0) {
    vec2 a = q - f.yz * bendAt(inside, uBody.y, uBody.x);
    vec3 g = roundBox(a, uHalf, uHalf.y);
    vec2 b = a + leaning(g, a) * bendAt(max(-g.x, 0.0), uWarp.y, uWarp.x);
    color = behind(b, max(uShell.z, clamp(0.5 + roundBox(b, uHalf, uHalf.y).x * uFine, 0.0, 1.0)));
    if (uRest.y > 0.5) color = mix(color, pillOf(color), uRest.x);
    color = mix(color, rest, uRest.x * mix(uPill.a, 1.0, uRest.y));
    color = mix(color, vec3(1.0), uShell.y);
  }
  float solid = max(within, uRest.x * uPill.a * (1.0 - uRest.y));
  if (solid < 1.0) color = mix(behind(q, 1.0), color, solid);
  color *= 1.0 - ringAt(q);
  color = mix(color, shade(color, f.yz), outline(f.x));
  if (within <= 0.0) return color;
  vec2 b = q - f.yz * bendAt(inside, uReach.y, uReach.x);
  float fall = fallAt(b) * within;
  if (uShell.z > 0.5) return color * (1.0 - fall);
  vec3 h = roundBox(b, uHalf, uHalf.y);
  vec4 ink = copyAt(b - leaning(h, b) * bendAt(max(-h.x, 0.0), uReach.z, uWarp.z)) * within;
  if (ink.a > 0.0) {
    if (uRest.w > 0.5) ink.rgb = alive(min(ink.rgb / ink.a, 1.0), color) * ink.a;
    color = ink.rgb + color * (1.0 - ink.a);
  }
  return color * (1.0 - fall);
}

void main() {
  vec2 p = uOrigin + vec2(vPos.x, uSize.y - vPos.y);
  vec2 q = turn(uBack, p - uCenter);
  vec3 f = roundBox(q, uHalf, uHalf.y);
  float cover = clamp(0.5 - f.x * uFine, 0.0, 1.0);
  float lift = uBody.w;
  vec4 ground = vec4(0.0);
  if (cover < 1.0 && uDrop.x > 0.0) {
    ground.a = uDrop.x * below(-roundBox(q - vec2(0.0, uDrop.z), uHalf, uHalf.y).x / uDrop.y);
  }
  if (cover < 1.0 && lift > 0.0) {
    ground.a = max(ground.a, ringAt(q));
    float weight = outline(f.x);
    if (weight > 0.0) {
      ground = vec4(shade(behind(q, 1.0) * (1.0 - ground.a), f.yz), 1.0) * weight + ground * (1.0 - weight);
    }
  }
  if (cover <= 0.0) {
    outColor = ground;
    return;
  }

  float inside = max(-f.x, 0.0);
  vec3 rest = uRest.x > 0.0 ? restAt(q) : vec3(0.0);
  vec3 color = whole(q, rest);
  float split = lift * clamp(1.0 - inside / (uReach.x + 0.45), 0.0, 1.0);
  if (split > 0.0 && uBody.z > 0.0) {
    vec2 slide = vec2(1.1415 * dot(f.zy, uSlant), dot(f.yz, vec2(uSlant.x, -uSlant.y)) / 1.1415) * uBody.z;
    vec3 fan = vec3(0.0, color.g / 3.0, 0.0);
    for (int i = -3; i <= 3; i++) {
      if (i == 0) continue;
      float k = float(i);
      fan += whole(q + slide * k / 3.0, rest) * vec3(max(k, 0.0) / 6.0, (3.0 - abs(k)) / 9.0, max(-k, 0.0) / 6.0);
    }
    color = mix(color, fan, split);
  }

  float shine = gleam(inside, dot(f.yz, uLight), uFine) * uShine * lift * lift;
  color = min(color, 1.0);
  color = clamp(color + shine * (glint(color, 0.0) - color), 0.0, 1.0);
  outColor = vec4(color, 1.0) * cover + ground * (1.0 - cover);
}`;
const LENGTH = /^-?[\d.]+px$/;
const SIDES = ['Top', 'Right', 'Bottom', 'Left'] as const;
const CORNERS = [
  'borderTopLeftRadius',
  'borderTopRightRadius',
  'borderBottomRightRadius',
  'borderBottomLeftRadius'
] as const;
const VECTOR_STYLES = [
  'color',
  'fill',
  'stroke',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-dasharray',
  'stroke-dashoffset',
  'opacity',
  'fill-opacity',
  'stroke-opacity',
  'fill-rule',
  'stop-color',
  'stop-opacity',
  'display'
];

const SPOTS: Record<string, string> = { left: '0%', top: '0%', center: '50%', right: '100%', bottom: '100%' };

const px = (value?: string | null) => parseFloat(value || '') || 0;
const lengthOf = (value: string, full: number) => {
  if (!value.startsWith('calc')) return value.endsWith('%') ? (px(value) / 100) * full : px(value);
  let sum = 0;
  for (const [, sign, size, unit] of value.matchAll(/([-+]?)\s*([\d.]+)(px|%)/g)) {
    sum += Number(sign + size) * (unit === '%' ? full / 100 : 1);
  }
  return sum;
};
const isClear = (color?: string | null) =>
  !color || color === 'transparent' || /^rgba\(.*, 0\)$/.test(color) || /\/ 0\)$/.test(color);
const vendor = (style: CSSStyleDeclaration, name: string) =>
  style.getPropertyValue(name) || style.getPropertyValue(`-webkit-${name}`);
const clipsText = (style: CSSStyleDeclaration) => (style.webkitBackgroundClip || style.backgroundClip) === 'text';

const splitTop = (text: string, mark = ',') => {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      do i = text.indexOf('"', i + 1);
      while (text[i - 1] === '\\');
      if (i < 0) break;
    } else if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (c === mark && !depth) {
      parts.push(text.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(text.slice(start).trim());
  return parts.filter(Boolean);
};

const spotOf = (text: string) => {
  const parts = splitTop(text, ' ');
  while (parts.length < 2) parts.push('50%');
  if (/top|bottom/.test(parts[0]) || /left|right/.test(parts[1])) parts.reverse();
  return parts.map(part => SPOTS[part] || part);
};

const photos = new Map<string, Photo>();

const isLocal = (url: string) => {
  try {
    return new URL(url, location.href).origin === location.origin;
  } catch {
    return true;
  }
};

const loadPhoto = (url: string, owner?: Element) => {
  const photo: Photo = { image: new Image(), ready: false, failed: false };
  const { image } = photo;
  const finish = (state: 'ready' | 'failed') => () => {
    photo[state] = true;
    misses.loads++;
    engine.pages.forEach(page => (!owner || page.root.contains(owner)) && notice(page, [owner || page.root]));
  };
  if (/^https?:/.test(url) && !isLocal(url)) image.crossOrigin = 'anonymous';
  image.onload = finish('ready');
  image.onerror = finish('failed');
  image.src = url;
  return photo;
};

const fetchPhoto = (url: string) => {
  const photo = photos.get(url) || loadPhoto(url);
  photos.delete(url);
  photos.set(url, photo);
  if (photos.size > 80) photos.delete(photos.keys().next().value!);
  return photo;
};

const isReadable = (node: HTMLImageElement | HTMLVideoElement) => {
  const url = node.currentSrc || node.src;
  return !url || /^(data|blob):/.test(url) || node.crossOrigin !== null || isLocal(url);
};

const films = new WeakMap<Element, Film>();
const glances = new Map<boolean, Context>();

const glanceAt = (source: HTMLCanvasElement, readable: boolean) => {
  const ctx = glances.get(readable) || newCanvas(128, 128).getContext('2d', { willReadFrequently: readable })!;
  glances.set(readable, ctx);
  ctx.globalCompositeOperation = 'copy';
  ctx.imageSmoothingQuality = 'medium';
  ctx.drawImage(source, 0, 0, 128, 128);
  return ctx;
};

const hasPixels = (source: HTMLCanvasElement) => {
  const { data } = glanceAt(source, true).getImageData(0, 0, 128, 128);
  const isInk = (value: number, i: number) => i % 4 < 3 && value > 0;
  const isClear = (value: number, i: number) => i % 4 === 3 && value < 128;
  return data.some(isInk) || (data.some(isClear) && data.some(value => value > 0));
};

const readsFast = () => 'mozInnerScreenX' in window;

const isLasting = (node: HTMLCanvasElement) => {
  if (node.getContext('2d')) return true;
  const gl = (node.getContext('webgl2') || node.getContext('webgl')) as WebGLRenderingContext | null;
  return Boolean(gl?.getContextAttributes()?.preserveDrawingBuffer);
};

const newFilm = (): Film => {
  const [kept, fresh] = [0, 1].map(() => newCanvas().getContext('2d')!);
  return { kept, fresh, known: false, lasting: false, turn: 0, due: 0 };
};

const keepFrame = (node: HTMLCanvasElement, stage: Stage | null) => {
  const film = films.get(node) || newFilm();
  films.set(node, film);
  if (film.lasting || film.turn === engine.turn) return;
  film.turn = engine.turn;
  const fit = Math.min(1, Math.sqrt(MAX_PIXELS / (node.width * node.height)));
  const w = Math.max(1, Math.round(node.width * fit));
  const h = Math.max(1, Math.round(node.height * fit));
  const swap = () => Object.assign(film, { kept: film.fresh, fresh: film.kept });
  if (resizeCanvas(film.fresh.canvas, w, h)) {
    film.fresh.drawImage(film.kept.canvas, 0, 0, w, h);
    swap();
    resizeCanvas(film.fresh.canvas, w, h);
  }
  try {
    Object.assign(film.fresh, { globalCompositeOperation: 'copy', imageSmoothingEnabled: true });
    film.fresh.drawImage(node, 0, 0, w, h);
    if (stage && !readsFast()) stage.develop(film, glanceAt(film.fresh.canvas, false).canvas);
    else if (hasPixels(film.fresh.canvas)) swap();
    if (film.known || performance.now() < film.due) return;
    film.due = performance.now() + 250;
    if (!hasPixels(film.kept.canvas)) return;
    Object.assign(film, { known: true, lasting: isLasting(node) });
  } catch {
    film.lasting = true;
  }
  if (film.lasting) [film.kept, film.fresh].forEach(({ canvas }) => resizeCanvas(canvas, 1, 1));
};

const lastFrame = (node: HTMLCanvasElement) => {
  if (!node.width || !node.height) return null;
  if (!inStage(node)) keepFrame(node, engine.stage);
  const film = films.get(node);
  return film && !film.lasting ? film.kept.canvas : node;
};

const misses = { count: 0, loads: 0, lost: 0 };

const FACE = [
  'backgroundColor',
  'backgroundImage',
  'backgroundPosition',
  'backgroundSize',
  'borderColor',
  'borderRadius',
  'borderWidth',
  'boxShadow',
  'clipPath',
  'color',
  'filter',
  'mixBlendMode',
  'objectFit',
  'objectPosition',
  'outline',
  'visibility'
] as const;

const prints = new WeakMap<HTMLImageElement, Print>();

const shelf = new Map<string, Promise<ImageBitmap>>();

const developed = (url: string) => {
  const print =
    shelf.get(url) ||
    fetch(url, { cache: 'force-cache' })
      .then(reply => reply.blob())
      .then(blob => createImageBitmap(blob));
  shelf.delete(url);
  shelf.set(url, print);
  if (shelf.size > 4) shelf.delete(shelf.keys().next().value!);
  return print;
};

const printOf = (node: HTMLImageElement, alpha: number) => {
  const { naturalWidth: w, naturalHeight: h } = node;
  const url = node.currentSrc || node.src;
  const known = prints.get(node);
  if (known?.url === url) return known.source || (alpha < 0.25 ? null : node);
  if ((alpha > 0.1 && !shelf.has(url)) || w * h < 2.5e5) return node;
  const print: Print = { url, source: null };
  const finish = (source: Media) => {
    print.source = source;
    engine.pages.forEach(page => page.root.contains(node) && notice(page, [node]));
  };
  prints.set(node, print);
  developed(url).then(
    bitmap => finish(bitmap.width === w && bitmap.height === h ? bitmap : node),
    () => finish(node)
  );
  return null;
};

const mediaSource = (node: Element, alpha = 1): Media | null => {
  if (node instanceof HTMLImageElement) {
    if (!node.complete || !node.naturalWidth) return null;
    if (isReadable(node)) return printOf(node, alpha);
    const photo = fetchPhoto(node.currentSrc || node.src);
    return photo.ready ? photo.image : null;
  }
  if (node instanceof HTMLVideoElement) return node.readyState > 1 && isReadable(node) ? node : null;
  return node instanceof HTMLCanvasElement ? lastFrame(node) : null;
};

const naturalSize = (source: Media) => {
  if (source instanceof HTMLImageElement) return [source.naturalWidth, source.naturalHeight];
  if (source instanceof HTMLVideoElement) return [source.videoWidth, source.videoHeight];
  return [source.width, source.height];
};

const drawFitted = (ctx: Context, source: Media, style: CSSStyleDeclaration, { x, y, w, h }: Box) => {
  const [nw, nh] = naturalSize(source);
  const fit = style.objectFit || 'fill';
  if (fit === 'fill' || !nw || !nh) {
    ctx.drawImage(source, x, y, w, h);
    return;
  }
  const contain = Math.min(w / nw, h / nh);
  let scale = contain;
  if (fit === 'cover') scale = Math.max(w / nw, h / nh);
  else if (fit !== 'contain') scale = fit === 'none' ? 1 : Math.min(1, contain);
  const [across, down] = spotOf(style.objectPosition);
  const left = lengthOf(across, w - nw * scale);
  const top = lengthOf(down, h - nh * scale);
  const sx = Math.max(0, -left / scale);
  const sy = Math.max(0, -top / scale);
  const sw = Math.min(nw - sx, w / scale);
  const sh = Math.min(nh - sy, h / scale);
  ctx.drawImage(source, sx, sy, sw, sh, x + Math.max(0, left), y + Math.max(0, top), sw * scale, sh * scale);
};

const readStops = (parts: string[], size: number) => {
  const stops: Stop[] = [];
  for (const part of parts) {
    const [color, ...places] = splitTop(part, ' ');
    if (/^[\d.-]+(%|px|deg)?$/.test(color)) continue;
    if (!places.length) stops.push({ color, at: NaN });
    for (const place of places) {
      stops.push({ color, at: place.endsWith('deg') ? px(place) / 360 : lengthOf(place, size) / size });
    }
  }
  if (!stops.length) return stops;
  stops[0].at ||= 0;
  const end = stops[stops.length - 1];
  if (Number.isNaN(end.at)) end.at = 1;
  for (let i = 1, last = 0; i < stops.length; i++) {
    const to = stops[i].at;
    if (Number.isNaN(to)) continue;
    const from = stops[last].at;
    for (let j = last + 1; j < i; j++) stops[j].at = from + ((to - from) * (j - last)) / (i - last);
    last = i;
  }
  return stops;
};

const repeatStops = (stops: Stop[]) => {
  const first = stops[0].at;
  const last = stops[stops.length - 1].at;
  const span = last - first;
  if (span < 0.002) return stops;
  const start = Math.floor(-first / span);
  const turns = Array.from({ length: Math.ceil((1 - last) / span) - start + 1 }, (_, i) => (start + i) * span);
  return turns.flatMap(by => stops.map(({ color, at }) => ({ color, at: at + by })));
};

const addStops = (gradient: CanvasGradient, stops: Stop[], space: string) => {
  let from = 0;
  stops.forEach(({ color, at }, i) => {
    const to = Math.max(from, clamp(at));
    for (let k = 1; k < 8 && space && i; k++) {
      const blend = `color-mix(in ${space}, ${stops[i - 1].color} ${100 - k * 12.5}%, ${color})`;
      gradient.addColorStop(mix(from, to, k / 8), blend);
    }
    let paint = color;
    if (isClear(color)) {
      const near = [stops[i - 1], stops[i + 1]].find(other => other && !isClear(other.color));
      const channels = near?.color
        .match(/^rgba?\(([^)]+)\)/)?.[1]
        .split(',')
        .slice(0, 3);
      if (channels) paint = `rgba(${channels.join(',')},0)`;
    }
    gradient.addColorStop(to, paint);
    from = to;
  });
  return gradient;
};

const linearFill = (ctx: Context, parts: string[], { x, y, w, h }: Box, space: string, density: number): Fill => {
  const [head] = parts;
  let dx = 0;
  let dy = 1;
  if (/^(to |[\d.-]+(deg|rad|turn))/.test(head)) {
    parts.shift();
    if (head.startsWith('to ')) {
      const across = Number(head.includes('right')) - Number(head.includes('left'));
      const down = Number(head.includes('bottom')) - Number(head.includes('top'));
      dx = across && down ? across * h : across;
      dy = across && down ? down * w : down;
    } else {
      let angle = (px(head) * Math.PI) / 180;
      if (head.endsWith('turn')) angle = px(head) * Math.PI * 2;
      else if (head.endsWith('rad')) angle = px(head);
      dx = Math.sin(angle);
      dy = -Math.cos(angle);
    }
  }
  const norm = Math.hypot(dx, dy) || 1;
  dx /= norm;
  dy /= norm;
  const reach = (Math.abs(w * dx) + Math.abs(h * dy)) / 2;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const stops = readStops(parts, reach * 2);
  const start = { x: cx - dx * reach, y: cy - dy * reach };
  if (!density) {
    const gradient = ctx.createLinearGradient(start.x, start.y, cx + dx * reach, cy + dy * reach);
    return { paint: addStops(gradient, stops, space) };
  }
  const first = stops[0].at;
  const span = Math.max(stops[stops.length - 1].at - first, 1e-4);
  const wide = Math.ceil(clamp(span * reach * 2 * density, 1, 4096));
  const tile = newCanvas(wide, 1).getContext('2d')!;
  const once = stops.map(({ color, at }) => ({ color, at: (at - first) / span }));
  tile.fillStyle = addStops(tile.createLinearGradient(0, 0, wide, 0), once, space);
  tile.fillRect(0, 0, wide, 1);
  const paint = ctx.createPattern(tile.canvas, 'repeat')!;
  const k = (span * reach * 2) / wide;
  const from = first * reach * 2;
  paint.setTransform(new DOMMatrix([dx * k, dy * k, -dy * k, dx * k, start.x + dx * from, start.y + dy * from]));
  return { paint };
};

const radialFill = (
  ctx: Context,
  parts: string[],
  center: Point,
  { x, y, w, h }: Box,
  space: string,
  repeats: boolean
): Fill => {
  const shape = /^(circle|ellipse|closest|farthest|at |[\d.]+(px|%))/.test(parts[0]) ? parts.shift() || '' : '';
  const size = shape
    .replace(/at .*$/, '')
    .replace(/circle|ellipse/g, '')
    .trim();
  const near = size.startsWith('closest');
  const pick = near ? Math.min : Math.max;
  let rx = pick(Math.abs(center.x - x), Math.abs(x + w - center.x));
  let ry = pick(Math.abs(center.y - y), Math.abs(y + h - center.y));
  if (/^[\d.]/.test(size)) {
    const [across, down = across] = size.split(' ');
    rx = lengthOf(across, w);
    ry = lengthOf(down, h);
  } else if (shape.startsWith('circle')) {
    rx = ry = size.endsWith('side') ? pick(rx, ry) : Math.hypot(rx, ry);
  } else if (!size.endsWith('side')) {
    rx *= Math.SQRT2;
    ry *= Math.SQRT2;
  }
  rx = Math.max(rx, 0.01);
  const squash = Math.max(ry, 0.01) / rx;
  let stops = readStops(parts, rx);
  if (repeats) {
    const far = Math.max(rx, Math.hypot(w, h / squash));
    stops = repeatStops(stops.map(({ color, at }) => ({ color, at: (at * rx) / far })));
    rx = far;
  }
  return { paint: addStops(ctx.createRadialGradient(0, 0, 0, 0, 0, rx), stops, space), center, squash };
};

const readGradient = (ctx: Context, text: string, box: Box, scale: number): Fill => {
  const kind = text.slice(0, text.indexOf('('));
  const body = text.slice(text.indexOf('(') + 1, -1);
  const [method = '', , named] = body.match(/^([^,(]*?)\bin ([\w-]+( \w+ hue)?)/) || [];
  const space = named || (/\b(ok)?(lab|lch)\(|\bcolor\(/.test(body) ? 'oklab' : '');
  const parts = splitTop(body.slice(method.length));
  if (method) parts.unshift(...[method.replace(/\bin [\w-]+( \w+ hue)?/, '').trim()].filter(Boolean));
  const [head] = parts;
  const repeats = kind.includes('repeating');
  if (kind.endsWith('linear-gradient')) return linearFill(ctx, parts, box, space, repeats ? scale : 0);
  const [across, down] = spotOf(head.match(/at ([^,]+)$/)?.[1] || '');
  const center = { x: box.x + lengthOf(across, box.w), y: box.y + lengthOf(down, box.h) };
  if (!kind.endsWith('conic-gradient')) return radialFill(ctx, parts, center, box, space, repeats);
  if (/^(from|at) /.test(head)) parts.shift();
  const from = px(head.match(/from ([\d.-]+)deg/)?.[1]);
  const gradient = ctx.createConicGradient(((from - 90) * Math.PI) / 180, center.x, center.y);
  const stops = readStops(parts, 1);
  return { paint: addStops(gradient, repeats ? repeatStops(stops) : stops, space) };
};

const gradientFill = (ctx: Context, text: string, box: Box, scale: number) => {
  try {
    return readGradient(ctx, text, box, scale);
  } catch {
    return null;
  }
};

const fillGradient = (ctx: Context, text: string, box: Box, scale: number) => {
  const fill = gradientFill(ctx, text, box, scale);
  if (!fill) return;
  const { paint, center = { x: 0, y: 0 }, squash = 1 } = fill;
  const { x, y, w, h } = box;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.translate(center.x, center.y);
  ctx.scale(1, squash);
  ctx.fillStyle = paint;
  ctx.fillRect(x - center.x, (y - center.y) / squash, w, h / squash);
  ctx.restore();
};

const layerSize = (size: string, photo: Photo | null, w: number, h: number) => {
  const { naturalWidth: nw = 0, naturalHeight: nh = 0 } = photo?.image || {};
  const ratio = nw && nh ? nw / nh : w / h;
  if (size === 'cover' || size === 'contain') {
    if (!photo) return [w, h];
    const wide = w / h > ratio === (size === 'cover') ? w : h * ratio;
    return [wide, wide / ratio];
  }
  const [across, down = 'auto'] = splitTop(size, ' ');
  const wide = across === 'auto' ? w : lengthOf(across, w);
  const tall = down === 'auto' ? h : lengthOf(down, h);
  if (!photo || (across !== 'auto' && down !== 'auto')) return [wide, tall];
  if (across === 'auto' && down === 'auto') return [nw || w, nh || h];
  return across === 'auto' ? [tall * ratio, tall] : [wide, wide / ratio];
};

const paintLayers = (ctx: Context, style: LayerStyle, home: Box, area: Box, scale: number, view?: Box) => {
  const layers = splitTop(style.backgroundImage);
  const pick = (value: string | undefined, i: number) => {
    const list = splitTop(value || '');
    return list[i % list.length] || '';
  };
  for (let i = layers.length - 1; i >= 0; i--) {
    const layer = layers[i];
    const url = layer.match(/^url\("?([\s\S]*?)"?\)$/)?.[1].replace(/\\(.)/g, '$1');
    if (!url && !layer.includes('gradient(')) continue;
    const photo = url ? fetchPhoto(url) : null;
    if (photo && !photo.ready) continue;
    const frame = view && pick(style.backgroundAttachment, i) === 'fixed' ? view : home;
    const [tw, th] = layerSize(pick(style.backgroundSize, i), photo, frame.w, frame.h);
    if (tw < 0.5 || th < 0.5) continue;
    const [across, down] = spotOf(pick(style.backgroundPosition, i));
    const x = frame.x + lengthOf(across, frame.w - tw);
    const y = frame.y + lengthOf(down, frame.h - th);
    const draw = (to: Context, left: number, top: number) => {
      if (photo) to.drawImage(photo.image, left, top, tw, th);
      else fillGradient(to, layer, { x: left, y: top, w: tw, h: th }, scale);
    };
    const repeat = pick(style.backgroundRepeat, i);
    if (repeat === 'no-repeat' || holds({ x, y, w: tw, h: th }, area)) {
      draw(ctx, x, y);
      continue;
    }
    const row = repeat === 'repeat-x';
    const column = repeat === 'repeat-y';
    const tile = newCanvas(Math.max(1, Math.round(tw * scale)), Math.max(1, Math.round(th * scale)));
    const tiled = tile.getContext('2d')!;
    tiled.scale(tile.width / tw, tile.height / th);
    draw(tiled, 0, 0);
    const pattern = ctx.createPattern(tile, 'repeat')!;
    pattern.setTransform(new DOMMatrix([tw / tile.width, 0, 0, th / tile.height, x, y]));
    ctx.fillStyle = pattern;
    ctx.fillRect(column ? x : area.x, row ? y : area.y, column ? tw : area.w, row ? th : area.h);
  }
};

const cornersOf = (style: CSSStyleDeclaration, w: number, h: number, inset = 0) =>
  CORNERS.map(name => {
    const [across, down = across] = (style[name] || '0px').split(' ');
    return { x: Math.max(0, lengthOf(across, w) - inset), y: Math.max(0, lengthOf(down, h) - inset) };
  });

const roundPath = (to: Context | Path2D, x: number, y: number, w: number, h: number, radii: Point[]) => {
  if ('roundRect' in to && radii.some(radius => radius.x > 0)) to.roundRect(x, y, w, h, radii);
  else to.rect(x, y, w, h);
};

const borderOf = (style: CSSStyleDeclaration) =>
  SIDES.map(side => (style[`border${side}Style`] === 'none' ? 0 : px(style[`border${side}Width`])));

const innerPath = (style: CSSStyleDeclaration, w: number, h: number) => {
  const [top, right, bottom, left] = borderOf(style);
  const path = new Path2D();
  roundPath(path, left, top, w - left - right, h - top - bottom, cornersOf(style, w, h, Math.max(top, left)));
  return path;
};

const ringPath = (style: CSSStyleDeclaration, w: number, h: number) => {
  const [top, right, bottom, left] = SIDES.map(side => px(style[`border${side}Width`]) + px(style[`padding${side}`]));
  const path = new Path2D();
  path.rect(0, 0, w, h);
  roundPath(path, left, top, w - left - right, h - top - bottom, cornersOf(style, w, h, Math.max(top, left)));
  return path;
};

const clipPathOf = (value: string, w: number, h: number): { path: Path2D; rule: CanvasFillRule } => {
  const kind = value.slice(0, value.indexOf('('));
  const body = value.slice(value.indexOf('(') + 1, value.lastIndexOf(')'));
  const rule = /^\s*evenodd/.test(body) ? 'evenodd' : 'nonzero';
  if (kind === 'path') return { path: new Path2D(body.slice(body.indexOf('"') + 1, body.lastIndexOf('"'))), rule };
  const path = new Path2D();
  if (kind === 'polygon') {
    for (const point of splitTop(body)) {
      const [x, y] = splitTop(point, ' ');
      if (y) path.lineTo(lengthOf(x, w), lengthOf(y, h));
    }
    path.closePath();
  } else if (kind === 'inset') {
    const [edges, round = '0px'] = body.split(' round ');
    const [top, right = top, bottom = top, left = right] = splitTop(edges, ' ');
    const x = lengthOf(left, w);
    const y = lengthOf(top, h);
    const radius = lengthOf(splitTop(round, ' ')[0], Math.min(w, h));
    const wide = Math.max(0, w - x - lengthOf(right, w));
    const tall = Math.max(0, h - y - lengthOf(bottom, h));
    roundPath(path, x, y, wide, tall, Array(4).fill({ x: radius, y: radius }));
  } else {
    const [size, at = ''] = body.split('at ');
    const [across, down] = spotOf(at);
    const cx = lengthOf(across, w);
    const cy = lengthOf(down, h);
    const near = [Math.min(cx, w - cx), Math.min(cy, h - cy)];
    const sizes = splitTop(size, ' ');
    const [rx, ry = rx] = (sizes.length ? sizes : ['']).map((part, i) => {
      const given = /^(calc|[\d.])/.test(part);
      if (kind === 'circle') return given ? lengthOf(part, Math.hypot(w, h) / Math.SQRT2) : Math.min(...near);
      return given ? lengthOf(part, i ? h : w) : near[i];
    });
    path.ellipse(cx, cy, Math.max(0, rx), Math.max(0, ry), 0, 0, Math.PI * 2);
  }
  return { path, rule };
};

const SAME = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const GRAY = [0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722];
const SEPIA = [0.393, 0.769, 0.189, 0.349, 0.686, 0.168, 0.272, 0.534, 0.131];
const SPIN = [-0.213, -0.715, 0.928, 0.143, 0.14, -0.283, -0.787, 0.715, 0.072];

const TONES: Record<string, (value: number) => [number[], number?]> = {
  brightness: value => [SAME.map(k => k * value)],
  contrast: value => [SAME.map(k => k * value), (1 - value) / 2],
  invert: value => [SAME.map(k => k * (1 - 2 * value)), value],
  saturate: value => [SAME.map((k, i) => mix(GRAY[i], k, value))],
  grayscale: value => [SAME.map((k, i) => mix(k, GRAY[i], value))],
  sepia: value => [SAME.map((k, i) => mix(k, SEPIA[i], value))],
  'hue-rotate': value => {
    const angle = (value * Math.PI) / 180;
    return [GRAY.map((k, i) => k + Math.cos(angle) * (SAME[i] - k) + Math.sin(angle) * SPIN[i])];
  }
};

const readTone = (filter: string) => {
  const tone: Tone = { blur: 0, matrix: SAME, shift: 0, alpha: 1, shadows: [] };
  for (const part of splitTop(filter, ' ')) {
    const name = part.slice(0, part.indexOf('('));
    const body = part.slice(part.indexOf('(') + 1, -1);
    const value = lengthOf(body, 1);
    if (name === 'blur') tone.blur = Math.hypot(tone.blur, value);
    else if (name === 'drop-shadow') tone.shadows.push(body);
    else if (name === 'opacity') tone.alpha *= value;
    const [m, shift = 0] = TONES[name]?.(value) || [];
    if (!m) continue;
    const before = tone.matrix;
    tone.matrix = m.map((_, i) => {
      const row = i - (i % 3);
      return m[row] * before[i % 3] + m[row + 1] * before[(i % 3) + 3] + m[row + 2] * before[(i % 3) + 6];
    });
    tone.shift = tone.shift * (m[0] + m[1] + m[2]) + shift;
  }
  return tone;
};

const shadowsOf = (value: string) =>
  splitTop(value).map(shadow => {
    const parts = splitTop(shadow, ' ');
    const [x = 0, y = 0, blur = 0, spread = 0] = parts.filter(part => LENGTH.test(part)).map(px);
    const color = parts.find(part => !LENGTH.test(part) && part !== 'inset');
    return { x, y, blur, spread, color: color || '', inset: parts.includes('inset') };
  });

const shadowReach = (style: CSSStyleDeclaration) => {
  if (style.boxShadow === 'none') return 1;
  return Math.max(
    1,
    ...shadowsOf(style.boxShadow).map(({ x, y, blur, spread }) => Math.abs(x) + Math.abs(y) + blur + Math.abs(spread))
  );
};

const castShadow = (ctx: Context, color: string, blur: number, x: number, y: number) => {
  const { a, b, c, d } = ctx.getTransform();
  ctx.shadowColor = color;
  ctx.shadowBlur = blur * Math.sqrt(Math.abs(a * d - b * c));
  ctx.shadowOffsetX = a * x + c * y;
  ctx.shadowOffsetY = b * x + d * y;
};

const traceShadows = (ctx: Context, style: CSSStyleDeclaration, w: number, h: number, radii: Point[]) => {
  for (const { x, y, blur, spread, color, inset } of shadowsOf(style.boxShadow).reverse()) {
    if (inset || isClear(color) || (!blur && !spread && !x && !y)) continue;
    ctx.save();
    ctx.beginPath();
    ctx.rect(-4000, -4000, w + 8000, h + 8000);
    roundPath(ctx, 0, 0, w, h, radii);
    ctx.clip('evenodd');
    castShadow(ctx, color, blur, x + 12000, y);
    const wider = radii.map(radius => ({
      x: radius.x && Math.max(0, radius.x + spread),
      y: radius.y && Math.max(0, radius.y + spread)
    }));
    ctx.beginPath();
    roundPath(ctx, -12000 - spread, -spread, w + spread * 2, h + spread * 2, wider);
    ctx.fill();
    ctx.restore();
  }
};

const paintInsets = (ctx: Context, style: CSSStyleDeclaration, w: number, h: number) => {
  const [top, right, bottom, left] = borderOf(style);
  const radii = cornersOf(style, w, h, Math.max(top, left));
  for (const { x, y, blur, spread, color, inset } of shadowsOf(style.boxShadow).reverse()) {
    if (!inset || isClear(color)) continue;
    const thin = radii.map(radius => ({ x: Math.max(0, radius.x - spread), y: Math.max(0, radius.y - spread) }));
    const [wide, tall] = [w - left - right - spread * 2, h - top - bottom - spread * 2];
    ctx.save();
    ctx.clip(innerPath(style, w, h));
    castShadow(ctx, color, blur, x + 12000, y);
    ctx.beginPath();
    ctx.rect(-16000, -4000, w + 8000, h + 8000);
    if (wide > 0 && tall > 0) roundPath(ctx, left + spread - 12000, top + spread, wide, tall, thin);
    ctx.fill('evenodd');
    ctx.restore();
  }
};

const casts = new Map<string, HTMLCanvasElement | null>();

const castOf = (key: string, w: number, h: number, scale: number, paint: (ctx: Context) => void) => {
  const known = casts.get(key);
  const wide = Math.ceil(w * scale);
  const tall = Math.ceil(h * scale);
  if (known === undefined && wide * tall < 6e5) casts.set(key, null);
  if (casts.size > 16) casts.delete(casts.keys().next().value!);
  if (known !== null) return known;
  const ctx = newCanvas(wide, tall).getContext('2d')!;
  ctx.scale(scale, scale);
  paint(ctx);
  casts.set(key, ctx.canvas);
  return ctx.canvas;
};

const paintShadows = (ctx: Context, style: CSSStyleDeclaration, w: number, h: number, radii: Point[]) => {
  if (shadowsOf(style.boxShadow).every(({ inset, color }) => inset || isClear(color))) return;
  const { a, b, c, d } = ctx.getTransform();
  const scale = Math.sqrt(Math.abs(a * d - b * c));
  const pad = Math.ceil(shadowReach(style));
  const corners = radii.map(({ x, y }) => `${x} ${y}`).join();
  const key = [style.boxShadow, corners, w.toFixed(2), h.toFixed(2), scale.toFixed(3)].join('|');
  const cast = castOf(key, w + pad * 2, h + pad * 2, scale, to => {
    to.translate(pad, pad);
    traceShadows(to, style, w, h, radii);
  });
  if (cast) ctx.drawImage(cast, -pad, -pad, cast.width / scale, cast.height / scale);
  else traceShadows(ctx, style, w, h, radii);
};

const paintBorder = (ctx: Context, style: CSSStyleDeclaration, w: number, h: number, radii: Point[]) => {
  const [top, right, bottom, left] = borderOf(style);
  if (!(top || right || bottom || left)) return;
  if (top === right && top === bottom && top === left && style.borderTopColor === style.borderBottomColor) {
    if (isClear(style.borderTopColor)) return;
    ctx.beginPath();
    if (/dashed|dotted/.test(style.borderTopStyle)) {
      const dot = style.borderTopStyle === 'dotted';
      ctx.save();
      Object.assign(ctx, { lineWidth: top, lineCap: dot ? 'round' : 'butt', strokeStyle: style.borderTopColor });
      ctx.setLineDash(dot ? [0.01, top * 2] : [top * 2, top * 2]);
      roundPath(ctx, top / 2, top / 2, w - top, h - top, cornersOf(style, w, h, top / 2));
      ctx.stroke();
      ctx.restore();
      return;
    }
    roundPath(ctx, 0, 0, w, h, radii);
    roundPath(ctx, top, top, w - top * 2, h - top * 2, cornersOf(style, w, h, top));
    ctx.fillStyle = style.borderTopColor;
    ctx.fill('evenodd');
    return;
  }
  const edge = (color: string, x: number, y: number, wide: number, tall: number) => {
    if (!wide || !tall || isClear(color)) return;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, wide, tall);
  };
  edge(style.borderTopColor, 0, 0, w, top);
  edge(style.borderBottomColor, 0, h - bottom, w, bottom);
  edge(style.borderLeftColor, 0, 0, left, h);
  edge(style.borderRightColor, w - right, 0, right, h);
};

const ringOf = ({ outlineStyle, outlineWidth }: CSSStyleDeclaration) =>
  /^(none|auto)?$/.test(outlineStyle || '') ? 0 : px(outlineWidth);

const paintOutline = (ctx: Context, style: CSSStyleDeclaration, w: number, h: number, radii: Point[]) => {
  const width = ringOf(style);
  if (!width || isClear(style.outlineColor)) return;
  const gap = px(style.outlineOffset);
  const trace = (by: number) => {
    const wider = radii.map(({ x, y }) => ({ x: x && Math.max(0, x + by), y: y && Math.max(0, y + by) }));
    roundPath(ctx, -by, -by, w + by * 2, h + by * 2, wider);
  };
  ctx.beginPath();
  trace(gap + width);
  trace(gap);
  ctx.fillStyle = style.outlineColor;
  ctx.fill('evenodd');
};

const paintBox = (
  ctx: Context,
  style: CSSStyleDeclaration,
  w: number,
  h: number,
  scale: number,
  { source = null as Media | null, view = undefined as Box | undefined, bare = clipsText(style) } = {}
) => {
  const radii = cornersOf(style, w, h);
  const image = style.backgroundImage !== 'none' && !bare;
  if (style.boxShadow !== 'none') paintShadows(ctx, style, w, h, radii);
  if (!isClear(style.backgroundColor) && !bare) {
    ctx.beginPath();
    roundPath(ctx, 0, 0, w, h, radii);
    ctx.fillStyle = style.backgroundColor;
    ctx.fill();
  }
  if (image || source) {
    const [top, right, bottom, left] = borderOf(style);
    ctx.save();
    ctx.beginPath();
    roundPath(ctx, 0, 0, w, h, radii);
    ctx.clip();
    if (image) {
      const home = { x: left, y: top, w: w - left - right, h: h - top - bottom };
      paintLayers(ctx, style, home, { x: 0, y: 0, w, h }, scale, view);
    }
    if (source) {
      const x = left + px(style.paddingLeft);
      const y = top + px(style.paddingTop);
      const wide = w - x - right - px(style.paddingRight);
      const tall = h - y - bottom - px(style.paddingBottom);
      drawFitted(ctx, source, style, { x, y, w: wide, h: tall });
    }
    ctx.restore();
  }
  if (style.boxShadow.includes('inset')) paintInsets(ctx, style, w, h);
  paintBorder(ctx, style, w, h, radii);
  paintOutline(ctx, style, w, h, radii);
};

const applyTone = (ctx: Context, tone: Tone, scale: number) => {
  if (!tone.blur && tone.alpha === 1 && tone.matrix === SAME) return;
  const { width, height } = ctx.canvas;
  const done = engine.stage!.tone(ctx.canvas, tone, tone.blur * scale);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'copy';
  ctx.drawImage(done, 0, 0, width, height, 0, 0, width, height);
  ctx.restore();
};

const toneBehind = (ctx: Context, filter: string, style: CSSStyleDeclaration, w: number, h: number, scale: number) => {
  const { a, b, c, d, e, f } = ctx.getTransform();
  const { width, height } = ctx.canvas;
  const tone = readTone(filter);
  const wide = Math.abs(a) * w + Math.abs(c) * h;
  const tall = Math.abs(b) * w + Math.abs(d) * h;
  const box = { x: e + (a * w + c * h - wide) / 2, y: f + (b * w + d * h - tall) / 2, w: wide, h: tall };
  const seen = overlap(grow(box, tone.blur * 3 * scale), { x: 0, y: 0, w: width, h: height });
  if (seen.w < 1 || seen.h < 1) return;
  const x = Math.floor(seen.x);
  const y = Math.floor(seen.y);
  const copy = newCanvas(Math.ceil(seen.x + seen.w) - x, Math.ceil(seen.y + seen.h) - y).getContext('2d')!;
  copy.drawImage(ctx.canvas, -x, -y);
  applyTone(copy, tone, scale);
  ctx.save();
  ctx.beginPath();
  roundPath(ctx, 0, 0, w, h, cornersOf(style, w, h));
  ctx.clip();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(copy.canvas, x, y);
  ctx.restore();
  resizeCanvas(copy.canvas, 0, 0);
};

const readLines = (node: Text, range: Range, space: string, isNear: (rect: DOMRect) => boolean) => {
  const lines: { text: string; rect: DOMRect }[] = [];
  const text = node.data;
  range.selectNodeContents(node);
  const rects = [...range.getClientRects()];
  if (!rects.some(isNear)) return lines;
  if (rects.length === 1) {
    return [{ text: /pre|break-spaces/.test(space) ? text : text.replace(/\s+/g, ' '), rect: rects[0] }];
  }
  const add = (start: number, end: number, gap: string) => {
    range.setStart(node, start);
    range.setEnd(node, end);
    const [rect, more] = range.getClientRects();
    if (!rect) return;
    if (more && end - start > 1) {
      for (let i = start; i < end; i++) add(i, i + 1, i === start ? gap : '');
      return;
    }
    const line = lines[lines.length - 1];
    if (line && Math.abs(line.rect.top - rect.top) < rect.height * 0.4) {
      const left = Math.min(line.rect.left, rect.left);
      line.text += gap + text.slice(start, end);
      line.rect = new DOMRect(left, line.rect.top, Math.max(line.rect.right, rect.right) - left, line.rect.height);
    } else lines.push({ text: text.slice(start, end), rect });
  };
  const words = [...text.matchAll(/\S+/g)].map(({ index, 0: word }) => [index, index + word.length]);
  for (let i = 0; i < words.length; i += 40) {
    const some = words.slice(i, i + 40);
    range.setStart(node, some[0][0]);
    range.setEnd(node, some[some.length - 1][1]);
    if (words.length < 40 || [...range.getClientRects()].some(isNear))
      for (const [start, end] of some) add(start, end, ' ');
  }
  return lines;
};

const caseOf = (text: string, mode: string) => {
  if (mode === 'uppercase') return text.toUpperCase();
  if (mode === 'lowercase') return text.toLowerCase();
  if (mode === 'capitalize') return text.replace(/(^|\s)\S/g, letter => letter.toUpperCase());
  return text;
};

const rises = new Map<string, { rise: number; tall: number }>();

const faceName = ({ fontStyle, fontWeight, fontSize, fontFamily }: CSSStyleDeclaration) => {
  const own = /^(-apple-system|system-ui|blinkmac)/i.test(fontFamily) && Number(fontWeight) >= 550;
  return `${fontStyle} ${own ? Math.max(Number(fontWeight), 600) : fontWeight} ${fontSize} ${fontFamily}`;
};

const measureRise = (style: CSSStyleDeclaration) => {
  const line = document.createElement('div');
  const foot = document.createElement('span');
  const text = document.createTextNode('x');
  line.style.cssText = 'position:absolute;left:0;top:0;white-space:nowrap';
  foot.style.cssText = 'display:inline-block;width:0;height:0';
  Object.assign(line.style, {
    fontStyle: style.fontStyle,
    fontWeight: style.fontWeight,
    fontSize: style.fontSize,
    fontFamily: style.fontFamily
  });
  line.append(text, foot);
  engine.desk!.append(line);
  const range = document.createRange();
  range.selectNodeContents(text);
  const { top, height } = range.getBoundingClientRect();
  const rise = foot.getBoundingClientRect().bottom - top;
  line.remove();
  return { rise, tall: height };
};

const baselineOf = (style: CSSStyleDeclaration, h: number) => {
  const face = `${faceName(style)} ${window.devicePixelRatio}`;
  const known = rises.get(face) || measureRise(style);
  rises.set(face, known);
  return (h - known.tall) / 2 + known.rise;
};

const paintText = (
  ctx: Context,
  raw: string,
  style: CSSStyleDeclaration,
  w: number,
  h: number,
  { fill = null, room = 0 }: { fill?: Fill['paint'] | null; room?: number } = {}
) => {
  const ink = style.webkitTextFillColor || style.color;
  const thread = px(style.webkitTextStrokeWidth);
  if (!fill && !thread && isClear(ink)) return;
  const spacing = px(style.letterSpacing);
  const spaced = 'letterSpacing' in ctx;
  const baseline = baselineOf(style, h);
  ctx.font = faceName(style);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.direction = style.direction === 'rtl' ? 'rtl' : 'ltr';
  if (spaced) ctx.letterSpacing = `${spacing}px`;
  if ('fontVariantCaps' in ctx) ctx.fontVariantCaps = (style.fontVariantCaps || 'normal') as CanvasFontVariantCaps;
  const measure = (value: string) => ctx.measureText(value).width + (spaced ? 0 : spacing * value.length);
  const miss = (value: string) => (w ? Math.abs(measure(value) - w) : -value.length);
  let text = [raw, raw.trimStart(), raw.trimEnd(), raw.trim()].reduce((best, value) =>
    miss(value) < miss(best) ? value : best
  );
  if (room) {
    let kept = text.length;
    while (kept > 1 && measure(`${text.slice(0, kept)}\u2026`) > room) kept--;
    text = `${text.slice(0, kept)}\u2026`;
    w = 0;
  }
  const print = (value: string, x: number, at: number) => {
    if (fill || !isClear(ink)) ctx.fillText(value, x, at);
    if (!thread) return;
    Object.assign(ctx, { lineWidth: thread, lineJoin: 'miter', strokeStyle: style.webkitTextStrokeColor });
    ctx.strokeText(value, x, at);
  };
  const { b, c, d, f } = ctx.getTransform();
  const snap = (at: number) => (b || c ? at : (Math.round(d * at + f) - f) / d);
  const y = snap(baseline);
  ctx.fillStyle = fill || ink;
  if (style.textShadow !== 'none') {
    const [shadow] = shadowsOf(style.textShadow);
    castShadow(ctx, shadow.color, shadow.blur, shadow.x, shadow.y);
  }
  const width = measure(text);
  const apart = w && (style.textAlign === 'justify' || px(style.wordSpacing)) && text.includes(' ');
  if (apart || (spacing && !spaced)) {
    const pieces = apart ? text.split(/(?<= )/) : [...text];
    const extra = apart ? (w - width) / (pieces.length - 1) : 0;
    let x = 0;
    for (const piece of pieces) {
      print(piece, x, y);
      x += measure(piece) + extra;
    }
  } else if (width > 0) {
    const stretch = w ? w / width : 1;
    const off = Math.abs(stretch - 1);
    ctx.save();
    if (off > 0.002 && off < 0.2) ctx.scale(stretch, 1);
    print(text, 0, y);
    ctx.restore();
  }
  const size = px(style.fontSize);
  const thick = px(style.textDecorationThickness) || Math.max(1, size / 10);
  const gap = px(style.textUnderlineOffset) || Math.max(1, Math.ceil(thick / 2));
  const rule = (at: number) => {
    const from = snap(y + at);
    ctx.fillStyle = isClear(style.textDecorationColor) ? ink : style.textDecorationColor;
    ctx.fillRect(0, from, w || width, snap(from + thick) - from);
  };
  if (style.textDecorationLine.includes('underline')) rule(gap);
  if (style.textDecorationLine.includes('line-through')) rule(size * -0.3);
};

interface Drawing {
  key: string;
  photo: Photo;
  last: HTMLImageElement | null;
  torn: boolean;
}

const vectors = new WeakMap<Element, Drawing>();
const drawings = new Map<string, Drawing>();

const paintKey = (node: Element) => {
  const { color, fill, stroke, strokeWidth, opacity, display } = getComputedStyle(node);
  return [color, fill, stroke, strokeWidth, opacity, display].join();
};

const linksOf = ({ attributes }: Element) =>
  [...attributes].flatMap(({ name, value }) =>
    /href$/.test(name) ? [value] : [...value.matchAll(/url\(["']?(#[^"')]+)["']?\)/g)].map(([, link]) => link)
  );

const gatherLinks = (copy: Element, home: Document | ShadowRoot) => {
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
  let torn = false;
  const seek = (root: Element) => {
    for (const link of [root, ...root.querySelectorAll('*')].flatMap(linksOf)) {
      if (link[0] !== '#') torn ||= !link.startsWith('data:');
      const id = link.slice(1);
      if (link[0] !== '#' || [copy, defs].some(node => node.querySelector(`[id="${CSS.escape(id)}"]`))) continue;
      const twin = home.getElementById(id)?.cloneNode(true) as Element | undefined;
      torn ||= !twin;
      if (!twin) continue;
      defs.append(twin);
      seek(twin);
    }
  };
  seek(copy);
  if (defs.childElementCount) copy.prepend(defs);
  return torn;
};

const isTorn = (node: Element) => {
  const known = vectors.get(node);
  return !known || known.torn || known.photo.failed;
};

const vectorSource = (node: Element, style: CSSStyleDeclaration, w: number, h: number) => {
  const inner = [...node.querySelectorAll('*')].slice(0, 24).map(paintKey);
  const key = [node.outerHTML, style.color, style.fill, style.stroke, ...inner, Math.round(w), Math.round(h)].join('|');
  const known = vectors.get(node);
  const last = known?.photo.ready ? known.photo.image : known?.last || null;
  if (known?.key === key) return last;
  const drawn = drawings.get(key);
  if (drawn?.photo.ready) {
    drawings.delete(key);
    drawings.set(key, drawn);
    vectors.set(node, drawn);
    return drawn.photo.image;
  }
  const copy = node.cloneNode(true) as Element;
  const from = [node, ...node.querySelectorAll('*')];
  const to = [copy, ...copy.querySelectorAll('*')];
  if (from.length < 240) {
    from.forEach((source, i) => {
      const computed = getComputedStyle(source);
      to[i].removeAttribute('class');
      to[i].removeAttribute('style');
      for (const name of VECTOR_STYLES) {
        const value = computed
          .getPropertyValue(name)
          .replace(/url\(["']?[^"')#]*#/g, 'url(#')
          .replace(/["']\)/g, ')');
        if (value && (i || name !== 'opacity')) to[i].setAttribute(name, value);
      }
    });
  }
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  copy.setAttribute('width', String(w));
  copy.setAttribute('height', String(h));
  if (!copy.getAttribute('viewBox')) copy.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const torn = gatherLinks(copy, node.getRootNode() as Document | ShadowRoot);
  const markup = encodeURIComponent(new XMLSerializer().serializeToString(copy));
  const fresh = { key, photo: loadPhoto(`data:image/svg+xml;charset=utf-8,${markup}`, node), last, torn };
  vectors.set(node, fresh);
  drawings.set(key, fresh);
  if (drawings.size > 80) drawings.delete(drawings.keys().next().value!);
  return last;
};
const SKIPPED = /^(SCRIPT|STYLE|LINK|META|TITLE|HEAD|NOSCRIPT|TEMPLATE|AUDIO|BR|WBR)$/;
const SEALED = /^(IFRAME|OBJECT|EMBED)$/;
const BLENDS: Record<string, string> = { normal: 'source-over', 'plus-lighter': 'lighter' };
const TURNS = ['transform', 'translate', 'rotate', 'scale', 'filter', 'perspective'] as const;

const zooms = () => 'currentCSSZoom' in document.documentElement;

const matrixOf = (style: CSSStyleDeclaration) => {
  let m: Matrix | null = null;
  const add = (next: Matrix) => {
    m = m ? times(m, next) : next;
  };
  const { rotate, scale, transform, zoom } = style;
  if (zoom && zoom !== '1' && Number(zoom) > 0 && zooms()) add([Number(zoom), 0, 0, Number(zoom)]);
  if (rotate && rotate !== 'none') add(turned((px(rotate.split(' ').pop()) * Math.PI) / 180));
  if (scale && scale !== 'none') {
    const [x, y = x] = scale.split(' ').map(Number);
    add([x, 0, 0, y]);
  }
  if (transform && transform !== 'none') {
    const { a, b, c, d } = new DOMMatrixReadOnly(transform);
    add([a, b, c, d]);
  }
  return m as Matrix | null;
};

const unturn = (m: Matrix, w: number, h: number) => {
  const [a, b, c, d] = m.map(Math.abs);
  const det = a * d - b * c;
  if (Math.abs(det) < 0.05) return [w / (a + c), h / (b + d)];
  return [Math.max(1, (d * w - c * h) / det), Math.max(1, (a * h - b * w) / det)];
};

const isTurned = (style: CSSStyleDeclaration) => TURNS.some(name => (style[name] || 'none') !== 'none');

const isEffect = (style: CSSStyleDeclaration, mask: string) =>
  style.opacity !== '1' ||
  isTurned(style) ||
  style.mixBlendMode !== 'normal' ||
  style.isolation === 'isolate' ||
  mask !== 'none' ||
  (style.clipPath || 'none') !== 'none' ||
  (vendor(style, 'backdrop-filter') || 'none') !== 'none' ||
  /transform|opacity|filter|perspective/.test(style.willChange) ||
  /layout|paint|strict|content/.test(style.contain);

const paintsOf = (style: CSSStyleDeclaration) =>
  [
    !isClear(style.backgroundColor),
    style.backgroundImage !== 'none',
    style.boxShadow !== 'none',
    borderOf(style).some(Boolean)
  ].filter(Boolean).length;

const maskOf = (style: CSSStyleDeclaration) => vendor(style, 'mask-image') || 'none';

const inStage = (node: Element) => node.closest('[data-glass-stage]') !== null;

const isRaised = (node: Element) =>
  node === document.fullscreenElement ||
  ((node.tagName === 'DIALOG' || node.hasAttribute('popover')) &&
    [':modal', ':popover-open'].some(name => CSS.supports(`selector(${name})`) && node.matches(name)));

const canvasOwner = () => {
  const { documentElement: page, body } = document;
  const { backgroundColor, backgroundImage } = getComputedStyle(page);
  return isClear(backgroundColor) && backgroundImage === 'none' ? body : page;
};

const readPage = (
  page: Pick<Page, 'root' | 'reaches' | 'bald' | 'movers'>,
  areas: Map<Sheet, Box>,
  glasses: Map<Element, Sheet>
) => {
  const { root, reaches, bald, movers } = page;
  const origin = root.getBoundingClientRect();
  const dots = window.devicePixelRatio || 1;
  const snap = (value: number) => Math.round(value * dots) / dots;
  const range = document.createRange();
  const top = document.documentElement;
  const whole = root === top;
  const fixes = !CSS.supports('-webkit-touch-callout', 'none');
  const view: Box = { x: -origin.left, y: -origin.top, w: top.clientWidth, h: top.clientHeight };
  const loosened = whole ? [root, getComputedStyle(root).overflowX === 'visible' ? document.body : root] : [];
  const owner = whole ? canvasOwner() : null;
  const shared = [...areas.keys()].every(({ host }) => root.contains(host) || host.contains(root));
  const raised: (Item | Mark)[][] = [];
  const ground: PaintState = {
    m: turnOf(parentOf(root)),
    style: getComputedStyle(root),
    alpha: 1,
    spill: 0,
    ink: true,
    aligned: false,
    pinned: false,
    clips: [],
    effects: [],
    owner: null,
    anchor: (x, y) => ({ x, y }),
    textFill: null
  };

  let span: Box | null = null;
  let hits = 0;
  let restless = false;

  const isWithin = (box: Box) => [...areas.values()].some(area => meets(box, area));

  const isNear = ({ left, top: up, width, height }: DOMRect) => {
    const box = { x: left - origin.left, y: up - origin.top, w: width, h: height };
    const near = isWithin(box);
    if (near) hits++;
    else span = span ? join(span, box) : box;
    return near;
  };

  const recall = (node: Element, { left, top: up, width, height }: DOMRect, run: () => void) => {
    const home = { x: left - origin.left, y: up - origin.top, w: width, h: height };
    const past = reaches.get(node);
    const known = past && isSameBox(past.home, home) ? past.span : null;
    const outer = span;
    const before = hits;
    if (restless) {
      run();
      return;
    }
    if (known && !isWithin(grow(known, 80))) {
      span = outer ? join(outer, known) : known;
      return;
    }
    span = null;
    run();
    if (span && hits === before) reaches.set(node, { home, span });
    else reaches.delete(node);
    span = outer && span ? join(outer, span) : outer || span;
  };

  const place = (rect: DOMRect, m: Matrix, w: number, h: number): Place => {
    const flat = m === UNIT;
    const x = (flat ? snap(rect.left) : rect.left) - origin.left;
    const y = (flat ? snap(rect.top) : rect.top) - origin.top;
    const right = (flat ? snap(rect.right) : rect.right) - origin.left;
    const bottom = (flat ? snap(rect.bottom) : rect.bottom) - origin.top;
    const size = flat ? { w: right - x, h: bottom - y } : { w, h };
    return { x, y, right, bottom, cx: (x + right) / 2, cy: (y + bottom) / 2, m, ...size };
  };

  const anchorIn =
    ({ cx, cy, w, h, m }: Place, style: CSSStyleDeclaration) =>
    (x: number, y: number) => {
      const dx = x + px(style.borderLeftWidth) - w / 2;
      const dy = y + px(style.borderTopWidth) - h / 2;
      return { x: cx + m[0] * dx + m[2] * dy, y: cy + m[1] * dx + m[3] * dy };
    };

  const dress = (
    state: PaintState,
    style: CSSStyleDeclaration,
    mask: string,
    box: Place,
    plain = false
  ): PaintState => {
    const alpha = plain ? 1 : Number(style.opacity);
    const mode = plain ? 'normal' : style.mixBlendMode;
    const blend = (BLENDS[mode] || mode) as GlobalCompositeOperation;
    const tone = plain || style.filter === 'none' ? null : readTone(style.filter);
    const cut = style.clipPath || 'none';
    const masked = mask !== 'none';
    const hollow = masked && /exclude|subtract|xor|source-out/.test(vendor(style, 'mask-composite'));
    const clips = [...state.clips];
    if (/^(path|polygon|inset|circle|ellipse)\(/.test(cut)) clips.push({ box, ...clipPathOf(cut, box.w, box.h) });
    if (hollow) clips.push({ box, path: ringPath(style, box.w, box.h), rule: 'evenodd' });
    const effect: Effect = {
      alpha,
      blend,
      tone,
      mask: masked && !hollow ? { box, image: mask, style } : null,
      clips: tone ? clips : [],
      active: alpha < 1 || blend !== 'source-over' || (masked && !hollow) || Boolean(tone),
      isolates: false
    };
    const depth = state.effects.length;
    if (depth > 1 && blend !== 'source-over') state.effects[depth - 1].isolates = true;
    const cast = tone?.shadows.map(shadow => shadowsOf(shadow)[0]) || [];
    const spill = cast.reduce((most, { x, y, blur }) => Math.max(most, Math.abs(x) + Math.abs(y) + blur), 0);
    return {
      ...state,
      alpha: state.alpha * alpha,
      spill: state.spill + (tone?.blur || 0) * 3 + spill,
      clips: tone ? [] : clips,
      effects: [...state.effects, effect]
    };
  };

  const add = (
    entries: (Item | Mark)[],
    node: Element,
    state: PaintState,
    box: Place,
    draw: Item['draw'],
    { pad = 1, live = false, sealed = false, plain = false, murky = false } = {}
  ) => {
    const reach = grow({ x: box.x, y: box.y, w: box.right - box.x, h: box.bottom - box.y }, pad + state.spill);
    entries.push({ node: state.owner || node, state, box, draw, live, sealed, plain, murky, reach });
  };

  const addText = (node: Text, state: PaintState, entries: (Item | Mark)[]) => {
    const { m, style, textFill } = state;
    const cut = m === UNIT && style.textOverflow === 'ellipsis' && style.overflowX !== 'visible';
    const edge = cut
      ? node.parentElement!.getBoundingClientRect().right - px(style.paddingRight) - px(style.borderRightWidth)
      : Infinity;
    for (const { text, rect } of readLines(node, range, style.whiteSpace, isNear)) {
      if (!rect.width || !isNear(rect)) continue;
      const [w, h] = unturn(m, rect.width, rect.height);
      const box = place(rect, m, w, h);
      if (m === UNIT) {
        const cx = rect.left - origin.left + rect.width / 2;
        const cy = rect.top - origin.top + rect.height / 2;
        Object.assign(box, { cx, cy, w: rect.width, h: rect.height });
      }
      const words = caseOf(text, style.textTransform);
      const room = rect.right > edge + 0.5 ? Math.max(1, edge - rect.left) : 0;
      const draw = (ctx: Context) => paintText(ctx, words, style, box.w, box.h, { fill: textFill?.(ctx, box), room });
      add(entries, node.parentElement!, state, box, draw, { plain: true });
    }
  };

  const addField = (node: HTMLElement, state: PaintState, box: Place, entries: (Item | Mark)[]) => {
    const { style } = state;
    const { type, value: typed, placeholder = '' } = node as HTMLInputElement;
    const value = node instanceof HTMLSelectElement ? node.selectedOptions[0]?.label || '' : typed;
    if (/checkbox|radio|range|color|file/.test(type)) {
      if (vendor(style, 'appearance') !== 'none') add(entries, node, state, box, () => misses.lost++);
      return;
    }
    if (!(value || placeholder) || type === 'hidden') return;
    const line = px(style.lineHeight) || px(style.fontSize) * 1.2;
    const top = node.tagName === 'TEXTAREA' ? px(style.paddingTop) : (box.h - line) / 2;
    add(entries, node, state, box, ctx => {
      ctx.beginPath();
      ctx.rect(0, 0, box.w, box.h);
      ctx.clip();
      ctx.translate(px(style.paddingLeft) + px(style.borderLeftWidth), top);
      ctx.globalAlpha *= value ? 1 : 0.55;
      paintText(ctx, (type === 'password' ? '•'.repeat(value.length) : value) || placeholder, style, 0, line);
    });
  };

  const addBox = (node: HTMLElement, state: PaintState, box: Place, entries: (Item | Mark)[]) => {
    const { style } = state;
    const tag = node.tagName;
    const vector = tag === 'svg';
    const media = tag === 'IMG' || tag === 'VIDEO' || tag === 'CANVAS';
    const locked =
      (node instanceof HTMLVideoElement && !isReadable(node)) ||
      (node instanceof HTMLImageElement && !isReadable(node) && fetchPhoto(node.currentSrc || node.src).failed);
    const sealed = SEALED.test(tag) || locked;
    const filter = vendor(style, 'backdrop-filter') || 'none';
    const behind = filter !== 'none' && !glasses.has(node);
    const bare = clipsText(style) || (whole && (node === root || node === owner));
    const ring = ringOf(style);
    const paints = paintsOf(style) + Number(media || vector) + Number(ring > 0);
    if (paints || sealed || behind) {
      const still = fixes && style.backgroundAttachment.includes('fixed');
      const frame = still ? { ...view, x: view.x - box.x, y: view.y - box.y } : undefined;
      const draw = (ctx: Context, scale: number) => {
        const source = vector ? vectorSource(node, style, box.w, box.h) : mediaSource(node, state.alpha);
        if (media && !source) misses.count++;
        if (vector && isTorn(node)) misses.lost++;
        if (vector && !source) return;
        if (behind) toneBehind(ctx, filter, style, box.w, box.h, scale);
        paintBox(ctx, style, box.w, box.h, scale, { source, view: frame, bare });
      };
      const live = tag === 'VIDEO' ? !(node as HTMLVideoElement).paused : tag === 'CANVAS' && !inStage(node);
      const plain = paints < 2 && !behind;
      add(entries, node, still ? { ...state, pinned: true } : state, box, draw, {
        pad: Math.max(shadowReach(style), ring + px(style.outlineOffset)),
        live,
        sealed,
        plain,
        murky: behind
      });
    }
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag)) addField(node, state, box, entries);
    return media || vector;
  };

  const addGlyph = (
    name: string,
    node: HTMLElement,
    look: CSSStyleDeclaration,
    state: PaintState,
    flow: (Item | Mark)[]
  ) => {
    const words = look.content.match(/^"([\s\S]+)"$/)?.[1] || '';
    if (state.m !== UNIT || look.visibility === 'hidden' || !(words.trim() || paintsOf(look))) return;
    const first = name === '::before';
    range.selectNodeContents(node);
    const near = [...range.getClientRects()].filter(rect => rect.width > 0);
    const beside = near[first ? 0 : near.length - 1];
    const home = node.getBoundingClientRect();
    palette ??= newCanvas().getContext('2d', { willReadFrequently: true })!;
    palette.font = faceName(look);
    const w = px(look.width) || palette.measureText(words).width;
    const left = home.left + px(state.style.paddingLeft) + px(state.style.borderLeftWidth);
    const top = home.top + px(state.style.paddingTop) + px(state.style.borderTopWidth);
    const tall = home.height - (top - home.top) - px(state.style.paddingBottom) - px(state.style.borderBottomWidth);
    const h = px(look.height) || beside?.height || tall;
    const gap = state.aligned ? px(state.style.columnGap) : 0;
    const x = !beside
      ? left
      : first
        ? beside.left - px(look.marginRight) - gap - w
        : beside.right + px(look.marginLeft) + gap;
    const y = beside ? beside.top + (beside.height - h) / 2 : top + (tall - h) / 2;
    const rect = new DOMRect(x, y, w, h);
    if (!w || !h || !isNear(rect)) return;
    const box = place(rect, UNIT, w, h);
    const own = { ...state, style: look };
    if (paintsOf(look))
      add(flow, node, own, box, (ctx, scale) => paintBox(ctx, look, w, h, scale), { pad: shadowReach(look) });
    if (words.trim()) add(flow, node, own, box, ctx => paintText(ctx, words, look, 0, h), { plain: true });
  };

  const addPseudo = (name: string, node: HTMLElement, state: PaintState, flow: (Item | Mark)[], stack: Layer[]) => {
    const look = getComputedStyle(node, name);
    if (!look.content || /^(none|normal)$/.test(look.content) || look.display === 'none') return false;
    const fixed = look.position === 'fixed';
    if (look.opacity === '0') return true;
    if (!fixed && look.position !== 'absolute') {
      addGlyph(name, node, look, state, flow);
      return true;
    }
    const outer = (size: string, sides: string[]) =>
      px(size) + (look.boxSizing === 'border-box' ? 0 : sides.reduce((sum, side) => sum + px(side), 0));
    const w = outer(look.width, [look.paddingLeft, look.paddingRight, look.borderLeftWidth, look.borderRightWidth]);
    const h = outer(look.height, [look.paddingTop, look.paddingBottom, look.borderTopWidth, look.borderBottomWidth]);
    if (!w || !h) return true;

    const turn = matrixOf(look);
    const parent = fixed ? UNIT : state.m;
    const m = turn ? times(parent, turn) : parent;
    const [ox, oy] = look.transformOrigin.split(' ').map(px);
    const [a, b, c, d] = turn || UNIT;
    const moved = look.transform === 'none' ? { e: 0, f: 0 } : new DOMMatrixReadOnly(look.transform);
    const [across = '0', down = '0'] = look.translate && look.translate !== 'none' ? splitTop(look.translate, ' ') : [];
    const x = px(look.left) + px(look.marginLeft) + ox + a * (w / 2 - ox) + c * (h / 2 - oy);
    const y = px(look.top) + px(look.marginTop) + oy + b * (w / 2 - ox) + d * (h / 2 - oy);
    const at = { x: x + moved.e + lengthOf(across, w), y: y + moved.f + lengthOf(down, h) };
    const center = fixed ? { x: view.x + at.x, y: view.y + at.y } : state.anchor(at.x, at.y);
    const wide = Math.abs(m[0]) * w + Math.abs(m[2]) * h;
    const tall = Math.abs(m[1]) * w + Math.abs(m[3]) * h;
    const rect = new DOMRect(center.x - wide / 2 + origin.left, center.y - tall / 2 + origin.top, wide, tall);
    if (!isNear(rect)) return true;

    const box = place(rect, m, w, h);
    const own = dress({ ...state, m, style: look, pinned: state.pinned || fixed }, look, maskOf(look), box);
    const words = look.content.match(/^"(.+)"$/)?.[1];
    const entries: (Item | Mark)[] = [];
    add(entries, node, own, box, (ctx, scale) => paintBox(ctx, look, box.w, box.h, scale), { pad: shadowReach(look) });
    if (words) {
      add(entries, node, own, box, ctx => {
        ctx.translate(px(look.paddingLeft) + px(look.borderLeftWidth), px(look.paddingTop) + px(look.borderTopWidth));
        paintText(ctx, words, look, 0, px(look.lineHeight) || px(look.fontSize) * 1.2);
      });
    }
    stack.push({ z: Number(look.zIndex) || 0, entries });
    return true;
  };

  const addShade = (node: Element, entries: (Item | Mark)[]) => {
    const look = getComputedStyle(node, '::backdrop');
    const filter = vendor(look, 'backdrop-filter') || 'none';
    if (filter === 'none' && isClear(look.backgroundColor) && (look.backgroundImage || 'none') === 'none') return;
    const box = place(new DOMRect(0, 0, view.w, view.h), UNIT, view.w, view.h);
    add(entries, node, { ...ground, style: look, pinned: true }, box, (ctx, scale) => {
      ctx.globalAlpha *= Number(look.opacity);
      if (filter !== 'none') toneBehind(ctx, filter, look, box.w, box.h, scale);
      paintBox(ctx, look, box.w, box.h, scale);
    });
  };

  const visit = (node: Node, state: PaintState, flow: (Item | Mark)[], stack: Layer[]) => {
    if (node instanceof Text) {
      if (state.ink && /\S/.test(node.data)) addText(node, state, flow);
      return;
    }
    if (!(node instanceof Element) || SKIPPED.test(node.tagName) || node.hasAttribute('data-glass-fps')) return;
    const element = node as HTMLElement;
    const style = getComputedStyle(element);
    if (style.display === 'none' || style.opacity === '0') return;
    const mask = maskOf(style);
    const loose = style.display === 'contents';
    const rect = loose ? origin : element.getBoundingClientRect();
    const solid = !loose && rect.width > 0 && rect.height > 0;
    const cuts =
      !loose && (style.overflowX !== 'visible' || style.overflowY !== 'visible') && !loosened.includes(element);
    const spot = { node: element, style, mask, rect, loose, solid, cuts };
    const calm = restless;
    restless ||= /fixed|sticky/.test(style.position) || movers.has(element);
    if (restless) hits++;
    enter(spot, state, flow, stack);
    restless = calm;
  };

  const enter = (spot: Visit, state: PaintState, flow: (Item | Mark)[], stack: Layer[]) => {
    const { node: element, style, rect, solid, cuts } = spot;
    if (/fixed|absolute/.test(style.position) && isRaised(element)) {
      const layer: (Item | Mark)[] = [];
      raised.push(layer);
      addShade(element, layer);
      visitLayer(spot, { ...ground, m: UNIT, owner: state.owner }, layer);
      return;
    }
    if (solid && !isNear(rect)) {
      const count = element.childElementCount;
      if (cuts || !count) return;
      const { scrollWidth, scrollHeight } = element;
      if (count > 24 && !isNear(new DOMRect(rect.left, rect.top, scrollWidth, scrollHeight))) return;
      recall(element, rect, () => arrange(spot, state, flow, stack));
      return;
    }
    arrange(spot, state, flow, stack);
  };

  const arrange = (spot: Visit, state: PaintState, flow: (Item | Mark)[], stack: Layer[]) => {
    const { style, mask, loose } = spot;
    const lifted = style.position !== 'static' || (style.zIndex !== 'auto' && state.aligned);
    const ranked = lifted && style.zIndex !== 'auto';
    const isolated = ranked || /fixed|sticky/.test(style.position) || isEffect(style, mask);
    if (loose || !(lifted || isolated)) {
      visitContent(spot, state, flow, flow, stack);
      return;
    }
    const entries: (Item | Mark)[] = [];
    stack.push({ z: ranked ? Number(style.zIndex) : 0, entries });
    if (isolated) visitLayer(spot, state, entries);
    else visitContent(spot, state, entries, entries, stack);
  };

  const visitLayer = (spot: Visit, state: PaintState, entries: (Item | Mark)[]) => {
    const flow: (Item | Mark)[] = [];
    const stack: Layer[] = [];
    visitContent(spot, state, entries, flow, stack, true);
    stack.sort((a, b) => a.z - b.z);
    for (const layer of stack) if (layer.z < 0) entries.push(...layer.entries);
    entries.push(...flow);
    for (const layer of stack) if (layer.z >= 0) entries.push(...layer.entries);
  };

  const visitContent = (
    spot: Visit,
    state: PaintState,
    head: (Item | Mark)[],
    flow: (Item | Mark)[],
    stack: Layer[],
    isolated = false
  ) => {
    const { node, style, mask, rect, loose, solid, cuts } = spot;
    const turn = loose ? null : matrixOf(style);
    const m = turn ? times(state.m, turn) : state.m;
    const sized = node.offsetWidth ? [node.offsetWidth, node.offsetHeight] : unturn(m, rect.width, rect.height);
    const box = place(rect, m, sized[0], sized[1]);
    const ink = style.visibility !== 'hidden';
    const pinned = state.pinned || /fixed|sticky/.test(style.position);
    const base = { ...state, m, style, ink, pinned };
    const own = isolated ? dress(base, style, mask, box, shared && node === root) : base;
    const sheet = glasses.get(node);
    if (sheet) head.push({ sheet, effects: own.effects });
    if (solid && ink && addBox(node, own, box, head)) return;

    const inner = { ...own };
    if (!loose) {
      inner.aligned = /flex|grid/.test(style.display);
      if (style.position !== 'static' || isTurned(style)) inner.anchor = anchorIn(box, style);
      if (cuts) inner.clips = [...own.clips, { box, path: innerPath(style, box.w, box.h) }];
    }
    if (clipsText(style) && style.backgroundImage.includes('gradient(')) {
      const [layer] = splitTop(style.backgroundImage);
      inner.textFill = (ctx, line) =>
        gradientFill(ctx, layer, { x: box.x - line.x, y: box.y - line.y, w: box.w, h: box.h }, dots)?.paint || null;
    }
    const bare = loose || bald.has(node);
    const unled = bare || !addPseudo('::before', node, inner, flow, stack);
    if (node.shadowRoot) inner.owner = state.owner || node;
    for (const child of (node.shadowRoot || node).childNodes) {
      if (child instanceof HTMLSlotElement) {
        for (const slotted of child.assignedNodes()) visit(slotted, inner, flow, stack);
      } else visit(child, inner, flow, stack);
    }
    if (!bare && !addPseudo('::after', node, inner, flow, stack) && unled) bald.add(node);
  };

  const entries: (Item | Mark)[] = [];
  const { style } = ground;
  const backdrop = owner && getComputedStyle(owner);
  if (backdrop && backdrop.backgroundImage !== 'none') {
    const pinned = fixes && backdrop.backgroundAttachment.includes('fixed');
    const box = place(origin, UNIT, origin.width, origin.height);
    const full = { x: 0, y: 0, w: Math.max(box.w, root.scrollWidth), h: Math.max(box.h, root.scrollHeight) };
    const draw = (ctx: Context, scale: number) =>
      paintLayers(ctx, backdrop, { ...full, w: box.w, h: box.h }, full, scale, pinned ? view : undefined);
    add(entries, root, { ...ground, pinned }, box, draw, { pad: 1e6 });
  }
  const spot = { node: root, style, mask: maskOf(style), rect: origin, loose: false, solid: true, cuts: false };
  visitLayer(spot, ground, entries);
  entries.push(...raised.flat());

  const marks = new Map<Sheet, number>();
  entries.forEach((entry, i) => {
    if ('sheet' in entry) marks.set(entry.sheet, i);
  });
  const pinned = [...areas].some(([sheet, area]) =>
    entries
      .slice(0, marks.get(sheet) ?? entries.length)
      .some(entry => 'node' in entry && entry.state.pinned && meets(entry.reach, area))
  );
  return { entries, marks, pinned };
};

const enterBox = (ctx: Context, { cx, cy, w, h, m }: Place) => {
  ctx.translate(cx, cy);
  ctx.transform(...m, 0, 0);
  ctx.translate(-w / 2, -h / 2);
};

const leaveBox = (ctx: Context, { cx, cy, w, h, m }: Place) => {
  ctx.translate(w / 2, h / 2);
  ctx.transform(...inverse(m), 0, 0);
  ctx.translate(-cx, -cy);
};

const clipTo = (ctx: Context, clips: Clip[]) => {
  for (const { box, path, rule = 'nonzero' } of clips) {
    enterBox(ctx, box);
    ctx.clip(path, rule);
    leaveBox(ctx, box);
  }
};

const applyMask = (ctx: Context, { box, image, style }: Mask, scale: number) => {
  const read = (name: string, fallback: string) => vendor(style, name) || fallback;
  const whole = {
    backgroundImage: image,
    backgroundSize: read('mask-size', 'auto'),
    backgroundPosition: read('mask-position', '0% 0%'),
    backgroundRepeat: read('mask-repeat', 'repeat')
  };
  const pick = (value: string, i: number) => {
    const list = splitTop(value);
    return list[i % list.length];
  };
  const crossed = /intersect|source-in/.test(vendor(style, 'mask-composite'));
  const layers = crossed
    ? splitTop(image).map((backgroundImage, i) => ({
        backgroundImage,
        backgroundSize: pick(whole.backgroundSize, i),
        backgroundPosition: pick(whole.backgroundPosition, i),
        backgroundRepeat: pick(whole.backgroundRepeat, i)
      }))
    : [whole];
  const home = { x: 0, y: 0, w: box.w, h: box.h };
  for (const layer of layers) {
    const flat = newCanvas(ctx.canvas.width, ctx.canvas.height).getContext('2d')!;
    flat.setTransform(ctx.getTransform());
    enterBox(flat, box);
    paintLayers(flat, layer, home, home, scale);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(flat.canvas, 0, 0);
    ctx.restore();
    resizeCanvas(flat.canvas, 0, 0);
  }
};

const PLAIN: Effect = {
  alpha: 1,
  blend: 'source-over',
  tone: null,
  mask: null,
  clips: [],
  active: false,
  isolates: false
};

const paintItems = (
  base: Context,
  items: Item[],
  area: Box,
  scale: number,
  backing: string,
  shared: Effect[] = [],
  back: Matrix = UNIT,
  shift: Point = area
) => {
  const surfaces: Surface[] = [{ ctx: base, area, scale, effect: null }];
  const top = () => surfaces[surfaces.length - 1];
  const spans = new Map<Effect, { box: Box; count: number }>();
  const paths = items.map(({ state, reach }) => {
    const path = state.effects.filter(effect => effect.isolates || (effect.active && !shared.includes(effect)));
    for (const effect of path) {
      const known = spans.get(effect);
      spans.set(effect, { box: known ? join(known.box, reach) : reach, count: (known?.count || 0) + 1 });
    }
    return path;
  });

  const open = (effect: Effect) => {
    const { area: within, scale: density } = top();
    const blur = effect.tone?.blur || 0;
    const fine = density / Math.max(1, (blur * density) / 8);
    const seen = overlap(spans.get(effect)!.box, grow(within, blur * 3));
    const x = within.x + Math.floor((seen.x - within.x) * fine) / fine;
    const y = within.y + Math.floor((seen.y - within.y) * fine) / fine;
    const w = Math.max(1, Math.ceil((seen.x + seen.w - x) * fine));
    const h = Math.max(1, Math.ceil((seen.y + seen.h - y) * fine));
    const ctx = newCanvas(w, h).getContext('2d')!;
    ctx.setTransform(fine, 0, 0, fine, -x * fine, -y * fine);
    surfaces.push({ ctx, area: { x, y, w: w / fine, h: h / fine }, scale: fine, effect });
  };

  const close = () => {
    const { ctx, area: box, scale: fine, effect } = surfaces.pop()!;
    const { alpha, blend, tone, mask, clips } = shared.includes(effect!) ? PLAIN : effect!;
    const to = top().ctx;
    const stamp = (by: number) => to.drawImage(ctx.canvas, box.x - by, box.y, box.w, box.h);
    if (tone) applyTone(ctx, tone, fine);
    if (mask) applyMask(ctx, mask, fine);
    to.save();
    to.imageSmoothingQuality = 'medium';
    clipTo(to, clips);
    to.globalAlpha = alpha;
    to.globalCompositeOperation = blend;
    for (const shadow of tone?.shadows || []) {
      const [{ x, y, blur, color }] = shadowsOf(shadow);
      to.save();
      castShadow(to, color, blur, x + 12000, y);
      stamp(12000);
      to.restore();
    }
    stamp(0);
    to.restore();
    resizeCanvas(ctx.canvas, 0, 0);
  };

  const [a, b, c, d] = back.map(value => value * scale);
  base.setTransform(a, b, c, d, -shift.x * scale, -shift.y * scale);
  if (backing) {
    base.fillStyle = backing;
    base.fillRect(area.x, area.y, area.w, area.h);
  }
  items.forEach((item, i) => {
    const isLone = (effect: Effect) =>
      item.plain && !(effect.tone || effect.mask || effect.isolates) && spans.get(effect)!.count === 1;
    const lone = paths[i].filter(isLone);
    const path = paths[i].filter(effect => !isLone(effect));
    let kept = 0;
    while (kept < path.length && surfaces[kept + 1]?.effect === path[kept]) kept++;
    while (surfaces.length > kept + 1) close();
    path.slice(kept).forEach(open);
    const { ctx, scale: density } = top();
    ctx.save();
    ctx.imageSmoothingQuality = 'medium';
    clipTo(ctx, item.state.clips);
    ctx.globalAlpha = lone.reduce((alpha, effect) => alpha * effect.alpha, 1);
    ctx.globalCompositeOperation = lone.find(({ blend }) => blend !== 'source-over')?.blend || 'source-over';
    enterBox(ctx, item.box);
    item.draw(ctx, density);
    ctx.restore();
  });
  while (surfaces.length > 1) close();
  return items.some(item => item.live);
};

const backingOf = (root: HTMLElement) => {
  const first = root === document.documentElement ? canvasOwner() : root;
  for (let node: HTMLElement | null = first; node; node = node.parentElement) {
    const { backgroundColor } = getComputedStyle(node);
    if (!isClear(backgroundColor)) return backgroundColor;
  }
  return getComputedStyle(document.documentElement).colorScheme === 'dark' ? '#121212' : '#ffffff';
};
const convolve = (values: Float32Array, w: number, h: number, kernel: number[]) => {
  const pass = (from: Float32Array, step: number, count: number, lines: number, stride: number) => {
    const to = new Float32Array(from.length);
    for (let line = 0; line < lines; line++) {
      const start = line * stride;
      for (let i = 0; i < count; i++) {
        let sum = from[start + i * step] * kernel[0];
        for (let k = 1; k < kernel.length; k++) {
          const before = from[start + Math.max(0, i - k) * step];
          const after = from[start + Math.min(count - 1, i + k) * step];
          sum += (before + after) * kernel[k];
        }
        to[start + i * step] = sum;
      }
    }
    return to;
  };
  return pass(pass(values, 1, w, h, w), w, h, w, 1);
};

const bell = (sigma: number) => {
  const kernel = Array.from({ length: Math.ceil(sigma * 3) + 1 }, (_, i) => Math.exp((-i * i) / (2 * sigma * sigma)));
  const total = kernel.reduce((sum, value) => sum + value * 2, -1);
  return kernel.map(value => value / total);
};

const edgeOffset = (coverage: number, sigma: number) => {
  const z = clamp(coverage * 2 - 1, -0.9995, 0.9995);
  const log = Math.log(1 - z * z);
  const a = 4.3307 + log / 2;
  return Math.sign(z) * Math.sqrt(Math.max(0, Math.sqrt(a * a - log / 0.147) - a)) * sigma * Math.SQRT2;
};

const nearestSeeds = (seeds: Uint8Array, w: number, h: number) => {
  const column = new Int32Array(w * h).fill(-1);
  for (let x = 0; x < w; x++) {
    let last = -1;
    for (let y = 0; y < h; y++) {
      if (seeds[y * w + x]) last = y;
      column[y * w + x] = last;
    }
    last = -1;
    for (let y = h - 1; y >= 0; y--) {
      const i = y * w + x;
      if (seeds[i]) last = y;
      if (last >= 0 && (column[i] < 0 || last - y < y - column[i])) column[i] = last;
    }
  }
  const nearest = new Int32Array(w * h).fill(-1);
  const at = new Int32Array(w);
  const from = new Float64Array(w + 1);
  const rises = new Float64Array(w);
  for (let y = 0; y < h; y++) {
    let k = -1;
    for (let x = 0; x < w; x++) {
      const row = column[y * w + x];
      if (row < 0) continue;
      const rise = (y - row) ** 2 + x * x;
      let start = -Infinity;
      while (k >= 0) {
        start = (rise - rises[k]) / (2 * (x - at[k]));
        if (start > from[k]) break;
        k--;
        start = -Infinity;
      }
      k++;
      at[k] = x;
      from[k] = start;
      rises[k] = rise;
    }
    if (k < 0) continue;
    from[k + 1] = Infinity;
    for (let x = 0, j = 0; x < w; x++) {
      while (from[j + 1] < x) j++;
      nearest[y * w + x] = column[y * w + at[j]] * w + at[j];
    }
  }
  return nearest;
};

const readCoverage = (image: HTMLImageElement, iw: number, ih: number, pad: number) => {
  const w = iw + pad * 2;
  const h = ih + pad * 2;
  const ctx = newCanvas(w, h).getContext('2d', { willReadFrequently: true })!;
  const nw = image.naturalWidth || iw;
  const nh = image.naturalHeight || ih;
  const fit = Math.min(iw / nw, ih / nh);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, pad + (iw - nw * fit) / 2, pad + (ih - nh * fit) / 2, nw * fit, nh * fit);
  const { data } = ctx.getImageData(0, 0, w, h);
  let open = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 8) open++;
  const opaque = open < w * h - nw * fit * nh * fit * 0.98;
  const values = new Float32Array(w * h);
  for (let i = 0; i < values.length; i++) {
    const alpha = data[i * 4 + 3] / 255;
    const light = 0.2126 * data[i * 4] + 0.7152 * data[i * 4 + 1] + 0.0722 * data[i * 4 + 2];
    values[i] = opaque ? alpha * (1 - light / 255) : alpha;
  }
  return { values, w, h };
};

const traceShape = (image: HTMLImageElement, width: number, height: number, url: string): Outline => {
  const scale = Math.min(2, 1100 / Math.max(width, height));
  const even = (value: number) => Math.max(2, Math.round((value * scale) / 2) * 2);
  const iw = even(width);
  const ih = even(height);
  const { values: ink, w, h } = readCoverage(image, iw, ih, even(38));
  const cover = convolve(ink, w, h, bell(1.2));
  const count = w * h;
  const seeds = new Uint8Array(count);
  const edgeX = new Float32Array(count);
  const edgeY = new Float32Array(count);
  const near = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    near[i] = edgeOffset(cover[i], 1.234);
    if (Math.abs(near[i]) > 0.8) continue;
    const x = i % w;
    const y = (i / w) | 0;
    const gx = cover[i + (x < w - 1 ? 1 : 0)] - cover[i - (x ? 1 : 0)];
    const gy = cover[i + (y < h - 1 ? w : 0)] - cover[i - (y ? w : 0)];
    const slope = Math.hypot(gx, gy);
    if (slope < 0.02) continue;
    seeds[i] = 1;
    edgeX[i] = x - (near[i] * gx) / slope;
    edgeY[i] = y - (near[i] * gy) / slope;
  }
  const nearest = nearestSeeds(seeds, w, h);
  const field = new Float32Array(count / 4);
  let mass = 0;
  let sum = 0;
  for (let i = 0; i < count; i++) {
    const x = i % w;
    const y = (i / w) | 0;
    const seed = nearest[i];
    const far = seed < 0 ? 1e3 : Math.hypot(x - edgeX[seed], y - edgeY[seed]);
    const d = mix(near[i], cover[i] > 0.5 ? far : -far, clamp((Math.abs(near[i]) - 1) / 1.4));
    field[(y >> 1) * (w / 2) + (x >> 1)] += d / 4;
    if (d <= 0) continue;
    sum += d;
    mass++;
  }
  const thick = mass ? (sum / mass) * 2 : 1;
  const soft = convolve(field, w / 2, h / 2, bell(clamp(thick * 0.16, 1, 9)));
  const values = field.map((d, i) => {
    const t = clamp((d - 1.5) / (thick * 0.6));
    return mix(d, soft[i], t * t * (3 - 2 * t)) / iw;
  });
  return { values, w: w / 2, h: h / 2, x: w / iw, y: h / ih, thick: thick / iw, url };
};
const createStage = () => {
  const canvas = newCanvas();
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance'
  });
  if (!gl) return null;
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const sharpen = gl.getExtension('EXT_texture_filter_anisotropic');

  const build = (fragment: string) => {
    const program = gl.createProgram();
    const add = (type: number, source: string) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    };
    add(gl.VERTEX_SHADER, QUAD);
    add(gl.FRAGMENT_SHADER, fragment);
    gl.bindAttribLocation(program, 0, 'aPosition');
    gl.linkProgram(program);
    return { program, slots: new Map<string, WebGLUniformLocation | null>(), ready: false };
  };

  const frost = build(FROST);
  const probe = build(PROBE);
  const seen = build(SEEN);
  const toner = build(TONE);
  const blender = build(BLEND);
  const glass = build(GLASS);
  const loupe = build(LENS);

  const warmed = new Set<typeof glass>();
  let warming: WebGLSync | null = null;

  const ready = (lensed: boolean) => {
    for (const item of [frost, probe, seen, toner, blender, glass, loupe]) {
      if (item.ready) continue;
      const { program, slots } = item;
      if (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) return false;
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return gl.isContextLost() ? false : 'failed';
      const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < count; i++) {
        const { name } = gl.getActiveUniform(program, i)!;
        slots.set(name.replace('[0]', ''), gl.getUniformLocation(program, name));
      }
      item.ready = true;
    }
    if (warming && gl.getSyncParameter(warming, gl.SYNC_STATUS) !== gl.SIGNALED) return false;
    if (warming) gl.deleteSync(warming);
    warming = null;
    const next = [glass, ...(lensed ? [loupe] : [])].find(item => !warmed.has(item));
    if (!next) return true;
    use(next, { uSize: [1, 1] });
    paint(null, 0, 0, 1, 1);
    warmed.add(next);
    warming = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    return false;
  };

  const use = ({ program, slots }: typeof glass, values: Record<string, number | number[] | Float32Array>) => {
    gl.useProgram(program);
    for (const [name, value] of Object.entries(values)) {
      const slot = slots.get(name) || null;
      if (typeof value === 'number') gl.uniform1f(slot, value);
      else if (value.length === 2) gl.uniform2fv(slot, value);
      else if (value.length === 9) gl.uniformMatrix3fv(slot, true, value);
      else gl.uniform4fv(slot, value);
    }
  };

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.disable(gl.BLEND);

  const newTexture = (filter: number = gl.LINEAR, wrap: number = gl.CLAMP_TO_EDGE) => {
    const texture = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    if (sharpen && filter !== gl.LINEAR) gl.texParameterf(gl.TEXTURE_2D, sharpen.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return texture;
  };

  const newTarget = (wrap?: number): Target => ({
    texture: newTexture(gl.LINEAR, wrap),
    frame: gl.createFramebuffer()!,
    w: 0,
    h: 0
  });

  const resize = (target: Target, w: number, h: number) => {
    if (target.w === w && target.h === h) return;
    Object.assign(target, { w, h });
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, target.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target.texture, 0);
  };

  const blank = newTexture();
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
  const easels = { half: newTarget(), soft: newTarget(), fill: newTarget() };
  const swatch = newTarget();
  const glimpse = newTexture();
  const pixels = gl.createBuffer();
  const easel = gl.createFramebuffer();

  const bind = (item: typeof glass, name: string, unit: number, texture?: WebGLTexture | null) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture || blank);
    gl.uniform1i(item.slots.get(name) || null, unit);
  };

  const paint = (frame: WebGLFramebuffer | null, x: number, y: number, w: number, h: number) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.viewport(x, y, w, h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const upload = (plate: Pick<Plate, 'sharp'>, source: HTMLCanvasElement) => {
    plate.sharp ??= newTexture(gl.LINEAR_MIPMAP_LINEAR, gl.MIRRORED_REPEAT);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, plate.sharp);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
  };

  const uploadEnd = (source: HTMLCanvasElement) => {
    const texture = newTexture();
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
    return texture;
  };

  const blend = (plate: Plate, { low, high }: Fade, alpha: number) => {
    const { width, height } = plate.canvas!;
    if (!plate.sharp) {
      plate.sharp = newTexture(gl.LINEAR_MIPMAP_LINEAR, gl.MIRRORED_REPEAT);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, easel);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, plate.sharp, 0);
    use(blender, { uSize: [1, 1], uAlpha: alpha });
    bind(blender, 'uSource', 0, low);
    bind(blender, 'uOther', 1, high);
    paint(easel, 0, 0, width, height);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, plate.sharp);
    gl.generateMipmap(gl.TEXTURE_2D);
  };

  const endFade = (plate: Plate) => {
    if (!plate.fade) return;
    gl.deleteTexture(plate.fade.low);
    gl.deleteTexture(plate.fade.high);
    plate.fade = null;
  };

  const uploadShape = ({ values, w, h }: Outline) => {
    const texture = newTexture();
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.FLOAT, values);
    return texture;
  };

  const soften = (plate: Blurs, sigma: number, name: 'half' | 'soft' | 'fill') => {
    const between = easels[name];
    const { width, height } = plate.canvas!;
    const level = Math.max(0, Math.floor(Math.log2(Math.max(sigma, 1) / 1.9)));
    const lod = Math.max(0, level - 1);
    const w = Math.ceil(width / 2 ** level);
    const full = (plate[name] ??= newTarget(gl.MIRRORED_REPEAT));
    resize(between, w, Math.ceil(height / 2 ** lod));
    resize(full, w, Math.ceil(height / 2 ** level));
    const sweep = (from: WebGLTexture | null, to: Target, axis: number[], detail: number) => {
      use(frost, { uSize: [1, 1], uSigma: sigma / 2 ** lod, uAxis: axis, uLod: detail });
      bind(frost, 'uSource', 0, from);
      paint(to.frame, 0, 0, to.w, to.h);
    };
    sweep(plate.sharp, between, [1, 0], lod);
    sweep(between.texture, full, [0, 1], 0);
  };

  const boxes = new Float32Array(MAX_PIECES * 4);
  const flexes = new Float32Array(MAX_PIECES * 4);
  const tints = new Float32Array(MAX_PIECES * 4);
  const deeps = new Float32Array(MAX_PIECES * 4);
  const touches = new Float32Array(MAX_PIECES * 4);
  const echoes = new Float32Array(MAX_PIECES * 4);
  const moods = new Float32Array(MAX_PIECES * 4);
  const spots = new Float32Array(MAX_PIECES * 4);
  const forms = new Float32Array(MAX_PIECES * 4);

  const lights = new Float32Array(MAX_PIECES * 4);
  const parts = new Float32Array(MAX_ITEMS * 4);

  const atlas = { x: 0, y: 0, row: 0, wide: 0, jobs: [] as (Box & { sheet: Drawn; at: Point | null })[] };
  const copy = newCanvas().getContext('2d')!;

  const flush = () => {
    const { jobs } = atlas;
    let from = canvas;
    if (jobs.length > 1) {
      from = copy.canvas;
      resizeCanvas(from, canvas.width, canvas.height);
      const tall = atlas.y + atlas.row;
      copy.globalCompositeOperation = 'copy';
      const { wide } = atlas;
      copy.drawImage(canvas, 0, 0, wide, tall, 0, 0, wide, tall);
    }
    for (const { sheet, x, y, w, h, at } of jobs) {
      const { canvas: own, ctx } = sheet;
      const view = sheet.view!;
      sheet.drawn++;
      if (at) {
        ctx.clearRect(at.x, at.y, w, h);
        ctx.drawImage(from, x, y, w, h, at.x, at.y, w, h);
        continue;
      }
      if (!resizeCanvas(own, w, h)) ctx.clearRect(0, 0, w, h);
      ctx.drawImage(from, x, y, w, h, 0, 0, w, h);
      Object.assign(own.style, {
        width: `${view.w}px`,
        height: `${view.h}px`,
        transform: `translate(${view.x}px,${view.y}px)`
      });
    }
    Object.assign(atlas, { x: 0, y: 0, row: 0, wide: 0, jobs: [] });
  };

  const work: Blurs = { canvas: null, sharp: null, half: null, soft: null, fill: null };

  const tone = (source: HTMLCanvasElement, { matrix, shift, alpha }: Tone, sigma: number) => {
    const { width, height } = source;
    flush();
    resizeCanvas(canvas, Math.max(canvas.width, width), Math.max(canvas.height, height));
    work.canvas = source;
    upload(work, source);
    if (sigma > 0.2) soften(work, sigma, 'soft');
    use(toner, { uSize: [1, 1], uTone: matrix, uShift: shift, uAlpha: alpha });
    bind(toner, 'uSource', 0, sigma > 0.2 ? work.soft!.texture : work.sharp);
    paint(null, 0, canvas.height - height, width, height);
    work.canvas = null;
    return canvas;
  };

  const plan = (sizes: number[][]) => {
    const step = (value: number) => Math.ceil(value / 64) * 64;
    const tallAt = (wide: number) => {
      let [x, y, row] = [0, 0, 0];
      for (const [w, h] of sizes) {
        if (x + w > wide) [x, y, row] = [0, y + row, 0];
        x += w;
        row = Math.max(row, h);
      }
      return y + row;
    };
    const widest = step(Math.max(0, ...sizes.map(([w]) => w)));
    if (widest <= canvas.width && tallAt(canvas.width) <= canvas.height) return;
    let best = [Math.max(widest, canvas.width), Infinity];
    for (let wide = widest; wide <= 4096; wide += 64) {
      const tall = step(tallAt(wide));
      if (tall <= 4096 && wide * tall < best[0] * best[1]) best = [wide, tall];
    }
    if (best[1] < Infinity) resizeCanvas(canvas, ...(best as [number, number]));
  };

  const isWaiting = (sheets: Sheet[]) =>
    atlas.jobs.some(({ sheet }) => sheets.some(other => other === sheet || lensesOf(other).includes(sheet as Lens)));

  const reserve = (sheet: Drawn, w: number, h: number, at: Point | null = null) => {
    if (atlas.x + w > canvas.width) Object.assign(atlas, { x: 0, y: atlas.y + atlas.row, row: 0 });
    if (w > canvas.width || atlas.y + h > canvas.height) {
      const shared = atlas.jobs.length > 0;
      const tall = shared ? Math.min(4096, atlas.y + h) : 0;
      flush();
      const step = (value: number) => Math.ceil(value / 64) * 64;
      resizeCanvas(
        canvas,
        Math.max(canvas.width, step(w), shared ? 2048 : 0),
        Math.max(canvas.height, step(h), step(tall))
      );
    }
    const job = { sheet, x: atlas.x, y: atlas.y, w, h, at };
    atlas.jobs.push(job);
    atlas.x += w;
    atlas.wide = Math.max(atlas.wide, atlas.x);
    atlas.row = Math.max(atlas.row, h);
    return job;
  };

  const cropTo = (sheet: Sheet, stale: Box | null, w: number, h: number) => {
    const { canvas: own, print, printed } = sheet;
    const { x, y, w: across, h: down } = sheet.view!;
    if (!stale || own.width !== w || own.height !== h) return null;
    if (lensesOf(sheet).length && (!printed || print!.w !== w || print!.h !== h)) return null;
    const [toX, toY] = [w / across, h / down];
    const left = Math.max(0, Math.floor((stale.x - x) * toX));
    const top = Math.max(0, Math.floor((stale.y - y) * toY));
    const wide = Math.min(w, Math.ceil((stale.x + stale.w - x) * toX)) - left;
    const tall = Math.min(h, Math.ceil((stale.y + stale.h - y) * toY)) - top;
    if (wide < 1 || tall < 1 || wide * tall > w * h * 0.8) return null;
    const near = { x: x + left / toX, y: y + top / toY, w: wide / toX, h: tall / toY };
    return { at: { x: left, y: top }, wide, tall, near };
  };

  const draw = (sheet: Sheet, scale: number, stale: Box | null) => {
    const { look, plate, map, outline, light, haze } = sheet;
    const bodies = shownIn(sheet);
    const { area } = plate;
    const { m } = map;
    const full = bodies.length
      ? [sheet.view!.w, sheet.view!.h].map(size => Math.max(1, Math.round(size * scale)))
      : [1, 1];
    const crop = cropTo(sheet, stale, full[0], full[1]);
    const { wide, tall, near: view } = crop || { wide: full[0], tall: full[1], near: sheet.view! };
    const print = lensesOf(sheet).length ? (sheet.print ??= newTarget()) : null;
    if (print) resize(print, full[0], full[1]);
    if (!bodies.length) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, print?.frame || null);
      if (print) gl.clear(gl.COLOR_BUFFER_BIT);
      resizeCanvas(sheet.canvas, 1, 1);
      sheet.printed = { ...view };
      return;
    }
    const { x, y } = reserve(sheet, wide, tall, crop?.at);
    bodies.forEach((piece, i) => {
      const { coat, press, pull } = piece;
      const { veil, shade, solid } = coat;
      const left = piece.x - view.x;
      const top = piece.y - view.y;
      const { own, flex } = piece;
      const grow = gainOf(flex);
      const [pullX, pullY] = [own[0] * pull.x + own[2] * pull.y, own[1] * pull.x + own[3] * pull.y];
      boxes.set([left + pullX, top + pullY, piece.w / 2, piece.h / 2], i * 4);
      flexes.set(inverse(flex), i * 4);
      tints.set([coat.r, coat.g, coat.b, coat.a], i * 4);
      deeps.set([coat.deepR, coat.deepG, coat.deepB, coat.even], i * 4);
      [touches, echoes].forEach((list, k) => {
        const spot = press.spots[k];
        const values = spot && [spot.x.value - piece.w / 2, spot.y.value - piece.h / 2, spot.size.value / 2];
        list.set(values ? [...values, spot.lamp.value * 0.393] : [0, 0, 1, 0], i * 4);
      });
      const lit = litOf(piece);
      lights.set([press.wash.value, lit / 2, lit < piece.w ? 1 + 6 * (1 - press.wash.value) : 0, 0], i * 4);
      const short = outline ? outline.thick * piece.w * 2 : Math.min(piece.w, piece.h);
      const bevel = Math.max(0.5, Math.min(look.depth, short * (outline ? 0.5 : mix(0.36, 0.25, veil))));
      const bend = look.refraction * Math.min(short * mix(0.65, 0.5, veil), look.depth * 3);
      forms.set([piece.radius, piece.presence, bevel * grow, bend * grow], i * 4);
      moods.set([veil, shade, short, solid], i * 4);
    });
    use(glass, {
      uSize: [view.w, view.h],
      uScale: scale,
      uLive: plate.sharp ? 1 : 0,
      uPlateRect: area ? [area.x, area.y, area.w, area.h] : [0, 0, 1, 1],
      uPageOrigin: [map.x + m[0] * view.x + m[2] * view.y, map.y + m[1] * view.x + m[3] * view.y],
      uShapeRect: outline ? [outline.x, outline.y, 1, 0] : [1, 1, 0, 0],
      uBox: boxes,
      uFlex: flexes,
      uTint: tints,
      uDeep: deeps,
      uTouch: touches,
      uEcho: echoes,
      uLamp: lights,
      uForm: forms,
      uMood: moods,
      uMerge: bodies.length > 1 ? look.merge : 0,
      uPlain: look.zoom === 1 && Math.abs(plate.scale / scale - 1) < 1e-4 && isUnit(m) ? 1 : 0,
      uDensity: plate.scale,
      uZoom: look.zoom,
      uDispersion: look.dispersion,
      uHaze: haze,
      uFrost: [Math.min(look.frost / 10, 1), Math.max(look.frost - 10, 0)],
      uSaturation: look.saturation,
      uBrightness: look.brightness,
      uShine: look.shine,
      uShadow: look.shadow,
      uLight: [Math.cos(light.value), Math.sin(light.value)]
    });
    gl.uniformMatrix2fv(glass.slots.get('uPage') || null, false, m);
    bind(glass, 'uPlate', 0, plate.sharp);
    bind(glass, 'uFrosted', 1, plate.soft?.texture);
    bind(glass, 'uHalf', 2, plate.half?.texture);
    bind(glass, 'uFill', 3, plate.fill?.texture);
    bind(glass, 'uShape', 4, outline?.texture);
    const bottom = canvas.height - y - tall;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(x, bottom, wide, tall);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(x, bottom, wide, tall);
    gl.clear(gl.COLOR_BUFFER_BIT);
    for (const patch of patchesOf(bodies, look, view, wide, tall)) {
      const list = bodies.flatMap((_, i) => (patch.mask & (1 << i) ? [i] : []));
      gl.uniform1i(glass.slots.get('uCount') || null, list.length);
      gl.uniform1iv(glass.slots.get('uNear') || null, list);
      gl.scissor(x + patch.x, canvas.height - y - patch.y - patch.h, patch.w, patch.h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.SCISSOR_TEST);
    if (!print) return;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, print.frame);
    const [toX, toY] = crop ? [crop.at.x, full[1] - crop.at.y - tall] : [0, 0];
    const target = [toX, toY, toX + wide, toY + tall] as const;
    gl.blitFramebuffer(x, bottom, x + wide, bottom + tall, ...target, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    sheet.printed = { ...sheet.view! };
  };

  const patchesOf = (bodies: Piece[], look: Look, view: Box, wide: number, tall: number) => {
    const reach = Math.max(look.merge * 6, 16, look.shadow > 0 ? 80 : 0);
    const size = 48;
    const [stepX, stepY] = [(size / wide) * view.w, (size / tall) * view.h];
    const near = bodies.map(({ w, h, flex }, i) => {
      const back = inverse(flex);
      const spread = Math.max(1, Math.abs(back[0]) + Math.abs(back[2]), Math.abs(back[1]) + Math.abs(back[3]));
      const outX = w / 2 + reach * spread + (Math.abs(back[0]) * stepX + Math.abs(back[2]) * stepY) / 2;
      const outY = h / 2 + reach * spread + (Math.abs(back[1]) * stepX + Math.abs(back[3]) * stepY) / 2;
      return { back, outX, outY, x: boxes[i * 4], y: boxes[i * 4 + 1] };
    });
    const done: Patch[] = [];
    let above: Patch[] = [];
    for (let y = 0; y < tall; y += size) {
      const row: Patch[] = [];
      for (let x = 0; x < wide; x += size) {
        const atX = (x / size + 0.5) * stepX;
        const atY = (y / size + 0.5) * stepY;
        let mask = 0;
        near.forEach(({ back, outX, outY, x: midX, y: midY }, i) => {
          const [dx, dy] = [atX - midX, atY - midY];
          if (Math.abs(back[0] * dx + back[2] * dy) < outX && Math.abs(back[1] * dx + back[3] * dy) < outY)
            mask |= 1 << i;
        });
        const last = row[row.length - 1];
        const w = Math.min(size, wide - x);
        if (last?.mask === mask) last.w += w;
        else row.push({ x, y, w, h: Math.min(size, tall - y), mask });
      }
      above = row.map(patch => {
        const same = above.find(({ x, w, mask }) => x === patch.x && w === patch.w && mask === patch.mask);
        if (!same) {
          if (patch.mask) done.push(patch);
          return patch;
        }
        same.h += patch.h;
        return same;
      });
    }
    return done;
  };

  const drawLens = (sheet: Sheet, piece: Piece, lens: Lens, scale: number) => {
    const { look, plate, map, light } = sheet;
    const { body, copy, full } = lens;
    const rest = clamp(body.rest);
    const lift = Math.max(1 - body.rest, 0);
    const slant = mix(Math.PI / 2, -Math.PI / 12, clamp(lift));
    const { w, h, pull, bend, own, coat } = piece;
    const { tint, filled, vibrant } = lens.settings();
    const view = lens.view!;
    const area = plate.area || view;
    const wide = Math.max(1, Math.round(view.w * scale));
    const tall = Math.max(1, Math.round(view.h * scale));
    const { x, y } = reserve(lens, wide, tall);
    const away = body.x - w / 2;
    const form = times(bend, [body.sx, 0, 0, body.sy]);
    const local = times(own, form);
    const home = { x: bend[0] * away + pull.x, y: bend[1] * away + pull.y };
    const { control } = lens.settings();
    const small = control === 'slider' || control === 'switch';
    const covers = small && !filled;
    const pill = readColor(tint === 'auto' ? '#ffffff' : tint);
    const { m } = map;
    copy.items.forEach((item, i) => parts.set([item.x, item.y, item.w, item.h], i * 4));
    use(loupe, {
      uSize: [view.w, view.h],
      uScale: scale,
      uLive: plate.sharp ? 1 : 0,
      uOrigin: [view.x, view.y],
      uPlateRect: [area.x, area.y, area.w, area.h],
      uPageOrigin: [map.x, map.y],
      uPrintRect: Object.values(sheet.printed!),
      uInkRect: copy.area ? Object.values(copy.area) : [0, 0, 0.001, 0.001],
      uHalf: [body.w / 2, body.h / 2],
      uCenter: [w / 2 + home.x, h / 2 + home.y],
      uBack: inverse(form),
      uHome: [piece.x + own[0] * home.x + own[2] * home.y, piece.y + own[1] * home.x + own[3] * home.y],
      uTurn: local,
      uGrid: [body.x, h / 2, body.sx, body.sy],
      uItems: parts,
      uWarp: [body.out, 36, body.face, body.magnify],
      uBody: [
        full * (small ? 0.3 : 0.15) * look.refraction * lift,
        Math.max(full * (small ? 0.18 : 0.1) * lift, 0.01),
        small ? 0 : (full / 19) * lift,
        lift
      ],
      uReach: [small ? 0 : full * 0.2 * lift, Math.max(full * 0.16 * lift, 0.01), full * 0.16, filled ? 1 : 0],
      uSlant: [Math.cos(slant), Math.sin(slant)],
      uShell: [small ? mix(0.15, 0.4, coat.shade) : 0.1, small ? 0.1 * lift : 0, covers ? 1 : 0, coat.shade],
      uPill: [pill.r, pill.g, pill.b, pill.a],
      uRest: [rest, tint === 'auto' && !small ? 1 : 0, 2.2, vibrant ? 1 : 0],
      uDrop: control === 'slider' ? [0.14 * rest, 5, 1, 0] : [0, 1, 0, 0],
      uInkRow: filled ? 0.5 : 1,
      uFine: scale * gainOf(local),
      uShine: look.shine,
      uRim: [clamp(2 / engine.dpr, 2 / 3, 1), 0.7 * clamp(engine.dpr - 2, 0, 1)],
      uLight: [Math.cos(light.value), Math.sin(light.value)]
    });
    gl.uniformMatrix2fv(loupe.slots.get('uPage') || null, false, m);
    gl.uniform1i(loupe.slots.get('uCount') || null, copy.items.length);
    bind(loupe, 'uPlate', 0, plate.sharp);
    bind(loupe, 'uPrint', 1, sheet.print!.texture);
    bind(loupe, 'uInk', 2, copy.texture);
    paint(null, x, canvas.height - y - tall, wide, tall);
  };

  const stamp = (copy: Raster) => {
    copy.texture ??= newTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, copy.texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, copy.canvas!);
  };

  const sample = (plate: Plate, rects: Box[]) => {
    const area = plate.area!;
    let widest = 1;
    rects.forEach(({ x, y, w, h }, i) => {
      spots.set([(x - area.x) / area.w, (y - area.y) / area.h, w / area.w, h / area.h], i * 4);
      widest = Math.max(widest, w, h);
    });
    resize(swatch, MAX_PIECES, 1);
    use(probe, { uSize: [1, 1], uSpot: spots, uLod: Math.max(0, Math.log2((widest * plate.scale) / 5)) });
    bind(probe, 'uPlate', 0, plate.sharp);
    paint(swatch.frame, 0, 0, MAX_PIECES, 1);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pixels);
    gl.bufferData(gl.PIXEL_PACK_BUFFER, MAX_PIECES * 4, gl.STREAM_READ);
    gl.readPixels(0, 0, MAX_PIECES, 1, gl.RGBA, gl.UNSIGNED_BYTE, 0);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)!;
    gl.flush();
    return () => {
      if (gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.SIGNALED) return null;
      const colors = new Uint8Array(MAX_PIECES * 4);
      gl.deleteSync(fence);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pixels);
      gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, colors);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      return colors;
    };
  };

  const develop = ({ kept, fresh }: Film, source: HTMLCanvasElement) => {
    flush();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, glimpse);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
    use(seen, {});
    bind(seen, 'uSource', 0, glimpse);
    paint(null, 0, 0, 1, 1);
    const stencil = (ctx: Context, mode: GlobalCompositeOperation) => {
      ctx.globalCompositeOperation = mode;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(canvas, 0, canvas.height - 1, 1, 1, 0, 0, ctx.canvas.width, ctx.canvas.height);
    };
    stencil(kept, 'destination-out');
    stencil(fresh, 'destination-in');
    kept.globalCompositeOperation = 'source-over';
    kept.drawImage(fresh.canvas, 0, 0);
  };

  const release = (plate: Plate) => {
    endFade(plate);
    plate.canvas?.remove();
    gl.deleteTexture(plate.sharp);
    [plate.half, plate.soft, plate.fill].forEach(discard);
    Object.assign(plate, { sharp: null, half: null, soft: null, fill: null, canvas: null, list: null });
  };

  const discard = (target: Target | null) => {
    if (!target) return;
    gl.deleteTexture(target.texture);
    gl.deleteFramebuffer(target.frame);
  };

  return {
    canvas,
    gl,
    ready,
    upload,
    uploadEnd,
    uploadShape,
    blend,
    endFade,
    soften,
    tone,
    draw,
    drawLens,
    stamp,
    flush,
    plan,
    isWaiting,
    sample,
    develop,
    release,
    discard
  };
};
const FRAME = 1 / 60;
const PLACES = ['x', 'y'] as const;

const chase = (s: Spring, target: number, [response, damping]: Bounce, dt: number) => {
  const rate = (2 * Math.PI) / response;
  const away = s.value - target;
  const firm = Math.exp(-rate * damping * dt);
  s.target = target;
  if (damping >= 1) {
    const push = s.speed + rate * away;
    const left = firm * (away + push * dt);
    s.value = target + left;
    s.speed = firm * push - rate * left;
    return;
  }
  const swing = rate * Math.sqrt(1 - damping * damping);
  const push = (s.speed + damping * rate * away) / swing;
  const cos = Math.cos(swing * dt);
  const sin = Math.sin(swing * dt);
  const left = firm * (away * cos + push * sin);
  s.value = target + left;
  s.speed = firm * swing * (push * cos - away * sin) - damping * rate * left;
};

const place = (s: Spring, value: number) => Object.assign(s, { value, target: value, speed: 0 });

const land = (s: Spring, [response, damping]: Bounce, limit: number) => {
  if (Math.hypot(s.value - s.target, (damping * s.speed * response) / Math.PI) < limit) place(s, s.target);
};

const isLanded = ({ value, target, speed }: Spring) => value === target && !speed;

const shareOf = (dt: number) => 1 - 0.7 ** (dt / FRAME);

const keepBeat = (since: number, dt: number, move: (dt: number) => void, beat: (dt: number) => void) => {
  let left = dt;
  while (left > 1e-6) {
    const due = Math.max(FRAME - since, 0);
    const lands = due < left + FRAME * 0.2;
    const step = lands ? Math.min(due, left) : left;
    move(step);
    since += step;
    left -= step;
    if (!lands) break;
    beat(since);
    since = 0;
  }
  return since;
};

const lawOf = (w: number, h: number) => {
  const long = Math.max(w, h, 1);
  const short = Math.max(Math.min(w, h), 1);
  const large = long >= 120;
  const thick = large ? clamp((short - 44) / 116) : 0;
  const wide = large ? clamp((long - 44) / 116) : 0;
  const hold: Bounce = [mix(0.262, 0.314, wide), 0.625];
  const free: Bounce = [mix(0.4, 0.36, wide), mix(0.375, 0.6, wide)];
  return {
    hold,
    free,
    swell: mix(16, 4, thick) / long,
    give: large ? mix(6000, 24000, thick) : 2000,
    wash: 1 - thick,
    lamp: large ? mix(0.3, 0.2, thick) : 1,
    size: Math.min(short * 1.5, 160)
  };
};

const createSpot = (x = 0, y = 0, size = 0): Spot => ({
  held: false,
  roams: false,
  from: { x, y },
  at: { x, y },
  moved: 0,
  lamp: spring(),
  size: spring(size),
  x: spring(x),
  y: spring(y)
});

const createFlow = (at = 0): Flow => ({ at, speed: 0, slow: 0, pace: 0, surge: 0 });

const createPress = (): Press => ({
  since: 0,
  size: null,
  trip: { x: 0, y: 0 },
  sx: spring(1),
  sy: spring(1),
  x: spring(),
  y: spring(),
  flows: [createFlow(), createFlow()],
  wash: spring(),
  spots: [createSpot()]
});

const offsetOf = ({ spots, x, y, sx, sy, trip }: Press) =>
  spots[0].held ? { x: x.value * sx.value + trip.x, y: y.value * sy.value + trip.y } : { ...trip };

const pressDown = (press: Press, x: number, y: number, w: number, h: number) => {
  const spot = createSpot(clamp(x, 0, w), clamp(y, 0, h), lawOf(w, h).size);
  const last = press.spots.find(({ lamp }) => lamp.value > 0);
  if (last) last.held = false;
  Object.assign(spot, { held: true, from: { x, y }, at: { x, y } });
  press.spots = last ? [spot, last] : [spot];
  press.size = { w, h };
  press.since = 0;
  const at = offsetOf(press);
  press.flows = [createFlow(at.x), createFlow(at.y)];
};

const pressMove = ({ spots: [spot] }: Press, x: number, y: number) => {
  const { from, at } = spot;
  if (Math.abs(x - at.x) + Math.abs(y - at.y) < 0.01) return;
  spot.at = { x, y };
  spot.moved = Math.max(spot.moved, 1e-6);
  spot.roams ||= Math.hypot(x - from.x, y - from.y) > 50;
};

const pressUp = (press: Press) => {
  press.spots[0].held = false;
  press.since = 0;
  press.flows = [createFlow(press.trip.x), createFlow(press.trip.y)];
};

const pullAlong = (from: number, to: number, length: number, give: number) => {
  const inside = clamp(to, 0, length) - clamp(from, 0, length);
  const excess = Math.max(0, Math.abs(to - from) - 0.75 * Math.abs(inside));
  return Math.sign(to - from) * Math.min(32 / length, excess / give);
};

const stepFlow = (flow: Flow, at: number, dt: number) => {
  const share = shareOf(dt);
  const before = Math.abs(flow.pace);
  flow.slow = mix(flow.slow, flow.speed, share);
  flow.pace = mix(flow.pace, flow.slow, share);
  flow.surge = mix(flow.surge, (Math.abs(flow.pace) - before) / dt, share);
  flow.speed = (at - flow.at) / dt;
  flow.at = at;
  const still = Math.max(Math.abs(flow.speed), Math.abs(flow.slow), Math.abs(flow.pace)) < 0.05;
  if (still && Math.abs(flow.surge) < 0.1) Object.assign(flow, createFlow(at));
};

const aimPress = (press: Press, w: number, h: number, soft: number) => {
  const { flows, spots, sx, sy, x, y } = press;
  const [{ held, from, at }] = spots;
  const { swell, give } = lawOf(w, h);
  const [across, down] = held ? [pullAlong(from.x, at.x, w, give), pullAlong(from.y, at.y, h, give)] : [0, 0];
  const strain = Math.abs(across) - Math.abs(down);
  const [ahead, along] = flows.map(({ surge }) => clamp(surge * 1e-5, -0.25, 0.25));
  const [yieldX, yieldY] = [Math.min(1, 100 / w), Math.min(1, 100 / h)];
  const base = held ? swell : 0;
  sx.target = 1 + soft * (base + strain + (ahead - along) * yieldX);
  sy.target = 1 + soft * (base - strain - (ahead - along) * yieldY);
  x.target = soft * w * (across - (ahead * yieldX * Math.sign(flows[0].pace)) / 2);
  y.target = soft * h * (down - (along * yieldY * Math.sign(flows[1].pace)) / 2);
};

const hasChanged = ({ size, spots }: Press, w: number) =>
  !spots[0].held && size !== null && Math.abs(w - size.w) > size.w * 0.005;

const moveSpot = (spot: Spot, w: number, h: number, dt: number, fade: number) => {
  const { held, roams, at, lamp, size } = spot;
  const law = lawOf(w, h);
  if (spot.moved) spot.moved += dt;
  const late = 2 * Math.PI * spot.moved;
  const trail: Bounce = [mix(0.0015, 0.15, (1 + late) * Math.exp(-late)), 1];
  const bright = held ? law.lamp * (roams ? 0.5 : 1) : 0;
  chase(lamp, bright, [held && !roams ? 0.1 : fade, 1], dt);
  chase(size, law.size * (held ? (roams ? 2 : 1) : 4), [0.5, 1], dt);
  chase(spot.x, clamp(at.x, 0, w), trail, dt);
  chase(spot.y, clamp(at.y, 0, h), trail, dt);
  return () => {
    land(lamp, [0.5, 1], 0.01);
    land(size, [0.5, 1], law.size * (held ? 0.005 : 0.001));
    land(spot.x, trail, 0.645);
    land(spot.y, trail, 0.645);
  };
};

const stepPress = (press: Press, w: number, h: number, soft: number, dt: number) => {
  const { sx, sy, x, y, wash, flows } = press;
  const law = lawOf(w, h);
  const { held } = press.spots[0];
  const [free, fade]: [Bounce, number] = hasChanged(press, w) ? [[0.3, 0.8], 0.18] : [law.free, 0.5];
  const bounce = held ? law.hold : free;
  const shine: Bounce = [held ? 0.1 : fade, 1];
  let settle: (() => void)[] = [];
  aimPress(press, w, h, soft);
  const step = Math.min(dt, 0.25);
  press.since = keepBeat(
    press.since,
    step,
    time => {
      for (const s of [sx, sy, x, y]) chase(s, s.target, bounce, time);
      chase(wash, held ? law.wash : 0, shine, time);
      settle = press.spots.map(spot => moveSpot(spot, w, h, time, fade));
    },
    time => {
      for (const s of [sx, sy, x, y]) land(s, bounce, 0.001);
      land(wash, shine, 0.01);
      settle.forEach(run => run());
      const at = offsetOf(press);
      PLACES.forEach((axis, i) => stepFlow(flows[i], at[axis], time));
      aimPress(press, w, h, soft);
    }
  );
  press.spots = press.spots.filter(({ lamp }, i) => !i || lamp.value > 0);
  const [{ lamp, size, x: spotX, y: spotY }] = press.spots;
  const lights = lamp.value > 0 || held ? [lamp, size, spotX, spotY] : [];
  const flowing = flows.some(({ speed, slow, pace, surge }) => speed || slow || pace || surge);
  return flowing || press.spots.length > 1 || ![sx, sy, x, y, wash, ...lights].every(isLanded);
};
const engine = {
  stage: null as Stage | null,
  sheets: new Map<Element, Sheet>(),
  pages: new Map<HTMLElement, Page>(),
  probe: null as { sheet: Sheet; bodies: Piece[]; read: () => Uint8Array | null } | null,
  desk: null as HTMLElement | null,
  pointer: null as Point | null,
  frame: 0,
  turn: 0,
  time: 0,
  awake: 0,
  dpr: 1,
  running: false,
  failed: false,
  calm: false,
  solid: false,
  stark: false,
  beforePaint: null as ((run: () => void) => void) | null,
  stop: null as (() => void) | null,
  retire: undefined as ReturnType<typeof setTimeout> | undefined,
  resting: false,
  spent: 0,
  pace: { gaps: [], level: 0, start: 0, hold: 0, retry: 0, wait: 1500, stuck: 0, rising: false } as Pace,
  steady: false,
  due: 0,
  turns: new Map<Element, Matrix>()
};

const wake = (time = 260) => {
  const now = performance.now();
  engine.awake = Math.max(engine.awake, now + time);
  if (engine.frame || !engine.sheets.size) return;
  if (now - engine.time > 100) engine.time = now - 16;
  engine.frame = requestAnimationFrame(tick);
};

const colors = new Map<string, Color>();
let palette: Context | null = null;

const readColor = (value: string) => {
  const known = colors.get(value);
  if (known) return known;
  palette ??= newCanvas().getContext('2d', { willReadFrequently: true })!;
  palette.fillStyle = '#ffffff';
  palette.fillStyle = value;
  const named = /^#(..)(..)(..)$|^rgba\((.+)\)$/.exec(palette.fillStyle);
  let channels = named?.[4]?.split(',').map(Number) ?? named?.slice(1, 4).map(part => parseInt(part, 16));
  if (!channels) {
    palette.clearRect(0, 0, 1, 1);
    palette.fillRect(0, 0, 1, 1);
    const [red, green, blue, alpha] = palette.getImageData(0, 0, 1, 1).data;
    channels = [red, green, blue, alpha / 255];
  }
  const [red, green, blue, a = 1] = channels;
  const color = { r: red / 255, g: green / 255, b: blue / 255, a };
  colors.set(value, color);
  return color;
};

const lumaOf = ({ r, g, b }: Pick<Color, 'r' | 'g' | 'b'>) => 0.2126 * r ** 2.2 + 0.7152 * g ** 2.2 + 0.0722 * b ** 2.2;

const parentOf = (node: Element) => node.parentElement || (node.getRootNode() as ShadowRoot).host || null;

const isDarkSite = ({ host }: Pick<Piece, 'host'>) =>
  lumaOf(readColor(getComputedStyle(parentOf(host) || host).color)) > 0.4;

const isDim = (piece: Pick<Piece, 'host' | 'ink' | 'settings'>) =>
  piece.ink && piece.settings().adaptive ? piece.ink === 'light' : isDarkSite(piece);

const tintOf = (piece: Piece) => {
  const { tint, tintOpacity } = piece.settings();
  const least = engine.stark ? 0.96 : engine.solid ? 0.88 : 0;
  const auto = tint === 'auto' || (least > 0 && tintOpacity < 0.3);
  const dim = isDim(piece);
  const color = readColor(auto ? (dim ? '#1a1a1b' : '#ffffff') : tint);
  return { auto, dim, color, cover: Math.max(tintOpacity, least) * color.a };
};

const shownIn = ({ bodies }: Pick<Sheet, 'bodies'>) => bodies.filter(({ settings }) => !settings().bare);

const bulkOf = (short: number) => clamp((short - 64) / 96);

const stainOf = ({ r, g, b }: Color, dim: boolean) => {
  const color = [r, g, b];
  const most = Math.max(r, g, b);
  const least = Math.min(r, g, b);
  const light = (most + least) / 2;
  if (most - least < 0.004) {
    const ground = light * 1.1875 - 0.25;
    return {
      deepR: ground,
      deepG: ground,
      deepB: ground,
      r: ground + 0.3125,
      g: ground + 0.3125,
      b: ground + 0.3125,
      even: 1
    };
  }
  const level = light * (dim ? 1.0877 : 0.6);
  const rich = ((dim ? 0.955 : 1.2) * (1 - Math.abs(2 * level - 1))) / (1 - Math.abs(2 * light - 1));
  const other = color.map(value => clamp(level + (value - light) * rich, 0, dim ? 1.2 : 1));
  const [deepR, deepG, deepB] = color.map((value, i) => mix(value, other[i], dim ? -0.286 : 1.1765));
  const [red, green, blue] = color.map((value, i) => mix(value, other[i], dim ? 1.597 : 0));
  return { deepR, deepG, deepB, r: red, g: green, b: blue, even: 0 };
};

const coatOf = (piece: Piece): Coat => {
  const { auto, dim, color, cover } = tintOf(piece);
  return {
    ...piece.coat,
    ...(!auto && stainOf(color, dim)),
    a: auto ? 0 : cover,
    veil: clamp(cover / 0.7),
    shade: dim ? 1 : 0,
    solid: auto ? clamp((cover - 0.7) / 0.3) : 0
  };
};

const isGlassOnly = (node: Element): boolean =>
  node.hasAttribute('data-glass') || (node.childElementCount > 0 && [...node.children].every(isGlassOnly));

const regionOf = ({ map, body }: Sheet): Box => {
  if (!body) return { x: 0, y: 0, w: 0, h: 0 };
  const { m } = map;
  const cx = body.x + body.w / 2;
  const cy = body.y + body.h / 2;
  const w = Math.abs(m[0]) * body.w + Math.abs(m[2]) * body.h;
  const h = Math.abs(m[1]) * body.w + Math.abs(m[3]) * body.h;
  return { x: map.x + m[0] * cx + m[2] * cy - w / 2, y: map.y + m[1] * cx + m[3] * cy - h / 2, w, h };
};

const matters = ({ root, sheets }: Page, node: Element) => {
  const all = [...sheets];
  if (all.some(({ plate }) => plate.list?.some(item => node.contains(item.node)))) return true;
  if (isGlassOnly(node)) return false;
  const above = all.filter(sheet => sheet.visible && sheet.body && !sheet.host.contains(node));
  if (!above.length) return false;
  const { left, top, width: w, height: h } = node.getBoundingClientRect();
  const origin = root.getBoundingClientRect();
  const box = { x: left - origin.left, y: top - origin.top, w, h };
  return !w || above.some(sheet => meets(box, grow(regionOf(sheet), 70)));
};

const forget = ({ reaches }: Page, nodes: Iterable<Element>) => {
  for (const node of nodes) {
    for (const known of reaches.keys()) if (node.contains(known) || known.contains(node)) reaches.delete(known);
  }
};

const isLight = ({ type, attributeName, addedNodes, removedNodes }: MutationRecord) => {
  if (type === 'attributes') return /^(style|aria-value)/.test(attributeName!);
  return type === 'characterData' || [...addedNodes, ...removedNodes].every(node => node instanceof Text);
};

const staleLenses = (sheets: Iterable<Sheet>, isMoved: (piece: Piece) => boolean = () => true, due = false) => {
  for (const { pieces } of sheets) {
    for (const piece of pieces) {
      if (!piece.lenses.size || !isMoved(piece)) continue;
      for (const lens of piece.lenses) {
        lens.stale = true;
        lens.copy.due ||= due;
      }
    }
  }
};

const renewAll = (due = false) => {
  if (due) rises.clear();
  for (const page of engine.pages.values()) {
    page.shifted = true;
    page.bald.clear();
    if (due) notice(page, [page.root]);
  }
  staleLenses(engine.sheets.values(), undefined, due);
  wake();
};

const notice = (page: Page, nodes: Iterable<EventTarget | null>, { hover = false, light = false } = {}) => {
  const elements = new Set<Element>();
  for (const node of nodes) {
    const element = node instanceof Element ? node : node instanceof Node ? node.parentElement : null;
    if (element && !inStage(element)) elements.add(element);
  }
  if (!elements.size) return;
  const around = [...elements];
  staleLenses(page.sheets, ({ host }) => around.some(node => node !== host && node.contains(host)));
  if (elements.size > 60) {
    page.shifted = true;
    page.bald.clear();
  } else if (hover || light) forget(page, elements);
  else {
    const homes = new Set([...elements].map(element => element.parentElement || element));
    forget(page, homes);
    for (const home of homes) for (const node of page.bald) if (home.contains(node)) page.bald.delete(node);
  }
  if (elements.size > 60) page.touched.add(page.root);
  else {
    for (const element of elements) {
      if (matters(page, element)) page.touched.add(element);
      else page.doubt = true;
    }
  }
  page.stale ||= page.touched.size > 0;
  wake();
};

const motionsOf = ({ root }: Page) => root.getAnimations?.({ subtree: true }) || [];

const animated = (page: Page) =>
  motionsOf(page).flatMap(({ playState, effect, timeline }) => {
    const target = effect instanceof KeyframeEffect ? effect.target : null;
    return playState === 'running' && target && timeline === document.timeline ? [target] : [];
  });

const openPage = (root: HTMLElement) => {
  const known = engine.pages.get(root);
  if (known) return known;
  const page: Page = {
    root,
    reaches: new Map(),
    bald: new Set(),
    shifted: true,
    linked: false,
    sheets: new Set(),
    order: [],
    entries: [],
    marks: new Map(),
    pinned: false,
    backing: '#ffffff',
    scanned: [],
    touched: new Set([root]),
    changed: new Set(),
    movers: new Set(),
    version: 0,
    stale: true,
    doubt: false,
    moving: true,
    next: 0,
    seen: 0,
    close: () => {
      watcher.disconnect();
      sizes.disconnect();
      events.forEach(([name, run]) => root.removeEventListener(name, run as EventListener, true));
      engine.pages.delete(root);
    }
  };
  const onRefresh = () => notice(page, [root]);
  const onChange = (event: Event) => notice(page, [event.target]);
  const onMotion = () => {
    page.shifted = true;
    page.moving = true;
    wake();
  };
  const onHover = ({ target, relatedTarget }: PointerEvent) => {
    const from = relatedTarget as Element | null;
    const to = target as Element;
    const topmost = (node: Element, other: Element | null) => {
      let top = node;
      while (top !== root && top.parentElement && !top.parentElement.contains(other)) top = top.parentElement;
      return top;
    };
    if (to.contains(from)) return;
    notice(page, [topmost(to, from), from && root.contains(from) ? topmost(from, to) : null], { hover: true });
  };
  const events = [
    ...['transitionrun', 'animationstart'].map(name => [name, onMotion] as const),
    ...[
      'load',
      'loadeddata',
      'play',
      'pause',
      'seeked',
      'input',
      'focusin',
      'focusout',
      'toggle',
      'fullscreenchange'
    ].map(name => [name, onChange] as const),
    ['pointerover', onHover] as const
  ];
  events.forEach(([name, run]) => root.addEventListener(name, run as EventListener, { capture: true, passive: true }));
  const watcher = new MutationObserver(records =>
    notice(page, new Set(records.map(record => record.target)), {
      light: records.every(isLight)
    })
  );
  watcher.observe(root, { subtree: true, childList: true, characterData: true, attributes: true });
  const sizes = new ResizeObserver(onRefresh);
  sizes.observe(root);
  engine.pages.set(root, page);
  return page;
};

const cropOf = ({ host }: Sheet, { root }: Page): Box | null => {
  const origin = root.getBoundingClientRect();
  let frame: Box | null = null;
  let { position } = getComputedStyle(host);
  for (let node = host.parentElement; node && node !== root && node !== document.body; node = node.parentElement) {
    if (position === 'fixed') break;
    const style = getComputedStyle(node);
    const placed = style.position !== 'static';
    if (position === 'absolute' && !placed) continue;
    position = style.position;
    if (style.overflowX === 'visible' || style.overflowY === 'visible') continue;
    const { left, top, width, height } = node.getBoundingClientRect();
    const box = { x: left - origin.left, y: top - origin.top, w: width, h: height };
    frame = frame ? overlap(frame, box) : box;
  }
  return frame;
};

const reachOf = (sheet: Sheet, page: Page, near: Box) => {
  const frame = cropOf(sheet, page);
  const wide = grow(near, 200);
  return frame ? join(grow(near, 30), overlap(wide, frame)) : wide;
};

const isPaced = () => engine.turn % PACES[engine.pace.level] > 0;

const scan = (page: Page, now: number) => {
  const { root } = page;
  const shown = [...page.sheets].filter(sheet => sheet.visible && sheet.body);
  if (!shown.length) return;
  if (page.moving) {
    const movers = new Set(animated(page));
    const carries = (node: Element) => node.matches('[data-glass]') || node.querySelector('[data-glass]');
    page.moving = false;
    for (const node of new Set([...movers, ...page.movers])) {
      const seen = matters(page, node);
      if (seen) page.touched.add(node);
      page.moving ||= movers.has(node) && Boolean(seen || carries(node));
    }
    forget(page, movers);
    page.movers = movers;
    page.stale ||= page.touched.size > 0;
    if (page.moving) wake();
  }
  const near = shown.map(sheet => overlap(grow(regionOf(sheet), 60), sheet.root));
  if (near.every(area => page.scanned.some(known => holds(known, area)))) {
    if (!page.stale && !(page.doubt && now > page.seen + 400)) return;
    if (now < page.next || isPaced()) {
      wake();
      return;
    }
  }
  const began = performance.now();
  const areas = new Map(shown.map((sheet, i) => [sheet, reachOf(sheet, page, near[i])]));
  if (page.shifted || page.linked) page.reaches.clear();
  page.shifted = false;
  Object.assign(page, readPage(page, areas, engine.sheets), {
    scanned: [...areas.values()],
    backing: backingOf(root),
    changed: page.touched,
    touched: new Set(),
    version: page.version + 1,
    stale: false,
    doubt: false,
    moving: true,
    seen: now
  });
  if (page.version % 50 === 0) {
    for (const nodes of [page.reaches, page.bald]) {
      for (const node of nodes.keys()) if (!node.isConnected) nodes.delete(node);
    }
  }
  page.linked = motionsOf(page).some(({ timeline }) => timeline !== document.timeline);
  page.pinned ||= page.linked;
  page.next = now + (performance.now() - began) * 4;
  const rank = (sheet: Sheet) => page.marks.get(sheet) ?? page.entries.length;
  page.order = [...page.sheets].sort((a, b) => rank(a) - rank(b));
};

const turnOf = (node: Element | null): Matrix => {
  if (!node) return UNIT;
  const known = engine.turns.get(node);
  if (known) return known;
  const above = isRaised(node) ? UNIT : turnOf(parentOf(node));
  const turn = matrixOf(getComputedStyle(node));
  const m = turn ? times(above, turn) : above;
  engine.turns.set(node, m);
  return m;
};

const frameOf = (node: HTMLElement): Frame => {
  const { left, top, width, height } = node.getBoundingClientRect();
  const m = turnOf(node);
  const still = m.every((value, i) => Math.abs(value - UNIT[i]) < 1e-5);
  const edge = node.clientLeft;
  return {
    x: left + width / 2,
    y: top + height / 2,
    w: Math.max(0, (still ? width : node.offsetWidth) - edge * 2),
    h: Math.max(0, (still ? height : node.offsetHeight) - node.clientTop * 2),
    m: still ? UNIT : m,
    edge
  };
};

const paceOf = (piece: Piece, shift: Point, dt: number): Point => {
  const { spot, seen } = piece;
  const pace = (axis: 'x' | 'y') => {
    if (!seen || dt < 0.001) return 0;
    const moved = (spot[axis] - seen[axis]) / dt;
    const own = moved - shift[axis] / dt;
    return Math.abs(moved) < Math.abs(own) ? moved : own;
  };
  const next = { x: pace('x'), y: pace('y') };
  piece.seen = { ...spot };
  return next;
};

const localOf = ({ spot, turn, w, h }: Piece, { x, y }: Point): [number, number] => {
  const back = inverse(turn);
  const [dx, dy] = [x - spot.x, y - spot.y];
  return [back[0] * dx + back[2] * dy + w / 2, back[1] * dx + back[3] * dy + h / 2];
};

const flexPiece = (piece: Piece, settings: PieceSettings, shift: Point, dt: number) => {
  const { w, h, press } = piece;
  const soft = engine.calm || settings.bare ? 0 : settings.elasticity;
  const pace = paceOf(piece, shift, dt);
  press.trip = { x: press.trip.x + pace.x * dt, y: press.trip.y + pace.y * dt };
  if (piece.held) pressMove(press, ...localOf(piece, piece.held));
  const busy = stepPress(press, w, h, soft, dt);

  const [sx, sy] = [press.sx.value, press.sy.value];
  const pull = { x: press.x.value * sx, y: press.y.value * sy };
  const flat = Math.max(Math.abs(sx - 1), Math.abs(sy - 1)) < 0.001 && Math.hypot(pull.x, pull.y) < 0.05;
  piece.bend = flat ? UNIT : [sx, 0, 0, sy];
  piece.pull = flat ? { x: 0, y: 0 } : pull;
  const { x, y } = piece.pull;
  const css = flat ? '' : `matrix(${sx.toFixed(6)},0,0,${sy.toFixed(6)},${x.toFixed(4)},${y.toFixed(4)})`;
  if (css !== piece.css) Object.assign(piece.content.style, { transform: css, willChange: css && 'transform' });
  const glow = Math.round(press.wash.value * (1 - piece.coat.shade) * 100) / 100;
  if (glow !== piece.glow) piece.content.style.setProperty('--glass-press', `${glow}`);
  Object.assign(piece, { css, glow });
  piece.flex = flat ? piece.own : times(piece.own, piece.bend);
  return busy;
};

const revealPiece = (piece: Piece, shown: boolean, dt: number) => {
  if (piece.presence === 1) return false;
  if (shown) piece.age += dt;
  const t = clamp((piece.age - piece.delay) / 0.8);
  piece.presence = 1 - (1 - t) ** 3;
  piece.content.style.opacity = t === 1 ? '' : clamp(t * 1.9 - 0.35).toFixed(3);
  return true;
};

const placeSheet = (sheet: Sheet, { x, y, w, h, m }: Frame): Point => {
  const { root } = sheet.page;
  const { left, top, width, height } = root.getBoundingClientRect();
  const full = root === document.documentElement;
  const shift = sheet.corner ? { x: left - sheet.corner.x, y: top - sheet.corner.y } : { x: 0, y: 0 };
  sheet.root = {
    x: 0,
    y: 0,
    w: full ? Math.max(width, root.scrollWidth) : width,
    h: full ? Math.max(height, root.scrollHeight) : height
  };
  sheet.corner = { x: left, y: top };
  sheet.map = { m, x: x - (m[0] * w + m[2] * h) / 2 - left, y: y - (m[1] * w + m[3] * h) / 2 - top };
  sheet.gain = gainOf(m);
  return shift;
};

const dressPlain = (piece: Piece, look: Look | null) => {
  const bare = { background: '', boxShadow: '', backdropFilter: '', webkitBackdropFilter: '' };
  const dress = look ? frostStyle(look, piece) : bare;
  const plain = look ? JSON.stringify(dress) : '';
  if (piece.plain === plain) return;
  piece.plain = plain;
  piece.content.style.opacity = '';
  Object.assign(piece.host.style, dress);
};

const placePieces = (sheet: Sheet, host: Frame, shift: Point, dt: number) => {
  const back = inverse(host.m);
  let busy = false;
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  sheet.bodies = [];
  for (const piece of sheet.pieces) {
    const frame = piece.host === sheet.host ? host : frameOf(piece.host);
    const { w, h } = frame;
    const extra = sheet.bodies.length === MAX_PIECES;
    if (extra || piece.plain) dressPlain(piece, extra && !piece.settings().bare ? sheet.look : null);
    if (!w || !h || extra) continue;
    sheet.bodies.push(piece);
    const settings = piece.settings();
    const dx = frame.x - host.x;
    const dy = frame.y - host.y;
    piece.x = back[0] * dx + back[2] * dy + host.w / 2;
    piece.y = back[1] * dx + back[3] * dy + host.h / 2;
    piece.w = w;
    piece.h = h;
    piece.spot = { x: frame.x, y: frame.y };
    piece.turn = frame.m;
    piece.own = frame === host ? UNIT : times(back, frame.m);
    piece.radius = clamp(settings.borderRadius - frame.edge, 0, Math.min(w, h) / 2);
    busy = glide(piece.coat, coatOf(piece), dt) || busy;
    busy = flexPiece(piece, settings, shift, dt) || busy;
    for (const lens of piece.lenses) busy = moveLens(piece, lens, dt) || busy;
    busy = revealPiece(piece, sheet.shown, dt) || busy;
    const { flex, pull } = piece;
    const wide = (Math.abs(flex[0]) * w + Math.abs(flex[2]) * h) / 2;
    const tall = (Math.abs(flex[1]) * w + Math.abs(flex[3]) * h) / 2;
    left = Math.min(left, piece.x + pull.x - wide);
    top = Math.min(top, piece.y + pull.y - tall);
    right = Math.max(right, piece.x + pull.x + wide);
    bottom = Math.max(bottom, piece.y + pull.y + tall);
  }
  sheet.body = sheet.bodies.length ? { x: left, y: top, w: right - left, h: bottom - top } : null;
  return busy;
};

const dropOf = ({ shadow }: Look, bulk: number) =>
  shadow > 0.5 ? mix(44, 64, bulk) : shadow > 0 ? mix(17, 54, bulk) : 3;

const frameSheet = (sheet: Sheet, body: Box) => {
  const { look, map, corner, bulk } = sheet;
  const snug = grow(body, dropOf(look, bulk));
  const known = sheet.frame;
  if (!known || !holds(known, snug) || known.w > snug.w + 90 || known.h > snug.h + 90) {
    const { x, y, w, h } = grow(snug, known ? 16 : 2);
    sheet.frame = { x: Math.floor(x), y: Math.floor(y), w: Math.ceil(w) + 1, h: Math.ceil(h) + 1 };
  }
  const { x, y, w, h } = sheet.frame!;
  const snap = (start: number) =>
    map.m === UNIT ? (Math.round(start * engine.dpr) - start * engine.dpr) / engine.dpr : 0;
  sheet.view = { x: x + snap(map.x + corner!.x + x), y: y + snap(map.y + corner!.y + y), w, h };
};

const restAngle = ({ lightAngle }: Look) => ((lightAngle - 90) * Math.PI) / 180;

const aimLight = (sheet: Sheet, material: Look, host: Frame, dt: number) => {
  const { light, gain } = sheet;
  const rest = restAngle(material);
  let lean = 0;
  if (material.followPointer && engine.pointer && !engine.calm) {
    const dx = engine.pointer.x - host.x;
    const dy = engine.pointer.y - host.y;
    const outX = Math.max(0, Math.abs(dx) - (host.w * gain) / 2);
    const outY = Math.max(0, Math.abs(dy) - (host.h * gain) / 2);
    const near = clamp(1 - Math.hypot(outX, outY) / 260) * clamp(Math.hypot(dx, dy) / 60);
    const turn = Math.atan2(dy, dx) - rest;
    lean = clamp(Math.atan2(Math.sin(turn), Math.cos(turn)) * 0.7, -1.3, 1.3) * near * near * (3 - 2 * near);
  }
  light.target = rest + lean;
  return settle(light, 40, 11, dt);
};

const weighSheet = (sheet: Sheet) => {
  const { outline, look } = sheet;
  const even = Math.min(look.frost / 10, 1);
  sheet.bulk = 0;
  sheet.haze = 0;
  for (const { w, h, coat } of shownIn(sheet)) {
    const bulk = bulkOf(outline ? outline.thick * w * 2 : Math.min(w, h));
    sheet.bulk = Math.max(sheet.bulk, bulk);
    sheet.haze = Math.max(sheet.haze, mix(1.43, 7.6 * bulk, coat.veil) * even);
  }
  sheet.haze = Math.round(Math.hypot(sheet.haze, Math.max(look.frost - 10, 0)) * 8) / 8;
};

const measureSheet = (sheet: Sheet, dt: number) => {
  const material = sheet.material();
  const frost = engine.solid ? Math.max(material.frost, 14) : material.frost;
  const host = frameOf(sheet.host);
  const shift = placeSheet(sheet, host);
  sheet.look.merge = material.merge;
  let busy = glide(sheet.look, { ...material, frost }, dt);
  busy = placePieces(sheet, host, shift, dt) || busy;
  if (!sheet.body) return busy;
  weighSheet(sheet);
  frameSheet(sheet, sheet.body);
  return aimLight(sheet, material, host, dt) || busy;
};

const releaseSheet = (sheet: Sheet) => {
  engine.stage?.release(sheet.plate);
  engine.stage?.discard(sheet.print);
  Object.assign(sheet, { print: null, printed: null });
  if (engine.probe?.sheet === sheet) engine.probe = null;
  sheet.panes.splice(0).forEach(pane => pane.remove());
};

const clearSheet = (sheet: Sheet) => {
  releaseSheet(sheet);
  resizeCanvas(sheet.canvas, 1, 1);
  Object.assign(sheet, { sign: [], frame: null });
};

const isSame = ({ changed }: Page, before: Item[] | null, after: Item[], except?: Element) =>
  before?.length === after.length &&
  after.every(({ node, box, state }, i) => {
    const old = before[i];
    const { x, y, right, bottom } = old.box;
    const still = box.x === x && box.y === y && box.right === right && box.bottom === bottom;
    return still && node === old.node && state.alpha === old.state.alpha;
  }) &&
  ![...changed].some(node => node !== except && after.some(item => node.contains(item.node)));

const sharedOf = (sheet: Sheet) => {
  const { page } = sheet;
  const mark = page.entries[page.marks.get(sheet) ?? -1];
  return mark && 'effects' in mark ? mark.effects : [];
};

const paintPlate = (sheet: Sheet, list: Item[], area: Box, scale: number) => {
  const { plate, page } = sheet;
  plate.canvas ??= tuckCanvas(sheet.canvas.parentElement!);
  resizeCanvas(plate.canvas, Math.max(1, Math.round(area.w * scale)), Math.max(1, Math.round(area.h * scale)));
  const ctx = plate.canvas.getContext('2d', { alpha: false })!;
  plate.live = paintItems(ctx, list, area, scale, page.backing, sharedOf(sheet));
  return plate.canvas;
};

const copyPage = (sheet: Sheet, list: Item[], area: Box, scale: number) => {
  const stage = engine.stage!;
  try {
    stage.endFade(sheet.plate);
    stage.upload(sheet.plate, paintPlate(sheet, list, area, scale));
    return true;
  } catch {
    return false;
  }
};

const faceOf = ({ node, box, state: { style } }: Item) => {
  const source = node instanceof HTMLImageElement ? node.currentSrc : '';
  const size = [box.x, box.y, box.right, box.bottom, ...box.m];
  return [source, ...size, ...FACE.map(name => style[name])].join('|');
};

const canFade = (sheet: Sheet, list: Item[], item: Item) => {
  const { effects, style } = item.state;
  const own = effects[effects.length - 1];
  const others = list.filter(other => other !== item);
  return (
    Number(style.opacity) < 1 &&
    own?.alpha === Number(style.opacity) &&
    !sharedOf(sheet).includes(own) &&
    !others.some(other => item.node.contains(other.node)) &&
    !effects.some(({ tone }) => tone) &&
    list.every(
      ({ live, murky, state }) => !live && !murky && state.effects.every(({ blend }) => blend === 'source-over')
    )
  );
};

const openFade = (sheet: Sheet, stage: Stage, list: Item[], item: Item): Fade | null => {
  const { plate, page } = sheet;
  const { area, scale } = plate;
  const before = plate.list!;
  const rest = list.filter(other => other !== item);
  const pure = !before.some(({ node }) => node === item.node);
  const past = before.filter(({ node }) => node !== item.node);
  if (!isSame(page, past, rest, item.node) || !canFade(sheet, list, item)) return null;
  const own = item.state.effects[item.state.effects.length - 1];
  const { alpha } = own;
  const missed = misses.count;
  let low: WebGLTexture | null = null;
  try {
    own.alpha = 1;
    const high = stage.uploadEnd(paintPlate(sheet, list, area!, scale));
    own.alpha = alpha;
    if (misses.count > missed) {
      stage.gl.deleteTexture(high);
      return null;
    }
    if (pure) {
      low = plate.sharp;
      plate.sharp = null;
    } else low = stage.uploadEnd(paintPlate(sheet, rest, area!, scale));
    return { node: item.node, look: faceOf(item), low: low!, high };
  } catch {
    own.alpha = alpha;
    return null;
  }
};

const fadePlate = (sheet: Sheet, stage: Stage, list: Item[]) => {
  const { plate, page } = sheet;
  const { fade } = plate;
  const known = fade && list.find(({ node }) => node === fade.node);
  const [rest, past] = [list, plate.list!].map(all => all.filter(({ node }) => node !== fade?.node));
  const kept = fade && isSame(page, past, rest, fade.node) && (!known || faceOf(known) === fade.look);
  if (!kept) {
    const next = list.filter(({ node }) => page.changed.has(node));
    if (next.length !== 1) return false;
    const opened = openFade(sheet, stage, list, next[0]);
    if (!opened) return false;
    stage.endFade(plate);
    plate.fade = opened;
  }
  const item = list.find(({ node }) => node === plate.fade!.node);
  stage.blend(plate, plate.fade!, item ? Number(item.state.style.opacity) : 0);
  Object.assign(plate, { list, version: page.version, haze: -1, misty: false });
  blurPlate(sheet, stage);
  return true;
};

const blurPlate = ({ plate, haze, bodies, look }: Sheet, stage: Stage) => {
  const misty = plate.misty || (look.frost > 0 && shownIn({ bodies }).some(({ coat }) => coat.veil > 0));
  if (plate.haze === haze && plate.misty === misty) return false;
  if (haze > 0 && plate.haze !== haze) {
    stage.soften(plate, haze * plate.scale, 'soft');
    stage.soften(plate, haze * plate.scale * 0.5, 'half');
  }
  if (misty && !plate.misty) stage.soften(plate, 15.5 * plate.scale, 'fill');
  Object.assign(plate, { haze, misty });
  return true;
};

const tunePace = (now: number, gap: number) => {
  const { pace } = engine;
  if (gap <= 0 || gap > 1000) {
    pace.gaps = [];
    return;
  }
  pace.gaps.push(gap);
  const sum = pace.gaps.reduce((total, value) => total + value, 0);
  if (pace.gaps.length < (sum > 400 ? 4 : 10)) return;
  const mean = sum / pace.gaps.length;
  const late = pace.gaps.filter(value => value > 20).length > 1;
  const last = PACES.length - 1;
  pace.gaps = [];
  if (!late) {
    if (!pace.level || now < pace.retry) return;
    pace.level--;
    pace.rising = true;
    pace.retry = now + pace.wait;
  } else if (now < pace.hold) {
    return;
  } else if (pace.level === last) {
    if (mean < pace.start * 0.97 || ++pace.stuck < 4) return;
    pace.stuck = 0;
    pace.level = 0;
    pace.hold = now + 15000;
  } else {
    if (!pace.level) pace.start = mean;
    pace.wait = pace.rising ? Math.min(pace.wait * 2, 30000) : 1500;
    pace.level = Math.min(last, pace.level + (mean > 30 ? 2 : 1));
    pace.rising = false;
    pace.stuck = 0;
    pace.retry = now + pace.wait;
  }
};

const isResting = () => engine.resting || isPaced();

const faded = (item: Item, alpha: number): Item => {
  const { state } = item;
  const effect: Effect = { ...PLAIN, alpha, active: true };
  return { ...item, state: { ...state, alpha: state.alpha * alpha, effects: [effect, ...state.effects] } };
};

const refreshPlate = (sheet: Sheet, stage: Stage) => {
  const { page, plate } = sheet;
  const corner = sheet.corner!;
  const body = regionOf(sheet);
  const wide = Math.max(1 / Math.min(sheet.look.zoom, sheet.material().zoom, 1) - 1, 0) * Math.max(body.w, body.h);
  const reach = Math.max(mix(44, 68, sheet.bulk), sheet.haze * 2.5 + 8) + wide / 2;
  const wanted = overlap(grow(body, reach), sheet.root);
  if (!(wanted.w >= 1 && wanted.h >= 1)) return false;
  const end = page.marks.get(sheet) ?? page.entries.length;
  const { cutout } = sheet.look;
  const under = page.order.filter(other => other !== sheet && !(cutout && other.host.contains(sheet.host)));
  const skipped = new Set<Element>(
    cutout ? page.order.filter(other => !under.includes(other)).map(({ canvas }) => canvas) : []
  );
  const lower = under.filter(other => other.body && (page.marks.get(other) ?? Infinity) < end);
  const beneath = lower.filter(other => meets(regionOf(other), body));
  const hints = lower.map(other => {
    const both = overlap(regionOf(other), body);
    return { host: other.host, alpha: clamp(Math.min(both.w, both.h) / 18) };
  });
  const itemsIn = (area: Box) =>
    page.entries.slice(0, end).flatMap(entry => {
      if (!('node' in entry) || skipped.has(entry.node) || !meets(entry.reach, area)) return [];
      const hint = hints.find(({ host, alpha }) => alpha < 1 && host.contains(entry.node));
      if (!hint) return [entry];
      return hint.alpha ? [faded(entry, hint.alpha)] : [];
    });
  if (stage.isWaiting(beneath)) stage.flush();
  const zoom = clamp(sheet.material().zoom, 1, 1.6);
  const settled = beneath.every(other => plate.lower.get(other) === other.drawn);
  const same = plate.zoom === zoom && plate.dpr === engine.dpr && plate.cut === cutout;
  const usable = plate.sharp && same && (!plate.live || isResting()) && plate.area && holds(plate.area, wanted);
  if (usable && (plate.version === page.version || isSame(page, plate.list, itemsIn(plate.area!)))) {
    plate.version = page.version;
    if (settled) {
      plate.churn = 0;
      return blurPlate(sheet, stage);
    }
  }
  if (usable && settled && plate.list && fadePlate(sheet, stage, itemsIn(plate.area!))) return true;
  plate.churn++;
  const snap = (value: number) => Math.floor(value * engine.dpr) / engine.dpr;
  const areaAround = (margin: number) => {
    const wider = overlap(grow(wanted, margin), sheet.root);
    const x = snap(wider.x + corner.x) - corner.x;
    const y = snap(wider.y + corner.y) - corner.y;
    return { x, y, w: Math.ceil(wider.x + wider.w - x), h: Math.ceil(wider.y + wider.h - y) };
  };
  const moved = plate.area && !holds(plate.area, wanted);
  const roomy = areaAround(120);
  const area = moved && plate.churn < 3 && !itemsIn(roomy).some(item => item.sealed) ? roomy : areaAround(8);
  const list = itemsIn(area);
  const scale = Math.min(engine.dpr * zoom, Math.sqrt(MAX_PIXELS / (area.w * area.h)));
  const began = performance.now();
  sheet.blind = list.some(item => item.sealed) || !copyPage(sheet, list, area, scale);
  if (plate.live) engine.spent += performance.now() - began;
  plate.version = page.version;
  if (sheet.blind) {
    stage.release(plate);
    Object.assign(plate, { area: null, live: false });
    return true;
  }
  const drawn = new Map(lower.map(other => [other, other.drawn]));
  Object.assign(plate, {
    area,
    scale,
    list,
    zoom,
    cut: cutout,
    lower: drawn,
    dpr: engine.dpr,
    haze: -1,
    misty: false
  });
  blurPlate(sheet, stage);
  return true;
};

const litOf = ({ w, h, press: { size } }: Piece) =>
  size && w > size.w * 1.02 ? Math.min(w, (size.w * h) / size.h) : w;

const glowOf = ({ wash, spots }: Press) => [
  wash.value,
  ...spots.flatMap(({ lamp, x, y, size }) =>
    lamp.value ? [lamp, x, y, size].map(({ value }, i) => (i ? value / 50 : value)) : 0
  )
];

const signatureOf = ({ view, map, look, light, gain, outline, bodies, haze }: Sheet) => {
  const whole = [...Object.values(view!), map.x, map.y, ...map.m, light.value * 0.05, gain, haze, outline?.id || 0];
  whole.push(
    ...Object.values(look).map(Number),
    bodies.reduce((sum, { lenses }) => sum + lenses.size, 0)
  );
  const moods = bodies.map(({ radius, presence, coat: { veil, shade, solid }, settings }) => [
    radius,
    presence,
    Number(settings().bare),
    veil,
    shade,
    solid
  ]);
  const faces = bodies.map(({ x, y, w, h, flex, coat, pull, press }) => [
    ...[x, y, w, h, ...flex, pull.x, pull.y],
    ...Object.values(coat),
    ...glowOf(press)
  ]);
  return [whole, ...moods, ...faces].map(values => values.map(value => Math.round(value * 2000)).join());
};

const boundsOf = ({ x, y, w, h, flex, pull }: Piece): Box => {
  const wide = Math.abs(flex[0]) * w + Math.abs(flex[2]) * h;
  const tall = Math.abs(flex[1]) * w + Math.abs(flex[3]) * h;
  return { x: x + pull.x - wide / 2, y: y + pull.y - tall / 2, w: wide, h: tall };
};

const coverOf = (piece: Piece, look: Look): Box =>
  grow(boundsOf(piece), Math.max(dropOf(look, bulkOf(Math.min(piece.w, piece.h))), look.merge * 6, 16));

const strayed = (a: Box, b: Box) =>
  Math.max(...[a.x - b.x, a.y - b.y, a.x + a.w - b.x - b.w, a.y + a.h - b.y - b.h].map(Math.abs)) > 0.2;

const staleOf = (sheet: Sheet, sign: string[], covers: Box[], repainted: boolean) => {
  const old = sheet.sign;
  if (sheet.outline || old.length !== sign.length || old[0] !== sign[0]) return null;
  const { bodies, look } = sheet;
  const moved = bodies.flatMap((piece, i) => {
    const last = sheet.covers[i];
    if (old[i + 1] !== sign[i + 1] || strayed(covers[i], last)) return [covers[i], last];
    covers[i] = last;
    const turned = old[i + 1 + bodies.length] !== sign[i + 1 + bodies.length];
    if (!turned && (!repainted || piece.settings().bare)) return [];
    return [grow(boundsOf(piece), look.merge * (turned ? 6 : 2) + 3)];
  });
  return moved.length ? overlap(moved.reduce(join), sheet.view!) : null;
};

const readInk = (sheet: Sheet, stage: Stage, now: number) => {
  const { plate, map, look, bodies } = sheet;
  const { probe } = engine;
  if (probe?.sheet === sheet) {
    const pixels = probe.read();
    if (!pixels) return true;
    engine.probe = null;
    const areas = probe.bodies.map(({ w, h }) => w * h);
    const total = areas.reduce((sum, area) => sum + area, 0);
    const behind = [0, 1, 2].map(channel => {
      const sum = areas.reduce((all, area, i) => all + pixels[i * 4 + channel] * area, 0);
      return clamp((sum / total / 255) * look.brightness);
    });
    for (const piece of probe.bodies) {
      const { a, veil } = piece.coat;
      const { tint, adaptive } = piece.settings();
      if (!adaptive) continue;
      const auto = tint === 'auto';
      const { r, g, b } = readColor(auto ? '#ffffff' : tint);
      const [red, green, blue] = auto ? behind : [r, g, b].map((value, channel) => mix(behind[channel], value, a));
      const limit = auto ? mix(0.4, isDarkSite(piece) ? 0.42 : 0.12, veil) : 0.3;
      const light = lumaOf({ r: red, g: green, b: blue });
      const ink = light > limit * (piece.ink === 'dark' ? 0.8 : 1.2) ? 'dark' : 'light';
      if (ink !== piece.ink) piece.onInk(ink);
      piece.ink = ink;
    }
  }
  if (!sheet.inkDue || !plate.sharp || !bodies.some(piece => piece.settings().adaptive) || !canRead()) return false;
  if (engine.probe || now < sheet.inkAt) return true;
  sheet.inkDue = false;
  sheet.inkAt = now + 140;
  const { m } = map;
  const rects = bodies.map(({ x, y, w, h }) => ({
    x: map.x + m[0] * x + m[2] * y - w * 0.4,
    y: map.y + m[1] * x + m[3] * y - h * 0.35,
    w: w * 0.8,
    h: h * 0.7
  }));
  engine.probe = { sheet, bodies, read: stage.sample(plate, rects) };
  return true;
};

const frostFilter = ({ saturation, brightness }: Look, blur: number, veil: number) =>
  `blur(${blur}px) saturate(${saturation * (1 + 1.6 * veil)}) brightness(${brightness})`;

const cutTo = (shape?: string) => {
  const mask = shape ? `url("${shape.replace(/["\\\n]/g, encodeURIComponent)}") center / contain no-repeat` : '';
  return { mask, webkitMask: mask };
};

const frostStyle = (look: Look, piece: Piece, shape?: string) => {
  const { color, cover } = tintOf(piece);
  const [red, green, blue] = [color.r, color.g, color.b].map(value => value * 255);
  const filter = frostFilter(look, Math.max(look.frost, 6), cover);
  const rim = (x: number, alpha: number) => `inset ${x}px ${x}px 0 0.5px rgb(255 255 255 / ${alpha * look.shine})`;
  return {
    borderRadius: shape ? '' : `${piece.settings().borderRadius}px`,
    background: `rgb(${red} ${green} ${blue} / ${Math.max(cover, color.a * 0.16)})`,
    boxShadow: `${rim(0.5, 0.4)}, ${rim(-0.5, 0.25)}, 0 8px 28px rgb(0 0 0 / ${0.26 * look.shadow})`,
    backdropFilter: filter,
    webkitBackdropFilter: filter,
    ...cutTo(shape)
  };
};

const updatePanes = (sheet: Sheet) => {
  const { look, canvas, outline, panes, blind, haze } = sheet;
  const bodies = shownIn(sheet);
  while (panes.length > (blind ? bodies.length : 0)) panes.pop()!.remove();
  if (!blind) return;
  bodies.forEach(({ x, y, w, h, radius, pull, flex, presence, coat }, i) => {
    const filter = frostFilter(look, Math.max(haze, 3), coat.veil * 0.7);
    if (!panes[i]) {
      panes[i] = document.createElement('div');
      canvas.before(panes[i]);
    }
    const left = x + pull.x - w / 2;
    const top = y + pull.y - h / 2;
    Object.assign(panes[i].style, {
      position: 'absolute',
      left: '0',
      top: '0',
      width: `${w}px`,
      height: `${h}px`,
      borderRadius: `${radius}px`,
      transform: `translate(${left}px,${top}px) matrix(${flex.join()},0,0)`,
      opacity: String(presence),
      pointerEvents: 'none',
      backdropFilter: filter,
      webkitBackdropFilter: filter,
      ...cutTo(outline?.url)
    });
  });
};

const isVeiled = ({ host, page }: Sheet) => {
  for (let node: Element | null = host; node && node !== page.root; node = parentOf(node)) {
    if (getComputedStyle(node).opacity === '0') return true;
  }
  return false;
};

const isCalm = (sheet: Sheet) =>
  !shownIn(sheet).length &&
  lensesOf(sheet).every(({ body, settings }) => body.rest === 1 && readColor(knobOf(settings())).a === 1);

const isDrawn = ({ visible, view, body, shaped, outline, flat }: Sheet) =>
  visible && view && body && !flat && (!shaped || outline);

const scaleOf = ({ view, gain }: Sheet) => {
  const { w, h } = view!;
  return Math.min(engine.dpr * Math.max(gain, 0.5), Math.sqrt(MAX_PIXELS / (w * h)), 4032 / Math.max(w, h));
};

const sizesOf = (sheet: Sheet) => {
  if (!isDrawn(sheet)) return [];
  const boxes = shownIn(sheet).length ? [grow(sheet.view!, 16)] : [];
  for (const piece of sheet.bodies) {
    for (const lens of piece.lenses) {
      placeLens(piece, lens);
      boxes.push(lens.view!);
    }
  }
  const scale = scaleOf(sheet);
  return boxes.map(({ w, h }) => [Math.round(w * scale), Math.round(h * scale)]);
};

const drawSheet = (sheet: Sheet, stage: Stage, now: number) => {
  if (!isDrawn(sheet)) {
    if (sheet.sign.length) clearSheet(sheet);
    return false;
  }
  if (isVeiled(sheet)) {
    if (sheet.sign.length) sheet.ctx.clearRect(0, 0, sheet.canvas.width, sheet.canvas.height);
    sheet.sign = [];
    return false;
  }
  const calm = isCalm(sheet);
  const refreshed = !calm && refreshPlate(sheet, stage);
  const live = !calm && sheet.plate.live;
  const sign = signatureOf(sheet);
  let busy = false;
  let renewed = false;
  const scale = scaleOf(sheet);
  const changed = sign.join() !== sheet.sign.join() || sheet.scale !== scale;
  const paced = live && PACES[engine.pace.level] > 1;
  if (refreshed && paced && !changed) sheet.owed = true;
  else if (refreshed || changed || sheet.owed) {
    const covers = sheet.bodies.map(piece => coverOf(piece, sheet.look));
    const repainted = refreshed || sheet.owed;
    stage.draw(sheet, scale, sheet.scale === scale ? staleOf(sheet, sign, covers, repainted) : null);
    updatePanes(sheet);
    busy = !sheet.shown;
    renewed = true;
    Object.assign(sheet, { sign, scale, covers, owed: false, inkDue: true, shown: true });
  }
  for (const piece of sheet.bodies) {
    for (const lens of piece.lenses) drawLens(sheet, piece, lens, stage, sheet.scale, renewed);
  }
  return readInk(sheet, stage, now) || live || busy;
};

const catchFrames = (stage: Stage | null) => {
  engine.turn++;
  for (const { root } of engine.pages.values()) {
    for (const node of root.getElementsByTagName('canvas')) {
      if (!films.get(node)?.known && !inStage(node) && node.width && node.height) keepFrame(node, stage);
    }
  }
};

const update = (stage: Stage, now: number) => {
  const dt = clamp((now - engine.time) / 1000, 0, 0.05);
  let busy = false;
  if (engine.steady) tunePace(now, now - engine.time);
  engine.time = now;
  engine.dpr = Math.min(window.devicePixelRatio || 1, 3);
  engine.turns.clear();
  engine.resting = performance.now() < engine.due;
  engine.spent = 0;
  catchFrames(stage);
  for (const sheet of engine.sheets.values()) {
    sheet.watch();
    if (sheet.visible) busy = measureSheet(sheet, dt) || busy;
  }
  const pages = [...engine.pages.values()];
  pages.forEach(page => scan(page, now));
  const sheets = pages.flatMap(({ order }) => order);
  stage.plan(sheets.flatMap(sizesOf));
  for (const sheet of sheets) busy = drawSheet(sheet, stage, now) || busy;
  stage.flush();
  if (engine.spent > 12) engine.due = performance.now() + Math.min(250, (engine.spent - 12) * 2);
  engine.steady = busy || performance.now() < engine.awake;
  if (engine.steady && !engine.frame) engine.frame = requestAnimationFrame(tick);
};

const dressPiece = ({ host }: Piece, bared: Piece['bared'], dress: Record<string, string>) => {
  const { style } = host as { style: unknown } as { style: Record<string, string> };
  const old = bared ?? Object.fromEntries(Object.keys(dress).map(name => [name, style[name] ?? '']));
  Object.assign(style, dress);
  return old;
};

const frostLate = ({ pieces, onPlain }: Sheet) => {
  for (const piece of pieces) if (piece.late && !piece.bared) onPlain(piece);
};

const thaw = ({ pieces }: Sheet) => {
  for (const piece of pieces) {
    if (!piece.bared) continue;
    Object.assign(piece.host.style, piece.bared);
    Object.assign(piece, { presence: 1, bared: null });
  }
};

const fail = () => {
  engine.stop?.();
  engine.sheets.forEach(clearSheet);
  Object.assign(engine, { stage: null, failed: true });
  engine.sheets.forEach(sheet => sheet.pieces.forEach(sheet.onPlain));
};

const refresh = (now: number) => {
  if (!engine.stage) return;
  try {
    update(engine.stage, now);
  } catch (error) {
    fail();
    reportError(error);
  }
};

const updatePlain = (now: number) => {
  const dt = clamp((now - engine.time) / 1000, 0, 0.05);
  let busy = false;
  Object.assign(engine, { frame: 0, time: now });
  engine.turns.clear();
  for (const { pieces, visible } of engine.sheets.values()) {
    for (const piece of pieces) {
      if (!visible || !piece.lenses.size) continue;
      const { x, y, w, h, m } = frameOf(piece.host);
      if (!w || !h) continue;
      Object.assign(piece, { w, h, turn: m, spot: { x, y } });
      for (const lens of piece.lenses) {
        busy = moveLens(piece, lens, dt) || busy;
        dressLens(piece, lens);
      }
    }
  }
  if (busy && engine.failed) engine.frame = requestAnimationFrame(tick);
};

const tick = (now: number) => {
  engine.frame = 0;
  const lensed = [...engine.sheets.values()].some(({ pieces }) => [...pieces].some(({ lenses }) => lenses.size));
  const state = engine.failed ? 'failed' : engine.stage?.ready(lensed);
  if (state === 'failed') {
    fail();
    updatePlain(now);
  } else if (state) {
    if (!engine.running) engine.sheets.forEach(thaw);
    engine.running = true;
    engine.beforePaint?.(() => refresh(now));
  } else if (engine.stage) {
    engine.sheets.forEach(frostLate);
    engine.beforePaint?.(() => catchFrames(null));
    updatePlain(now);
    wake();
  }
};

const watchLayout = () => {
  const ticker = document.createElement('div');
  let pending: (() => void) | null = null;
  const observer = new ResizeObserver(() => {
    const run = pending;
    pending = null;
    run?.();
  });
  ticker.style.cssText =
    'position:fixed;left:0;top:0;width:1px;height:1px;visibility:hidden;pointer-events:none;contain:strict';
  ticker.dataset.glassStage = '';
  document.body.append(ticker);
  observer.observe(ticker);
  engine.desk = ticker;
  engine.beforePaint = run => {
    pending = run;
    ticker.style.width = ticker.style.width === '1px' ? '2px' : '1px';
  };
  return () => {
    observer.disconnect();
    ticker.remove();
    engine.desk = null;
  };
};

const watchDrift = () => {
  const stateOf = () =>
    [window.devicePixelRatio, ...(document.fonts || [])].filter(
      face => typeof face === 'number' || face.status === 'loaded'
    );
  let known = [stateOf().length, window.devicePixelRatio].join();
  const beat = setInterval(() => {
    const state = [stateOf().length, window.devicePixelRatio].join();
    if (state !== known) renewAll(true);
    known = state;
    if (engine.frame || document.hidden) return;
    let due = false;
    for (const page of engine.pages.values()) {
      const shown = [...page.sheets].filter(sheet => sheet.visible);
      if (shown.some(sheet => sheet.body)) {
        page.moving = true;
        const movers = animated(page);
        forget(page, movers);
        due ||= page.doubt || movers.some(node => matters(page, node));
      }
      for (const sheet of shown) {
        const { left, top, width, height } = sheet.host.getBoundingClientRect();
        const place = [left, top, width, height].join();
        due ||= place !== sheet.place;
        sheet.place = place;
      }
    }
    if (due) wake();
  }, 240);
  return () => clearInterval(beat);
};

const start = () => {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const solid = window.matchMedia('(prefers-reduced-transparency: reduce)');
  const stark = window.matchMedia('(prefers-contrast: more)');
  const dark = window.matchMedia('(prefers-color-scheme: dark)');
  const onPreference = () => {
    Object.assign(engine, { calm: calm.matches, solid: solid.matches, stark: stark.matches });
    wake();
  };
  const onPointer = ({ pointerType, clientX: x, clientY: y }: PointerEvent) => {
    if (pointerType === 'touch') return;
    engine.pointer = { x, y };
    if ([...engine.sheets.values()].some(sheet => sheet.visible && sheet.material().followPointer)) wake();
  };
  const onScroll = ({ target }: Event) => {
    const whole = target === document;
    for (const page of engine.pages.values()) {
      if (whole ? !page.pinned : !page.root.contains(target as Node)) continue;
      page.shifted ||= !whole;
      page.touched.add(whole ? page.root : (target as Node));
      page.stale = true;
    }
    wake();
  };
  const onResize = () => renewAll();
  const events: [EventTarget, string, (event: never) => void][] = [
    [window, 'pointermove', onPointer],
    [window, 'pointerdown', onPointer],
    [window, 'scroll', onScroll],
    [window, 'resize', onResize],
    [calm, 'change', onPreference],
    [solid, 'change', onPreference],
    [stark, 'change', onPreference],
    [dark, 'change', () => engine.pages.forEach(page => notice(page, [page.root]))]
  ];
  events.forEach(([target, name, run]) =>
    target.addEventListener(name, run as EventListener, { capture: true, passive: true })
  );
  const stops = [watchLayout(), watchDrift()];
  clearTimeout(engine.retire);
  onPreference();
  engine.stop = () => {
    events.forEach(([target, name, run]) => target.removeEventListener(name, run as EventListener, true));
    stops.forEach(stop => stop());
    cancelAnimationFrame(engine.frame);
    Object.assign(engine, { frame: 0, stop: null });
    engine.turns.clear();
    engine.retire = setTimeout(() => {
      [photos, casts, shelf].forEach(store => store.clear());
      engine.stage?.gl.getExtension('WEBGL_lose_context')?.loseContext();
    }, 4000);
  };
};

const openStage = () => {
  const stage = createStage();
  const revive = () => {
    if (!engine.sheets.size) return;
    engine.stage ??= openStage();
    if (!engine.stage) {
      fail();
      return;
    }
    for (const sheet of engine.sheets.values()) {
      Object.assign(sheet.plate, { sharp: null, half: null, soft: null, fill: null, version: -1 });
      Object.assign(sheet, { print: null, printed: null });
      for (const { copy } of lensesOf(sheet)) Object.assign(copy, { texture: null, due: true });
      if (sheet.outline) sheet.outline.texture = engine.stage.uploadShape(sheet.outline);
      sheet.sign = [];
    }
    wake();
  };
  stage?.canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    Object.assign(engine, { stage: null, probe: null });
    setTimeout(revive, 300);
  });
  return stage;
};

const createSheet = ({
  host,
  canvas,
  pieces,
  root,
  shaped,
  material,
  onPlain
}: Pick<Sheet, 'host' | 'canvas' | 'pieces' | 'shaped' | 'material' | 'onPlain'> & { root: HTMLElement }) => {
  if (!engine.failed) engine.stage ??= openStage();
  if (!engine.stage) engine.failed = true;
  else if (!engine.stop) start();
  const page = openPage(root);
  const sheet: Sheet = {
    host,
    canvas,
    pieces,
    page,
    shaped,
    material,
    onPlain,
    ctx: canvas.getContext('2d')!,
    bodies: [],
    look: {} as Look,
    light: spring(restAngle(material())),
    plate: {
      canvas: null,
      sharp: null,
      half: null,
      soft: null,
      fill: null,
      area: null,
      list: null,
      lower: new Map(),
      live: false,
      cut: false,
      scale: 1,
      zoom: 1,
      dpr: 1,
      haze: -1,
      misty: false,
      version: -1,
      fade: null,
      churn: 0
    },
    panes: [],
    outline: null,
    print: null,
    printed: null,
    scale: 1,
    root: { x: 0, y: 0, w: 0, h: 0 },
    corner: null,
    map: { m: UNIT, x: 0, y: 0 },
    gain: 1,
    bulk: 0,
    haze: 0,
    body: null,
    frame: null,
    view: null,
    place: '',
    sign: [],
    covers: [],
    visible: true,
    flat: false,
    shown: false,
    blind: false,
    owed: false,
    drawn: 0,
    inkAt: 0,
    inkDue: false,
    watch: () => {
      for (const { host: node } of pieces) {
        if (watched.has(node)) continue;
        watched.add(node);
        nearby.observe(node);
      }
    },
    setOutline: (outline, flat = false) => {
      const { stage } = engine;
      if (sheet.outline) stage?.gl.deleteTexture(sheet.outline.texture);
      const id = performance.now();
      sheet.outline = outline && stage ? { ...outline, id, texture: stage.uploadShape(outline) } : null;
      sheet.shaped = Boolean(sheet.outline);
      sheet.flat = flat;
      if (flat) pieces.forEach(onPlain);
      wake();
    },
    destroy: () => {
      nearby.disconnect();
      sheet.setOutline(null);
      releaseSheet(sheet);
      engine.sheets.delete(host);
      page.sheets.delete(sheet);
      page.order = page.order.filter(other => other !== sheet);
      page.stale = true;
      if (!page.sheets.size) page.close();
      if (!engine.sheets.size) engine.stop?.();
    }
  };
  const watched = new WeakSet<Element>();
  const near = new Set<Element>();
  const nearby = new IntersectionObserver(
    entries => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) near.add(target);
        else near.delete(target);
      }
      sheet.visible = near.size > 0;
      if (!sheet.visible) clearSheet(sheet);
      wake();
    },
    { rootMargin: '160px' }
  );
  engine.sheets.set(host, sheet);
  page.sheets.add(sheet);
  page.order.push(sheet);
  page.stale = true;
  wake();
  return sheet;
};

const createPiece = ({
  host,
  content,
  settings,
  lenses,
  delay,
  onInk
}: Pick<Piece, 'host' | 'content' | 'settings' | 'lenses' | 'onInk'> & { delay: number | null }) => {
  const still = delay === null || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const piece: Piece = {
    host,
    content,
    settings,
    onInk,
    ink: null,
    delay: delay || 0,
    age: 0,
    presence: still ? 1 : 0,
    late: false,
    bared: null,
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    radius: 0,
    own: UNIT,
    flex: UNIT,
    css: '',
    glow: 0,
    plain: '',
    coat: { r: 1, g: 1, b: 1, deepR: 1, deepG: 1, deepB: 1, even: 0 } as Coat,
    spot: { x: 0, y: 0 },
    seen: null,
    held: null,
    turn: UNIT,
    bend: UNIT,
    pull: { x: 0, y: 0 },
    press: createPress(),
    lenses,
    release: null,
    leave: () => {
      clearTimeout(late);
      piece.release?.();
      dressPlain(piece, null);
      Object.assign(content.style, { transform: '', willChange: '' });
      content.style.removeProperty('--glass-press');
    }
  };
  const late = setTimeout(() => {
    if (engine.running) return;
    piece.late = true;
    wake();
  }, 1500);
  if (still) content.style.opacity = '';
  return piece;
};

const skipClick = () => {
  const skip = (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
  };
  window.addEventListener('click', skip, true);
  setTimeout(() => window.removeEventListener('click', skip, true), 60);
};

const holdPointer = (
  event: ReactPointerEvent,
  move: (x: number, y: number, time: number) => void,
  drop: (lost: boolean, time: number) => void,
  quiet = false
) => {
  const { pointerId, pointerType, isTrusted } = event;
  const ends = ['pointerup', 'pointercancel', 'contextmenu', 'blur'];
  const onMove = (next: PointerEvent) => {
    if (next.pointerId === pointerId) move(next.clientX, next.clientY, next.timeStamp / 1000);
  };
  const onEnd = (next: Event) => {
    if (quiet && next.type === 'contextmenu' && pointerType === 'touch' && isTrusted) {
      next.preventDefault();
      return;
    }
    if (next.type.startsWith('pointer') && (next as PointerEvent).pointerId !== pointerId) return;
    release();
    drop(next.type !== 'pointerup', next.timeStamp / 1000);
  };
  const release = () => {
    window.removeEventListener('pointermove', onMove);
    ends.forEach(name => window.removeEventListener(name, onEnd));
  };
  window.addEventListener('pointermove', onMove);
  ends.forEach(name => window.addEventListener(name, onEnd));
  return release;
};

const holdPiece = (piece: Piece, event: ReactPointerEvent) => {
  const held = { x: event.clientX, y: event.clientY };
  if (piece.held || !piece.w) return;
  piece.held = held;
  pressDown(piece.press, ...localOf(piece, held), piece.w, piece.h);
  piece.release = holdPointer(
    event,
    (x, y) => {
      Object.assign(held, { x, y });
      wake();
    },
    () => {
      piece.held = null;
      pressUp(piece.press);
      wake();
    }
  );
  wake();
};
const lensesOf = ({ bodies }: Sheet) => bodies.flatMap(({ lenses }) => [...lenses]);

const isSmall = ({ control }: Pick<LensSettings, 'control'>) => control === 'slider' || control === 'switch';

const knobOf = (settings: LensSettings) => {
  const { tint } = settings;
  return tint !== 'auto' ? tint : isSmall(settings) ? '#ffffff' : 'transparent';
};

const fingerprint = (root: HTMLElement) => {
  let leaf: Element = root;
  while (leaf.firstElementChild) leaf = leaf.firstElementChild;
  return [root, leaf].map(node => getComputedStyle(node).color).join('|');
};

const ENDS = 'a, button, label, [role="tab"], [role="radio"]';

const itemsIn = (root: HTMLElement): Element[] => {
  const within = (node: Element | null, name: string) => {
    const found = node?.closest(name);
    return Boolean(found && found !== root && root.contains(found));
  };
  const ends = [...root.querySelectorAll(ENDS)].filter(
    node => !within(node.parentElement, ENDS) && !within(node, '[data-glass-stage]') && !within(node, '[inert]')
  );
  if (ends.length > 1) return ends;
  const inner = (node: Element) => [...node.children].filter(child => !child.matches('[data-glass-stage]'));
  let all = inner(root);
  while (all.length === 1 && all[0].childElementCount && !all[0].matches(ENDS)) all = inner(all[0]);
  const isEmpty = (node: Element) => !node.innerHTML.trim() && !node.matches(`${ENDS}, img, svg, canvas, video`);
  return all.length === 1 && isEmpty(all[0]) ? [] : all;
};

const copyLens = (sheet: Sheet, piece: Piece, lens: Lens, stage: Stage) => {
  const { copy, box, face } = lens;
  const { filled } = lens.settings();
  const { w, h, spot, content } = piece;
  const roots = filled ? [face, content] : [content];
  const [root] = roots;
  const scale = Math.max(engine.dpr, 2);
  const flat = turnOf(root) === UNIT;
  const [left, top] = [spot.x - w / 2, spot.y - h / 2];
  const part = (value: number) => (flat ? value * scale - Math.floor(value * scale) : 0);
  const [dx, dy] = [part(left) / scale, part(top) / scale];
  const mark = [w, h, scale, dx.toFixed(2), dy.toFixed(2), filled, misses.loads, ...roots.map(fingerprint)].join();
  if (!copy.due && copy.mark === mark) return false;
  let live = roots.some(node => node.getAnimations({ subtree: true }).some(({ playState }) => playState === 'running'));
  const [lost, late] = [misses.lost, misses.count];

  const area = { x: -8 - dx, y: -8 - dy, w: Math.ceil(w) + 17, h: Math.ceil(h) + 17 };
  const [wide, tall] = [Math.round(area.w * scale), Math.round(area.h * scale)];
  copy.canvas ??= tuckCanvas(lens.box);
  copy.area = area;
  resizeCanvas(copy.canvas, wide, tall * roots.length);
  const ctx = copy.canvas.getContext('2d')!;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, copy.canvas.width, copy.canvas.height);
  roots.forEach((node, row) => {
    const rect = node.getBoundingClientRect();
    const around = grow({ x: 0, y: 0, w: rect.width, h: rect.height }, 40);
    const { entries } = readPage(
      { root: node, reaches: new Map(), bald: new Set(), movers: new Set() },
      new Map([[sheet, around]]),
      engine.sheets
    );
    const items = entries.filter(
      (entry): entry is Item => 'node' in entry && (node === face || !box.contains(entry.node))
    );
    if (items.some(({ sealed }) => sealed)) misses.lost++;
    live ||= items.some(item => item.live);
    const turn = inverse(turnOf(node));
    const [cx, cy] = [rect.width / 2, rect.height / 2];
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.beginPath();
    ctx.rect(0, tall * row, wide, tall);
    ctx.clip();
    paintItems(ctx, items, around, scale, '', [], turn, {
      x: area.x - w / 2 + turn[0] * cx + turn[2] * cy,
      y: area.y - h / 2 + turn[1] * cx + turn[3] * cy - (tall * row) / scale
    });
    ctx.restore();
  });
  Object.assign(copy, { mark, due: live, lost: misses.lost > lost || misses.count > late });
  if (live) wake();
  try {
    if (!copy.lost) stage.stamp(copy);
  } catch {
    copy.canvas.remove();
    Object.assign(copy, { canvas: null, lost: true });
  }
  return true;
};

const pickItems = ({ settings, spots, body, copy }: Lens) => {
  const near = (item: Box) => Math.abs(item.x - body.x);
  const all = settings().filled || !isSmall(settings()) ? spots : [];
  copy.items = all.length > MAX_ITEMS ? [...all].sort((a, b) => near(a) - near(b)).slice(0, MAX_ITEMS) : all;
};

const isHidden = ({ box, settings, spots }: Lens) =>
  getComputedStyle(box).visibility === 'hidden' || !(spots.length || isSmall(settings()));

const placeLens = (piece: Piece, lens: Lens) => {
  const { w, h, bend, pull, spot, turn } = piece;
  const { body } = lens;
  const [width, height] = sizeOf(lens, lens.motion!.index, true);
  const wide = (Math.max(body.w, width) * 1.25 * bend[0]) / 2 + 6;
  const tall = (Math.max(body.h, height) * 1.15 * bend[3]) / 2 + 5;
  const x = w / 2 + bend[0] * (body.x - w / 2) + pull.x;
  const y = h / 2 + pull.y;
  const snap = (value: number, start: number) =>
    turn === UNIT ? Math.floor((value + start) * engine.dpr) / engine.dpr - start : value;
  const size = (value: number) => Math.ceil(value / 8) * 8;
  lens.view = {
    x: snap(x - wide, spot.x - w / 2),
    y: snap(y - tall, spot.y - h / 2),
    w: size(wide * 2 + 1),
    h: size(tall * 2 + 14)
  };
};

const drawLens = (sheet: Sheet, piece: Piece, lens: Lens, stage: Stage, scale: number, renewed: boolean) => {
  if (isHidden(lens)) {
    if (lens.sign) lens.ctx.clearRect(0, 0, lens.canvas.width, lens.canvas.height);
    if (lens.plain) undressLens(piece, lens);
    lens.sign = '';
    return;
  }
  const fresh = sheet.printed && !sheet.blind && copyLens(sheet, piece, lens, stage);
  if (!sheet.printed || sheet.blind || lens.copy.lost) {
    dressLens(piece, lens);
    return;
  }
  placeLens(piece, lens);
  pickItems(lens);
  const { body, view } = lens;
  const { look, light } = sheet;
  const { press, coat } = piece;
  const values = [
    ...Object.values(body),
    ...Object.values(view!),
    ...piece.bend,
    piece.pull.x,
    piece.pull.y,
    coat.shade
  ];
  values.push(...glowOf(press));
  values.push(look.shine, look.refraction, light.value * 0.05, scale);
  const { tint, vibrant } = lens.settings();
  const sign = `${values.map(value => Math.round(value * 2000)).join()}|${tint}|${vibrant}`;
  if (!renewed && !fresh && sign === lens.sign) return;
  lens.sign = sign;
  stage.drawLens(sheet, piece, lens, scale);
  sheet.drawn++;
  const back = inverse(piece.bend);
  const away = piece.pull;
  lens.box.style.transform =
    piece.bend === UNIT
      ? ''
      : `matrix(${back[0].toFixed(6)},0,0,${back[3].toFixed(6)},${(-away.x * back[0]).toFixed(4)},${(-away.y * back[3]).toFixed(4)})`;
  if (lens.plain) undressLens(piece, lens);
};

const punch = ({ content, w }: Pick<Piece, 'content' | 'w'>, { box }: Lens, hole: Box | null) => {
  const home = content.getBoundingClientRect();
  for (const node of content.children) {
    if (!(node instanceof HTMLElement) || node.contains(box)) continue;
    if (!hole) {
      node.style.clipPath = '';
      continue;
    }
    const { left, top } = node.getBoundingClientRect();
    const scale = home.width / w || 1;
    const [x, y] = [hole.x - (left - home.left) / scale, hole.y - (top - home.top) / scale];
    const half = Math.min(hole.w, hole.h) / 2;
    const [start, end, down] = [x + half, x + hole.w - half, y + hole.h].map(value => value.toFixed(2));
    const curve = `A${half.toFixed(2)} ${half.toFixed(2)} 0 0 1`;
    const pill = `M${start} ${y.toFixed(2)}H${end}${curve} ${end} ${down}H${start}${curve} ${start} ${y.toFixed(2)}Z`;
    node.style.clipPath = `path(evenodd, "M-999 -999H9999V9999H-999Z${pill}")`;
  }
};

const undressLens = (piece: Pick<Piece, 'content' | 'w'>, lens: Lens) => {
  lens.plain = '';
  Object.assign(lens.canvas.style, { background: '', borderRadius: '', boxShadow: '' });
  Object.assign(lens.face.parentElement!.style, { opacity: '', clipPath: '' });
  punch(piece, lens, null);
};

const dressLens = (piece: Piece, lens: Lens) => {
  if (isHidden(lens)) {
    if (lens.plain) undressLens(piece, lens);
    return;
  }
  const { body, canvas, face } = lens;
  const settings = lens.settings();
  const [w, h] = [body.w * body.sx, body.h * body.sy];
  const [left, top] = [body.x - w / 2, (piece.h - h) / 2];
  const veil = isDim(piece) ? 'rgb(255 255 255 / 0.14)' : 'rgb(0 0 0 / 0.08)';
  const edges = [top, piece.w - left - w, piece.h - top - h, left].map(edge => `${edge.toFixed(2)}px`);
  const dress = {
    width: `${w.toFixed(2)}px`,
    height: `${h.toFixed(2)}px`,
    transform: `translate(${left.toFixed(2)}px,${top.toFixed(2)}px)`,
    background: settings.tint === 'auto' && !isSmall(settings) ? veil : knobOf(settings),
    borderRadius: '999px',
    boxShadow: isSmall(settings) ? '0 1px 8px rgb(0 0 0 / 0.16)' : ''
  };
  const cut = `inset(${edges.join(' ')} round 999px)`;
  const plain = JSON.stringify(dress);
  if (plain === lens.plain) return;
  Object.assign(lens, { plain, sign: '' });
  resizeCanvas(canvas, 1, 1);
  Object.assign(canvas.style, dress);
  Object.assign(
    face.parentElement!.style,
    settings.filled ? { opacity: '1', clipPath: cut } : { opacity: '', clipPath: '' }
  );
  punch(piece, lens, settings.filled ? { x: left, y: top, w, h } : null);
};

const createLens = (
  { box, face, canvas, settings }: Pick<Lens, 'box' | 'face' | 'canvas' | 'settings'>,
  content: HTMLElement
) => {
  const copy: Raster = { canvas: null, texture: null, area: null, items: [], mark: '', due: true, lost: false };
  const renew = () => {
    copy.due = true;
    lens.stale = true;
    wake();
  };
  const watcher = new MutationObserver(records => {
    const own = ({ target, attributeName }: MutationRecord) =>
      (target === content && attributeName === 'style') || (box.contains(target) && !face.contains(target));
    if (!records.every(own)) renew();
  });
  const onFocus = ({ type, target }: FocusEvent) => {
    if (type === 'focusout' || (target as Element).matches(':focus-visible')) renew();
  };
  const names = ['transitionrun', 'transitionend', 'animationstart', 'animationend', 'load', 'scroll'];
  const turns = ['focusin', 'focusout'] as const;
  const grip = {
    touchAction: settings().control === 'tabs' ? 'none' : 'pan-y',
    userSelect: 'none',
    webkitUserSelect: 'none',
    webkitTouchCallout: 'none',
    webkitTapHighlightColor: 'transparent'
  };
  const stay = (event: Event) => event.preventDefault();
  Object.assign(content.style, grip);
  content.addEventListener('dragstart', stay);
  watcher.observe(content, { subtree: true, childList: true, characterData: true, attributes: true });
  names.forEach(name => content.addEventListener(name, renew, { capture: true, passive: true }));
  turns.forEach(name => content.addEventListener(name, onFocus));
  const lens: Lens = {
    box,
    face,
    canvas,
    settings,
    copy,
    ctx: canvas.getContext('2d')!,
    view: null,
    sign: '',
    drawn: 0,
    spots: [],
    nodes: [],
    sizes: new ResizeObserver(renew),
    stale: true,
    fit: '',
    full: 0,
    mark: '',
    plain: '',
    body: { x: 0, w: 0, h: 0, sx: 1, sy: 1, rest: 1, out: 0, face: 0, magnify: 1 },
    motion: null,
    release: null,
    leave: last => {
      watcher.disconnect();
      lens.sizes.disconnect();
      lens.release?.();
      if (last) Object.assign(content.style, Object.fromEntries(Object.keys(grip).map(name => [name, ''])));
      content.style.removeProperty('--glass-fill');
      content.removeEventListener('dragstart', stay);
      names.forEach(name => content.removeEventListener(name, renew, true));
      turns.forEach(name => content.removeEventListener(name, onFocus));
      if (lens.plain) undressLens({ content, w: 1 }, lens);
      copy.canvas?.remove();
      engine.stage?.gl.deleteTexture(copy.texture);
    }
  };
  return lens;
};
const HANG = 0.22;
const LEAD = 0.016;
const SLOP = 10;
const FLING = 110;
const TINY = 1e-6;
const FADE: Bounce = [0.4, 1];
const UNEVEN: Bounce = [0.6, 0.85];

const LARGE = {
  size: [98, 54],
  warp: [0, 9, 0],
  rise: [0.25, 1],
  fall: [0.25, 1],
  kick: [0, 0],
  settle: [0.4, 0.85],
  follow: [0.2, 0.85],
  wait: 0
} as const;

const SMALL = {
  size: [37, 24],
  magnify: 1,
  rise: [0.27, 0.625],
  fall: [0.5, 0.7],
  kick: [17.33, 2.527],
  follow: [0.3, 1]
} as const;

const HABITS: Record<LensSettings['control'], Habit> = {
  tabs: { ...LARGE, grow: [16, 16], magnify: 1.16, snap: edge => Math.floor(edge + TINY) },
  segments: { ...LARGE, grow: [24, 16], magnify: 1 },
  switch: {
    ...SMALL,
    grow: [21, 43 / 3],
    warp: [50, 9, 50],
    settle: [0.3, 1],
    wait: FRAME,
    snap: edge => Math.round(edge * 3) / 3
  },
  slider: { ...SMALL, grow: [20.35, 13.2], warp: [50, 0, 0], settle: [0.4, 1], wait: 0 }
};

const swing = (value = 0): Swing => ({ ...spring(value), bounce: [1, 1] });

const aim = (s: Swing, target: number, bounce: Bounce, kick = 0) => {
  s.speed += kick * (target - s.target);
  Object.assign(s, { target, bounce });
};

const isStill = ({ value, target, speed }: Spring, near = 0.001) =>
  Math.abs(value - target) < near && Math.abs(speed) < near * 10;

const resist = (excess: number) => (excess * 6.6) / (12 + 0.55 * Math.abs(excess));

const partsOf = ({ x, w, h, rest, out, face, magnify, sx, sy, drift }: LensMotion) => [
  x,
  w,
  h,
  rest,
  out,
  face,
  magnify,
  sx,
  sy,
  drift
];

const sizeOf = ({ spots, settings }: Lens, index: number, lifted: boolean) => {
  const { control, width, height } = settings();
  const { size, grow: by } = HABITS[control];
  const spot = isSmall({ control }) ? null : spots[index];
  const [wide, tall] = [width, height].map((own, i) =>
    Number.isFinite(own) ? Number(own) : (spot && [spot.w, spot.h][i]) || size[i]
  );
  return lifted ? [wide + by[0], tall + by[1]] : [wide, tall];
};

const claim = ({ spots, settings, motion }: Lens, x: number, any = false) => {
  const free = spots.map((_, i) => i).filter(i => any || !spots[i].off);
  if (!free.length) return motion!.index;
  const first = free.find(i => Math.abs(x - spots[i].x) <= spots[i].w / 2 + TINY);
  if (settings().control === 'tabs' && first !== undefined) return first;
  return free.reduce((best, i) => (Math.abs(x - spots[i].x) < Math.abs(x - spots[best].x) ? i : best));
};

const endsOf = (lens: Lens, w: number) => {
  const { control, inset } = lens.settings();
  const half = sizeOf(lens, 0, false)[0] / 2;
  if (control === 'tabs') return [half, w - half];
  if (control === 'slider') return [inset + half, w - inset - half];
  const all = lens.spots.map(({ x }) => x);
  return [Math.min(...all), Math.max(...all)];
};

const thumbAt = (lens: Lens, w: number, x: number) => {
  const [low, high] = endsOf(lens, w);
  return low + (clamp(x, 0, w) / w) * (high - low) + resist(x - clamp(x, 0, w)) * 1.135;
};

const centerOf = (piece: Piece, lens: Lens) => {
  const { x, sx, drift } = lens.motion!;
  const base = lens.settings().control === 'slider' ? thumbAt(lens, piece.w, x.value) : x.value;
  return base + sx.value * drift.value;
};

const markSlider = ({ w, content }: Piece, lens: Lens) => {
  const { value } = lens.motion!.x;
  const [low, high] = endsOf(lens, w);
  const spot = low + (clamp(value, 0, w) / w) * (high - low);
  const near = (end: number) => clamp(1 - Math.abs(end - spot) / 5.5);
  const mark = `${(spot + (w - high) * near(high) - low * near(low)).toFixed(3)}px`;
  if (mark === lens.mark) return;
  lens.mark = mark;
  lens.copy.due = true;
  content.style.setProperty('--glass-fill', mark);
};

const liftLens = (lens: Lens) => {
  const m = lens.motion!;
  const { rise, warp, magnify, kick } = HABITS[lens.settings().control];
  const [w, h] = sizeOf(lens, m.index, true);
  if (!m.lifted && isStill(m.rest)) place(m.out, warp[0]);
  Object.assign(m, { lifted: true, liftAt: Infinity, liftedAt: m.clock });
  aim(m.w, w, m.uneven ? UNEVEN : rise, kick[0]);
  aim(m.h, h, m.uneven ? UNEVEN : rise, kick[0]);
  aim(m.rest, 0, rise, kick[0]);
  aim(m.out, warp[1], rise, kick[0]);
  aim(m.face, 17.5, rise, kick[0]);
  aim(m.magnify, magnify, rise, kick[0]);
};

const dropLens = (lens: Lens) => {
  const m = lens.motion!;
  const { fall, warp, kick } = HABITS[lens.settings().control];
  const [w, h] = sizeOf(lens, m.index, false);
  Object.assign(m, { lifted: false, leaving: false });
  aim(m.w, w, fall, kick[1]);
  aim(m.h, h, fall, kick[1]);
  aim(m.out, warp[2], fall, kick[1]);
  aim(m.magnify, 1, fall, kick[1]);
  aim(m.rest, 1, FADE);
  aim(m.face, 0, FADE);
};

const isDue = ({ clock, leaving, close, liftAt, liftedAt }: LensMotion) =>
  leaving && close && liftAt === Infinity && clock >= liftedAt + HANG - TINY;

const isRested = (m: LensMotion) =>
  !m.leaving &&
  m.liftAt === Infinity &&
  m.glideAt === Infinity &&
  partsOf(m).every((part, i) => isStill(part, i < 3 ? 0.01 : 0.001));

const raise = (lens: Lens) => {
  const m = lens.motion!;
  const { wait } = HABITS[lens.settings().control];
  if (wait) m.liftAt = m.clock + wait;
  else liftLens(lens);
};

const glideTo = (lens: Lens, x: number, bounce: Bounce) => {
  const m = lens.motion!;
  if (Math.abs(x - m.x.target) > TINY) aim(m.x, x, bounce);
};

const settleLens = (lens: Lens) => {
  const spot = lens.spots[lens.motion!.index];
  if (spot) glideTo(lens, spot.x, HABITS[lens.settings().control].settle);
};

const pressLens = (piece: Piece, lens: Lens, x: number, hit: number, time: number) => {
  const m = lens.motion!;
  const { control } = lens.settings();
  const { index } = m;
  if (isRested(m)) m.beatAt = m.clock;
  Object.assign(m, { held: true, grabbed: true, turned: false, uneven: false, first: index });
  Object.assign(m, { finger: x, reach: 0, side: 0, movedAt: time, trail: [{ time, x }] });
  if (control === 'slider') {
    m.grabbed = Math.abs(x - centerOf(piece, lens)) <= sizeOf(lens, 0, false)[0] / 2 + 12;
    if (!m.grabbed) return;
    place(m.x, m.x.value);
    Object.assign(m, { origin: m.x.value, glideAt: Infinity });
  } else {
    const asked = hit < 0 ? claim(lens, x) : hit;
    if (control === 'segments') Object.assign(m, { asked, grabbed: asked === index });
    else if (control === 'tabs') {
      m.index = asked;
      m.uneven = Math.abs(sizeOf(lens, asked, false)[0] - sizeOf(lens, index, false)[0]) > 0.01;
      settleLens(lens);
    }
    m.origin = lens.spots[m.index]?.x ?? m.x.value;
    if (!m.grabbed) return;
  }
  Object.assign(m, { leaving: false, close: false });
  raise(lens);
};

const remember = (m: LensMotion, x: number, time: number) => {
  const last = m.trail[m.trail.length - 1];
  const later = time > last.time + TINY;
  const kept = m.trail.filter(sample => (sample === last ? later : sample.time > time - 0.2));
  if (x !== last.x) m.movedAt = time;
  m.trail = [...kept, { time: later ? time : last.time, x }];
};

const dragLens = (piece: Piece, lens: Lens, x: number, time: number) => {
  const m = lens.motion!;
  const { control } = lens.settings();
  const { follow, snap } = HABITS[control];
  const travel = x - m.finger;
  m.reach = Math.max(m.reach, Math.abs(travel));
  if (!m.grabbed) {
    if (control === 'segments') m.asked = claim(lens, x);
    return;
  }
  if (control === 'slider') {
    remember(m, x, time);
    if (m.side) place(m.x, m.origin + travel - m.side * SLOP);
    else if (m.reach >= SLOP) m.side = Math.sign(travel);
    return;
  }
  if (!m.reach || !lens.spots.length) return;
  const [low, high] = endsOf(lens, piece.w);
  const free = m.origin + travel;
  const inside = clamp(free, low, high);
  const wanted = control === 'tabs' ? inside : inside + resist(free - inside);
  if (control === 'switch') {
    const side = free < low - 5 - TINY ? 0 : free > high + 5 + TINY ? 1 : m.index;
    if (side !== m.index) Object.assign(m, { index: side, turned: true });
  } else {
    const before = sizeOf(lens, m.index, false)[0];
    m.index = claim(lens, wanted);
    const wider = sizeOf(lens, m.index, false)[0] - before;
    m.w.value += wider;
    m.w.target += wider;
  }
  const half = sizeOf(lens, m.index, true)[0] / 2;
  glideTo(lens, snap ? snap(wanted - half) + half : wanted, follow);
};

const sampleAt = (trail: Sample[], time: number) => {
  const next = trail.findIndex(sample => sample.time >= time);
  if (next < 1) return trail[0];
  const [from, to] = [trail[next - 1], trail[next]];
  return { time, x: mix(from.x, to.x, (time - from.time) / (to.time - from.time)) };
};

const sampleBefore = (trail: Sample[], { time }: Sample) => {
  const last = trail.filter(sample => sample.time < time - TINY).pop();
  return last && sampleAt(trail, Math.min(last.time, time - FRAME));
};

const paceOver = (from: Sample, to: Sample) => (to.x - from.x) / (to.time - from.time);

const throwLens = (piece: Piece, m: LensMotion, time: number) => {
  const now = m.trail[m.trail.length - 1];
  const before = sampleBefore(m.trail, now);
  const older = before && sampleBefore(m.trail, before);
  let hurl = 0;
  if (before && time - m.movedAt <= 0.04) {
    hurl = paceOver(before, now);
    if (older) hurl = mix(hurl, paceOver(older, before), 0.8);
  }
  const leap = Math.abs(hurl) > FLING ? sampleAt(m.trail, now.time - FRAME).x - now.x + 0.099 * hurl : 0;
  Object.assign(m, { hurl, goal: clamp(m.x.value + leap, 0, piece.w), glideAt: m.clock + 0.0198 });
};

const seekLens = (piece: Piece, lens: Lens) => {
  const m = lens.motion!;
  const [low, high] = endsOf(lens, piece.w);
  m.goal = clamp((m.finger - low) / (high - low)) * piece.w;
  aim(m.x, m.goal, HABITS.slider.settle);
};

const releaseLens = (piece: Piece, lens: Lens, time: number, lost: boolean) => {
  const m = lens.motion!;
  const { control } = lens.settings();
  let close = true;
  m.held = false;
  if (control === 'slider') {
    m.goal = clamp(m.x.value, 0, piece.w);
    if (m.side) throwLens(piece, m, lost ? Infinity : time);
    else if (!m.grabbed && !lost && m.reach < SLOP) seekLens(piece, lens);
    if (!m.grabbed) return;
  } else {
    if (lost && m.grabbed) m.index = m.first;
    else if (control === 'segments' && !m.grabbed && !lost) {
      m.index = m.asked;
      raise(lens);
    } else if (control === 'switch' && !m.turned) m.index = 1 - m.index;
    if (control === 'tabs') close = Math.abs(centerOf(piece, lens) - m.x.target) < 8;
    settleLens(lens);
  }
  Object.assign(m, { leaving: m.lifted || m.liftAt < Infinity, leftAt: m.clock, close, asked: m.index });
  if (isDue(m)) dropLens(lens);
};

const flingLens = (lens: Lens) => {
  const m = lens.motion!;
  m.glideAt = Infinity;
  aim(m.x, m.goal, HABITS.slider.settle);
  m.x.speed = m.hurl;
};

const tellLens = (piece: Piece, lens: Lens) => {
  const m = lens.motion!;
  const { control, value, onChange } = lens.settings();
  const share = clamp((m.held ? m.x.value : m.goal) / piece.w);
  const next = control === 'slider' ? Math.round(share * 1e4) / 1e4 : m.index;
  if (next === m.told && (m.held || value === undefined || value === next)) return;
  m.told = next;
  onChange?.(next);
};

const beatLens = (piece: Piece, lens: Lens, { x, y }: Point) => {
  const m = lens.motion!;
  if (isDue(m)) dropLens(lens);
  const soft = engine.calm ? 0 : piece.settings().elasticity;
  const [w, h] = sizeOf(lens, m.index, m.lifted);
  const bulk = clamp((Math.min(w, h) - 37) / 33);
  const [high, low] = [mix(0.1, 0.15, bulk), mix(0.1, 0.25, bulk)];
  const bounce: Bounce = [mix(0.444, 0.5, bulk), mix(0.56, 0.9, bulk)];
  const amount = m.push / mix(2000, 2500, bulk);
  const room = mix(10, 100, bulk);
  const tail = (high + low) / 3;
  const soften = (value: number) => {
    const inside = clamp(value, -low, high);
    return soft * (inside + tail * Math.tanh((0.55 * (value - inside)) / tail));
  };
  const wide = soften(amount * Math.min(high, room / w));
  aim(m.sx, 1 + wide, bounce);
  aim(m.sy, 1 + soften(-amount * Math.min(low, room / h)), bounce);
  aim(m.drift, (-Math.sign(m.smooth) * wide * w) / 2, bounce);

  const center = centerOf(piece, lens);
  const goal = lens.settings().control === 'slider' ? thumbAt(lens, piece.w, m.x.target) : m.x.target;
  const seen = x + center * y;
  const before = Math.abs(m.smooth);
  m.pace = mix(m.pace, m.seen === null ? 0 : (seen - m.seen) / FRAME, 0.3);
  m.smooth = mix(m.smooth, m.pace, 0.3);
  m.push = mix(m.push, (Math.abs(m.smooth) - before) / FRAME, 0.3);
  m.seen = seen;
  if (m.leaving && m.clock >= m.leftAt + FRAME - TINY && Math.abs(center - goal) < 16) m.close = true;
};

const runLens = (piece: Piece, lens: Lens, seat: Point, dt: number) => {
  const m = lens.motion!;
  const from = m.seat ?? seat;
  const start = m.clock;
  const end = start + dt;
  while (m.clock < end) {
    const beat = m.beatAt < end - TINY ? m.beatAt : end;
    const next = Math.max(m.clock, Math.min(end, beat, m.liftAt, m.glideAt));
    for (const part of partsOf(m)) chase(part, part.target, part.bounce, next - m.clock);
    m.clock = next;
    if (next >= m.liftAt - TINY) liftLens(lens);
    if (next >= m.glideAt - TINY) flingLens(lens);
    if (next >= end || next < m.beatAt - TINY) continue;
    const share = (next - start) / dt;
    m.beatAt += FRAME;
    beatLens(piece, lens, { x: mix(from.x, seat.x, share), y: mix(from.y, seat.y, share) });
  }
  m.seat = seat;
};

const reachLens = (piece: Piece, lens: Lens, after: number) => {
  const m = lens.motion!;
  const late = clamp(after - m.ahead, 0, 0.05);
  if (!late || !m.seat) return;
  runLens(piece, lens, m.seat, late);
  m.ahead += late;
};

const openMotion = (piece: Piece, lens: Lens): LensMotion => {
  const { control, value = 0 } = lens.settings();
  const index = control === 'slider' ? 0 : clamp(Math.round(value), 0, Math.max(lens.spots.length - 1, 0));
  const [w, h] = sizeOf(lens, index, false);
  return {
    clock: 0,
    beatAt: FRAME,
    ahead: 0,
    seat: null,
    first: index,
    index,
    asked: index,
    value,
    told: value,
    held: false,
    grabbed: false,
    turned: false,
    uneven: false,
    lifted: false,
    leaving: false,
    close: false,
    finger: 0,
    origin: 0,
    reach: 0,
    side: 0,
    trail: [],
    movedAt: 0,
    hurl: 0,
    goal: 0,
    liftAt: Infinity,
    glideAt: Infinity,
    liftedAt: -Infinity,
    leftAt: -Infinity,
    x: swing(control === 'slider' ? clamp(value) * piece.w : lens.spots[index]?.x),
    w: swing(w),
    h: swing(h),
    rest: swing(1),
    out: swing(HABITS[control].warp[0]),
    face: swing(),
    magnify: swing(1),
    sx: swing(1),
    sy: swing(1),
    drift: swing(),
    seen: null,
    pace: 0,
    smooth: 0,
    push: 0
  };
};

const measureLens = (piece: Piece, lens: Lens) => {
  const { w, h, turn, content } = piece;
  const { control, inset, filled } = lens.settings();
  const before = lens.spots;
  lens.stale = false;
  if (control === 'slider') return false;
  if (control === 'switch') {
    const [wide, tall] = sizeOf(lens, 0, false);
    const from = inset + wide / 2;
    lens.spots = [from, w - from].map(x => ({ x, y: h / 2, w: wide, h: tall, off: false }));
    return false;
  }
  const root = filled ? lens.face : content;
  const nodes = itemsIn(root);
  if (nodes.length !== lens.nodes.length || nodes.some((node, i) => node !== lens.nodes[i])) {
    lens.sizes.disconnect();
    nodes.forEach(node => lens.sizes.observe(node));
    lens.nodes = nodes;
  }
  const back = inverse(turn);
  const whole = root.getBoundingClientRect();
  const [wide, tall] = turn === UNIT ? [whole.width / w, whole.height / h] : [1, 1];
  lens.spots = nodes.map(node => {
    const box = node.getBoundingClientRect();
    const dx = box.left - whole.left + (box.width - whole.width) / 2;
    const dy = box.top - whole.top + (box.height - whole.height) / 2;
    const [width, height] =
      turn === UNIT ? [box.width, box.height] : [(node as HTMLElement).offsetWidth, (node as HTMLElement).offsetHeight];
    return {
      x: (back[0] * dx + back[2] * dy) / wide + w / 2,
      y: (back[1] * dx + back[3] * dy) / tall + h / 2,
      w: width / wide,
      h: height / tall,
      off: !width || node.matches(':disabled, [aria-disabled="true"]')
    };
  });
  const differs = (spot: Box, old: Box) =>
    PLACES.some(axis => Math.abs(spot[axis] - old[axis]) > 0.3) || Math.abs(spot.w - old.w) > 0.3;
  return (
    before.length > 0 && (before.length !== lens.spots.length || lens.spots.some((spot, i) => differs(spot, before[i])))
  );
};

const heedValue = (piece: Piece, lens: Lens) => {
  const m = lens.motion!;
  const { control, value } = lens.settings();
  const late = value !== m.told && m.clock > m.leftAt + 0.1;
  if (value === undefined || m.held || (value === m.value && !late)) return;
  m.value = value;
  if (value === m.told) return;
  m.told = value;
  const { settle: bounce } = HABITS[control];
  if (control === 'slider') {
    m.goal = clamp(value) * piece.w;
    if (m.glideAt === Infinity) glideTo(lens, m.goal, bounce);
    return;
  }
  m.index = clamp(Math.round(value), 0, Math.max(lens.spots.length - 1, 0));
  m.asked = m.index;
  aim(m.w, sizeOf(lens, m.index, m.lifted)[0], bounce);
  settleLens(lens);
};

const fitLens = (piece: Piece, lens: Lens) => {
  const m = lens.motion!;
  if (m.held) return;
  const { control, value = m.told } = lens.settings();
  const calm = isRested(m);
  if (control !== 'slider') m.index = clamp(Math.round(value), 0, Math.max(lens.spots.length - 1, 0));
  const [w, h] = sizeOf(lens, m.index, m.lifted);
  const x = control === 'slider' ? clamp(value) * piece.w : lens.spots[m.index]?.x;
  const fit = (s: Swing, target: number) => {
    if (Math.abs(target - s.target) < 0.01) return;
    if (calm) place(s, target);
    else aim(s, target, s.bounce);
  };
  if (x !== undefined) fit(m.x, x);
  fit(m.w, w);
  fit(m.h, h);
};

const moveLens = (piece: Piece, lens: Lens, dt: number) => {
  const { control, width, height, inset } = lens.settings();
  const fit = [piece.w, control, width, height, inset].join();
  if (lens.stale || lens.fit !== fit) {
    const moved = measureLens(piece, lens);
    if (lens.motion && (moved || lens.fit !== fit)) fitLens(piece, lens);
    if (moved) lens.copy.due = true;
    lens.fit = fit;
  }
  const m = (lens.motion ??= openMotion(piece, lens));
  const scale = piece.bend[0];
  heedValue(piece, lens);
  runLens(piece, lens, { x: (piece.w / 2) * (1 - scale) + piece.pull.x, y: scale }, Math.max(dt - m.ahead, 0));
  m.ahead = Math.max(m.ahead - dt, 0);
  const still = !m.held && isRested(m);
  if (still) {
    partsOf(m).forEach(part => place(part, part.target));
    Object.assign(m, { clock: 0, beatAt: FRAME, ahead: 0, liftedAt: -Infinity, leftAt: -Infinity });
    Object.assign(m, { seen: null, pace: 0, smooth: 0, push: 0 });
  }
  lens.full = sizeOf(lens, m.index, true)[1];
  lens.body = {
    x: centerOf(piece, lens),
    w: Math.max(m.w.value, 1),
    h: Math.max(m.h.value, 1),
    sx: m.sx.value,
    sy: m.sy.value,
    rest: m.rest.value,
    out: m.out.value,
    face: m.face.value,
    magnify: m.magnify.value
  };
  if (control === 'slider') markSlider(piece, lens);
  return !still;
};

const alongPiece = ({ host, turn, w }: Piece, x: number, y: number) => {
  const { left, top, width, height } = host.getBoundingClientRect();
  const back = inverse(turn);
  return back[0] * (x - left - width / 2) + back[2] * (y - top - height / 2) + w / 2;
};

const lensAt = (piece: Piece, event: ReactPointerEvent) => {
  const x = alongPiece(piece, event.clientX, event.clientY);
  const ready = [...piece.lenses].filter(lens => lens.motion && !isHidden(lens));
  return ready.sort((a, b) => Math.abs(centerOf(piece, a) - x) - Math.abs(centerOf(piece, b) - x))[0];
};

const holdLens = (piece: Piece, event: ReactPointerEvent) => {
  const { metaKey, ctrlKey, shiftKey, altKey } = event;
  const lens = piece.w && !(metaKey || ctrlKey || shiftKey || altKey) ? lensAt(piece, event) : null;
  if (!lens || lens.motion!.held) return;
  const m = lens.motion!;
  const { control } = lens.settings();
  const slides = isSmall({ control });
  const along = (x: number, y: number) => alongPiece(piece, x, y);
  const meet = (time: number) => {
    wake();
    reachLens(piece, lens, time - LEAD - engine.time / 1000);
  };
  const items = itemsIn(piece.content);
  const hit = items.length === lens.spots.length ? items.findIndex(node => node.contains(event.target as Node)) : -1;
  const start = event.timeStamp / 1000;
  const from = along(event.clientX, event.clientY);
  if (!slides && lens.spots[hit < 0 ? claim(lens, from, true) : hit].off) return;
  meet(start);
  pressLens(piece, lens, from, hit, start);
  const first = m.index;
  lens.release = holdPointer(
    event,
    (x, y, time) => {
      meet(time);
      dragLens(piece, lens, along(x, y), time);
      if (slides && m.grabbed) tellLens(piece, lens);
    },
    (left, time) => {
      const lost = left || isHidden(lens);
      meet(time);
      releaseLens(piece, lens, time, lost);
      if (!lost || control === 'switch') tellLens(piece, lens);
      if (!lost && (slides || (m.reach > SLOP && m.index !== first))) skipClick();
    },
    true
  );
};
const Group = createContext<Set<Piece> | null>(null);
const Holder = createContext<{ lenses: Set<Lens>; contentRef: RefObject<HTMLDivElement | null> } | null>(null);

const FpsCounter = ({ backdrop }: Pick<GlassCanvasProps, 'backdrop'>) => {
  useEffect(() => {
    const host = backdrop?.current || document.body;
    const label = document.createElement('span');
    label.className =
      'pointer-events-none top-3 left-3 z-1 rounded-[7px] bg-[#111113]/70 px-2 py-0.5 text-xs leading-[18px] font-medium whitespace-nowrap text-white tabular-nums empty:hidden';
    label.style.position = host === document.body ? 'fixed' : 'absolute';
    label.dataset.glassFps = '';
    host.append(label);
    let [since, last, frames] = [0, 0, 0];
    const count = (now: number) => {
      frame = requestAnimationFrame(count);
      frames++;
      if (!last || now - last > 1000) [since, frames] = [now, 0];
      last = now;
      if (now - since < 500) return;
      label.textContent = `${Math.round((frames * 1000) / (now - since))} fps`;
      [since, frames] = [now, 0];
    };
    let frame = requestAnimationFrame(count);
    return () => {
      cancelAnimationFrame(frame);
      label.remove();
    };
  }, [backdrop]);

  return null;
};

interface GlassCanvasProps {
  hostRef: RefObject<HTMLDivElement | null>;
  pieces: Set<Piece>;
  look: Look;
  backdrop?: RefObject<HTMLElement | null>;
  shape?: string;
  showFps: boolean;
}

const GlassCanvas = ({ hostRef, pieces, look, backdrop, shape, showFps }: GlassCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sheetRef = useRef<Sheet | null>(null);
  const tracedRef = useRef<{ url: string; outline: Outline | null; flat?: boolean } | null>(null);
  const lookRef = useRef(look);
  lookRef.current = look;

  useEffect(
    () => () => {
      sheetRef.current?.destroy();
      sheetRef.current = null;
    },
    [hostRef, pieces, shape]
  );

  useEffect(() => {
    const root = backdrop?.current || document.documentElement;
    if (sheetRef.current?.page.root === root) return;
    sheetRef.current?.destroy();
    const sheet = createSheet({
      host: hostRef.current!,
      canvas: canvasRef.current!,
      pieces,
      root,
      shaped: Boolean(shape),
      material: () => lookRef.current,
      onPlain: piece => {
        const { content, bared, settings } = piece;
        content.style.opacity = '';
        piece.bared = settings().bare ? {} : dressPiece(piece, bared, frostStyle(lookRef.current, piece, shape));
      }
    });
    const { url, outline = null, flat } = tracedRef.current || {};
    if (shape && url === shape) sheet.setOutline(outline, flat);
    sheetRef.current = sheet;
  });

  useEffect(() => {
    if (!shape) return undefined;
    const host = hostRef.current!;
    const image = new Image();
    let loaded = false;
    let size = 0;
    let ratio = 0;
    const finish = (outline: Outline | null, flat = false) => {
      tracedRef.current = { url: shape, outline, flat };
      sheetRef.current?.setOutline(outline, flat);
    };
    const trace = () => {
      const { offsetWidth: w, offsetHeight: h } = host;
      if (!loaded || !w || !h || (Math.abs(ratio * h - w) < 1.5 && w < size * 1.3)) return;
      size = w;
      ratio = w / h;
      if (canRead()) finish(traceShape(image, w, h, shape));
      else finish(null, true);
    };
    if (!/^(data|blob):/.test(shape)) image.crossOrigin = 'anonymous';
    image.onload = () => {
      loaded = true;
      trace();
    };
    image.onerror = () => finish(null);
    image.src = shape;
    const sizes = new ResizeObserver(trace);
    sizes.observe(host);
    return () => {
      image.onload = null;
      image.onerror = null;
      sizes.disconnect();
    };
  }, [shape, hostRef]);

  return (
    <div className="pointer-events-none absolute inset-0 contain-layout" data-glass-stage="" aria-hidden="true">
      <canvas ref={canvasRef} className="absolute top-0 left-0 max-w-none" />
      {showFps && <FpsCounter backdrop={backdrop} />}
    </div>
  );
};

export const GlassGroup = forwardRef<HTMLDivElement, GlassGroupProps>(
  (
    {
      children,
      backdrop,
      merge = 16,
      refraction = 1,
      depth = 20,
      zoom = 1,
      dispersion = 0,
      frost = 10,
      saturation = 1,
      brightness = 1,
      shine = 1,
      lightAngle = 0,
      shadow = 0.5,
      followPointer = false,
      showFps = false,
      className = '',
      ...rest
    },
    ref
  ) => {
    const hostRef = useRef<HTMLDivElement>(null);
    const pieces = useMemo(() => new Set<Piece>(), []);
    const material = { refraction, depth, zoom, dispersion, frost, saturation, brightness, shine, lightAngle, shadow };
    useImperativeHandle(ref, () => hostRef.current!, []);
    useEffect(() => wake());

    return (
      <div ref={hostRef} {...rest} className={`[:where(&)]:relative ${className}`} data-glass="">
        <GlassCanvas
          hostRef={hostRef}
          pieces={pieces}
          look={{ ...material, followPointer, merge, cutout: false }}
          backdrop={backdrop}
          showFps={showFps}
        />
        <Group.Provider value={pieces}>{children}</Group.Provider>
      </div>
    );
  }
);

const GlassSurface = forwardRef<HTMLDivElement, GlassSurfaceProps>(
  (
    {
      children,
      width = 200,
      height = 80,
      borderRadius = 28,
      shape,
      backdrop,
      refraction = 1,
      depth = 20,
      zoom = 1,
      dispersion = 0,
      frost = 10,
      tint = 'auto',
      tintOpacity = 0.7,
      cutout = false,
      bare = false,
      saturation = 1,
      brightness = 1,
      shine = 1,
      lightAngle = 0,
      shadow = 0.5,
      elasticity = 1,
      interactive = true,
      followPointer = false,
      adaptive = true,
      intro = true,
      introDelay = 0,
      showFps = false,
      className = '',
      style,
      onPointerDown,
      ...rest
    },
    ref
  ) => {
    const group = useContext(Group);
    const own = useMemo(() => new Set<Piece>(), []);
    const lenses = useMemo(() => new Set<Lens>(), []);
    const hostRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const pieceRef = useRef<Piece | null>(null);
    const holder = useMemo(() => ({ lenses, contentRef }), [lenses]);
    const [delay] = useState(intro && !bare ? introDelay : null);
    const [ink, setInk] = useState<Ink | null>(null);
    const settings = { borderRadius, tint, tintOpacity, elasticity, interactive, bare, adaptive: adaptive && !bare };
    const settingsRef = useRef(settings);
    settingsRef.current = settings;
    const material = { refraction, depth, zoom, dispersion, frost, saturation, brightness, shine, lightAngle, shadow };
    useImperativeHandle(ref, () => hostRef.current!, []);

    useEffect(() => {
      const pieces = group || own;
      const piece = createPiece({
        host: hostRef.current!,
        content: contentRef.current!,
        settings: () => settingsRef.current,
        lenses,
        onInk: setInk,
        delay
      });
      pieceRef.current = piece;
      pieces.add(piece);
      return () => {
        pieces.delete(piece);
        piece.leave();
        wake();
      };
    }, [group, own, lenses, delay]);

    useEffect(() => wake());

    const onPress = (event: ReactPointerEvent<HTMLDivElement>) => {
      onPointerDown?.(event);
      const piece = pieceRef.current;
      if (!piece || event.button || event.defaultPrevented) return;
      if (!hostRef.current!.contains(event.target as Node)) return;
      if (interactive && !bare) holdPiece(piece, event);
      holdLens(piece, event);
    };

    return (
      <div
        ref={hostRef}
        {...rest}
        className={`[:where(&)]:relative [:where(&[data-ink=dark])]:text-black [:where(&[data-ink=light])]:text-white ${className}`}
        style={{ borderRadius: shape ? undefined : borderRadius, ...style, width, height }}
        onPointerDown={onPress}
        data-glass=""
        data-ink={(adaptive && !bare && ink) || undefined}
      >
        {!group && (
          <GlassCanvas
            hostRef={hostRef}
            pieces={own}
            look={{ ...material, followPointer, merge: 0, cutout }}
            backdrop={backdrop}
            shape={shape}
            showFps={showFps}
          />
        )}
        <div
          ref={contentRef}
          className="relative isolate flex h-full w-full items-center justify-center [[data-ink]>&]:transition-[color] [[data-ink]>&]:duration-300"
          style={delay === null ? undefined : { opacity: 0 }}
        >
          <Holder.Provider value={holder}>
            <Group.Provider value={null}>{children}</Group.Provider>
          </Holder.Provider>
        </div>
      </div>
    );
  }
);

export const GlassLens = ({
  children,
  control = 'tabs',
  value,
  width,
  height,
  inset = 0,
  tint = 'auto',
  vibrant = false,
  onChange
}: GlassLensProps) => {
  const holder = useContext(Holder);
  const boxRef = useRef<HTMLDivElement>(null);
  const faceRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const filled = Children.toArray(children).length > 0;
  const settings = { control, value, width, height, inset, tint, vibrant, filled, onChange };
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  useEffect(() => {
    if (!holder) return undefined;
    const lens = createLens(
      { box: boxRef.current!, face: faceRef.current!, canvas: canvasRef.current!, settings: () => settingsRef.current },
      holder.contentRef.current!
    );
    holder.lenses.add(lens);
    boxRef.current!.inert = true;
    return () => {
      holder.lenses.delete(lens);
      lens.leave(!holder.lenses.size);
      wake();
    };
  }, [holder, filled]);

  useEffect(() => wake());

  return (
    <div ref={boxRef} className="pointer-events-none absolute inset-0 z-[9999]" data-glass-stage="" aria-hidden="true">
      <canvas ref={canvasRef} className="absolute top-0 left-0 max-w-none" />
      <div className="absolute inset-0 opacity-0">
        <div ref={faceRef} className="relative flex h-full w-full items-center justify-center">
          {children}
        </div>
      </div>
    </div>
  );
};

GlassGroup.displayName = 'GlassGroup';
GlassSurface.displayName = 'GlassSurface';

export default GlassSurface;

'use client';

import {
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
  elasticity?: number;
  interactive?: boolean;
  adaptive?: boolean;
  intro?: boolean;
  introDelay?: number;
  showFps?: boolean;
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

interface Color {
  r: number;
  g: number;
  b: number;
  a: number;
}

interface Spring {
  value: number;
  speed: number;
  target: number;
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
  soft: Target | null;
  wide: Target | null;
  area: Box | null;
  list: Item[] | null;
  lower: Map<Sheet, number>;
  live: boolean;
  detail: number;
  cut: boolean;
  misty: boolean;
  scale: number;
  zoom: number;
  dpr: number;
  frost: number;
  version: number;
}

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
  bare: boolean;
  radius: number;
  own: Matrix;
  flex: Matrix;
  css: string;
  plain: string;
  tint: Color;
  spot: Point;
  seen: Point | null;
  speed: Point;
  held: { from: Point; by: Point } | null;
  press: Spring;
  pull: [Spring, Spring];
  stretch: [Spring, Spring, Spring];
  touch: Point & { size: number; glow: Spring };
  leave: () => void;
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
  span: number;
  haze: number;
  body: Box | null;
  frame: Box | null;
  view: Box | null;
  place: string;
  sign: string;
  visible: boolean;
  shaped: boolean;
  shown: boolean;
  blind: boolean;
  detail: number;
  owed: boolean;
  drawn: number;
  inkAt: number;
  inkDue: boolean;
  onPlain: () => void;
  watch: () => void;
  setOutline: (outline: Outline | null) => void;
  destroy: () => void;
}
const MAX_PIECES = 16;
const MAX_PIXELS = 3.2e6;
const UNIT: Matrix = [1, 0, 0, 1];
const PACES = [
  { detail: 1, share: 1 },
  { detail: 0.8, share: 2 },
  { detail: 0.65, share: 3 },
  { detail: 0.5, share: 4 }
];
const SHADES: Record<Ink, Color> = {
  dark: { r: 1, g: 1, b: 1, a: 1 },
  light: { r: 0.1, g: 0.1, b: 0.105, a: 1 }
};

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const times = (m: Matrix, n: Matrix): Matrix => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3]
];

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

const newCanvas = (width = 1, height = 1) => Object.assign(document.createElement('canvas'), { width, height });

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
  float ease = -0.5 / (uSigma * uSigma);
  int reach = int(ceil(uSigma * 1.6));
  vec4 color = vec4(0.0);
  float total = 0.0;
  for (int i = -reach; i <= reach; i++) {
    float texel = first + float(i * 2);
    float a = exp(ease * (texel - at) * (texel - at));
    float b = exp(ease * (texel + 1.0 - at) * (texel + 1.0 - at));
    float weight = a + b;
    float spot = (texel + b / weight + 0.5) / size;
    color += textureLod(uSource, mix(vPos, vec2(spot), uAxis), uLod) * weight;
    total += weight;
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

const GLASS = `#version 300 es
precision highp float;
in vec2 vPos;
uniform vec2 uSize;
uniform float uScale;
uniform float uLive;
uniform sampler2D uPlate;
uniform sampler2D uFrosted;
uniform sampler2D uAmbient;
uniform sampler2D uShape;
uniform vec4 uPlateRect;
uniform mat2 uPage;
uniform vec2 uPageOrigin;
uniform vec4 uShapeRect;
uniform int uCount;
uniform vec4 uBox[${MAX_PIECES}];
uniform vec4 uFlex[${MAX_PIECES}];
uniform vec4 uTint[${MAX_PIECES}];
uniform vec4 uTouch[${MAX_PIECES}];
uniform vec4 uForm[${MAX_PIECES}];
uniform float uMerge;
uniform float uSpan;
uniform float uDensity;
uniform float uZoom;
uniform float uDispersion;
uniform float uFrost;
uniform float uSaturation;
uniform float uBrightness;
uniform float uShine;
uniform float uShadow;
uniform vec2 uLight;
out vec4 outColor;

const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);

vec3 roundBox(vec2 p, vec2 halfSize, float radius) {
  float limit = min(halfSize.x, halfSize.y);
  float r = min(radius, limit);
  float R = max(min(r * 1.5, limit), 0.001);
  float n = -1.0 / log2(1.0 - 0.29289 * r / R);
  vec2 side = vec2(p.x < 0.0 ? -1.0 : 1.0, p.y < 0.0 ? -1.0 : 1.0);
  vec2 q = abs(p) - halfSize + R;
  if (q.x > 0.0 && q.y > 0.0) {
    float l = pow(pow(q.x, n) + pow(q.y, n), 1.0 / n);
    vec2 g = pow(q / l, vec2(n - 1.0));
    float k = length(g);
    return vec3((l - R) / k, g / k * side);
  }
  float a = max(q.x, q.y);
  float k = clamp(-a, 0.001, limit * 0.6);
  float t = max(k - abs(q.x - q.y), 0.0) / k;
  float w = 0.5 * t * t;
  vec2 g = q.x > q.y ? vec2(1.0 - w, w) : vec2(w, 1.0 - w);
  return vec3(a + t * t * t * k / 6.0 - R, normalize(g) * side);
}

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
    return vec3(-traced(q, box.zw), flex.x * g.x + flex.y * g.y, flex.z * g.x + flex.w * g.y);
  }
  vec3 f = roundBox(q, box.zw, uForm[i].x);
  vec2 g = vec2(flex.x * f.y + flex.y * f.z, flex.z * f.y + flex.w * f.z);
  float k = max(length(g), 0.001);
  return vec3(f.x / k, g / k);
}

float fallAt(vec2 p) {
  float fall = 1e4;
  for (int i = 0; i < uCount; i++) {
    vec4 flex = uFlex[i];
    vec2 halfSize = uBox[i].zw;
    vec2 d = p - uBox[i].xy;
    vec2 q = vec2(flex.x * d.x + flex.z * d.y, flex.y * d.x + flex.w * d.y);
    float gap = roundBox(q, halfSize, uForm[i].x).x;
    if (uShapeRect.z > 0.0) {
      gap = 0.0;
      for (int k = 0; k < 12; k++) {
        vec2 at = q + vec2(cos(float(k) * 2.4), sin(float(k) * 2.4)) * sqrt(float(k) + 0.5) * 3.2;
        gap -= texture(uShape, at / (2.0 * halfSize * uShapeRect.xy) + 0.5).r * halfSize.x / 6.0;
      }
    }
    fall = min(fall, gap);
  }
  return fall;
}

float bendAt(float inside, float bevel, float amount) {
  float u = 1.0 - clamp(inside / bevel, 0.0, 1.0);
  return amount * (1.0 - sqrt(max(1.0 - u * u, 0.0)));
}

vec2 toPlate(vec2 p) {
  return (uPage * p + uPageOrigin - uPlateRect.xy) / uPlateRect.zw;
}

vec3 haloAt(vec2 p, float radius) {
  float lod = clamp(floor(log2(max(radius * uDensity, 1.0))), 0.0, 7.0);
  return spline(uPlate, clamp(toPlate(p), 0.0, 1.0), lod).rgb;
}

vec3 vivid(vec3 color, float amount) {
  return mix(vec3(dot(color, LUMA)), color, amount);
}

float grain(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

void main() {
  vec2 p = vec2(vPos.x, uSize.y - vPos.y);
  vec3 field = vec3(1e4, 0.0, 0.0);
  vec2 center = vec2(0.0);
  vec4 tint = vec4(0.0);
  vec3 form = vec3(0.0);
  float glow = 0.0;
  float aura = 0.0;
  float mass = 0.0;
  float reach = max(uMerge * 3.0, 0.001);
  for (int i = 0; i < uCount; i++) {
    vec3 f = pieceField(i, p);
    float gap = max(reach - abs(field.x - f.x), 0.0) / reach;
    float w = 0.5 * gap * gap;
    bool first = f.x < field.x;
    float d = min(f.x, field.x) - gap * gap * gap * reach / 6.0;
    vec2 g = first ? mix(f.yz, field.yz, w) : mix(field.yz, f.yz, w);
    field = vec3(d, g);
    float share = exp(-max(f.x, 0.0) / max(uMerge * 0.5, 1.0)) * smoothstep(0.0, 0.05, uForm[i].y) + 1e-5;
    vec4 press = uTouch[i];
    vec2 away = p - press.xy;
    float bulk = clamp((min(uBox[i].z, uBox[i].w) - 22.0) / 58.0, 0.0, 1.0);
    aura += press.w * press.w * (1.0 - bulk) * 0.34 * share;
    glow += press.w * mix(0.3, 0.2, bulk) * exp(-dot(away, away) / max(press.z * press.z, 1.0));
    center += uBox[i].xy * share;
    tint += vec4(uTint[i].rgb * uTint[i].a, uTint[i].a) * share;
    form += uForm[i].yzw * share;
    mass += share;
  }
  glow += aura / mass;
  center /= mass;
  tint /= mass;
  form /= mass;
  if (tint.a > 0.0) tint.rgb /= tint.a;

  float presence = form.x;
  float edge = field.x * uScale;
  float cover = clamp(0.5 - edge, 0.0, 1.0);
  float bulk = clamp((uSpan - 48.0) / 112.0, 0.0, 1.0);

  vec4 ground = vec4(0.0);
  if (uShadow > 0.0 && cover < 1.0) {
    float soft = 1.0 - smoothstep(-14.0, 26.0, fallAt(p - vec2(0.0, 8.0)));
    float dark = 0.16 + max(uShadow - 0.5, 0.0);
    float weight = min(uShadow, 1.0) * mix(1.0, 0.6, bulk) * soft * presence;
    ground = vec4(0.0, 0.0, 0.0, weight * dark);
    if (uLive > 0.5) {
      float fill = max(dark, 0.45);
      vec3 fallen = min(vivid(haloAt(p - field.yz * 12.0, 24.0), 1.3), haloAt(p, 3.0));
      ground = vec4(max(fallen, 0.0) * (1.0 - dark / fill), 1.0) * weight * fill;
    }
  }

  if (cover <= 0.0) {
    outColor = ground;
    return;
  }

  float inside = max(-field.x, 0.0);
  float zoom = mix(1.0, uZoom, presence);
  float amount = form.z * presence;
  float shifted = bendAt(inside, form.y, amount);
  float change = bendAt(inside + 1.0 / uScale, form.y, amount) - shifted;
  vec2 shift = -field.yz * shifted;
  vec2 uv = toPlate(center + (p - center) / zoom);
  vec2 bend = uPage * shift / zoom / uPlateRect.zw;
  vec2 dx = uPage * (vec2(1.0 / uScale, 0.0) + field.yz * field.y * change) / zoom / uPlateRect.zw;
  vec2 dy = uPage * (vec2(0.0, -1.0 / uScale) - field.yz * field.z * change) / zoom / uPlateRect.zw;

  float veil = tint.a * presence;
  float frosted = min(veil * 1.5, 1.0);
  float smoke = clamp(veil * 1.6 * (1.0 - dot(tint.rgb, LUMA)), 0.0, 1.0);
  vec3 body = vec3(0.5);

  if (uLive > 0.5) {
    float haze = smoothstep(0.0, 1.0, uFrost * presence) * mix(0.5, 1.0, clamp(inside / form.y * 0.8, 0.0, 1.0));
    body = vec3(0.0);
    if (haze < 1.0) {
      float spread = length(shift) / zoom * uDispersion * 0.48 * uScale;
      int taps = uDispersion > 0.0 ? int(clamp(spread, 3.0, 14.0)) : 1;
      vec3 total = vec3(0.0);
      for (int i = 0; i < taps; i++) {
        float w = (float(i) + 0.5) / float(taps);
        vec3 weight = max(1.0 - abs(w - vec3(0.17, 0.5, 0.83)) * 2.6, 0.02);
        body += textureGrad(uPlate, uv + bend * (1.0 + (w - 0.5) * 0.48 * uDispersion), dx, dy).rgb * weight;
        total += weight;
      }
      body /= total;
    }
    if (haze > 0.0) {
      vec3 soft = spline(uFrosted, uv + bend, 0.0).rgb;
      if (uDispersion > 0.0) {
        soft.r = spline(uFrosted, uv + bend * (1.0 - uDispersion * 0.24), 0.0).r;
        soft.b = spline(uFrosted, uv + bend * (1.0 + uDispersion * 0.24), 0.0).b;
      }
      body = mix(body, soft, haze);
    }
    if (frosted > 0.0) body = mix(body, spline(uAmbient, uv + bend, 0.0).rgb, 0.52 * frosted);
    body = max(vivid(body, uSaturation * (1.0 + 2.0 * veil * frosted)), 0.0) * uBrightness;
    body += body * (1.0 - min(body, 1.4)) * 0.2 * min(veil * 1.4, 1.0);
  }

  vec4 glass = uLive > 0.5 ? vec4(mix(body, tint.rgb, veil), 1.0) : vec4(tint.rgb * veil, veil);

  float spill = clamp((uSpan - 64.0) / 96.0, 0.0, 1.0) * min(veil * 1.4, 1.0) * uLive;
  if (spill > 0.0) {
    float far = min(uSpan * 0.35, 70.0);
    float u = 1.0 - clamp(inside / far, 0.0, 1.0);
    float curve = 1.0 - sqrt(max(1.0 - u * u, 0.0));
    vec3 near = vivid(haloAt(p + field.yz * far * curve, min(uSpan * 0.3, 60.0)), 1.2);
    vec3 pale = min(glass.rgb, 0.9 + near * 0.1);
    glass.rgb = mix(glass.rgb, mix(pale, near * 0.5, smoke), spill * mix(0.5, 0.36, smoke) * u);
  }

  vec3 face = glass.a > 0.0 ? clamp(glass.rgb / glass.a, 0.0, 1.0) : vec3(0.5);
  float shine = uShine * presence;
  float pole = dot(field.yz, uLight);
  pole *= pole;
  float aim = pow(pole, mix(0.45, 0.3, clamp((uSpan - 120.0) / 180.0, 0.0, 1.0)));
  float ring = (cover - clamp(0.5 - edge - uScale, 0.0, 1.0)) / cover;
  float line = clamp(0.5 - edge - uScale, 0.0, 1.0) - clamp(0.5 - edge - 2.0 * uScale, 0.0, 1.0);
  float depth = pow(max(1.0 - inside / (form.y * 0.5), 0.0), 1.6) * max(shine - 1.0, 0.0);
  float luma = dot(face, LUMA);
  float dusk = mix(1.0 - smoothstep(0.2, 0.55, luma), smoke, frosted);
  vec3 rim = clamp(mix(0.9 + 1.5 * face - 1.4 * luma, 0.15 + 3.0 * face - 1.65 * luma, dusk), 0.0, 1.0);
  float strength = mix(0.64 * aim, mix(0.5, 0.38, smoke) + 0.18 * aim, frosted) * ring;
  strength += line * max(2.0 - inside, 0.0) * 0.16 * frosted;
  float lit = clamp(strength * shine, 0.0, 0.95);
  lit += (1.0 - lit) * min(depth * pole * 0.3, 1.0);
  float shade = min(depth * (1.0 - pole) * 0.14, 1.0);
  glow = clamp(glow * mix(1.0, 0.6, smoke) * presence, 0.0, 1.0);
  vec3 lamp = mix(vec3(1.0), rim / max(max(rim.r, rim.g), max(rim.b, 0.01)), 0.7);
  glass = vec4(glass.rgb * (1.0 - shade), glass.a + shade * (1.0 - glass.a));
  glass = vec4(glass.rgb * (1.0 - lit) + rim * lit, glass.a + lit * (1.0 - glass.a));
  glass = vec4(glass.rgb * (1.0 - glow) + lamp * glow, glass.a + glow * (1.0 - glass.a));
  glass.rgb += (grain(gl_FragCoord.xy) - 0.5) / 255.0 * glass.a;

  glass = vec4(clamp(glass.rgb, 0.0, 1.0), glass.a) * cover * smoothstep(0.0, 0.35, presence);
  outColor = glass + ground * (1.0 - glass.a);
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

const loadPhoto = (url: string) => {
  const photo: Photo = { image: new Image(), ready: false, failed: false };
  const { image } = photo;
  const finish = (state: 'ready' | 'failed') => () => {
    photo[state] = true;
    engine.pages.forEach(page => notice(page, [page.root]));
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

const misses = { count: 0 };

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
    const url = layer.match(/^url\("?(.*?)"?\)$/s)?.[1].replace(/\\(.)/g, '$1');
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
  paintBorder(ctx, style, w, h, radii);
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

const rises = new Map<string, Point>();

const baselineOf = (ctx: Context, style: CSSStyleDeclaration, h: number) => {
  const face = `${style.fontStyle} ${style.fontWeight} 1000px ${style.fontFamily}`;
  if (!rises.has(face)) {
    ctx.font = face;
    const { fontBoundingBoxAscent, fontBoundingBoxDescent } = ctx.measureText('x');
    rises.set(face, { x: fontBoundingBoxAscent / 1000, y: fontBoundingBoxDescent / 1000 });
  }
  const { x, y } = rises.get(face)!;
  const size = px(style.fontSize);
  const fits = [1, window.devicePixelRatio || 1].map(k => [Math.round(x * size * k) / k, Math.round(y * size * k) / k]);
  const [ascent, descent] = fits.find(([up, down]) => Math.abs(up + down - h) < 0.02) || fits[0];
  return (h - ascent - descent) / 2 + ascent;
};

const paintText = (
  ctx: Context,
  raw: string,
  style: CSSStyleDeclaration,
  w: number,
  h: number,
  fill?: Fill['paint'] | null
) => {
  const ink = style.webkitTextFillColor || style.color;
  if (!fill && isClear(ink)) return;
  const spacing = px(style.letterSpacing);
  const spaced = 'letterSpacing' in ctx;
  const baseline = baselineOf(ctx, style, h);
  ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.direction = style.direction === 'rtl' ? 'rtl' : 'ltr';
  if (spaced) ctx.letterSpacing = `${spacing}px`;
  const measure = (value: string) => ctx.measureText(value).width + (spaced ? 0 : spacing * value.length);
  const miss = (value: string) => (w ? Math.abs(measure(value) - w) : -value.length);
  const text = [raw, raw.trimStart(), raw.trimEnd(), raw.trim()].reduce((best, value) =>
    miss(value) < miss(best) ? value : best
  );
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
      ctx.fillText(piece, x, y);
      x += measure(piece) + extra;
    }
  } else if (width > 0) {
    const stretch = w ? w / width : 1;
    const off = Math.abs(stretch - 1);
    ctx.save();
    if (off > 0.002 && off < 0.2) ctx.scale(stretch, 1);
    ctx.fillText(text, 0, y);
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

const vectors = new WeakMap<Element, { key: string; photo: Photo; last: HTMLImageElement | null }>();

const vectorSource = (node: Element, style: CSSStyleDeclaration, w: number, h: number) => {
  const key = [node.outerHTML, style.color, style.fill, style.stroke, Math.round(w), Math.round(h)].join('|');
  const known = vectors.get(node);
  const last = known?.photo.ready ? known.photo.image : known?.last || null;
  if (known?.key === key) return last;
  const copy = node.cloneNode(true) as Element;
  const from = [node, ...node.querySelectorAll('*')];
  const to = [copy, ...copy.querySelectorAll('*')];
  if (from.length < 240) {
    from.forEach((source, i) => {
      const computed = getComputedStyle(source);
      to[i].removeAttribute('class');
      to[i].removeAttribute('style');
      for (const name of VECTOR_STYLES) {
        const value = computed.getPropertyValue(name);
        if (value && (i || name !== 'opacity')) to[i].setAttribute(name, value);
      }
    });
  }
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  copy.setAttribute('width', String(w));
  copy.setAttribute('height', String(h));
  if (!copy.getAttribute('viewBox')) copy.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const markup = encodeURIComponent(new XMLSerializer().serializeToString(copy));
  vectors.set(node, { key, photo: loadPhoto(`data:image/svg+xml;charset=utf-8,${markup}`), last });
  return last;
};
const SKIPPED = /^(SCRIPT|STYLE|LINK|META|TITLE|HEAD|NOSCRIPT|TEMPLATE|AUDIO|BR|WBR)$/;
const SEALED = /^(IFRAME|OBJECT|EMBED)$/;
const BLENDS: Record<string, string> = { normal: 'source-over', 'plus-lighter': 'lighter' };
const TURNS = ['transform', 'translate', 'rotate', 'scale', 'filter', 'perspective'] as const;

const matrixOf = (style: CSSStyleDeclaration) => {
  let m: Matrix | null = null;
  const add = (next: Matrix) => {
    m = m ? times(m, next) : next;
  };
  const { rotate, scale, transform } = style;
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

const readPage = (page: Page, areas: Map<Sheet, Box>, glasses: Map<Element, Sheet>) => {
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

  const dress = (state: PaintState, style: CSSStyleDeclaration, mask: string, box: Place): PaintState => {
    const alpha = Number(style.opacity);
    const blend = (BLENDS[style.mixBlendMode] || style.mixBlendMode) as GlobalCompositeOperation;
    const tone = style.filter === 'none' ? null : readTone(style.filter);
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
      const draw = (ctx: Context) => paintText(ctx, words, style, box.w, box.h, textFill?.(ctx, box));
      add(entries, node.parentElement!, state, box, draw, { plain: true });
    }
  };

  const addField = (node: HTMLElement, state: PaintState, box: Place, entries: (Item | Mark)[]) => {
    const { style } = state;
    const { type, value: typed, placeholder = '' } = node as HTMLInputElement;
    const value = node instanceof HTMLSelectElement ? node.selectedOptions[0]?.label || '' : typed;
    if (!(value || placeholder) || /checkbox|radio|range|color|file|hidden/.test(type)) return;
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
    const paints = paintsOf(style) + Number(media || vector);
    if (paints || sealed || behind) {
      const still = fixes && style.backgroundAttachment.includes('fixed');
      const frame = still ? { ...view, x: view.x - box.x, y: view.y - box.y } : undefined;
      const draw = (ctx: Context, scale: number) => {
        const source = vector ? vectorSource(node, style, box.w, box.h) : mediaSource(node, state.alpha);
        if (media && !source) misses.count++;
        if (vector && !source) return;
        if (behind) toneBehind(ctx, filter, style, box.w, box.h, scale);
        paintBox(ctx, style, box.w, box.h, scale, { source, view: frame, bare });
      };
      const live = tag === 'VIDEO' ? !(node as HTMLVideoElement).paused : tag === 'CANVAS' && !inStage(node);
      const plain = paints < 2 && !behind;
      add(entries, node, still ? { ...state, pinned: true } : state, box, draw, {
        pad: shadowReach(style),
        live,
        sealed,
        plain,
        murky: behind
      });
    }
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag)) addField(node, state, box, entries);
    return media || vector;
  };

  const addPseudo = (name: string, node: HTMLElement, state: PaintState, stack: Layer[]) => {
    const look = getComputedStyle(node, name);
    if (!look.content || /^(none|normal)$/.test(look.content) || look.display === 'none') return false;
    const fixed = look.position === 'fixed';
    if (!(fixed || look.position === 'absolute') || look.opacity === '0') return true;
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
    const own = isolated ? dress(base, style, mask, box) : base;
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
    const unled = bare || !addPseudo('::before', node, inner, stack);
    if (node.shadowRoot) inner.owner = state.owner || node;
    for (const child of (node.shadowRoot || node).childNodes) {
      if (child instanceof HTMLSlotElement) {
        for (const slotted of child.assignedNodes()) visit(slotted, inner, flow, stack);
      } else visit(child, inner, flow, stack);
    }
    if (!bare && !addPseudo('::after', node, inner, stack) && unled) bald.add(node);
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

const paintItems = (base: Context, items: Item[], area: Box, scale: number, backing: string, shared: Effect[] = []) => {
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

  base.setTransform(scale, 0, 0, scale, -area.x * scale, -area.y * scale);
  base.fillStyle = backing;
  base.fillRect(area.x, area.y, area.w, area.h);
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

  const ready = () => {
    for (const item of [frost, probe, seen, toner, blender, glass]) {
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
    return true;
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

  const newTexture = (filter: number = gl.LINEAR) => {
    const texture = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (sharpen && filter !== gl.LINEAR) gl.texParameterf(gl.TEXTURE_2D, sharpen.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return texture;
  };

  const newTarget = (): Target => ({ texture: newTexture(), frame: gl.createFramebuffer()!, w: 0, h: 0 });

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
  const scratch = newTarget();
  const faint = newTarget();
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
    plate.sharp ??= newTexture(gl.LINEAR_MIPMAP_LINEAR);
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
      plate.sharp = newTexture(gl.LINEAR_MIPMAP_LINEAR);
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

  const soften = (plate: Pick<Plate, 'canvas' | 'sharp' | 'soft' | 'wide'>, sigma: number, wide = false) => {
    const half = wide ? faint : scratch;
    const { width, height } = plate.canvas!;
    const level = Math.max(0, Math.floor(Math.log2(Math.max(sigma, 1) / 1.9)));
    const lod = Math.max(0, level - 1);
    const w = Math.ceil(width / 2 ** level);
    const full = (plate[wide ? 'wide' : 'soft'] ??= newTarget());
    resize(half, w, Math.ceil(height / 2 ** lod));
    resize(full, w, Math.ceil(height / 2 ** level));
    const sweep = (from: WebGLTexture | null, to: Target, axis: number[], detail: number) => {
      use(frost, { uSize: [1, 1], uSigma: sigma / 2 ** lod, uAxis: axis, uLod: detail });
      bind(frost, 'uSource', 0, from);
      paint(to.frame, 0, 0, to.w, to.h);
    };
    sweep(plate.sharp, half, [1, 0], lod);
    sweep(half.texture, full, [0, 1], 0);
  };

  const boxes = new Float32Array(MAX_PIECES * 4);
  const flexes = new Float32Array(MAX_PIECES * 4);
  const tints = new Float32Array(MAX_PIECES * 4);
  const touches = new Float32Array(MAX_PIECES * 4);
  const spots = new Float32Array(MAX_PIECES * 4);
  const forms = new Float32Array(MAX_PIECES * 4);

  const atlas = { x: 0, y: 0, row: 0, wide: 0, jobs: [] as (Box & { sheet: Sheet })[] };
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
    for (const { sheet, x, y, w, h } of jobs) {
      const { canvas: own, ctx } = sheet;
      const view = sheet.view!;
      if (!resizeCanvas(own, w, h)) ctx.clearRect(0, 0, w, h);
      ctx.drawImage(from, x, y, w, h, 0, 0, w, h);
      Object.assign(own.style, {
        width: `${view.w}px`,
        height: `${view.h}px`,
        transform: `translate(${view.x}px,${view.y}px)`
      });
      sheet.drawn++;
    }
    Object.assign(atlas, { x: 0, y: 0, row: 0, wide: 0, jobs: [] });
  };

  const work: Pick<Plate, 'canvas' | 'sharp' | 'soft' | 'wide'> = { canvas: null, sharp: null, soft: null, wide: null };

  const tone = (source: HTMLCanvasElement, { matrix, shift, alpha }: Tone, sigma: number) => {
    const { width, height } = source;
    flush();
    resizeCanvas(canvas, Math.max(canvas.width, width), Math.max(canvas.height, height));
    work.canvas = source;
    upload(work, source);
    if (sigma > 0.2) soften(work, sigma);
    use(toner, { uSize: [1, 1], uTone: matrix, uShift: shift, uAlpha: alpha });
    bind(toner, 'uSource', 0, sigma > 0.2 ? work.soft!.texture : work.sharp);
    paint(null, 0, canvas.height - height, width, height);
    work.canvas = null;
    return canvas;
  };

  const isWaiting = (sheets: Sheet[]) => atlas.jobs.some(job => sheets.includes(job.sheet));

  const reserve = (sheet: Sheet, w: number, h: number) => {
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
    const job = { sheet, x: atlas.x, y: atlas.y, w, h };
    atlas.jobs.push(job);
    atlas.x += w;
    atlas.wide = Math.max(atlas.wide, atlas.x);
    atlas.row = Math.max(atlas.row, h);
    return job;
  };

  const draw = (sheet: Sheet, scale: number) => {
    const { look, plate, map, outline, bodies, light, span, haze } = sheet;
    const view = sheet.view!;
    const { area } = plate;
    const { m } = map;
    const wide = Math.max(1, Math.round(view.w * scale));
    const tall = Math.max(1, Math.round(view.h * scale));
    const { x, y } = reserve(sheet, wide, tall);
    bodies.forEach((piece, i) => {
      const { tint, touch, pull } = piece;
      const clear = 1 - clamp(tint.a / 0.4);
      const left = piece.x - view.x;
      const top = piece.y - view.y;
      boxes.set([left + pull[0].value, top + pull[1].value, piece.w / 2, piece.h / 2], i * 4);
      flexes.set(inverse(piece.flex), i * 4);
      tints.set([tint.r, tint.g, tint.b, tint.a], i * 4);
      touches.set([left + touch.x, top + touch.y, touch.size, touch.glow.value], i * 4);
      const short = outline ? outline.thick * piece.w * 2 : Math.min(piece.w, piece.h);
      const bevel = Math.max(0.5, Math.min(look.depth, short * (outline ? 0.5 : mix(0.25, 0.36, clear))));
      const bend = look.refraction * Math.min(short * mix(0.8, 1, clear), look.depth * 3);
      forms.set([piece.radius, piece.presence, bevel, bend], i * 4);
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
      uTouch: touches,
      uForm: forms,
      uMerge: bodies.length > 1 ? look.merge : 0,
      uSpan: span,
      uDensity: plate.scale,
      uZoom: look.zoom,
      uDispersion: look.dispersion,
      uFrost: haze,
      uSaturation: look.saturation,
      uBrightness: look.brightness,
      uShine: look.shine,
      uShadow: look.shadow,
      uLight: [Math.cos(light.value), Math.sin(light.value)]
    });
    gl.uniformMatrix2fv(glass.slots.get('uPage') || null, false, m);
    gl.uniform1i(glass.slots.get('uCount') || null, bodies.length);
    bind(glass, 'uPlate', 0, plate.sharp);
    bind(glass, 'uFrosted', 1, plate.soft?.texture);
    bind(glass, 'uShape', 2, outline?.texture);
    bind(glass, 'uAmbient', 3, plate.wide?.texture);
    paint(null, x, canvas.height - y - tall, wide, tall);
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
    gl.deleteTexture(plate.sharp);
    for (const target of [plate.soft, plate.wide]) {
      if (!target) continue;
      gl.deleteTexture(target.texture);
      gl.deleteFramebuffer(target.frame);
    }
    Object.assign(plate, { sharp: null, soft: null, wide: null, canvas: null, list: null });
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
    flush,
    isWaiting,
    sample,
    develop,
    release
  };
};
const engine = {
  stage: null as Stage | null,
  sheets: new Map<Element, Sheet>(),
  pages: new Map<HTMLElement, Page>(),
  probe: null as { sheet: Sheet; bodies: Piece[]; read: () => Uint8Array | null } | null,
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
  detail: 1,
  moved: 0,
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

const readColor = (value: string) => {
  const known = colors.get(value);
  if (known) return known;
  const ctx = newCanvas().getContext('2d', { willReadFrequently: true })!;
  ctx.fillStyle = '#ffffff';
  ctx.fillStyle = value;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = [...ctx.getImageData(0, 0, 1, 1).data].map(channel => channel / 255);
  colors.set(value, { r, g, b, a });
  return { r, g, b, a };
};

const lumaOf = ({ r, g, b }: Pick<Color, 'r' | 'g' | 'b'>) => 0.2126 * r ** 2.2 + 0.7152 * g ** 2.2 + 0.0722 * b ** 2.2;

const isDarkSite = ({ host }: Pick<Piece, 'host'>) =>
  lumaOf(readColor(getComputedStyle(host.parentElement!).color)) > 0.4;

const tintOf = (piece: Pick<Piece, 'host' | 'ink'>, tint: string) =>
  tint === 'auto' ? SHADES[piece.ink || (isDarkSite(piece) ? 'light' : 'dark')] : readColor(tint);

const parentOf = (node: Element) => node.parentElement || (node.getRootNode() as ShadowRoot).host || null;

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

const notice = (page: Page, nodes: Iterable<EventTarget | null>, { hover = false, light = false } = {}) => {
  const elements = new Set<Element>();
  for (const node of nodes) {
    const element = node instanceof Element ? node : node instanceof Node ? node.parentElement : null;
    if (element && !inStage(element)) elements.add(element);
  }
  if (!elements.size) return;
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
      document.fonts?.removeEventListener('loadingdone', onFonts);
      engine.pages.delete(root);
    }
  };
  const onRefresh = () => notice(page, [root]);
  const onFonts = () => {
    rises.clear();
    onRefresh();
  };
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
  document.fonts?.addEventListener('loadingdone', onFonts);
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

const isPaced = () => engine.turn % PACES[engine.pace.level].share > 0;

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

const flexPiece = (piece: Piece, settings: PieceSettings, shift: Point, dt: number) => {
  const { spot, speed, press, pull, stretch, touch } = piece;
  const [wide, tall, skew] = stretch;
  const soft = engine.calm ? 0 : settings.elasticity;
  const held = settings.interactive ? piece.held : null;
  const pace = (axis: 'x' | 'y') => {
    if (!piece.seen || dt < 0.001) return 0;
    const seen = (spot[axis] - piece.seen[axis]) / dt;
    const own = seen - shift[axis] / dt;
    return Math.abs(seen) < Math.abs(own) ? seen : own;
  };
  const follow = 1 - Math.exp(-dt * 26);
  speed.x = mix(speed.x, pace('x'), follow);
  speed.y = mix(speed.y, pace('y'), follow);
  piece.seen = { ...spot };

  const rx = piece.w / 2;
  const ry = piece.h / 2;
  const thin = Math.min(rx, ry);
  const wideSide = Math.max(piece.w, piece.h);
  const bulk = clamp((thin - 22) / 58);
  const loose = clamp((134 - wideSide) / 40);
  const aheadX = held ? held.by.x + held.from.x - spot.x : 0;
  const aheadY = held ? held.by.y + held.from.y - spot.y : 0;
  const far = aheadX ** 2 + aheadY ** 2;
  const give = soft / (1 + Math.sqrt(far) / 70);
  const mx = speed.x * 0.008 * soft + aheadX * give * 0.2;
  const my = speed.y * 0.008 * soft + aheadY * give * 0.2;
  const push = Math.hypot(mx, my);
  const most = 4 + 10 * soft * mix(1, 0.6, bulk);
  const amount = push ? (most * (1 - Math.exp(-push / most))) / push : 0;
  const across = Math.abs(mx) * amount;
  const down = Math.abs(my) * amount;
  wide.target = across / Math.max(rx, thin * 1.4) - (down / rx) * 0.55;
  tall.target = down / Math.max(ry, thin * 1.4) - (across / Math.max(ry, thin * 1.6)) * 0.55;
  skew.target = push ? ((mx * my) / push) * amount * (0.7 / (rx + ry)) : 0;
  pull[0].target = aheadX * give * 0.14;
  pull[1].target = aheadY * give * 0.14;
  press.target = held ? 1 / (1 + far / mix(mix(6000, 2000, loose), 24000, bulk)) : 0;
  touch.glow.target = held ? 1 : 0;
  if (held) touch.size = mix(touch.size, 50 + thin * 0.4, 1 - Math.exp(-dt * 9));

  const stiffness = held ? mix(400, 575, loose) : mix(305, 247, loose);
  const damping = held ? mix(25, 30, loose) : mix(21, 11.8, loose);
  let busy = Math.abs(speed.x) + Math.abs(speed.y) > 2;
  for (const s of [press, ...stretch, ...pull]) busy = settle(s, stiffness, damping, dt) || busy;
  busy = settle(touch.glow, held ? 160 : 70, held ? 25 : 17, dt) || busy;

  const swell = (press.value * soft * mix(16, 4, bulk)) / Math.max(wideSide, 40);
  const sx = clamp(1 + wide.value + swell, 0.6, 1.8);
  const sy = clamp(1 + tall.value + swell, 0.6, 1.8);
  const m: Matrix = [sx, skew.value, skew.value, sy];
  const moved = [sx - 1, sy - 1, skew.value, pull[0].value, pull[1].value];
  const still = moved.reduce((sum, value) => sum + Math.abs(value), 0) < 0.0008;
  const css = still ? '' : `matrix(${[...m, pull[0].value, pull[1].value].map(value => value.toFixed(4)).join()})`;
  if (css !== piece.css) piece.content.style.transform = css;
  piece.css = css;
  piece.flex = times(piece.own, m);
  return busy;
};

const revealPiece = (piece: Piece, shown: boolean, dt: number) => {
  if (piece.presence === 1) return false;
  if (shown) piece.age += dt;
  const t = clamp((piece.age - piece.delay) / 0.8);
  piece.presence = 1 - (1 - t) ** 3;
  if (!piece.bare) piece.content.style.opacity = t === 1 ? '' : clamp(t * 1.9 - 0.35).toFixed(3);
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
  sheet.gain = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) || 1;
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
    if (extra || piece.plain) dressPlain(piece, extra ? sheet.look : null);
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
    piece.own = frame === host ? UNIT : times(back, frame.m);
    piece.radius = clamp(settings.borderRadius - frame.edge, 0, Math.min(w, h) / 2);
    const { a, ...hue } = tintOf(piece, settings.tint);
    const cover = Math.max(settings.tintOpacity, engine.stark ? 0.96 : engine.solid ? 0.88 : 0);
    busy = glide(piece.tint, { ...hue, a: a * cover }, dt) || busy;
    busy = flexPiece(piece, settings, shift, dt) || busy;
    busy = revealPiece(piece, sheet.shown, dt) || busy;
    const { flex, pull } = piece;
    const wide = (Math.abs(flex[0]) * w + Math.abs(flex[2]) * h) / 2;
    const tall = (Math.abs(flex[1]) * w + Math.abs(flex[3]) * h) / 2;
    left = Math.min(left, piece.x + pull[0].value - wide);
    top = Math.min(top, piece.y + pull[1].value - tall);
    right = Math.max(right, piece.x + pull[0].value + wide);
    bottom = Math.max(bottom, piece.y + pull[1].value + tall);
  }
  sheet.body = sheet.bodies.length ? { x: left, y: top, w: right - left, h: bottom - top } : null;
  return busy;
};

const frameSheet = (sheet: Sheet, body: Box) => {
  const { look, map, corner } = sheet;
  const snug = grow(body, look.shadow > 0 ? 34 : 4);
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
  const { bodies, outline, look } = sheet;
  sheet.span = Math.max(...bodies.map(({ w, h }) => (outline ? outline.thick * w * 2 : Math.min(w, h))));
  sheet.haze = Math.round(look.frost * mix(0.29, 1, clamp((sheet.span - 44) / 136) ** 1.3) * 8) / 8;
};

const measureSheet = (sheet: Sheet, dt: number) => {
  const material = sheet.material();
  const frost = engine.solid ? Math.max(material.frost, 14) : material.frost;
  const host = frameOf(sheet.host);
  const shift = placeSheet(sheet, host);
  let busy = glide(sheet.look, { ...material, frost }, dt);
  busy = placePieces(sheet, host, shift, dt) || busy;
  if (!sheet.body) return busy;
  weighSheet(sheet);
  frameSheet(sheet, sheet.body);
  return aimLight(sheet, material, host, dt) || busy;
};

const releaseSheet = (sheet: Sheet) => {
  engine.stage?.release(sheet.plate);
  if (engine.probe?.sheet === sheet) engine.probe = null;
  sheet.panes.splice(0).forEach(pane => pane.remove());
};

const clearSheet = (sheet: Sheet) => {
  releaseSheet(sheet);
  resizeCanvas(sheet.canvas, 1, 1);
  Object.assign(sheet, { sign: '', frame: null });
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
  plate.canvas ??= newCanvas();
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
  Object.assign(plate, { list, version: page.version, frost: -1, misty: false });
  blurPlate(sheet, stage);
  return true;
};

const blurPlate = ({ plate, haze, bodies }: Sheet, stage: Stage) => {
  const misty = plate.misty || bodies.some(({ tint }) => tint.a > 0);
  if (plate.frost === haze && plate.misty === misty) return false;
  if (haze > 0 && plate.frost !== haze) stage.soften(plate, haze * plate.scale);
  if (misty && !plate.misty) stage.soften(plate, 80 * plate.scale, true);
  Object.assign(plate, { frost: haze, misty });
  return true;
};

const tunePace = (now: number, gap: number) => {
  const { pace } = engine;
  if (gap <= 0 || gap > 250) {
    pace.gaps = [];
    return;
  }
  pace.gaps.push(gap);
  if (pace.gaps.length < 10) return;
  const mean = pace.gaps.reduce((sum, value) => sum + value, 0) / pace.gaps.length;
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

const refreshPlate = (sheet: Sheet, stage: Stage) => {
  const { page, plate } = sheet;
  const corner = sheet.corner!;
  const body = regionOf(sheet);
  const { haze, bodies } = sheet;
  const reach = bodies.some(({ tint }) => tint.a > 0) || haze > 8 ? 88 : 64;
  const wanted = overlap(grow(body, reach), sheet.root);
  if (wanted.w < 1 || wanted.h < 1) return false;
  const end = page.marks.get(sheet) ?? page.entries.length;
  const { cutout } = sheet.look;
  const under = page.order.filter(other => other !== sheet && !(cutout && other.host.contains(sheet.host)));
  const skipped = new Set<Element>(
    cutout ? page.order.filter(other => !under.includes(other)).map(({ canvas }) => canvas) : []
  );
  const itemsIn = (area: Box) =>
    page.entries
      .slice(0, end)
      .filter((entry): entry is Item => 'node' in entry && !skipped.has(entry.node) && meets(entry.reach, area));
  const lower = under.filter(other => other.body && (page.marks.get(other) ?? Infinity) < end);
  const beneath = lower.filter(other => meets(regionOf(other), body));
  if (stage.isWaiting(beneath)) stage.flush();
  const zoom = clamp(sheet.material().zoom, 1, 1.6);
  const settled = beneath.every(other => plate.lower.get(other) === other.drawn);
  const same = plate.zoom === zoom && plate.dpr === engine.dpr && plate.cut === cutout;
  const { detail } = engine;
  const usable = plate.sharp && same && (!plate.live || isResting()) && plate.area && holds(plate.area, wanted);
  if (usable && (plate.version === page.version || isSame(page, plate.list, itemsIn(plate.area!)))) {
    plate.version = page.version;
    if (settled && plate.detail >= detail) {
      plate.churn = 0;
      return blurPlate(sheet, stage);
    }
  } else engine.moved = engine.time;
  if (usable && settled && plate.list && plate.detail >= detail && fadePlate(sheet, stage, itemsIn(plate.area!))) {
    return true;
  }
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
  const scale = Math.min(engine.dpr * zoom * detail, Math.sqrt(MAX_PIXELS / (area.w * area.h)));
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
    detail,
    cut: cutout,
    lower: drawn,
    dpr: engine.dpr,
    frost: -1,
    misty: false
  });
  blurPlate(sheet, stage);
  return true;
};

const signatureOf = ({ view, map, look, light, gain, outline, bodies, haze }: Sheet) => {
  const values = [...Object.values(view!), map.x, map.y, ...map.m, light.value * 0.05, gain, haze, outline?.id || 0];
  values.push(...Object.values(look).map(Number));
  for (const { x, y, w, h, radius, presence, flex, tint, pull, touch } of bodies) {
    values.push(x, y, w, h, radius, presence, ...flex, ...Object.values(tint), pull[0].value, pull[1].value);
    values.push(touch.x, touch.y, touch.size, touch.glow.value);
  }
  return values.map(value => Math.round(value * 2000)).join();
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
      const { r, g, b, a } = piece.tint;
      const auto = piece.settings().tint === 'auto';
      const [red, green, blue] = auto ? behind : [r, g, b].map((value, channel) => mix(behind[channel], value, a));
      const limit = auto ? mix(0.4, isDarkSite(piece) ? 0.42 : 0.12, clamp(a / 0.6)) : 0.3;
      const light = lumaOf({ r: red, g: green, b: blue });
      const ink = light > limit * (piece.ink === 'dark' ? 0.8 : 1.2) ? 'dark' : 'light';
      if (ink !== piece.ink) piece.onInk(ink);
      piece.ink = ink;
    }
  }
  if (!sheet.inkDue || !plate.sharp || !bodies.some(piece => piece.settings().adaptive)) return false;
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
  const { borderRadius, tint, tintOpacity } = piece.settings();
  const { r, g, b, a } = tintOf(piece, tint);
  const filter = frostFilter(look, Math.max(look.frost, 6), a * tintOpacity);
  const rim = (x: number, alpha: number) => `inset ${x}px ${x}px 0 0.5px rgb(255 255 255 / ${alpha * look.shine})`;
  return {
    borderRadius: shape ? '' : `${borderRadius}px`,
    background: `rgb(${r * 255} ${g * 255} ${b * 255} / ${a * Math.max(tintOpacity, 0.16)})`,
    boxShadow: `${rim(0.5, 0.4)}, ${rim(-0.5, 0.25)}, 0 8px 28px rgb(0 0 0 / ${0.26 * look.shadow})`,
    backdropFilter: filter,
    webkitBackdropFilter: filter,
    ...cutTo(shape)
  };
};

const updatePanes = ({ look, canvas, bodies, outline, panes, blind, haze }: Sheet) => {
  while (panes.length > (blind ? bodies.length : 0)) panes.pop()!.remove();
  if (!blind) return;
  bodies.forEach(({ x, y, w, h, radius, pull, flex, presence, tint }, i) => {
    const filter = frostFilter(look, Math.max(haze, 3), tint.a);
    if (!panes[i]) {
      panes[i] = document.createElement('div');
      canvas.before(panes[i]);
    }
    const left = x + pull[0].value - w / 2;
    const top = y + pull[1].value - h / 2;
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

const drawSheet = (sheet: Sheet, stage: Stage, now: number) => {
  if (!sheet.visible || !sheet.view || !sheet.body || (sheet.shaped && !sheet.outline)) {
    if (sheet.sign) clearSheet(sheet);
    return false;
  }
  if (isVeiled(sheet)) {
    if (sheet.sign) sheet.ctx.clearRect(0, 0, sheet.canvas.width, sheet.canvas.height);
    sheet.sign = '';
    return false;
  }
  const refreshed = refreshPlate(sheet, stage);
  const sign = signatureOf(sheet);
  let busy = false;
  const { detail } = engine;
  if (sign !== sheet.sign) engine.moved = now;
  const changed = sign !== sheet.sign || sheet.detail < detail;
  const paced = sheet.plate.live && PACES[engine.pace.level].share > 1;
  if (refreshed && paced && !changed) sheet.owed = true;
  else if (refreshed || changed || sheet.owed) {
    const { w, h } = sheet.view;
    stage.draw(sheet, Math.min(engine.dpr * Math.max(sheet.gain, 0.5) * detail, Math.sqrt(MAX_PIXELS / (w * h))));
    updatePanes(sheet);
    busy = !sheet.shown;
    Object.assign(sheet, { sign, detail, owed: false, inkDue: true, shown: true });
  }
  return readInk(sheet, stage, now) || sheet.plate.live || busy;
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
  engine.detail = now - engine.moved > 160 ? 1 : PACES[engine.pace.level].detail;
  engine.dpr = Math.min(window.devicePixelRatio || 1, 2);
  engine.turns.clear();
  engine.resting = performance.now() < engine.due;
  engine.spent = 0;
  catchFrames(stage);
  for (const sheet of engine.sheets.values()) {
    sheet.watch();
    if (sheet.visible) busy = measureSheet(sheet, dt) || busy;
  }
  for (const page of engine.pages.values()) {
    scan(page, now);
    for (const sheet of page.order) busy = drawSheet(sheet, stage, now) || busy;
  }
  stage.flush();
  if (engine.spent > 12) engine.due = performance.now() + Math.min(250, (engine.spent - 12) * 2);
  engine.steady = busy || engine.detail < 1 || performance.now() < engine.awake;
  if (engine.steady && !engine.frame) engine.frame = requestAnimationFrame(tick);
};

const fail = () => {
  engine.stop?.();
  engine.sheets.forEach(sheet => {
    clearSheet(sheet);
    sheet.onPlain();
  });
  Object.assign(engine, { stage: null, failed: true });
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

const tick = (now: number) => {
  engine.frame = 0;
  const state = engine.failed ? 'failed' : engine.stage?.ready();
  if (state === 'failed') fail();
  else if (state) {
    engine.running = true;
    engine.beforePaint?.(() => refresh(now));
  } else if (engine.stage) {
    engine.beforePaint?.(() => catchFrames(null));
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
  engine.beforePaint = run => {
    pending = run;
    ticker.style.width = ticker.style.width === '1px' ? '2px' : '1px';
  };
  return () => {
    observer.disconnect();
    ticker.remove();
  };
};

const watchDrift = () => {
  const beat = setInterval(() => {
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
  const onPointer = ({ type, pointerType, clientX: x, clientY: y }: PointerEvent) => {
    const lifted = pointerType === 'touch' && type !== 'pointermove' && type !== 'pointerdown';
    engine.pointer = lifted ? null : { x, y };
    wake();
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
  const onResize = () => {
    engine.pages.forEach(page => {
      page.shifted = true;
      page.bald.clear();
    });
    wake();
  };
  const events: [EventTarget, string, (event: never) => void][] = [
    [window, 'pointermove', onPointer],
    [window, 'pointerdown', onPointer],
    [window, 'pointerup', onPointer],
    [window, 'pointercancel', onPointer],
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
      photos.clear();
      casts.clear();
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
      Object.assign(sheet.plate, { sharp: null, soft: null, wide: null, version: -1 });
      if (sheet.outline) sheet.outline.texture = engine.stage.uploadShape(sheet.outline);
      sheet.sign = '';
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
      soft: null,
      wide: null,
      area: null,
      list: null,
      lower: new Map(),
      live: false,
      detail: 1,
      cut: false,
      scale: 1,
      zoom: 1,
      dpr: 1,
      frost: -1,
      misty: false,
      version: -1,
      fade: null,
      churn: 0
    },
    panes: [],
    outline: null,
    root: { x: 0, y: 0, w: 0, h: 0 },
    corner: null,
    map: { m: UNIT, x: 0, y: 0 },
    gain: 1,
    span: 80,
    haze: 0,
    body: null,
    frame: null,
    view: null,
    place: '',
    sign: '',
    visible: true,
    shown: false,
    blind: false,
    detail: 1,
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
    setOutline: outline => {
      const { stage } = engine;
      if (sheet.outline) stage?.gl.deleteTexture(sheet.outline.texture);
      const id = performance.now();
      sheet.outline = outline && stage ? { ...outline, id, texture: stage.uploadShape(outline) } : null;
      sheet.shaped = Boolean(sheet.outline);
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
  delay,
  onInk
}: Pick<Piece, 'host' | 'content' | 'settings' | 'onInk'> & { delay: number | null }) => {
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
    bare: false,
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    radius: 0,
    own: UNIT,
    flex: UNIT,
    css: '',
    plain: '',
    tint: {} as Color,
    spot: { x: 0, y: 0 },
    seen: null,
    speed: { x: 0, y: 0 },
    held: null,
    press: spring(),
    pull: [spring(), spring()],
    stretch: [spring(), spring(), spring()],
    touch: { x: 0, y: 0, size: 20, glow: spring() },
    leave: () => clearTimeout(late)
  };
  const late = setTimeout(() => {
    if (engine.running) return;
    piece.bare = true;
    content.style.opacity = '';
  }, 1500);
  if (still) content.style.opacity = '';
  return piece;
};

const holdPiece = (piece: Piece, event: ReactPointerEvent) => {
  const { clientX, clientY, pointerId } = event;
  const { touch, spot } = piece;
  const held = { from: { ...spot }, by: { x: 0, y: 0 } };
  const aim = (x: number, y: number) => {
    const { left, top, width, height } = piece.host.getBoundingClientRect();
    touch.x = (clamp((x - left) / width) - 0.5) * piece.w;
    touch.y = (clamp((y - top) / height) - 0.5) * piece.h;
  };
  const move = (next: PointerEvent) => {
    if (next.pointerId !== pointerId) return;
    held.by = { x: next.clientX - clientX, y: next.clientY - clientY };
    aim(next.clientX, next.clientY);
    wake();
  };
  const ends = ['pointerup', 'pointercancel', 'contextmenu', 'blur'];
  const drop = (next: Event) => {
    if (next.type.startsWith('pointer') && (next as PointerEvent).pointerId !== pointerId) return;
    piece.held = null;
    window.removeEventListener('pointermove', move);
    ends.forEach(name => window.removeEventListener(name, drop));
    wake();
  };
  piece.held = held;
  touch.size = 16;
  aim(clientX, clientY);
  window.addEventListener('pointermove', move);
  ends.forEach(name => window.addEventListener(name, drop));
  wake();
};
const Group = createContext<Set<Piece> | null>(null);

const FpsCounter = () => {
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const label = labelRef.current!;
    let [since, last, frames] = [0, 0, 0];
    const count = (now: number) => {
      frame = requestAnimationFrame(count);
      frames++;
      if (!last || now - last > 1000) [since, frames] = [now, 0];
      last = now;
      if (now - since < 500) return;
      const above = label.parentElement!.getBoundingClientRect().top > 36;
      label.textContent = `${Math.round((frames * 1000) / (now - since))} fps`;
      Object.assign(label.style, above ? { top: '', bottom: '' } : { top: 'calc(100% + 10px)', bottom: 'auto' });
      [since, frames] = [now, 0];
    };
    let frame = requestAnimationFrame(count);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <span
      ref={labelRef}
      className="absolute bottom-[calc(100%+10px)] left-1/2 -translate-x-1/2 rounded-[7px] bg-[#111113]/70 px-2 py-0.5 text-xs leading-[18px] font-medium whitespace-nowrap text-white tabular-nums empty:hidden"
      data-glass-fps=""
    />
  );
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
  const tracedRef = useRef<{ url: string; outline: Outline | null } | null>(null);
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
      onPlain: () => {
        for (const piece of pieces) {
          piece.content.style.opacity = '';
          Object.assign(piece.host.style, frostStyle(lookRef.current, piece, shape));
        }
      }
    });
    if (shape && tracedRef.current?.url === shape) sheet.setOutline(tracedRef.current.outline);
    sheetRef.current = sheet;
  });

  useEffect(() => {
    if (!shape) return undefined;
    const host = hostRef.current!;
    const image = new Image();
    let loaded = false;
    let size = 0;
    let ratio = 0;
    const finish = (outline: Outline | null) => {
      tracedRef.current = { url: shape, outline };
      sheetRef.current?.setOutline(outline);
    };
    const trace = () => {
      const { offsetWidth: w, offsetHeight: h } = host;
      if (!loaded || !w || !h || (Math.abs(ratio * h - w) < 1.5 && w < size * 1.3)) return;
      size = w;
      ratio = w / h;
      finish(traceShape(image, w, h, shape));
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
      {showFps && <FpsCounter />}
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
      lightAngle = 315,
      shadow = 0.5,
      followPointer = true,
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
      saturation = 1,
      brightness = 1,
      shine = 1,
      lightAngle = 315,
      shadow = 0.5,
      elasticity = 1,
      interactive = true,
      followPointer = true,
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
    const hostRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const pieceRef = useRef<Piece | null>(null);
    const [delay] = useState(intro ? introDelay : null);
    const [ink, setInk] = useState<Ink | null>(null);
    const settings = { borderRadius, tint, tintOpacity, elasticity, interactive, adaptive };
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
    }, [group, own, delay]);

    useEffect(() => wake());

    const onPress = (event: ReactPointerEvent<HTMLDivElement>) => {
      onPointerDown?.(event);
      if (interactive && event.button === 0 && pieceRef.current) holdPiece(pieceRef.current, event);
    };

    return (
      <div
        ref={hostRef}
        {...rest}
        className={`[:where(&)]:relative [:where(&[data-ink=dark])]:text-[#111113] [:where(&[data-ink=light])]:text-white ${className}`}
        style={{ borderRadius: shape ? undefined : borderRadius, ...style, width, height }}
        onPointerDown={onPress}
        data-glass=""
        data-ink={(adaptive && ink) || undefined}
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
          className="relative flex h-full w-full items-center justify-center transition-[color] duration-300"
          style={delay === null ? undefined : { opacity: 0 }}
        >
          <Group.Provider value={null}>{children}</Group.Provider>
        </div>
      </div>
    );
  }
);

GlassGroup.displayName = 'GlassGroup';
GlassSurface.displayName = 'GlassSurface';

export default GlassSurface;

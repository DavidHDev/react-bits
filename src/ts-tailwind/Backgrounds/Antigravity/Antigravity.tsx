'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';

type Shape = 'capsule' | 'sphere' | 'box' | 'tetrahedron';
type ColorMode = 'flow' | 'conic' | 'radial' | 'random';

export interface AntigravityProps {
  count?: number;
  magnetRadius?: number;
  ringRadius?: number;
  waveSpeed?: number;
  waveAmplitude?: number;
  waveCount?: number;
  particleSize?: number;
  lerpSpeed?: number;
  color?: string;
  colors?: string[];
  colorMode?: ColorMode;
  colorSpeed?: number;
  autoAnimate?: boolean;
  particleVariance?: number;
  rotationSpeed?: number;
  depthFactor?: number;
  pulseSpeed?: number;
  particleShape?: Shape;
  fieldMode?: 'repel' | 'attract';
  fieldStrength?: number;
  ambient?: number;
  interactive?: boolean;
  clickRipple?: boolean;
  clickBurst?: boolean;
  intro?: boolean;
  lightMode?: boolean;
  opacity?: number;
  maxDevicePixelRatio?: number;
  className?: string;
  style?: CSSProperties;
}

interface Settings {
  count: number;
  magnet: number;
  ring: number;
  waveSpeed: number;
  waveAmplitude: number;
  waveCount: number;
  size: number;
  follow: number;
  palette: string[];
  paletteKey: string;
  colorMode: number;
  colorSpeed: number;
  autoAnimate: boolean;
  variance: number;
  rotation: number;
  depth: number;
  pulse: number;
  shape: number;
  attract: boolean;
  tightness: number;
  ambient: number;
  interactive: boolean;
  clickRipple: boolean;
  clickBurst: boolean;
  intro: boolean;
  light: boolean;
  opacity: number;
  maxRatio: number;
}

interface Program {
  program: WebGLProgram;
  uniforms: Record<string, WebGLUniformLocation | null>;
}

interface Linking {
  program: WebGLProgram;
  vertex: WebGLShader;
  fragment: WebGLShader;
}

// Inspired by the particle field at https://antigravity.google/
const PIXEL_BUDGET = 2.4e6;
const WORLD_HEIGHT = 31.5;
const PALETTE_SIZE = 256;
const RIPPLE_COUNT = 4;
const DEFAULT_COLORS = ['#2C64ED', '#F84240', '#FFD200'];
const SHAPES: Record<Shape, number> = { capsule: 0, sphere: 1, box: 2, tetrahedron: 3 };
const COLOR_MODES: Record<ColorMode, number> = { conic: 0, radial: 1, random: 2, flow: 3 };

const VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 aSeed;
uniform vec2 uSize;
uniform vec2 uCursor;
uniform vec3 uWave;
uniform float uPixel;
uniform float uRing;
uniform float uMagnet;
uniform float uStrength;
uniform bool uAttract;
uniform float uParticle;
uniform float uAmbient;
uniform float uTime;
uniform float uSpin;
uniform int uLayer;
uniform float uPulse;
uniform float uVariance;
uniform float uDepth;
uniform float uShape;
uniform float uColorMode;
uniform float uStops;
uniform float uHue;
uniform float uReveal;
uniform float uCharge;
uniform vec3 uBurst;
uniform vec3 uRipples[${RIPPLE_COUNT}];
out vec2 vLocal;
out vec2 vBounds;
out float vU;
out float vAlpha;
out float vSoft;

const float TAU = 6.28318530718;

float flow(vec2 p, float t) {
  vec2 q = p * 6.7;
  q += 0.48 * sin(q.yx * 0.8 + vec2(1.1, -0.75) * t);
  float field = sin(q.x + t) + cos(q.y - 1.23 * t);
  field += 0.65 * sin(dot(q, vec2(0.7, 0.96)) - 1.47 * t);
  field += 0.36 * cos(dot(q, vec2(-1.3, 0.52)) + t * 1.8);
  return smoothstep(-1.40, 2.74, field);
}

void main() {
  float scale = clamp(uSize.x, 0.76 * uSize.y, uSize.y);
  vec2 span = vec2(max(uSize.x, 1.54 * scale), uSize.y);
  vec2 home = (aSeed.xy - 0.5) * span * 1.12;
  if (!uAttract) {
    vec2 p = home / scale;
    home *= 1.02 + 0.5 * dot(p, p) / (1.0 + dot(p, p));
  }
  vec2 uv = home / scale;
  float z = aSeed.z * 2.0 - 1.0;
  float phase = aSeed.w * TAU;
  float t = uWave.x;
  vec2 drift = sin(uv.yx * 6.2 + vec2(t, -0.88 * t) + sin(uv * 4.4 - t * 0.76));
  drift += 0.5 * cos(uv * 10.1 + uv.yx * 5.0 + 1.5 * t);
  home += scale * (0.021 * drift + 0.004 * vec2(sin(t + phase), cos(phase - t)));

  vec2 focus = (uCursor - 0.5 * uSize) * (1.0 - z * uDepth * 0.06);
  vec2 delta = home - focus;
  float radius = length(delta);
  vec2 dir = radius > 0.001 ? delta / radius : vec2(1.0, 0.0);
  float angle = atan(dir.y, dir.x);
  float reach = max(1.0, uMagnet);
  float dist, influence, grow;
  if (uAttract) {
    influence = 1.0 - smoothstep(0.82, 1.18, radius / reach);
    float ripple = 0.6 * sin(angle * uWave.z - t) + 0.4 * sin(phase + t * 0.65);
    // Keep some of the original spacing so the dashes gather in a soft band.
    float pull = smoothstep(0.0, 0.35, radius / reach) * uStrength / (uStrength + 9.0);
    float target = uRing + scale * 0.016 * uWave.y * ripple;
    dist = mix(radius, max(0.0, target), influence * pull);
    float offset = (dist - uRing) / (scale * 0.19);
    float band = exp(-offset * offset * (offset < 0.0 ? 2.8 : 1.0));
    grow = mix(uAmbient, 1.0, band);
  } else {
    // The width of the moving front changes more slowly than its local ripples.
    float beat = 0.15 * sin(t * 0.92 + 0.5) + 0.105 * cos(t * 1.83);
    float bend = 0.10 * sin(angle * uWave.z + t * 1.35) + 0.075 * sin(angle * 2.0 - t);
    bend += 0.044 * sin(angle * (uWave.z + 2.0) - 1.76 * t + 0.7);
    float amplitude = min(uWave.y, 1.0) + max(0.0, uWave.y - 1.0) * 0.3;
    float wave = max(0.24, 1.0 + amplitude * (beat + bend * min(uWave.z, 1.0)));
    influence = 1.0 - smoothstep(0.56, 1.14, radius / (reach * wave));
    float push = 0.29 * influence * smoothstep(0.0, 10.0, uStrength);
    dist = radius * (1.0 + push);
    float ring = uRing * wave;
    float width = max(ring, scale * 0.12) * sqrt(10.0 / max(0.5, uStrength));
    float offset = (dist - ring) / width;
    float band = exp(-offset * offset * (offset < 0.0 ? 5.1 : 83.0));
    float base = mix(0.18 + 1.4 * aSeed.z, 1.52, influence);
    grow = mix(min(1.0, uAmbient * base), 0.92, band);
  }

  float opacity = 1.0;
  if (uLayer != 0) {
    opacity = uLayer == 1 ? 1.0 - influence : influence;
    if (uLayer == 2) angle += uSpin;
  }
  angle += uCharge * influence * 1.8;
  dir = vec2(cos(angle), sin(angle));
  vec2 world = 0.5 * uSize + focus + dir * dist;
  vec2 away = world - uBurst.xy;
  world += away * uBurst.z * exp(-dot(away, away) / (reach * reach));

  // Each press sends a soft wave through the existing field, anchored at the press.
  vec2 displacement = vec2(0.0);
  float lift = 0.0;
  for (int i = 0; i < uRipples.length(); i++) {
    float age = uTime - uRipples[i].z;
    if (age >= 1.2) continue;
    vec2 radial = (world - uRipples[i].xy * uSize) / scale;
    float d = length(radial);
    float front = age * (1.55 - 0.5 * age);
    float crest = 1.0 - smoothstep(0.0, 0.12 + 0.06 * age, abs(d - front));
    float strength = crest * smoothstep(0.0, 0.06, age) * (1.0 - smoothstep(0.18, 1.2, age));
    displacement += radial / max(0.07, d) * strength;
    lift += strength;
  }
  if (lift > 0.0) {
    vec2 push = displacement / (1.0 + 0.4 * lift);
    world += push * (scale * 0.078);
    dir = normalize(dir + push * dot(dir, push) * 3.0);
    grow += (1.16 - grow) * min(lift, 1.0) * 0.85;
  }
  float pulse = 1.0 + uVariance * (0.32 * sin(uTime * uPulse + phase) + 0.5 * (aSeed.w - 0.5));
  float size = uParticle * grow * pulse * max(0.1, 1.0 + z * 0.32 * uDepth);
  size *= smoothstep(0.0, 1.0, uReveal) * (1.0 + uCharge * 0.25 * influence);

  vec2 bounds;
  if (uShape < 0.5) {
    bounds = vec2(0.5 + 0.23 * min(lift, 1.0), uAttract ? 0.17 : 0.23) * size;
  } else if (uShape < 1.5) {
    bounds = vec2(0.36 * size);
  } else {
    bounds = vec2(0.34 * size);
  }
  float soft = 1.0 + max(-z, 0.0) * max(0.0, uDepth - 0.25);
  vec2 local = aCorner * (bounds + soft * 1.5 / uPixel);
  world += dir * local.x + vec2(-dir.y, dir.x) * local.y;
  gl_Position = vec4(world.x / uSize.x * 2.0 - 1.0, 1.0 - world.y / uSize.y * 2.0, 0.0, 1.0);
  vLocal = local * uPixel;
  vBounds = bounds * uPixel;
  vSoft = soft;
  if (uColorMode < 0.5) {
    vU = angle / TAU + uHue;
  } else if (uColorMode < 1.5) {
    vU = clamp(dist / max(uRing * 1.45, 1.0), 0.0, 1.0);
  } else if (uColorMode < 2.5) {
    vU = floor(aSeed.w * uStops) / max(uStops - 1.0, 1.0);
  } else {
    vU = flow(uv, uHue * 38.0);
  }
  vAlpha = opacity * min(1.0, size * uPixel * 1.1);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uPalette;
uniform float uShape;
uniform float uColorMode;
uniform float uOpacity;
in vec2 vLocal;
in vec2 vBounds;
in float vU;
in float vAlpha;
in float vSoft;
out vec4 fragColor;

void main() {
  vec2 p = vLocal;
  float d;
  if (uShape < 0.5) {
    float r = vBounds.y;
    d = length(vec2(max(abs(p.x) - max(vBounds.x - r, 0.0), 0.0), p.y)) - r;
  } else if (uShape < 1.5) {
    d = length(p) - vBounds.x;
  } else if (uShape < 2.5) {
    float r = vBounds.x * 0.28;
    vec2 q = abs(p) - (vBounds - r);
    d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  } else {
    float r = vBounds.x * 1.15;
    vec2 q = vec2(r * 0.5774 - p.x, abs(p.y));
    d = max(dot(q, vec2(0.5, 0.8660254)) - r * 0.5, -q.x - r * 0.5) * 1.2;
  }
  float alpha = clamp(0.5 - d / vSoft, 0.0, 1.0) * vAlpha * uOpacity;
  if (alpha < 0.002) discard;
  float width = float(textureSize(uPalette, 0).x);
  float x = uColorMode < 0.5 ? fract(vU) : (0.5 + vU * (width - 1.0)) / width;
  vec3 color = texture(uPalette, vec2(x, 0.5)).rgb;
  fragColor = vec4(color * alpha, alpha);
}`;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const parseColor = (value: string): number[] | null => {
  const text = String(value || '').trim();
  const hex = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text);
  if (hex) {
    const full = hex[1].length === 3 ? hex[1].replace(/./g, digit => digit + digit) : hex[1];
    return [0, 2, 4].map(index => parseInt(full.slice(index, index + 2), 16) / 255);
  }
  const rgb = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(text);
  if (rgb) return [rgb[1], rgb[2], rgb[3]].map(channel => clamp(parseFloat(channel) / 255, 0, 1));
  return null;
};

const toLinear = (channel: number) => (channel <= 0.04045 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4));
const toSrgb = (channel: number) =>
  channel <= 0.0031308 ? channel * 12.92 : 1.055 * Math.pow(Math.max(channel, 0), 1 / 2.4) - 0.055;

const toOklab = (color: number[]): number[] => {
  const [r, g, b] = color.map(toLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  ];
};

const fromOklab = ([L, a, b]: number[]): number[] => {
  const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
  const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
  const s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
  ].map(channel => clamp(toSrgb(channel), 0, 1));
};

const buildPalette = (colors: string[], light: boolean, mode: number) => {
  const flow = mode === COLOR_MODES.flow;
  const conic = mode === COLOR_MODES.conic;
  const stops: number[][] = [];
  colors.forEach(color => {
    const parsed = parseColor(color);
    if (!parsed) return;
    const lab = toOklab(parsed);
    if (light) {
      const hue = (Math.atan2(lab[2], lab[1]) * 180) / Math.PI;
      const warmth = clamp(1 - Math.abs(hue - 85) / 40, 0, 1);
      const ceiling = 0.62 + (flow ? 0.29 : 0.14) * warmth * warmth * (3 - 2 * warmth);
      if (lab[0] > ceiling) {
        const boost = 1 + (lab[0] - ceiling) * 1.6;
        lab[0] = ceiling;
        lab[1] *= boost;
        lab[2] *= boost;
      }
    }
    stops.push(flow ? fromOklab(lab) : lab);
  });
  if (!stops.length) {
    const fallback = light ? [0.1, 0.1, 0.12] : [1, 1, 1];
    stops.push(flow ? fallback : toOklab(fallback));
  }
  if (conic || stops.length === 1) stops.push(stops[0]);
  const data = new Uint8Array(PALETTE_SIZE * 4);
  for (let x = 0; x < PALETTE_SIZE; x++) {
    const t = (x / (conic ? PALETTE_SIZE : PALETTE_SIZE - 1)) * (stops.length - 1);
    const from = Math.min(Math.floor(t), stops.length - 2);
    const k = t - from;
    const start = stops[from];
    const end = stops[from + 1];
    const mix = flow ? k : k * k * (3 - 2 * k);
    const sample = start.map((value, i) => value + mix * (end[i] - value));
    if (!flow) {
      const chroma = Math.hypot(start[1], start[2]) * (1 - mix) + Math.hypot(end[1], end[2]) * mix;
      const length = Math.hypot(sample[1], sample[2]);
      const scale = length > 1e-4 ? chroma / length : 0;
      sample[1] *= scale;
      sample[2] *= scale;
    }
    const color = flow ? sample : fromOklab(sample);
    for (let channel = 0; channel < 3; channel++) {
      data[x * 4 + channel] = Math.round(color[channel] * 255);
    }
    data[x * 4 + 3] = 255;
  }
  return data;
};

const random = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const compile = (gl: WebGL2RenderingContext, type: number, source: string) => {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
};

const link = (gl: WebGL2RenderingContext): Linking | null => {
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  const program = vertex && fragment ? gl.createProgram() : null;
  if (!vertex || !fragment || !program) {
    if (vertex) gl.deleteShader(vertex);
    if (fragment) gl.deleteShader(fragment);
    return null;
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  return { program, vertex, fragment };
};

const finish = (gl: WebGL2RenderingContext, { program, vertex, fragment }: Linking): Program | null => {
  const linked = gl.getProgramParameter(program, gl.LINK_STATUS);
  if (!linked) {
    let compiled = true;
    for (const shader of [vertex, fragment]) {
      if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) continue;
      console.error(gl.getShaderInfoLog(shader));
      compiled = false;
    }
    if (compiled) console.error(gl.getProgramInfoLog(program));
  }
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!linked) {
    gl.deleteProgram(program);
    return null;
  }
  const uniforms: Program['uniforms'] = {};
  const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  for (let index = 0; index < count; index++) {
    const info = gl.getActiveUniform(program, index);
    if (info) uniforms[info.name] = gl.getUniformLocation(program, info.name);
  }
  return { program, uniforms };
};

const retire = (gl: WebGL2RenderingContext, parallel: KHR_parallel_shader_compile | null, linking: Linking): void => {
  if (parallel && gl.getProgramParameter(linking.program, parallel.COMPLETION_STATUS_KHR) === false) {
    requestAnimationFrame(() => retire(gl, parallel, linking));
    return;
  }
  gl.deleteShader(linking.vertex);
  gl.deleteShader(linking.fragment);
  gl.deleteProgram(linking.program);
};

const Antigravity = ({
  count = 1000,
  magnetRadius = 18,
  ringRadius = 16,
  waveSpeed = 0.4,
  waveAmplitude = 1,
  waveCount = 3,
  particleSize = 1,
  lerpSpeed = 0.05,
  color,
  colors = DEFAULT_COLORS,
  colorMode = 'flow',
  colorSpeed = 0.05,
  autoAnimate = true,
  particleVariance = 0.3,
  rotationSpeed = 0,
  depthFactor = 0.25,
  pulseSpeed = 3,
  particleShape = 'capsule',
  fieldMode = 'repel',
  fieldStrength = 10,
  ambient = 0.12,
  interactive = true,
  clickRipple = true,
  clickBurst = false,
  intro = true,
  lightMode = false,
  opacity = 1,
  maxDevicePixelRatio = 2,
  className = '',
  style
}: AntigravityProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wakeRef = useRef<(() => void) | null>(null);
  const [generation, setGeneration] = useState(0);
  const palette = color ? [color] : Array.isArray(colors) && colors.length ? colors : DEFAULT_COLORS;

  const settings: Settings = {
    count: clamp(Math.round(count), 1, 20000),
    magnet: Math.max(0, magnetRadius),
    ring: Math.max(0, ringRadius),
    waveSpeed,
    waveAmplitude: Math.max(0, waveAmplitude),
    waveCount: Math.max(0, Math.round(waveCount)),
    size: Math.max(0, particleSize),
    follow: clamp(lerpSpeed, 0.001, 1),
    palette,
    paletteKey: `${palette.join(',')}|${lightMode}|${colorMode}`,
    colorMode: COLOR_MODES[colorMode] ?? COLOR_MODES.flow,
    colorSpeed,
    autoAnimate,
    variance: Math.max(0, particleVariance),
    rotation: rotationSpeed,
    depth: Math.max(0, depthFactor),
    pulse: pulseSpeed,
    shape: SHAPES[particleShape] ?? SHAPES.capsule,
    attract: fieldMode === 'attract',
    tightness: Math.max(0, fieldStrength),
    ambient: clamp(ambient, 0, 1),
    interactive,
    clickRipple,
    clickBurst,
    intro,
    light: lightMode,
    opacity: clamp(opacity, 0, 1),
    maxRatio: clamp(maxDevicePixelRatio, 0.5, 3)
  };
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  useEffect(() => {
    wakeRef.current?.();
  });

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const gl = canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance'
    });
    const parallel = gl ? gl.getExtension('KHR_parallel_shader_compile') : null;
    const linking = gl ? link(gl) : null;
    let shader = gl && linking && !parallel ? finish(gl, linking) : null;
    if (!gl || !linking || (!parallel && !shader)) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduced = motion.matches;
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const cornerBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, cornerBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const seedBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, seedBuffer);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(1, 1);

    const paletteTexture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, paletteTexture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const size = { width: 1, height: 1, ratio: 1 };
    const cursor = { x: 0, y: 0 };
    const pointer = { x: 0, y: 0, inside: false, down: false, moved: -Infinity };
    const burst = { x: 0, y: 0, start: -Infinity, strength: 0 };
    const ripples = new Float32Array(RIPPLE_COUNT * 3).fill(-2);
    let nextRipple = 0;
    let total = 0;
    let spin = 0;
    let waveTime = 0;
    let paletteKey = '';
    let time = 0;
    let hue = 0;
    let charge = 0;
    let introClock = settingsRef.current.intro && !reduced && generation === 0 ? 0 : Infinity;
    let raf = 0;
    let last = 0;
    let visible = true;
    let pageVisible = document.visibilityState !== 'hidden';
    let lost = false;

    const updatePalette = (s: Settings) => {
      if (s.paletteKey === paletteKey) return;
      paletteKey = s.paletteKey;
      gl.bindTexture(gl.TEXTURE_2D, paletteTexture);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA8,
        PALETTE_SIZE,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        buildPalette(s.palette, s.light, s.colorMode)
      );
    };

    // Stagger the rows once. All subsequent displacement happens in the vertex shader.
    const buildField = (count: number) => {
      const rand = random(1337);
      const seeds = new Float32Array(count * 4);
      const columns = Math.max(1, Math.round(Math.sqrt(count * 1.45)));
      const rows = Math.ceil(count / columns);
      for (let i = 0; i < count; i++) {
        const row = Math.floor(i / columns);
        const col = i % columns;
        seeds[i * 4] = (col + 0.5 + ((row % 2) - 0.5) * 0.5 + (rand() - 0.5) * 0.49) / columns;
        seeds[i * 4 + 1] = (row + 0.5 + (rand() - 0.5) * 0.49) / rows;
        seeds[i * 4 + 2] = rand();
        seeds[i * 4 + 3] = rand();
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, seedBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
      total = count;
    };

    let resizePending = false;
    const applyResize = () => {
      const s = settingsRef.current;
      const rect = container.getBoundingClientRect();
      const cssWidth = Math.max(1, rect.width);
      const cssHeight = Math.max(1, rect.height);
      const ratio = Math.min(
        window.devicePixelRatio || 1,
        s.maxRatio,
        Math.sqrt(PIXEL_BUDGET / (cssWidth * cssHeight))
      );
      const width = Math.max(1, Math.round(cssWidth * ratio));
      const height = Math.max(1, Math.round(cssHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      cursor.x = total ? (cursor.x * cssWidth) / size.width : cssWidth / 2;
      cursor.y = total ? (cursor.y * cssHeight) / size.height : cssHeight / 2;
      size.width = cssWidth;
      size.height = cssHeight;
      size.ratio = width / cssWidth;
      if (total !== s.count) buildField(s.count);
    };

    const resize = () => {
      resizePending = true;
      wake();
    };

    const frame = (now: number) => {
      raf = 0;
      if (!shader) {
        if (lost || !parallel || gl.isContextLost()) return;
        if (!gl.getProgramParameter(linking.program, parallel.COMPLETION_STATUS_KHR)) {
          last = Math.max(last, now);
          if (visible && pageVisible) raf = requestAnimationFrame(frame);
          return;
        }
        shader = finish(gl, linking);
        if (!shader) {
          lost = true;
          return;
        }
      }
      if (resizePending) {
        resizePending = false;
        applyResize();
      }
      if (lost || !total) return;
      const s = settingsRef.current;
      updatePalette(s);
      const dt = clamp((now - last) / 1000 || 0, 0, 1 / 12);
      last = Math.max(last, now);
      const elapsed = reduced ? 0 : dt;
      time += elapsed;
      waveTime += elapsed * s.waveSpeed * 3.75;
      hue += elapsed * s.colorSpeed;
      introClock += dt;
      charge =
        pointer.down && s.interactive && s.clickBurst ? Math.min(1, charge + dt / 0.9) : Math.max(0, charge - dt * 4);
      spin = s.rotation ? (spin + elapsed * s.rotation) % (2 * Math.PI) : 0;

      const drift = s.autoAnimate && !reduced;
      const follow = s.interactive && pointer.inside;
      const idleX = drift ? 0.15 * Math.sin(time * 0.83) + 0.052 * Math.sin(time * 1.57) : 0;
      const idleY = drift ? 0.14 * Math.sin(time * 1.08 + 0.6) + 0.052 * Math.sin(time * 1.87) : 0;
      const idleTime = Math.max(0, now - pointer.moved - 1100);
      const influence = follow ? (drift ? 0.85 * Math.exp(-idleTime / 2300) : 1) : 0;
      const targetX = size.width * (0.5 + idleX * (1 - 0.65 * influence));
      const targetY = size.height * (0.5 + idleY * (1 - 0.65 * influence));
      const ease = reduced ? 1 : 1 - Math.pow(1 - s.follow, dt * 45);
      cursor.x += (targetX + (pointer.x - size.width / 2) * influence - cursor.x) * ease;
      cursor.y += (targetY + (pointer.y - size.height / 2) * influence - cursor.y) * ease;

      const unit = clamp(size.width, 0.76 * size.height, size.height) / WORLD_HEIGHT;
      const length = s.attract
        ? unit * 0.6
        : Math.max(2.6, Math.min(0.76 + size.width * 0.0042, size.height * 0.0089, 10));
      const contraction = 1 - 0.38 * charge;
      const age = time - burst.start;
      const kick = age < 2 ? burst.strength * age * Math.exp(-6 * age) * 22 : 0;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(shader.program);
      gl.bindVertexArray(vao);
      const u = shader.uniforms;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, paletteTexture);
      gl.uniform1i(u.uPalette, 0);
      gl.uniform2f(u.uSize, size.width, size.height);
      gl.uniform1f(u.uPixel, size.ratio);
      gl.uniform2f(u.uCursor, cursor.x, cursor.y);
      gl.uniform3f(u.uWave, waveTime, s.waveAmplitude, s.waveCount);
      gl.uniform1f(u.uRing, s.ring * unit * contraction);
      gl.uniform1f(u.uMagnet, s.magnet * unit * contraction);
      gl.uniform1f(u.uStrength, s.tightness);
      gl.uniform1i(u.uAttract, s.attract ? 1 : 0);
      gl.uniform1f(u.uParticle, s.size * length);
      gl.uniform1f(u.uAmbient, s.ambient);
      gl.uniform1f(u.uTime, time);
      gl.uniform1f(u.uSpin, spin);
      gl.uniform1f(u.uPulse, s.pulse);
      gl.uniform1f(u.uVariance, s.variance);
      gl.uniform1f(u.uDepth, s.depth);
      gl.uniform1f(u.uShape, s.shape);
      gl.uniform1f(u.uColorMode, s.colorMode);
      gl.uniform1f(u.uStops, s.palette.length);
      gl.uniform1f(u.uHue, hue);
      gl.uniform1f(u.uReveal, Math.min(1, introClock / 1.05));
      gl.uniform1f(u.uCharge, charge);
      gl.uniform3f(u.uBurst, burst.x, burst.y, kick);
      if (reduced || !s.interactive || !s.clickRipple) ripples.fill(-2);
      gl.uniform3fv(u['uRipples[0]'], ripples);
      gl.uniform1f(u.uOpacity, s.opacity);
      // Crossfade the rotating field into the stationary edge without winding up the perimeter.
      gl.uniform1i(u.uLayer, spin ? 1 : 0);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, total);
      if (spin) {
        gl.uniform1i(u.uLayer, 2);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, total);
      }

      if (visible && pageVisible && !reduced) raf = requestAnimationFrame(frame);
    };

    const wake = () => {
      if (raf || lost || !visible || !pageVisible) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    wakeRef.current = resize;

    const onMotionChange = () => {
      reduced = motion.matches;
      if (reduced) {
        introClock = Infinity;
        charge = 0;
        burst.start = -Infinity;
        pointer.down = false;
      }
      wake();
    };
    motion.addEventListener('change', onMotionChange);

    const locate = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      return {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
        inside:
          event.clientX >= rect.left &&
          event.clientX <= rect.right &&
          event.clientY >= rect.top &&
          event.clientY <= rect.bottom
      };
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!settingsRef.current.interactive) return;
      const spot = locate(event);
      const wasInside = pointer.inside;
      pointer.inside = spot.inside;
      if (!spot.inside) {
        if (reduced && wasInside) wake();
        return;
      }
      pointer.x = spot.x;
      pointer.y = spot.y;
      pointer.moved = performance.now();
      if (reduced) wake();
    };
    const onPointerDown = (event: PointerEvent) => {
      const s = settingsRef.current;
      if (!s.interactive || event.button !== 0) return;
      const spot = locate(event);
      if (!spot.inside) return;
      pointer.x = spot.x;
      pointer.y = spot.y;
      pointer.inside = true;
      pointer.moved = performance.now();
      if (reduced) return wake();
      if (s.clickRipple) {
        ripples[nextRipple] = spot.x / size.width;
        ripples[nextRipple + 1] = spot.y / size.height;
        ripples[nextRipple + 2] = time;
        nextRipple = (nextRipple + 3) % ripples.length;
      }
      if (s.clickBurst) pointer.down = true;
    };
    const onPointerUp = (event: PointerEvent) => {
      if (pointer.down) {
        burst.x = cursor.x;
        burst.y = cursor.y;
        burst.start = time;
        burst.strength = 0.45 + charge;
      }
      pointer.down = false;
      if (event.pointerType !== 'mouse') {
        pointer.inside = false;
        if (reduced) wake();
      }
    };
    const onLeave = () => {
      pointer.inside = false;
      pointer.down = false;
      if (reduced) wake();
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onLeave, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);

    const onLost = (event: Event) => {
      event.preventDefault();
      lost = true;
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const onRestored = () => setGeneration(value => value + 1);
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);

    const intersection = new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting);
      wake();
    });
    intersection.observe(container);

    const onVisibility = () => {
      pageVisible = document.visibilityState !== 'hidden';
      wake();
    };
    document.addEventListener('visibilitychange', onVisibility);

    resize();

    return () => {
      cancelAnimationFrame(raf);
      wakeRef.current = null;
      motion.removeEventListener('change', onMotionChange);
      resizeObserver.disconnect();
      intersection.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onLeave);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      if (!gl.isContextLost()) {
        gl.deleteBuffer(cornerBuffer);
        gl.deleteBuffer(seedBuffer);
        gl.deleteTexture(paletteTexture);
        gl.deleteVertexArray(vao);
        if (!canvas.isConnected) gl.getExtension('WEBGL_lose_context')?.loseContext();
        else if (!lost) retire(gl, parallel, linking);
      }
    };
  }, [generation]);

  return (
    <div ref={containerRef} className={`relative h-full w-full overflow-hidden ${className}`.trim()} style={style}>
      <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" aria-hidden="true" />
    </div>
  );
};

export default Antigravity;

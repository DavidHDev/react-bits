'use client';

import { useEffect, useRef, useState, type HTMLAttributes } from 'react';

const MAX_COLORS = 8;
const MAX_PULSES = 3;
const MAX_LAYERS = 4;
const MAX_RENDER_DIM = 2400;
const BLOOM_LEVELS = 4;
const INTRO_SECONDS = 2.4;
const PULSE_SECONDS = 2.2;
const DEFAULT_COLORS = ['#f2f5ff', '#7fb2ff', '#2f6bff'];

export type LineSpiralDirection = 'clockwise' | 'counterclockwise';

export interface LineSpiralProps extends HTMLAttributes<HTMLDivElement> {
  colors?: string[];
  colorSpread?: number;
  colorSpeed?: number;
  lines?: number;
  layers?: number;
  twist?: number;
  direction?: LineSpiralDirection;
  speed?: number;
  spin?: number;
  thickness?: number;
  warp?: number;
  streaks?: number;
  depth?: number;
  blur?: number;
  glow?: number;
  brightness?: number;
  grain?: number;
  fade?: number;
  variation?: number;
  opacity?: number;
  intro?: boolean;
  mouseInteraction?: boolean;
  mouseStrength?: number;
  clickBurst?: boolean;
  lightMode?: boolean;
  paused?: boolean;
  dpr?: number;
}

type ProgramName = 'scene' | 'down' | 'shrink' | 'blur' | 'up' | 'composite';

type Job = { program: WebGLProgram; vertex: WebGLShader; fragment: WebGLShader };

type Program = { program: WebGLProgram; uniforms: Record<string, WebGLUniformLocation | null> };

type Target = { texture: WebGLTexture | null; framebuffer: WebGLFramebuffer | null; width: number; height: number };

type Level = { a: Target; b: Target };

type Targets = { key: string; scene: Target; levels: Level[] };

type Pulse = { start: number };

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const SCENE = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform vec2 uLook;
uniform float uFocal;
uniform float uTravel;
uniform float uSpin;
uniform float uTwist;
uniform float uLines;
uniform float uLayers;
uniform float uWidth;
uniform float uWarp;
uniform float uWave;
uniform float uReach;
uniform float uBlur;
uniform float uSpread;
uniform float uHue;
uniform float uStreaks;
uniform float uStreakPhase;
uniform float uSeed;
uniform vec3 uColors[${MAX_COLORS}];
uniform float uColorCount;
uniform vec4 uPulses[${MAX_PULSES}];
uniform vec4 uCursor;
uniform vec2 uDrag;
uniform float uIntro;
uniform float uIntroHead;
out vec4 outColor;

const float TAU = 6.28318530718;

vec3 tint(float t) {
  float x = fract(t) * uColorCount;
  float i = floor(x);
  float f = x - i;
  f = f * f * (3.0 - 2.0 * f);
  int a = int(i);
  int b = int(mod(i + 1.0, uColorCount));
  return mix(uColors[a], uColors[b], f);
}

float hash(float n) {
  return fract(sin(n * 12.9898 + uSeed * 78.233) * 43758.5453);
}

vec3 strand(float k, float d, float layer, float depth, float halfWidth, float edge, float lz) {
  float id = mod(k, uLines) + layer * 13.0;
  float h1 = hash(id);
  float h2 = hash(id + 41.0);
  halfWidth *= 0.7 + 0.6 * hash(id + 7.0);
  float w = max(halfWidth, edge * 0.5);
  float t = clamp((w + edge - d) / (2.0 * edge), 0.0, 1.0);
  float body = t * t * (3.0 - 2.0 * t) * min(1.0, halfWidth / w);
  if (body <= 0.0) return vec3(0.0);
  body *= 1.0 - 0.35 * smoothstep(0.0, w + edge, d);
  float world = depth + uTravel;
  float band = pow(0.5 + 0.5 * sin(world * 1.1 + h1 * TAU + uStreakPhase), 6.0);
  float streak = mix(1.0, 0.3 + 2.6 * band, uStreaks);
  float strength = 0.35 + 0.65 * h2;
  float front = uIntro - h1 * 0.4;
  float reveal = smoothstep(front - 0.3, front, lz);
  float head = exp(-pow((lz - front) / 0.12, 2.0)) * uIntroHead;
  vec3 tone = tint(world * 0.06 * uSpread + uHue + h1 * 0.12);
  return tone * body * (strength * streak * reveal + head * 2.5);
}

float pulses(float lz) {
  float lift = 0.0;
  for (int k = 0; k < ${MAX_PULSES}; k++) {
    vec4 pulse = uPulses[k];
    if (pulse.w <= 0.0) continue;
    float band = lz - pulse.x;
    lift += pulse.y * exp(-band * band / 0.05);
  }
  return lift;
}

void main() {
  float px = 1.0 / uRes.y;
  vec2 screen = (gl_FragCoord.xy - 0.5 * uRes) * px;
  vec2 toCursor = screen - uCursor.xy;
  float spot = dot(toCursor, toCursor);
  float near = exp(-spot / 0.04);
  vec2 uv = screen - toCursor * uCursor.w * near - uDrag * exp(-spot / 0.08) - uLook;
  float r = max(length(uv), 1e-3);
  float angle = atan(uv.y, uv.x);
  float lr = log(r);
  float wave = uWarp * (0.55 * sin(lr * 1.9 + uWave) + 0.3 * sin(lr * 3.7 - uWave * 1.37 + 2.1));
  float slope = uWarp * (1.045 * cos(lr * 1.9 + uWave) + 1.11 * cos(lr * 3.7 - uWave * 1.37 + 2.1));
  float cursor = 1.0 + uCursor.z * near;
  vec3 light = vec3(0.0);
  for (int i = 0; i < ${MAX_LAYERS}; i++) {
    float layer = float(i);
    if (layer >= uLayers) break;
    float share = layer / max(uLayers - 1.0, 1.0);
    float radius = pow(1.8, layer);
    float depth = radius * uFocal / r;
    float far = 1.0 - smoothstep(uReach * 0.12, uReach, depth);
    if (far <= 0.0) continue;
    float lz = log(depth);
    float twist = uTwist * mix(1.0, 1.3, share);
    float bend = slope - twist;
    float gap = r * TAU / (uLines * sqrt(1.0 + bend * bend)) / px;
    float dense = smoothstep(2.5, 7.0, gap);
    float spin = uSpin * mix(1.0, 0.5, share) + hash(layer + 91.0) * TAU;
    float phase = (angle - twist * lz - spin - wave) * uLines / TAU;
    float nearest = floor(phase + 0.5);
    float offset = phase - nearest;
    float halfWidth = uWidth * r / radius / px;
    float soft = uBlur * 0.016 * max(log(1.6 / depth), 0.0) / px;
    float edge = sqrt(soft * soft + 0.36);
    float lift = pulses(lz);
    float weight = far * dense * mix(1.0, 0.55, share) * cursor;
    vec3 lit = strand(nearest, abs(offset) * gap, layer, depth, halfWidth, edge, lz);
    lit += strand(nearest + sign(offset), (1.0 - abs(offset)) * gap, layer, depth, halfWidth, edge, lz);
    light += (lit * (1.0 + lift) + vec3(dot(lit, vec3(0.3333))) * lift * 0.8) * weight;
  }
  outColor = vec4(light, 1.0);
}`;

const DOWN = `#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform vec2 uTexel;
uniform float uExposure;
out vec4 outColor;
vec3 pick(vec2 at) {
  vec3 c = texture(uSource, at).rgb * uExposure;
  float peak = max(max(c.r, c.g), c.b);
  return c * smoothstep(0.3, 1.4, peak);
}
void main() {
  vec2 uv = gl_FragCoord.xy * 2.0 * uTexel;
  vec3 c = pick(uv + vec2(-0.5, -0.5) * uTexel);
  c += pick(uv + vec2(0.5, -0.5) * uTexel);
  c += pick(uv + vec2(-0.5, 0.5) * uTexel);
  c += pick(uv + vec2(0.5, 0.5) * uTexel);
  outColor = vec4(c * 0.25, 1.0);
}`;

const SHRINK = `#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform vec2 uTexel;
out vec4 outColor;
void main() {
  vec2 uv = gl_FragCoord.xy * 2.0 * uTexel;
  vec3 c = texture(uSource, uv + vec2(-0.5, -0.5) * uTexel).rgb;
  c += texture(uSource, uv + vec2(0.5, -0.5) * uTexel).rgb;
  c += texture(uSource, uv + vec2(-0.5, 0.5) * uTexel).rgb;
  c += texture(uSource, uv + vec2(0.5, 0.5) * uTexel).rgb;
  outColor = vec4(c * 0.25, 1.0);
}`;

const BLUR = `#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform vec2 uStep;
uniform vec2 uSize;
out vec4 outColor;
void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  vec3 c = texture(uSource, uv).rgb * 0.2270270;
  c += texture(uSource, uv + uStep * 1.3846154).rgb * 0.3162162;
  c += texture(uSource, uv - uStep * 1.3846154).rgb * 0.3162162;
  c += texture(uSource, uv + uStep * 3.2307692).rgb * 0.0702703;
  c += texture(uSource, uv - uStep * 3.2307692).rgb * 0.0702703;
  outColor = vec4(c, 1.0);
}`;

const UP = `#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform sampler2D uBase;
uniform vec2 uSize;
out vec4 outColor;
void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  outColor = vec4(texture(uBase, uv).rgb + texture(uSource, uv).rgb, 1.0);
}`;

const COMPOSITE = `#version 300 es
precision highp float;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform vec2 uRes;
uniform float uExposure;
uniform float uGlow;
uniform float uGrain;
uniform float uFade;
uniform float uFrame;
uniform float uLightMode;
uniform float uOpacity;
out vec4 outColor;

float h31(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}

float feather(float x, float w) {
  if (w <= 0.0) return 1.0;
  float t = clamp(min(x, 1.0 - x) / w, 0.0, 1.0);
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 c = texture(uScene, uv).rgb * uExposure + texture(uBloom, uv).rgb * uGlow;
  vec3 col = 1.0 - exp(-c);
  col *= feather(uv.x, uFade * 0.34) * feather(uv.y, uFade * 0.44);
  float top = max(max(col.r, col.g), col.b);
  float noise = h31(vec3(floor(gl_FragCoord.xy), uFrame)) - 0.5;
  if (uLightMode > 0.5) {
    vec3 hue = col / max(top, 1e-3);
    float lum = dot(hue, vec3(0.2126, 0.7152, 0.0722));
    vec3 ink = clamp(hue * (0.42 / max(lum, 0.22)), 0.0, 1.0);
    ink = mix(ink, vec3(0.11, 0.12, 0.16), clamp(1.0 - (top - min(min(col.r, col.g), col.b)) * 3.0, 0.0, 1.0) * 0.85);
    float alpha = clamp(top * 1.4 - 0.05, 0.0, 1.0) * 0.95;
    alpha = clamp(alpha + noise * uGrain * alpha, 0.0, 1.0);
    outColor = vec4(ink * alpha, alpha) * uOpacity;
    return;
  }
  col = clamp(col + noise * uGrain * (0.25 + col), 0.0, 1.0);
  outColor = vec4(col, max(max(col.r, col.g), col.b)) * uOpacity;
}`;

const PROGRAMS: Record<ProgramName, { source: string; uniforms: string[] }> = {
  scene: {
    source: SCENE,
    uniforms: [
      'uRes',
      'uLook',
      'uFocal',
      'uTravel',
      'uSpin',
      'uTwist',
      'uLines',
      'uLayers',
      'uWidth',
      'uWarp',
      'uWave',
      'uReach',
      'uBlur',
      'uSpread',
      'uHue',
      'uStreaks',
      'uStreakPhase',
      'uSeed',
      'uColors',
      'uColorCount',
      'uPulses',
      'uCursor',
      'uDrag',
      'uIntro',
      'uIntroHead'
    ]
  },
  down: { source: DOWN, uniforms: ['uSource', 'uTexel', 'uExposure'] },
  shrink: { source: SHRINK, uniforms: ['uSource', 'uTexel'] },
  blur: { source: BLUR, uniforms: ['uSource', 'uStep', 'uSize'] },
  up: { source: UP, uniforms: ['uSource', 'uBase', 'uSize'] },
  composite: {
    source: COMPOSITE,
    uniforms: ['uScene', 'uBloom', 'uRes', 'uExposure', 'uGlow', 'uGrain', 'uFade', 'uFrame', 'uLightMode', 'uOpacity']
  }
};

const NAMES = Object.keys(PROGRAMS) as ProgramName[];

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const num = (value: unknown, fallback: number) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const compileShader = (gl: WebGL2RenderingContext, type: number, source: string) => {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
};

const startProgram = (gl: WebGL2RenderingContext, source: string): Job | null => {
  const vertex = compileShader(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, source);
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

const finishProgram = (gl: WebGL2RenderingContext, job: Job, names: string[]): Program | null => {
  const { program, vertex, fragment } = job;
  const linked = gl.getProgramParameter(program, gl.LINK_STATUS);
  if (!linked && !gl.isContextLost()) {
    const broken = [vertex, fragment].filter(shader => !gl.getShaderParameter(shader, gl.COMPILE_STATUS));
    if (broken.length) broken.forEach(shader => console.error(gl.getShaderInfoLog(shader)));
    else console.error(gl.getProgramInfoLog(program));
  }
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!linked) {
    gl.deleteProgram(program);
    return null;
  }
  const uniforms: Record<string, WebGLUniformLocation | null> = {};
  for (const name of names) uniforms[name] = gl.getUniformLocation(program, name);
  return { program, uniforms };
};

const LineSpiral = ({
  colors = DEFAULT_COLORS,
  colorSpread = 1,
  colorSpeed = 0.15,
  lines = 5,
  layers = 3,
  twist = 1,
  direction = 'clockwise',
  speed = 1,
  spin = 0.2,
  thickness = 1,
  warp = 0.5,
  streaks = 0.6,
  depth = 1,
  blur = 0.35,
  glow = 0.6,
  brightness = 1,
  grain = 0,
  fade = 0,
  variation = 0,
  opacity = 1,
  intro = true,
  mouseInteraction = true,
  mouseStrength = 1,
  clickBurst = true,
  lightMode = false,
  paused = false,
  dpr,
  className = '',
  ...rest
}: LineSpiralProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wakeRef = useRef<(() => void) | null>(null);
  const releaseRef = useRef(0);
  const [generation, setGeneration] = useState(0);
  const palette = (Array.isArray(colors) && colors.length ? colors : DEFAULT_COLORS).slice(0, MAX_COLORS).map(String);
  const settings = {
    colors: palette,
    colorSpread: clamp(num(colorSpread, 1), 0, 6),
    colorSpeed: num(colorSpeed, 0.15),
    lines: Math.round(clamp(num(lines, 5), 1, 24)),
    layers: Math.round(clamp(num(layers, 3), 1, MAX_LAYERS)),
    twist: clamp(num(twist, 1), -3, 3),
    turn: direction === 'counterclockwise' ? 1 : -1,
    speed: num(speed, 1),
    spin: num(spin, 0.2),
    thickness: clamp(num(thickness, 1), 0.1, 6),
    warp: clamp(num(warp, 0.5), 0, 2),
    streaks: clamp(num(streaks, 0.6), 0, 1),
    depth: clamp(num(depth, 1), 0.2, 3),
    blur: clamp(num(blur, 0.35), 0, 2),
    glow: clamp(num(glow, 0.6), 0, 3),
    brightness: Math.max(0, num(brightness, 1)),
    grain: clamp(num(grain, 0), 0, 1),
    fade: clamp(num(fade, 0), 0, 1),
    variation: num(variation, 0),
    opacity: clamp(num(opacity, 1), 0, 1),
    intro,
    mouseInteraction,
    mouseStrength: clamp(num(mouseStrength, 1), 0, 3),
    clickBurst,
    lightMode,
    paused,
    dpr
  };
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  useEffect(() => {
    wakeRef.current?.();
  });

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;
    cancelAnimationFrame(releaseRef.current);
    releaseRef.current = 0;
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'default'
    });
    if (!gl) return undefined;
    const parallel = gl.getExtension('KHR_parallel_shader_compile');
    const floatTargets = Boolean(gl.getExtension('EXT_color_buffer_float'));
    const jobs: Partial<Record<ProgramName, Job>> = {};
    const programs: Partial<Record<ProgramName, Program>> = {};
    let broken = false;
    for (const name of NAMES) {
      const job = startProgram(gl, PROGRAMS[name].source);
      if (!job) broken = true;
      else jobs[name] = job;
    }
    const finishAll = () => {
      for (const name of NAMES) {
        const job = jobs[name];
        if (!job) continue;
        delete jobs[name];
        const done = finishProgram(gl, job, PROGRAMS[name].uniforms);
        if (done) programs[name] = done;
        else broken = true;
      }
      return !broken;
    };
    if (!parallel) finishAll();
    const vao = gl.createVertexArray();
    const probe = document.createElement('canvas');
    probe.width = 1;
    probe.height = 1;
    const probeContext = probe.getContext('2d', { willReadFrequently: true });
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const colorData = new Float32Array(MAX_COLORS * 3);
    const pulseData = new Float32Array(MAX_PULSES * 4);
    const state = {
      travel: 2,
      spin: 0,
      hue: 0,
      wave: 0,
      streak: 0,
      clock: 0,
      frame: 0,
      intro: settingsRef.current.intro && !reduce && !settingsRef.current.paused ? 0 : INTRO_SECONDS + 2,
      width: 1,
      height: 1,
      paletteKey: '',
      colorCount: 1,
      targets: null as Targets | null,
      pointer: { x: 0, y: 0, inside: false, placed: false },
      look: { x: 0, y: 0, vx: 0, vy: 0 },
      cursor: { x: 0, y: 0, glow: 0, energy: 0 },
      trail: { x: 0, y: 0 },
      drag: { x: 0, y: 0 },
      surge: 0,
      pulses: [] as Pulse[]
    };
    let raf = 0;
    let last = 0;
    let visible = true;
    let alive = true;
    let lost = false;

    const toRgb = (value: string): number[] => {
      if (!probeContext || !value) return [1, 1, 1];
      const css = /^[0-9a-f]{3,8}$/i.test(value) ? `#${value}` : value;
      probeContext.clearRect(0, 0, 1, 1);
      probeContext.fillStyle = '#000000';
      probeContext.fillStyle = css;
      probeContext.fillRect(0, 0, 1, 1);
      const [r, g, b] = probeContext.getImageData(0, 0, 1, 1).data;
      return [r / 255, g / 255, b / 255];
    };

    const syncPalette = (s: typeof settings) => {
      const key = s.colors.join('|');
      if (key === state.paletteKey) return;
      state.paletteKey = key;
      colorData.fill(0);
      s.colors.forEach((color, index) => colorData.set(toRgb(color), index * 3));
      state.colorCount = s.colors.length;
    };

    const makeTarget = (width: number, height: number): Target => {
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        floatTargets ? gl.RGBA16F : gl.RGBA8,
        width,
        height,
        0,
        gl.RGBA,
        floatTargets ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE,
        null
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const framebuffer = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { texture, framebuffer, width, height };
    };

    const freeTarget = (target: Target) => {
      gl.deleteTexture(target.texture);
      gl.deleteFramebuffer(target.framebuffer);
    };

    const freeTargets = () => {
      if (!state.targets) return;
      freeTarget(state.targets.scene);
      state.targets.levels.forEach(level => {
        freeTarget(level.a);
        freeTarget(level.b);
      });
      state.targets = null;
    };

    const syncTargets = () => {
      const w = canvas.width;
      const h = canvas.height;
      const key = `${w}x${h}`;
      if (state.targets && state.targets.key === key) return;
      freeTargets();
      const levels: Level[] = [];
      let lw = w;
      let lh = h;
      for (let i = 0; i < BLOOM_LEVELS; i++) {
        lw = Math.max(1, Math.round(lw / 2));
        lh = Math.max(1, Math.round(lh / 2));
        levels.push({ a: makeTarget(lw, lh), b: makeTarget(lw, lh) });
      }
      state.targets = { key, scene: makeTarget(w, h), levels };
    };

    const draw = (program: Program, target: Target | null, width: number, height: number) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.framebuffer : null);
      gl.viewport(0, 0, width, height);
      gl.useProgram(program.program);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const bind = (unit: number, texture: WebGLTexture | null) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
    };

    const render = () => {
      const { scene, down, shrink, blur, up, composite } = programs;
      if (!scene || !down || !shrink || !blur || !up || !composite || broken || lost) return;
      const s = settingsRef.current;
      syncPalette(s);
      syncTargets();
      if (!state.targets) return;
      const targets = state.targets;
      const w = canvas.width;
      const h = canvas.height;
      gl.disable(gl.BLEND);
      gl.bindVertexArray(vao);

      const reach = 12 * s.depth;
      const seed = Math.abs(Math.round(s.variation));
      const u = scene.uniforms;
      gl.useProgram(scene.program);
      gl.uniform2f(u.uRes, w, h);
      gl.uniform2f(u.uLook, state.look.x, state.look.y);
      gl.uniform1f(u.uFocal, 0.9);
      gl.uniform1f(u.uTravel, state.travel + (seed % 37) * 1.7);
      gl.uniform1f(u.uSpin, (state.spin + (seed % 17) * 0.37) * s.turn);
      gl.uniform1f(u.uTwist, s.twist * 2.6 * s.turn);
      gl.uniform1f(u.uLines, s.lines);
      gl.uniform1f(u.uLayers, s.layers);
      gl.uniform1f(u.uWidth, 0.0075 * s.thickness);
      gl.uniform1f(u.uWarp, s.warp * 0.4);
      gl.uniform1f(u.uWave, state.wave + (seed % 23) * 0.61);
      gl.uniform1f(u.uReach, reach);
      gl.uniform1f(u.uBlur, s.blur * (s.lightMode ? 0.3 : 1));
      gl.uniform1f(u.uSpread, s.colorSpread);
      gl.uniform1f(u.uHue, state.hue + (seed % 11) * 0.09);
      gl.uniform1f(u.uStreaks, s.streaks);
      gl.uniform1f(u.uStreakPhase, state.streak + (seed % 13) * 0.83);
      gl.uniform1f(u.uSeed, (seed % 29) * 0.173);
      gl.uniform3fv(u.uColors, colorData);
      gl.uniform1f(u.uColorCount, state.colorCount);
      pulseData.fill(0);
      state.pulses.forEach((pulse, index) => {
        const age = state.clock - pulse.start;
        const life = 1 - age / PULSE_SECONDS;
        pulseData[index * 4] = Math.log(reach) - age * 1.9;
        pulseData[index * 4 + 1] = 6 * life * life;
        pulseData[index * 4 + 3] = 1;
      });
      gl.uniform4fv(u.uPulses, pulseData);
      const lens = state.cursor.glow * Math.min(0.3, 0.12 * s.mouseStrength);
      const lift = state.cursor.glow * s.mouseStrength * (0.25 + 0.45 * state.cursor.energy);
      gl.uniform4f(u.uCursor, state.cursor.x, state.cursor.y, lift, lens);
      gl.uniform2f(u.uDrag, state.drag.x, state.drag.y);
      const ramp = clamp(state.intro / INTRO_SECONDS, 0, 1);
      const eased = 1 - Math.pow(1 - ramp, 3);
      const done = ramp >= 1;
      gl.uniform1f(u.uIntro, done ? -20 : Math.log(reach) + 0.4 - eased * (Math.log(reach) + 1.6));
      gl.uniform1f(u.uIntroHead, done ? 0 : 1 - eased);
      draw(scene, targets.scene, w, h);

      const exposure = 2.6 * s.brightness;
      let source = targets.scene;
      targets.levels.forEach((level, index) => {
        const pass = index === 0 ? down : shrink;
        gl.useProgram(pass.program);
        bind(0, source.texture);
        gl.uniform1i(pass.uniforms.uSource, 0);
        gl.uniform2f(pass.uniforms.uTexel, 1 / source.width, 1 / source.height);
        if (index === 0) gl.uniform1f(pass.uniforms.uExposure, exposure);
        draw(pass, level.a, level.a.width, level.a.height);
        gl.useProgram(blur.program);
        gl.uniform1i(blur.uniforms.uSource, 0);
        gl.uniform2f(blur.uniforms.uSize, level.a.width, level.a.height);
        bind(0, level.a.texture);
        gl.uniform2f(blur.uniforms.uStep, 1 / level.a.width, 0);
        draw(blur, level.b, level.a.width, level.a.height);
        bind(0, level.b.texture);
        gl.uniform2f(blur.uniforms.uStep, 0, 1 / level.a.height);
        draw(blur, level.a, level.a.width, level.a.height);
        source = level.a;
      });
      for (let i = targets.levels.length - 2; i >= 0; i--) {
        const level = targets.levels[i];
        gl.useProgram(up.program);
        bind(0, targets.levels[i + 1].a.texture);
        bind(1, level.a.texture);
        gl.uniform1i(up.uniforms.uSource, 0);
        gl.uniform1i(up.uniforms.uBase, 1);
        gl.uniform2f(up.uniforms.uSize, level.b.width, level.b.height);
        draw(up, level.b, level.b.width, level.b.height);
        const swap = level.a;
        level.a = level.b;
        level.b = swap;
      }

      const cu = composite.uniforms;
      gl.useProgram(composite.program);
      bind(0, targets.scene.texture);
      bind(1, targets.levels[0].a.texture);
      gl.uniform1i(cu.uScene, 0);
      gl.uniform1i(cu.uBloom, 1);
      gl.uniform2f(cu.uRes, w, h);
      gl.uniform1f(cu.uExposure, exposure);
      gl.uniform1f(cu.uGlow, s.glow * (s.lightMode ? 0.06 : 0.6));
      gl.uniform1f(cu.uGrain, s.grain);
      gl.uniform1f(cu.uFade, s.fade);
      gl.uniform1f(cu.uFrame, state.frame % 977);
      gl.uniform1f(cu.uLightMode, s.lightMode ? 1 : 0);
      gl.uniform1f(cu.uOpacity, s.opacity);
      draw(composite, null, w, h);
      gl.bindVertexArray(null);
    };

    const resize = () => {
      const s = settingsRef.current;
      const width = Math.max(1, container.clientWidth);
      const height = Math.max(1, container.clientHeight);
      const base = Math.min(s.dpr || window.devicePixelRatio || 1, 2);
      const longest = Math.max(width, height) * base;
      const ratio = longest > MAX_RENDER_DIM ? (base * MAX_RENDER_DIM) / longest : base;
      const pixelWidth = Math.max(1, Math.round(width * ratio));
      const pixelHeight = Math.max(1, Math.round(height * ratio));
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }
      state.width = width;
      state.height = height;
      render();
    };

    const pending = () => NAMES.filter(name => jobs[name]);

    const compiling = () =>
      NAMES.some(name => {
        const job = jobs[name];
        return Boolean(job && parallel && !gl.getProgramParameter(job.program, parallel.COMPLETION_STATUS_KHR));
      });

    const ready = () => {
      if (broken) return false;
      if (!pending().length) return true;
      if (!parallel || compiling()) return false;
      return finishAll();
    };

    const frame = (now: number) => {
      raf = 0;
      if (!alive || !visible || document.hidden || lost) return;
      if (!ready()) {
        if (!broken && pending().length) raf = requestAnimationFrame(frame);
        return;
      }
      const s = settingsRef.current;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      const moving = !s.paused && !reduce;
      const { pointer, look, cursor, trail, drag } = state;
      if (moving) {
        state.clock += dt;
        state.frame += 1;
        state.intro += dt;
        state.surge *= Math.exp(-dt / 0.5);
        const ramp = clamp(state.intro / INTRO_SECONDS, 0, 1);
        const pace = s.speed * (0.4 + 0.6 * ramp * ramp) * (1 + state.surge * 3);
        state.travel += dt * pace * 1.6;
        state.spin += dt * s.spin * (1 + state.surge * 2);
        state.hue += dt * s.colorSpeed * 0.1;
        state.wave += dt * (0.45 + Math.abs(s.speed) * 0.2);
        state.streak += dt * (0.8 + state.surge * 2);
        state.pulses = state.pulses.filter(pulse => state.clock - pulse.start < PULSE_SECONDS);
      } else if (state.intro < INTRO_SECONDS) {
        state.intro = INTRO_SECONDS + 2;
      }
      const active = s.mouseInteraction && pointer.inside && !reduce;
      const aspect = state.width / state.height;
      const px = (pointer.x / state.width - 0.5) * aspect;
      const py = 0.5 - pointer.y / state.height;
      const drift = moving ? 0.025 : 0;
      const goalX = Math.sin(state.clock * 0.21) * drift * aspect;
      const goalY = Math.sin(state.clock * 0.17 + 1.3) * drift;
      const glowGoal = active ? 1 : 0;
      if (dt > 0) {
        look.vx += (24 * (goalX - look.x) - 9 * look.vx) * dt;
        look.vy += (24 * (goalY - look.y) - 9 * look.vy) * dt;
        look.x += look.vx * dt;
        look.y += look.vy * dt;
        if (active) {
          const follow = 1 - Math.exp(-dt / 0.06);
          const stepX = (px - cursor.x) * follow;
          const stepY = (py - cursor.y) * follow;
          cursor.x += stepX;
          cursor.y += stepY;
          const speed = Math.hypot(stepX, stepY) / dt;
          cursor.energy += (Math.min(1, speed * 0.8) - cursor.energy) * (1 - Math.exp(-dt / 0.25));
        } else {
          cursor.energy *= Math.exp(-dt / 0.4);
        }
        const lag = 1 - Math.exp(-dt / 0.22);
        trail.x += (cursor.x - trail.x) * lag;
        trail.y += (cursor.y - trail.y) * lag;
        const limit = 0.032 * Math.min(s.mouseStrength, 2) * cursor.glow;
        const pullX = (cursor.x - trail.x) * 0.7;
        const pullY = (cursor.y - trail.y) * 0.7;
        const pull = Math.hypot(pullX, pullY);
        const scale = pull > limit ? limit / pull : 1;
        drag.x = pullX * scale;
        drag.y = pullY * scale;
        cursor.glow += (glowGoal - cursor.glow) * (1 - Math.exp(-dt / 0.3));
      }
      render();
      const settling =
        Math.hypot(look.vx, look.vy) > 0.0005 ||
        Math.hypot(goalX - look.x, goalY - look.y) > 0.0005 ||
        Math.hypot(cursor.x - trail.x, cursor.y - trail.y) > 0.0005 ||
        cursor.energy > 0.002 ||
        Math.abs(glowGoal - cursor.glow) > 0.002;
      if (moving || settling) raf = requestAnimationFrame(frame);
      else last = 0;
    };

    const wake = () => {
      if (!raf && alive && visible && !document.hidden && !lost) raf = requestAnimationFrame(frame);
    };

    const locate = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      return { x, y, inside: x >= 0 && y >= 0 && x <= rect.width && y <= rect.height };
    };

    const onPointerMove = (event: PointerEvent) => {
      const spot = locate(event);
      const { pointer } = state;
      if (spot.inside && !pointer.placed) {
        state.cursor.x = (spot.x / Math.max(state.width, 1) - 0.5) * (state.width / Math.max(state.height, 1));
        state.cursor.y = 0.5 - spot.y / Math.max(state.height, 1);
        if (state.cursor.glow < 0.05) {
          state.trail.x = state.cursor.x;
          state.trail.y = state.cursor.y;
        }
      }
      pointer.x = spot.x;
      pointer.y = spot.y;
      pointer.inside = spot.inside;
      pointer.placed = spot.inside;
      wake();
    };

    const onPointerDown = (event: PointerEvent) => {
      const s = settingsRef.current;
      if (!s.mouseInteraction || !s.clickBurst || event.button !== 0 || reduce || s.paused) return;
      if (
        event.target instanceof Element &&
        event.target.closest('a, button, input, textarea, select, label, [role="button"]')
      )
        return;
      const spot = locate(event);
      if (!spot.inside) return;
      state.surge = Math.min(1.5, state.surge + 1);
      state.pulses.push({ start: state.clock });
      while (state.pulses.length > MAX_PULSES) state.pulses.shift();
      wake();
    };

    const onPointerLeave = () => {
      state.pointer.inside = false;
      state.pointer.placed = false;
      wake();
    };

    const onVisibility = () => {
      last = 0;
      wake();
    };

    const onLost = (event: Event) => {
      event.preventDefault();
      lost = true;
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const onRestored = () => setGeneration(value => value + 1);

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    const intersection = new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting);
      if (visible) {
        last = 0;
        wake();
      }
    });
    intersection.observe(container);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown);
    document.documentElement.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibility);
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);
    resize();
    wake();
    wakeRef.current = () => {
      if (!raf) render();
      wake();
    };

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      wakeRef.current = null;
      resizeObserver.disconnect();
      intersection.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      document.documentElement.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      if (!gl.isContextLost()) {
        gl.deleteVertexArray(vao);
        freeTargets();
        NAMES.forEach(name => {
          const program = programs[name];
          if (program) gl.deleteProgram(program.program);
        });
        const release = () => {
          const waiting = pending();
          if (!waiting.length || gl.isContextLost()) return;
          if (compiling()) {
            requestAnimationFrame(release);
            return;
          }
          waiting.forEach(name => {
            const job = jobs[name];
            if (!job) return;
            gl.deleteShader(job.vertex);
            gl.deleteShader(job.fragment);
            gl.deleteProgram(job.program);
            delete jobs[name];
          });
        };
        release();
      }
      const free = () => {
        releaseRef.current = 0;
        if (!canvas.isConnected && !gl.isContextLost()) gl.getExtension('WEBGL_lose_context')?.loseContext();
      };
      if (canvas.isConnected) releaseRef.current = requestAnimationFrame(free);
      else free();
    };
  }, [generation]);

  return (
    <div
      ref={containerRef}
      className={['relative h-full w-full overflow-hidden', className].filter(Boolean).join(' ')}
      {...rest}
    >
      <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" aria-hidden="true" />
    </div>
  );
};

export default LineSpiral;

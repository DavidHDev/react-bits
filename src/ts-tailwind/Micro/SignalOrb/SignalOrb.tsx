'use client';
import { useEffect, useRef, type CSSProperties } from 'react';

type Phase = 'idle' | 'listening' | 'thinking' | 'speaking';
export interface SignalOrbProps {
  state?: Phase;
  level?: number;
  size?: number;
  color?: string;
  highlight?: string;
  speed?: number;
  intensity?: number;
  sensitivity?: number;
  followPointer?: boolean;
  paused?: boolean;
  onClick?: () => void;
  ariaLabel?: string;
  className?: string;
}

const rates = { idle: 0.065, listening: 0.44, thinking: 0.82, speaking: 0.94 };

const FRAGMENT = `#version 300 es
precision highp float;
uniform float time;
uniform vec2 resolution;
uniform vec3 tint;
uniform vec3 light;
uniform vec2 cursor;
uniform vec4 motion;
uniform float intensity;
out vec4 color;

float grain(vec2 p) {
  vec3 q = fract(p.xyx * vec3(0.1031, 0.103, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(grain(i), grain(i + vec2(1, 0)), f.x),
             mix(grain(i + vec2(0, 1)), grain(i + 1.0), f.x), f.y) - 0.5;
}

float haze(vec2 p) {
  mat2 m = mat2(1.69, 1.27, -1.27, 1.69);
  return noise(p) + 0.48 * noise(m*p) + 0.24 * noise(m*m*p) + 0.12 * noise(m*m*m*p);
}

float speechRipple(float a, float t, float energy) {
  float roll = sin(2.0*a + t*3.1 + 0.6*sin(2.4*t));
  float swell = sin(3.0*a - t*3.9 + 1.2*sin(1.9*t));
  float ripple = sin(5.0*a + t*5.8 + roll) + 0.5*sin(7.0*a - t*4.4 + swell);
  return (0.51 + 0.49*energy) * (0.038*roll + 0.045*swell + 0.019*ripple);
}

void main() {
  vec2 uv = gl_FragCoord.xy / resolution.x * 2.0 - 1.0;
  float t = time;
  float energy = motion.x, listen = motion.y, wave = motion.z, speak = motion.w;
  float small = 1.0 - smoothstep(36.0, 124.0, resolution.y);
  float radius = 0.84 + 0.024*listen + 0.006*sin(t*2.0) + energy*0.076 - 0.018*speak;
  float ripple = speechRipple(atan(uv.y, uv.x + 0.00001), t, energy);
  ripple *= speak * smoothstep(0.0, 0.68, length(uv));
  float peak = max(0.0, radius + ripple - 0.92);
  radius += ripple - peak * peak / (peak + 0.07);

  vec2 p = uv / radius;
  float phase = (5.1 - small*0.4)*p.x - 3.2*t + 0.34*sin(p.x*2.4 + t*1.6) - cursor.x*0.7;
  float crest = sin(phase);
  float swell = 0.5 + 0.5*sin(2.2*t);
  p /= vec2(1.0 + wave*0.032, 1.0 - wave*0.059);
  p.y -= wave * (0.03 + 0.019*swell) * crest;
  float d = length(p) - 1.0;
  float aa = max(1.0/resolution.x, 0.5*fwidth(d));
  float coverage = 1.0 - smoothstep(-aa, aa, d);
  if (coverage <= 0.0) { color = vec4(0.0); return; }

  vec3 mist = mix(light, vec3(1.0), 0.65);
  vec3 deep = tint * vec3(0.17, 0.14, 0.28);
  float z = sqrt(max(0.0, 1.0 - dot(p, p)));
  float arc = 1.0 - z;
  vec2 q = p - cursor * vec2(0.12, 0.16) * z;
  q *= 1.0 + 0.80*arc;
  float angle = (0.18 + 0.24*sin(0.82*t) + (0.56 + speak*0.32)*z) * (1.0 - 0.63*wave);
  q = mat2(cos(angle), sin(angle), -sin(angle), cos(angle)) * q;
  float band = (0.23 + 0.094*swell) * sin(phase + 2.1*arc);
  q.y -= 0.54*arc;
  q.y += mix(0.24*sin(q.x*3.6 - t*1.3), -0.46*band, wave) - energy*0.22 + ripple*0.85;

  vec2 drift = vec2(haze(q*1.45 - vec2(t*0.42, 0.7)), haze(q*1.15 + vec2(2.0, t*0.36)));
  vec2 flow = q + 0.62*drift;
  float vapor = haze(flow*1.7 - vec2(0.31*t, 0.0));
  float wisps = haze(flow*vec2(2.6, 6.4) + vapor*0.78 - t*0.16);
  float h = q.y - 0.54*wave*band + (0.44*drift.y + 0.36*vapor + (1.0-small)*0.092*wisps)*(1.0 - 0.30*wave);

  float shade = 0.26*vapor + 0.35*drift.x - 0.18*drift.y;
  float offset = p.x + 0.27 + shade;
  float beam = exp(-1.85*offset*offset);
  float cloud = h + 0.072*wisps*(1.0-small) + 0.10*drift.y;
  float height = p.y + 0.61*drift.y + 0.15*vapor;
  vec3 air = mix(tint, light, 0.49 + 0.41*beam);
  vec3 sky = mix(air, tint*0.54, smoothstep(0.06, 1.57, height)*(0.77 + 0.23*wave));
  float density = smoothstep(-0.15, 0.28 + 0.06*wave, cloud);
  float scatter = smoothstep(-0.41, 0.16, h)*(1.0 - smoothstep(0.12, 0.68, cloud));
  sky = mix(sky, mist, (0.22 + 0.69*beam - 0.08*wave + 0.09*small)*scatter);

  float wake = p.y + 0.25 - 0.23*sin(phase + 0.84 + 2.3*arc) + 0.26*vapor;
  float fold = mix(h + 0.34 + 0.37*drift.x - 0.14*flow.x, wake, 0.55*wave);
  float front = smoothstep(-0.32, 0.13, fold);
  vec3 base = mix(deep, tint*0.94, smoothstep(-0.95, 0.0, h - shade));
  base = mix(base, light, 0.52*front*smoothstep(-0.45, 0.21, h + shade + 0.16));
  vec3 col = mix(base, sky, density);
  col = mix(col, deep, 0.44*(1.0-front));
  float layer = 1.0 - smoothstep(0.0, 0.21, abs(fold + 0.07*vapor));
  col = mix(col, light, layer*(0.035 + 0.20*beam));

  vec3 keyDir = normalize(vec3(-0.50, 0.58, 0.64) + vec3(cursor*0.14, 0.0));
  float key = dot(vec3(p, z), keyDir);
  float fill = smoothstep(-0.12, 0.98, dot(p, vec2(0.76, -0.65)));
  float rim = arc*arc;
  float diffuse = smoothstep(-0.18, 0.88, key + 0.10*shade);
  col *= 0.23 + 0.85*diffuse;
  col = mix(col, mist, 0.18*smoothstep(0.62, 1.0, key + 0.11*shade));
  col += tint * fill * (0.17 + 0.65*arc);
  col = mix(col, light, rim*(0.2 + 0.46*fill + 0.52*smoothstep(-0.31, 0.65, key)));
  col = pow(max(col, vec3(0.001)), vec3(1.0 / max(0.01, intensity)));
  col += (grain(gl_FragCoord.xy) - 0.5) * 0.068 * (1.0-small);
  color = vec4(clamp(col, 0.0, 1.0) * coverage, coverage);
}`;

const VERTEX = `#version 300 es
void main(){
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

function createProgram(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  if (!program) return null;
  const attach = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) return;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  };
  attach(gl.VERTEX_SHADER, VERTEX);
  attach(gl.FRAGMENT_SHADER, FRAGMENT);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  return program;
}

const channel = (hex: string) => {
  const raw = hex.replace('#', '');
  const n = parseInt(raw.length === 3 ? Array.from(raw, c => c + c).join('') : raw, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

export default function SignalOrb({
  state = 'thinking',
  level,
  size = 204,
  color = '#2852f5',
  highlight = '#7ec9ff',
  speed = 1,
  intensity = 1,
  sensitivity = 1,
  followPointer = true,
  paused = false,
  onClick,
  ariaLabel,
  className = ''
}: SignalOrbProps) {
  const clickable = Boolean(onClick);
  const canvas = useRef<HTMLCanvasElement>(null);
  const settings = useRef({ state, level, color, highlight, speed, intensity, sensitivity, followPointer, paused });
  const update = useRef(() => {});
  useEffect(() => {
    settings.current = { state, level, color, highlight, speed, intensity, sensitivity, followPointer, paused };
    update.current();
  }, [state, level, color, highlight, speed, intensity, sensitivity, followPointer, paused]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const gl = el.getContext('webgl2', { antialias: false, depth: false });
    if (!gl) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible = true;
    let frame = 0,
      previous = 0,
      time = 0;
    let x = 0,
      y = 0,
      px = 0,
      py = 0;
    let program: WebGLProgram | null = null;
    let uniforms: Record<string, WebGLUniformLocation | null> = {};
    let velocity = rates[settings.current.state] ?? rates.thinking;
    let listening = Number(settings.current.state === 'listening');
    let thinking = Number(settings.current.state === 'thinking');
    let speaking = Number(settings.current.state === 'speaking');
    let energy = 0;
    let last = settings.current;
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
    };
    const paint = (now: number) => {
      frame = 0;
      if (!visible || !program) return;
      const opts = settings.current;
      const still = media.matches || opts.paused;
      const dt = previous ? Math.min(0.05, (now - previous) / 1000) : 0.016;
      const freeze = opts.paused && previous !== 0 && last.state === opts.state && last.level === opts.level;
      const k = still ? Number(!freeze) : 1 - Math.exp(-dt * 7.5);
      previous = now;
      last = opts;
      velocity += ((rates[opts.state] ?? rates.thinking) - velocity) * k;
      listening += (Number(opts.state === 'listening') - listening) * k;
      thinking += (Number(opts.state === 'thinking') - thinking) * k;
      speaking += (Number(opts.state === 'speaking') - speaking) * k;
      const speech = 0.16 + 0.68 * Math.abs(Math.sin(8 * time) * Math.sin(5.4 * time + 0.72));
      const signal = opts.level ?? speaking * speech + listening * (0.24 + 0.15 * Math.sin(time * 5));
      const amplitude = Math.max(0, Math.min(1, signal * opts.sensitivity));
      if (!freeze) energy += (amplitude - energy) * (still ? 1 : 1 - Math.exp(-dt * 16));
      if (!still) time += dt * velocity * opts.speed;
      px += ((opts.followPointer && !still ? x : 0) - px) * k;
      py += ((opts.followPointer && !still ? y : 0) - py) * k;
      gl.uniform1f(uniforms.time, time);
      gl.uniform2f(uniforms.cursor, px, py);
      gl.uniform4f(uniforms.motion, energy, listening, thinking, speaking);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!still) frame = requestAnimationFrame(paint);
    };
    const sync = () => {
      if (!program) return;
      const opts = settings.current;
      gl.uniform1f(uniforms.intensity, opts.intensity);
      gl.uniform3fv(uniforms.tint, channel(opts.color));
      gl.uniform3fv(uniforms.light, channel(opts.highlight));
      if (visible && !frame) frame = requestAnimationFrame(paint);
    };
    const resize = () => {
      if (!program) return;
      const size = el.clientWidth;
      const density = size < 100 ? 3 : Math.min(devicePixelRatio, 2);
      const width = Math.max(1, Math.min(900, Math.round(size * density)));
      el.width = el.height = width;
      gl.viewport(0, 0, width, width);
      gl.uniform2f(uniforms.resolution, width, size);
      sync();
    };
    const init = () => {
      program = createProgram(gl);
      if (!program) return;
      uniforms = {};
      for (const name of ['time', 'intensity', 'resolution', 'tint', 'light', 'cursor', 'motion'])
        uniforms[name] = gl.getUniformLocation(program, name);
      resize();
      el.dataset.ready = '';
    };
    const lost = (e: Event) => {
      e.preventDefault();
      stop();
      program = null;
      delete el.dataset.ready;
    };
    const move = (e: PointerEvent) => {
      if (!settings.current.followPointer || media.matches) return;
      const rect = el.getBoundingClientRect();
      x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      y = 1 - ((e.clientY - rect.top) / rect.height) * 2;
    };
    const leave = () => {
      x = y = 0;
    };
    const resizeObserver = new ResizeObserver(resize);
    const visibility = new IntersectionObserver(entries => {
      visible = entries[entries.length - 1].isIntersecting;
      if (visible) sync();
      else stop();
    });
    init();
    update.current = sync;
    resizeObserver.observe(el);
    visibility.observe(el);
    media.addEventListener('change', sync);
    el.addEventListener('webglcontextlost', lost);
    el.addEventListener('webglcontextrestored', init);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      update.current = () => {};
      stop();
      resizeObserver.disconnect();
      visibility.disconnect();
      media.removeEventListener('change', sync);
      el.removeEventListener('webglcontextlost', lost);
      el.removeEventListener('webglcontextrestored', init);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
      if (program) {
        gl.useProgram(null);
        gl.deleteProgram(program);
      }
    };
  }, [clickable]);

  const Tag = clickable ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      role={onClick ? undefined : 'img'}
      aria-label={ariaLabel ?? `Assistant ${state}`}
      onClick={onClick}
      className={`group relative [container-type:inline-size] block max-w-full aspect-square rounded-full p-0 border-0 bg-transparent outline-offset-2 [&:is(button)]:cursor-pointer focus-visible:[outline:1px_solid_color-mix(in_srgb,currentColor_40%,transparent)] [-webkit-tap-highlight-color:transparent] ${className}`}
      style={{ width: size, '--so-low': color, '--so-high': highlight } as CSSProperties}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-[14%] rounded-full motion-safe:transition-opacity motion-safe:duration-500"
        style={{
          opacity: state === 'listening' ? 1 : 0,
          boxShadow: '0 -4cqw 18cqw 2cqw var(--so-high), 0 4cqw 22cqw 3cqw var(--so-low)'
        }}
      />
      <canvas
        ref={canvas}
        aria-hidden="true"
        className="relative block size-full bg-[radial-gradient(closest-side,var(--so-high)_13%,var(--so-low)_84%,transparent_85%)] data-[ready]:bg-none motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-[:is(button):active]:scale-[.94]"
      />
    </Tag>
  );
}

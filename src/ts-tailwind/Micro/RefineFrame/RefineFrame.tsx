'use client';

import React, { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Alert02Icon, Loading03Icon, RefreshIcon, Tick02Icon } from '@hugeicons/core-free-icons';
export type RefineFrameStatus = 'queued' | 'generating' | 'refining' | 'complete' | 'error';

export interface RefineFrameProps {
  status?: RefineFrameStatus;
  children?: ReactNode;
  aspectRatio?: string;
  width?: number;
  radius?: number;
  background?: string;
  color?: string;
  stageDuration?: number;
  sweep?: boolean;
  showStatus?: boolean;
  hideAfter?: number;
  labels?: Partial<Record<RefineFrameStatus, string>>;
  retryLabel?: string;
  onRetry?: () => void;
  className?: string;
}

type Stage = { blur: number; sat: number; scale: number; opacity: number };
const STAGES: Record<RefineFrameStatus, Stage> = {
  queued: { blur: 24, sat: 0.6, scale: 1.04, opacity: 0.55 },
  generating: { blur: 12, sat: 0.8, scale: 1.02, opacity: 0.85 },
  refining: { blur: 6, sat: 0.92, scale: 1.01, opacity: 0.95 },
  complete: { blur: 0, sat: 1, scale: 1, opacity: 1 },
  error: { blur: 2, sat: 0.5, scale: 1, opacity: 0.28 }
};
const TARGET = { queued: 0, generating: 0.47, refining: 0.75, complete: 1, error: 0 };
const DEFAULT_LABELS: Record<RefineFrameStatus, string> = {
  queued: 'Queued',
  generating: 'Generating',
  refining: 'Refining',
  complete: 'Ready',
  error: 'Failed'
};
const ACTIVE = new Set<string>(['queued', 'generating', 'refining']);

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D photo;
uniform vec2 size;
uniform vec2 crop;
uniform float time;
uniform float progress;
uniform float sweep;
out vec4 outColor;

float hash(vec2 p) {
  vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x),
             mix(hash(i + vec2(0,1)), hash(i + 1.0), f.x), f.y);
}

float cloud(vec2 p) {
  mat2 m = mat2(1.64,1.18,-1.18,1.64);
  float a = noise(p);
  p = m * p + 7.3;
  a += 0.48 * noise(p);
  return a + 0.23 * noise(m * p);
}

vec3 sampleImage(vec2 uv, float level) {
  return textureLod(photo, (uv - 0.5) * crop + 0.5, level).rgb;
}

void main() {
  vec2 uv = gl_FragCoord.xy / size;
  uv.y = 1.0 - uv.y;
  vec2 p = (uv - 0.5) * size / min(size.x, size.y);
  float t = time * 0.32;
  vec2 bend = vec2(cloud(p * 2.1 + vec2(t, -0.5 * t)), cloud(p * 1.9 - t + 5.0)) - 0.85;
  vec2 flow = p + bend * 0.22;
  float mist = cloud(flow * 3.1 + vec2(0.3 * t, t)) - 0.85;
  float silk = cloud(flow * 5.6 + mist * 0.55 - vec2(t, 0.0)) - 0.85;
  float wave = dot(uv - 0.5, vec2(0.38, -0.66));
  wave += 0.10 * sin(p.x * 5.1 + t * 1.6) + 0.23 * mist + 0.064 * silk;
  float drift = wave - (progress - 0.67) * 1.74;
  float veil = smoothstep(-0.3, 0.28, drift);
  float unresolved = 1.0 - smoothstep(0.75, 1.0, progress);
  float remaining = mix(1.0 - smoothstep(0.18, 1.0, progress), veil, sweep);
  remaining = (0.22 + 0.78 * remaining) * unresolved;

  vec2 offset = (bend + silk * 0.22) * 0.32 * remaining;
  vec2 pixels = vec2(textureSize(photo, 0)) * crop;
  float blur = max(0.0, log2(min(pixels.x, pixels.y) / 12.0));
  vec3 fog = sampleImage(clamp(uv + offset, 0.0, 1.0), blur + mist);
  float detail = max(0.0, blur - 1.9) * unresolved;
  vec3 sharp = sampleImage(uv, detail + 1.4 * remaining);
  vec3 ink = pow(fog, vec3(1.55)) * (0.72 + mist * 0.4) + 0.02;
  vec2 eddy = vec2(sin(flow.x * 4.7 - 2.1 * t + mist * 2.7), cos(flow.y * 3.8 + t));
  vec3 tint = sampleImage(clamp(uv * 0.6 + 0.2 + eddy * 0.2, 0.0, 1.0), blur);
  tint = mix(tint, fog, 0.4);
  tint /= max(0.18, max(tint.r, max(tint.g, tint.b)));
  float swirl = 0.5 + 0.5 * cos(15.0 * flow.y + 4.0 * silk + 3.0 * t);
  ink += tint * (0.065 + 0.2 * swirl * swirl) * (0.9 + mist);
  vec3 base = mix(sharp, ink, remaining);

  vec2 field = (p + bend * 0.055) * 55.0;
  vec2 id = floor(field);
  float seed = hash(id);
  vec2 point = fract(field) - 0.5 + 0.64 * (vec2(seed, hash(id + 7.1)) - 0.5);
  float star = max(0.0, 1.0 - length(point) * 6.5);
  float blink = pow(max(0.0, 0.5 + 0.5 * sin(seed * 62.0 + 2.8 * time)), 3.0);
  base += (tint + 0.5) * star * blink * 0.54 * remaining;
  base += (hash(gl_FragCoord.xy) - 0.5) * (0.048 * remaining + 0.025 * unresolved);
  outColor = vec4(base, 1.0);
}`;

const createReveal = (canvas: HTMLCanvasElement, img: HTMLImageElement | null) => {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false });
  if (!gl) return null;
  const program = gl.createProgram();
  const texture = gl.createTexture();
  const dispose = () => {
    gl.useProgram(null);
    gl.deleteTexture(texture);
    gl.deleteProgram(program);
  };

  try {
    if (!program || !texture) throw new Error();
    const attach = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) throw new Error();
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    };
    attach(gl.VERTEX_SHADER, VERTEX);
    attach(gl.FRAGMENT_SHADER, FRAGMENT);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error();
    gl.useProgram(program);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    if (img) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    else
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([86, 86, 86, 255]));
    gl.generateMipmap(gl.TEXTURE_2D);
    if (gl.getError() !== gl.NO_ERROR) throw new Error();
    const uniform = (name: string) => gl.getUniformLocation(program, name);
    const size = uniform('size');
    const crop = uniform('crop');
    const time = uniform('time');
    const progress = uniform('progress');
    const sweep = uniform('sweep');
    const ratio = img ? img.naturalWidth / img.naturalHeight : 1;
    const resize = () => {
      const scale = Math.min(2, window.devicePixelRatio || 1, 1280 / Math.max(canvas.clientWidth, canvas.clientHeight));
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale));
      const aspect = canvas.width / canvas.height;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(size, canvas.width, canvas.height);
      gl.uniform2f(crop, Math.min(1, aspect / ratio), Math.min(1, ratio / aspect));
    };
    resize();
    return {
      resize,
      dispose,
      draw(seconds: number, amount: number, highlight: boolean) {
        gl.uniform1f(time, seconds);
        gl.uniform1f(progress, amount);
        gl.uniform1f(sweep, highlight ? 1 : 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    };
  } catch {
    dispose();
    return null;
  }
};

const STYLE = `
@keyframes refine-frame-spin { to { transform: rotate(360deg); } }
@keyframes refine-frame-label { from { opacity: 0; filter: blur(2px); } }
@keyframes refine-frame-wait { 0%, 100% { opacity: 0.45; } 50% { opacity: 0.65; } }
`;

const RefineFrame: React.FC<RefineFrameProps> = ({
  status = 'generating',
  children,
  aspectRatio = '4 / 3',
  width = 320,
  radius = 16,
  background = '#1c1c1e',
  color = '#f5f5f5',
  stageDuration = 400,
  sweep = true,
  showStatus = true,
  hideAfter = 1200,
  labels = DEFAULT_LABELS,
  retryLabel = 'Retry',
  onRetry,
  className = ''
}) => {
  const stage = STAGES[status] ?? STAGES.generating;
  const text = { ...DEFAULT_LABELS, ...labels };
  const printRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [developing, setDeveloping] = useState(false);
  const displayStatus = status === 'complete' && developing ? 'refining' : status;
  const active = ACTIVE.has(displayStatus);
  const settings = useRef({ status, stageDuration, sweep });
  const refresh = useRef<() => void>(() => {});

  useEffect(() => {
    settings.current = { status, stageDuration, sweep };
    refresh.current();
  }, [status, stageDuration, sweep, children]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const print = printRef.current;
    if (!canvas || !print) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    let renderer: ReturnType<typeof createReveal> = null;
    let source = '';
    let frame = 0;
    let last = 0;
    let elapsed = 0;
    let amount = settings.current.status === 'complete' ? 1 : 0;
    let visible = true;

    const pause = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
    };

    const release = () => {
      pause();
      renderer?.dispose();
      renderer = null;
      source = '';
    };

    const tick = (now: number) => {
      frame = 0;
      if (!renderer) return;
      const { status: current, stageDuration: duration, sweep: highlight } = settings.current;
      const dt = last ? Math.min(64, now - last) : 0;
      last = now;
      elapsed += dt;
      const target = source ? TARGET[current] : 0;
      amount = Math.min(target, amount + dt / Math.max(1, duration * 9));
      renderer.draw(elapsed / 1000, amount, highlight);
      if (amount === 1) {
        release();
        setDeveloping(false);
      } else {
        frame = requestAnimationFrame(tick);
      }
    };

    const sync = () => {
      const current = settings.current.status;
      if (current === 'queued') {
        amount = 0;
        elapsed = 0;
      }
      const mediaNode = print.querySelector('img');
      const img = mediaNode?.complete && mediaNode.naturalWidth ? mediaNode : null;
      const nextSource = img?.currentSrc || '';
      if (
        media.matches ||
        current === 'error' ||
        (!mediaNode && !!print.firstChild) ||
        (current === 'complete' && !img) ||
        (current === 'complete' && amount === 1)
      ) {
        release();
        setDeveloping(false);
        return;
      }
      if (!visible) {
        pause();
        return;
      }
      if (source !== nextSource || !renderer) {
        release();
        source = nextSource;
        renderer = createReveal(canvas, img);
        renderer?.draw(elapsed / 1000, img ? Math.min(amount, TARGET[current]) : 0, settings.current.sweep);
        setDeveloping(!!renderer);
      }
      if (renderer && !frame) frame = requestAnimationFrame(tick);
    };

    const resize = new ResizeObserver(() => renderer?.resize());
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    const lost = (event: Event) => {
      event.preventDefault();
      release();
      setDeveloping(false);
    };
    resize.observe(canvas);
    visibility.observe(canvas);
    media.addEventListener('change', sync);
    print.addEventListener('load', sync, true);
    print.addEventListener('error', sync, true);
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', sync);
    refresh.current = sync;
    sync();
    return () => {
      release();
      resize.disconnect();
      visibility.disconnect();
      media.removeEventListener('change', sync);
      print.removeEventListener('load', sync, true);
      print.removeEventListener('error', sync, true);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', sync);
      refresh.current = () => {};
    };
  }, []);

  const [chip, setChip] = useState(showStatus);
  useEffect(() => {
    if (!showStatus) {
      setChip(false);
      return undefined;
    }
    setChip(true);
    if (displayStatus === 'complete' && hideAfter > 0) {
      const timer = setTimeout(() => setChip(false), hideAfter);
      return () => clearTimeout(timer);
    }
  }, [displayStatus, showStatus, hideAfter]);

  return (
    <div
      className={`group relative isolate overflow-hidden shadow-[0_1px_3px_rgb(0_0_0/0.1),0_12px_30px_-12px_rgb(0_0_0/0.3)] after:absolute after:inset-0 after:pointer-events-none after:rounded-[inherit] after:shadow-[inset_0_1px_light-dark(rgb(255_255_255/0.15),transparent),inset_0_0_0_1px_light-dark(rgb(0_0_0/0.07),transparent)] text-[12px] leading-none font-medium [width:min(var(--rf-w),100%)] [aspect-ratio:var(--rf-aspect)] [border-radius:var(--rf-radius)] [background:var(--rf-bg)] [color:var(--rf-ink)] [font-family:inherit] ${className}`}
      role="group"
      aria-label={text[displayStatus] ?? displayStatus}
      aria-busy={active || undefined}
      data-status={status}
      data-wait={status === 'queued' && !developing ? '' : undefined}
      data-active={active ? '' : undefined}
      data-developing={developing ? '' : undefined}
      style={
        {
          '--rf-w': `${width}px`,
          '--rf-aspect': aspectRatio,
          '--rf-radius': `${radius}px`,
          '--rf-bg': background,
          '--rf-ink': color,
          '--rf-stage': `${stageDuration}ms`,
          '--rf-blur': `${developing ? 0 : stage.blur}px`,
          '--rf-sat': developing ? 1 : stage.sat,
          '--rf-scale': developing ? 1 : stage.scale,
          '--rf-opacity': developing ? 1 : stage.opacity
        } as CSSProperties
      }
    >
      <style>{STYLE}</style>
      <div
        className="absolute inset-0 [opacity:var(--rf-opacity)] [filter:blur(var(--rf-blur))_saturate(var(--rf-sat))] [transform:scale(var(--rf-scale))] [transition:opacity_var(--rf-stage)_cubic-bezier(0.23,1,0.32,1),filter_var(--rf-stage)_cubic-bezier(0.23,1,0.32,1),transform_var(--rf-stage)_cubic-bezier(0.23,1,0.32,1)] motion-reduce:[transition:opacity_var(--rf-stage)_ease] group-data-[wait]:[animation:refine-frame-wait_2.4s_ease-in-out_infinite] motion-reduce:[animation:none]!"
        aria-hidden="true"
      >
        <div
          ref={printRef}
          className="h-full w-full group-data-[developing]:opacity-0 [&>*]:block [&>*]:h-full [&>*]:w-full [&>*]:object-cover"
        >
          {children}
        </div>
        <canvas
          ref={canvasRef}
          className="pointer-events-none absolute inset-0 h-full w-full opacity-0 group-data-[developing]:opacity-100"
        />
      </div>
      {showStatus ? (
        <div
          data-hidden={!chip || undefined}
          className="pointer-events-none absolute bottom-2.5 left-2.5 inline-flex h-[30px] translate-y-0 items-center gap-1.5 rounded-[10px] pr-2.5 pl-2 opacity-100 backdrop-blur-[12px] shadow-[inset_0_1px_light-dark(rgb(255_255_255/0.14),transparent),0_1px_4px_rgb(0_0_0/0.12)] data-[hidden]:opacity-0 motion-safe:data-[hidden]:translate-y-1 [background:color-mix(in_srgb,var(--rf-bg)_84%,transparent)] [transition:opacity_200ms_ease,translate_200ms_cubic-bezier(0.23,1,0.32,1)] starting:translate-y-1 starting:opacity-0 motion-reduce:[transition:opacity_200ms_ease]"
          aria-hidden="true"
        >
          <span
            className="inline-flex [color:color-mix(in_srgb,var(--rf-ink)_80%,transparent)] data-[kind=spin]:[animation:refine-frame-spin_1.1s_linear_infinite] data-[kind=error]:text-[#ef4444] data-[kind=complete]:[color:color-mix(in_srgb,#31bf79_70%,var(--rf-ink))] motion-reduce:data-[kind=spin]:[animation:none]"
            data-kind={active ? 'spin' : displayStatus}
          >
            {displayStatus === 'complete' ? (
              <HugeiconsIcon icon={Tick02Icon} size={15} strokeWidth={2.5} />
            ) : status === 'error' ? (
              <HugeiconsIcon icon={Alert02Icon} size={15} strokeWidth={2.2} />
            ) : (
              <HugeiconsIcon icon={Loading03Icon} size={15} strokeWidth={2.2} />
            )}
          </span>
          <span key={displayStatus} className="motion-safe:[animation:refine-frame-label_200ms_ease_both]">
            {text[displayStatus] ?? displayStatus}
          </span>
        </div>
      ) : null}
      {status === 'error' && onRetry ? (
        <button
          type="button"
          className="absolute top-1/2 left-1/2 inline-flex h-8 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center gap-1.5 rounded-[10px] focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-current border-0 pr-3.5 pl-3 text-[13px] font-medium opacity-100 outline-none [background:color-mix(in_srgb,var(--rf-ink)_14%,var(--rf-bg))] [color:var(--rf-ink)] [font-family:inherit] [-webkit-tap-highlight-color:transparent] [transition:opacity_200ms_ease,scale_160ms_cubic-bezier(0.23,1,0.32,1),background-color_150ms_ease] starting:scale-[0.96] starting:opacity-0 active:scale-[0.96] [@media(hover:hover)_and_(pointer:fine)]:hover:[background:color-mix(in_srgb,var(--rf-ink)_20%,var(--rf-bg))] motion-reduce:[transition:opacity_200ms_ease] motion-reduce:active:scale-100"
          onClick={onRetry}
        >
          <HugeiconsIcon icon={RefreshIcon} size={14} strokeWidth={2.2} />
          <span>{retryLabel}</span>
        </button>
      ) : null}
      <span className="sr-only" role="status">
        {text[displayStatus] ?? displayStatus}
      </span>
    </div>
  );
};

export default RefineFrame;

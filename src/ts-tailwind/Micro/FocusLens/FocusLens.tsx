'use client';
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';

export interface FocusLensProps {
  src: string;
  alt?: string;
  zoom?: number;
  diameter?: number;
  refraction?: number;
  dispersion?: number;
  softness?: number;
  width?: number;
  aspectRatio?: string;
  radius?: number;
  showBadge?: boolean;
  onPinChange?: (p: { x: number; y: number } | null) => void;
  className?: string;
}

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D photo;
uniform vec2 center;
uniform vec2 rangeUV;
uniform float bend;
uniform float split;
out vec4 color;
uniform float diameter;
void main(){
 vec2 d = gl_FragCoord.xy / diameter * 2.0 - 1.0;
 d.y *= -1.0;
 float r=length(d);
 float fringe=smoothstep(0.52,1.0,r);
 float lip=smoothstep(0.86,1.0,r);
 vec2 delta=d*rangeUV;
 vec2 p=center+delta*(1.0+bend*(0.14*fringe+0.38*lip*lip));
 vec2 chroma=delta*split*(0.022*fringe+0.091*lip);
 vec3 tex=vec3(texture(photo,p+chroma).r,texture(photo,p).g,texture(photo,p-chroma).b);
 float azimuth=dot(d,vec2(-0.49,-0.87));
 float light=pow(abs(azimuth),6.0);
 float crescent=exp(-abs(r-0.978)*100.0);
 float fleck=smoothstep(0.68,0.98,azimuth)*(1.0-smoothstep(0.0,1.0,abs(r-0.905)*16.0));
 tex*=1.0-0.21*lip;
 tex=mix(tex,vec3(0.91,0.965,1.0),min(1.0,crescent*(0.44+light)+0.4*fleck+fringe*max(0.0,azimuth)*0.065));
 color=vec4(tex,1.0);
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

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(v, b));
function magnifier(el: HTMLCanvasElement, img: HTMLImageElement) {
  const gl = el.getContext('webgl2', { antialias: false, depth: false, alpha: false });
  if (!gl) return null;
  const program = createProgram(gl);
  if (!program) return null;
  const texture = gl.createTexture();
  const dispose = () => {
    gl.deleteTexture(texture);
    gl.useProgram(null);
    gl.deleteProgram(program);
  };
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  try {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  } catch {
    dispose();
    return null;
  }
  if (gl.getError() !== gl.NO_ERROR) {
    dispose();
    return null;
  }
  const get = (name: string) => gl.getUniformLocation(program, name);
  const center = get('center'),
    extent = get('rangeUV'),
    width = get('diameter'),
    bend = get('bend'),
    split = get('split');
  return {
    dispose,
    draw(x: number, y: number, w: number, h: number, size: number, curve: number, fringe: number) {
      const px = Math.ceil(size * Math.min(2, window.devicePixelRatio || 1));
      if (el.width !== px || el.height !== px) {
        el.width = el.height = px;
        gl.viewport(0, 0, px, px);
      }
      gl.uniform2f(center, x, y);
      gl.uniform2f(extent, w, h);
      gl.uniform1f(width, px);
      gl.uniform1f(bend, curve);
      gl.uniform1f(split, fringe);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
}

export default function FocusLens({
  src,
  alt = 'Image',
  zoom = 2.4,
  diameter = 140,
  refraction = 0.8,
  dispersion = 0.42,
  softness = 0.18,
  width = 384,
  aspectRatio = '4 / 3',
  radius = 19,
  showBadge = true,
  onPinChange,
  className = ''
}: FocusLensProps) {
  const button = useRef<HTMLButtonElement>(null);
  const picture = useRef<HTMLImageElement>(null);
  const disk = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pointer = useRef({ x: 0.5, y: 0.5 });
  const [active, setActive] = useState(false);
  const [pinned, setPinned] = useState(false);
  const wake = useRef(() => {});
  const params = useRef({ zoom, diameter, refraction, dispersion, softness, visible: false });
  const visible = pinned || active;
  useEffect(() => {
    params.current = { zoom, diameter, refraction, dispersion, softness, visible };
    wake.current();
  }, [zoom, diameter, refraction, dispersion, softness, visible]);
  useEffect(() => {
    const host = button.current,
      img = picture.current,
      lens = disk.current,
      surface = canvas.current;
    if (!host || !img || !lens || !surface) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0,
      last = 0;
    let glass: ReturnType<typeof magnifier> = null;
    let x = 0.5,
      y = 0.5;
    let w = host.clientWidth,
      h = host.clientHeight;
    const paint = (now: number) => {
      raf = 0;
      const opts = params.current;
      if (!opts.visible || !w || !h || !img.naturalWidth) {
        last = 0;
        return;
      }
      const dt = last ? Math.min(64, now - last) : 0;
      const k = !last || mq.matches || opts.softness <= 0 ? 1 : 1 - Math.exp(-dt / (225 * opts.softness));
      last = now;
      x += (pointer.current.x - x) * k;
      y += (pointer.current.y - y) * k;
      const m = Math.max(1, opts.zoom);
      const fit = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const iw = fit * img.naturalWidth,
        ih = fit * img.naturalHeight;
      const size = Math.max(1, Math.min(opts.diameter, Math.min(w, h) * 0.92));
      const radius = size * 0.5;
      const cx = clamp(x * w, radius + 2, w - radius - 2);
      const cy = clamp(y * h, radius + 2, h - radius - 2);
      const u = clamp(0.5 + ((x - 0.5) * w) / iw, radius / (iw * m), 1 - radius / (iw * m));
      const v = clamp(0.5 + ((y - 0.5) * h) / ih, radius / (ih * m), 1 - radius / (ih * m));
      lens.style.width = `${size}px`;
      lens.style.translate = `${cx - radius}px ${cy - radius}px`;
      if (glass) glass.draw(u, v, radius / (iw * m), radius / (ih * m), size, opts.refraction, opts.dispersion);
      else {
        lens.style.backgroundSize = `${iw * m}px ${ih * m}px`;
        lens.style.backgroundPosition = `${radius - u * iw * m}px ${radius - v * ih * m}px`;
      }
      if (Math.abs(x - pointer.current.x) * w + Math.abs(y - pointer.current.y) * h > 0.05)
        raf = requestAnimationFrame(paint);
    };
    const sync = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    const load = () => {
      glass?.dispose();
      glass = magnifier(surface, img);
      surface.hidden = !glass;
      lens.style.backgroundImage = glass ? 'none' : `url(${JSON.stringify(img.currentSrc || img.src)})`;
      sync();
    };
    const lost = (e: Event) => {
      e.preventDefault();
      glass = null;
      surface.hidden = true;
      lens.style.backgroundImage = `url(${JSON.stringify(img.currentSrc || img.src)})`;
      sync();
    };
    const observer = new ResizeObserver(() => {
      w = host.clientWidth;
      h = host.clientHeight;
      sync();
    });
    observer.observe(host);
    img.addEventListener('load', load);
    surface.addEventListener('webglcontextlost', lost);
    surface.addEventListener('webglcontextrestored', load);
    if (img.complete && img.naturalWidth) load();
    wake.current = sync;
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      img.removeEventListener('load', load);
      surface.removeEventListener('webglcontextlost', lost);
      surface.removeEventListener('webglcontextrestored', load);
      glass?.dispose();
      wake.current = () => {};
    };
  }, [src]);

  const track = (e: PointerEvent<HTMLButtonElement>) => {
    if (pinned) return;
    const rect = e.currentTarget.getBoundingClientRect();
    pointer.current = {
      x: clamp((e.clientX - rect.left) / rect.width, 0, 1),
      y: clamp((e.clientY - rect.top) / rect.height, 0, 1)
    };
    setActive(true);
    wake.current();
  };
  const pin = (next: boolean) => {
    setPinned(next);
    onPinChange?.(next ? { ...pointer.current } : null);
  };
  return (
    <button
      ref={button}
      className={`group relative block max-w-full isolate overflow-hidden p-0 border-0 bg-[light-dark(#f2f2f4,#19191b)] text-white touch-none cursor-crosshair aria-pressed:cursor-zoom-out [-webkit-tap-highlight-color:transparent] focus-visible:[outline:1px_solid_#8889] outline-offset-3 ${className}`}
      style={{ width, aspectRatio, borderRadius: radius, '--fl-scale': visible ? 1 : 0.72 } as CSSProperties}
      type="button"
      aria-pressed={pinned}
      aria-label={`${alt}. Pin magnifier`}
      data-visible={visible}
      onPointerEnter={track}
      onPointerMove={track}
      onPointerDown={track}
      onPointerLeave={() => setActive(false)}
      onPointerCancel={() => setActive(false)}
      onClick={() => {
        if (pinned) setActive(false);
        pin(!pinned);
      }}
      onFocus={e => {
        if (e.currentTarget.matches(':focus-visible')) setActive(true);
      }}
      onBlur={() => setActive(false)}
      onKeyDown={e => {
        if (e.key === 'Escape') {
          if (pinned) pin(false);
          setActive(false);
          return;
        }
        const step = e.shiftKey ? 0.15 : 0.04;
        const delta: Record<string, number[]> = {
          ArrowLeft: [-step, 0],
          ArrowRight: [step, 0],
          ArrowUp: [0, -step],
          ArrowDown: [0, step]
        };
        if (!delta[e.key]) return;
        e.preventDefault();
        const [dx, dy] = delta[e.key];
        pointer.current = { x: clamp(pointer.current.x + dx, 0, 1), y: clamp(pointer.current.y + dy, 0, 1) };
        if (pinned) onPinChange?.({ ...pointer.current });
        setActive(true);
        wake.current();
      }}
    >
      <img
        ref={picture}
        src={src}
        alt={alt}
        draggable={false}
        className="absolute inset-0 size-full object-cover select-none pointer-events-none"
      />
      <span
        ref={disk}
        className="absolute left-0 top-0 block aspect-square pointer-events-none overflow-hidden rounded-full shadow-[0_6px_24px_#0005,0_1px_5px_#0004,0_0_0_1px_#fff6] [scale:var(--fl-scale)] opacity-0 group-data-[visible=true]:opacity-100 motion-safe:[transition:scale_.3s_cubic-bezier(.2,.8,.2,1.15),opacity_.16s_ease]"
        aria-hidden="true"
      >
        <canvas ref={canvas} className="size-full align-top" />
      </span>
      {showBadge && (
        <span
          className="absolute bottom-[10px] right-[10px] flex items-center gap-[6px] py-[6px] px-[9px] rounded-[10px] bg-[#121214b3] backdrop-blur-[12px] font-medium text-[12px] leading-[16px] pointer-events-none"
          aria-hidden="true"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {pinned ? (
              <path d="M7 4h10M9 4v6l-4 5h14l-4-5V4m-3 11v6" />
            ) : (
              <>
                <circle cx="10.5" cy="10.5" r="7" />
                <path d="m16 16 5 5M8 10.5h5m-2.5-2.5v5" />
              </>
            )}
          </svg>
          {Math.max(1, zoom)}×
        </span>
      )}
    </button>
  );
}

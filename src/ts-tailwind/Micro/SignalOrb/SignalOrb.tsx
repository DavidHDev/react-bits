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

const modes = {
  idle: [0.23, 0.06, 0.0],
  listening: [0.46, 0.21, 0.35],
  thinking: [0.84, 0.94, 0.14],
  speaking: [0.87, 0.1, 1.0]
};
const FRAGMENT = `#version 300 es
precision highp float;
uniform float time;
uniform float rotation;
uniform float resolution;
uniform vec3 tint;
uniform vec3 light;
uniform vec2 cursor;
uniform vec4 shape;
out vec4 color;

float grain(vec2 p) {
 vec3 q = fract(p.xyx * vec3(0.1031,0.103,0.0973));
 q += dot(q,q.yzx+33.33);
 return fract((q.x + q.y)*q.z);
}


mat2 spin(float a){
 float c=cos(a),s=sin(a);
 return mat2(c,s,-s,c);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.0-2.0*f);
 return mix(mix(grain(i),grain(i+vec2(1,0)),f.x),mix(grain(i+vec2(0,1)),grain(i+1.0),f.x),f.y)-0.5;
}
float haze(vec2 p){
 mat2 m=mat2(1.69,1.27,-1.27,1.69);
 return noise(p)+0.48*noise(m*p)+0.24*noise(m*m*p)+0.12*noise(m*m*m*p)+0.055*noise(m*m*m*m*p);
}
void main(){
 vec2 uv=gl_FragCoord.xy/resolution*2.0-1.0;
 float t=time;
 float energy=shape.x;
 float whirl=shape.y;
 float wave=shape.z;
 float r=length(uv);
 float radius=0.835+whirl*.025+energy*0.133+0.008*sin(t*2.0);
 float coverage=1.0-smoothstep(radius-2.0/resolution,radius,r);
 if(coverage<=0.0){color=vec4(0.0);return;}
 vec2 p=uv/radius;
 float z=sqrt(max(0.0,1.0-dot(p,p)));
 p-=cursor*(0.05+0.14*z);

 vec2 q=spin(whirl*1.35*z-rotation+.18*sin(.71*t)-.19)*p*(1.0+.33*(1.0-z));
 vec2 v=q*1.28;
 float pressure=0.25+energy*.48+wave*.14;
 v.y+=sin(q.x*3.2+t*1.4)*pressure*.52;
 v.x+=.22*sin(v.y*2.15+t*.97);
 vec2 currents=vec2(haze(v+vec2(.24*t,.31)),haze(v+vec2(4.,-.27*t)));
 vec2 flow=v+currents*.73;
 float mist=haze(flow*1.38+vec2(-.32*t+.16,0.));
 float fine=haze(flow*4.8+.65*mist-.12*t);
 float voice=energy*wave*(.31+.25*cos(q.x*4.6+t*3.1));
 float h=q.y-voice+.23*sin(2.4*q.x-.6*t)+.48*currents.x+.31*currents.y+.47*mist+.095*fine;
 float f=flow.x*.35+flow.y*.26+.47*mist;
 float seam=mix(.136,.54,smoothstep(-.5,.4,f));
 vec3 milk=mix(light,vec3(1.),.96);
 vec3 deep=tint*vec3(.38,.34,.48);
 vec3 col=mix(deep,tint,smoothstep(-1.07,-.32,h-.45*currents.x));
 col=mix(col,light,.87*smoothstep(-.69,.16,h+.46*mist-.39*f));
 col=mix(col,milk,smoothstep(-seam*1.36,seam,h));
 col=mix(col,light,smoothstep(-.39,1.08,h+1.6*currents.y+.52*f)*.73);
 col=mix(col,milk,.84*exp(-abs(h-.12-mist*.18)/(.06+seam*.5)));
 float path=h+.29*currents.y+.13*mist;
 float slope=1.-smoothstep(.2,.8,abs(path+.14));
 float ridge=exp(-abs(path+.24)/(.036+.26*seam));
 col=mix(col,mix(milk,light,.4),slope*ridge*(clamp(.24+.5*currents.y,0.,.74)));
 float spray=exp(-abs(h+.49+currents.x*.32-.4*q.x)/.29);
 col=mix(col,tint,spray*.36);
 col=mix(col,vec3(1.),.19*(1.-z)*(1.-z));
 col=pow(max(col,vec3(.001)),vec3(1./max(.01,shape.w)));
 col+=(grain(gl_FragCoord.xy)-.5)*.094;
 color=vec4(clamp(col,0.,1.)*coverage,coverage);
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
      time = 0,
      rotation = 0;
    let x = 0,
      y = 0,
      px = 0,
      py = 0;
    let program: WebGLProgram | null = null;
    let uniforms: Record<string, WebGLUniformLocation | null> = {};
    let [velocity, whirl, wave] = modes[settings.current.state] ?? modes.thinking;
    let energy = 0;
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
      previous = now;
      const k = still ? 1 : 1 - Math.exp(-dt * 5.2);
      const [rate, swirl, voice] = modes[opts.state] ?? modes.thinking;
      velocity += (rate - velocity) * k;
      whirl += (swirl - whirl) * k;
      wave += (voice - wave) * k;
      const speech = 0.16 + 0.68 * Math.abs(Math.sin(8 * time) * Math.sin(5.4 * time + 0.72));
      const signal =
        opts.level ??
        (opts.state === 'speaking' ? speech : opts.state === 'listening' ? 0.19 + 0.15 * Math.sin(time * 5) : 0);
      energy += (Math.max(0, Math.min(1, signal * opts.sensitivity)) - energy) * (still ? 1 : 1 - Math.exp(-dt * 16));
      if (!still) {
        const delta = dt * velocity * opts.speed;
        time += delta;
        if (opts.state === 'thinking') rotation = (rotation + 0.75 * delta) % (Math.PI * 2);
        else {
          const angle = Math.atan2(Math.sin(rotation), Math.cos(rotation));
          rotation = angle * Math.exp(-dt * 3.6);
        }
      }
      gl.uniform1f(uniforms.rotation, rotation);
      px += ((opts.followPointer && !still ? x : 0) - px) * k;
      py += ((opts.followPointer && !still ? y : 0) - py) * k;
      gl.uniform1f(uniforms.time, time);
      gl.uniform2f(uniforms.cursor, px, py);
      gl.uniform4f(uniforms.shape, energy, whirl, wave, opts.intensity);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!still) frame = requestAnimationFrame(paint);
    };
    const sync = () => {
      if (!program) return;
      const opts = settings.current;
      gl.uniform3fv(uniforms.tint, channel(opts.color));
      gl.uniform3fv(uniforms.light, channel(opts.highlight));
      if (visible && !frame) frame = requestAnimationFrame(paint);
    };
    const resize = () => {
      if (!program) return;
      const width = Math.max(1, Math.min(900, Math.round(el.clientWidth * Math.min(devicePixelRatio, 2))));
      el.width = el.height = width;
      gl.viewport(0, 0, width, width);
      gl.uniform1f(uniforms.resolution, width);
      sync();
    };
    const init = () => {
      program = createProgram(gl);
      if (!program) return;
      uniforms = {};
      for (const name of ['time', 'rotation', 'resolution', 'tint', 'light', 'cursor', 'shape'])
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
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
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
      className={`group block max-w-full aspect-square rounded-full p-0 border-0 bg-transparent outline-offset-2 [&:is(button)]:cursor-pointer focus-visible:[outline:1px_solid_color-mix(in_srgb,currentColor_40%,transparent)] [-webkit-tap-highlight-color:transparent] ${className}`}
      style={{ width: size, '--so-low': color, '--so-high': highlight } as CSSProperties}
    >
      <canvas
        ref={canvas}
        aria-hidden="true"
        className="block size-full rounded-full bg-[radial-gradient(closest-side,var(--so-high)_13%,var(--so-low)_84%,transparent_85%)] data-[ready]:bg-none motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-[:is(button):active]:scale-[.94]"
      />
    </Tag>
  );
}

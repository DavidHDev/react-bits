import { useEffect, useRef } from 'react';

const VERTEX = `#version 300 es
out vec2 uv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv;
uniform float time;
uniform float power;
out vec4 fragColor;

void main() {
  float x = uv.x;
  float y = uv.y;
  float edge = pow(abs(x * 2.0 - 1.0), 2.0);
  float z = y / (0.44 + edge * 0.62 + power * 0.08);
  float flute = fract(x * 42.0 + y * (1.8 * x - 0.9)) - 0.5;
  float lens = flute / sqrt(0.35 - flute * flute);
  float a = x * 7.0 + 1.25 * sin(x * 3.2 + time) + 0.14 * lens;
  float v = z * 2.3 - a - 0.95 * sin(1.7 * a - time - z) + sin(time) * 2.2;
  float f = 0.5 + 0.5 * cos(v * 2.0);
  float shine = pow(f, 5.0) * (0.4 + 0.3 * cos(a + 1.6 * time));
  float light = (0.25 + 0.6 * f + shine + 0.06 * lens) * exp(-z * 1.95) * (1.0 + power * 0.45);
  vec3 c = mix(vec3(0.38, 0.21, 0.9), vec3(0.63, 0.45, 1.0), smoothstep(0.0, 0.6, light));
  c = mix(c, vec3(0.84, 0.74, 1.0), smoothstep(0.65, 1.75, light));
  float alpha = (1.0 - exp(-light * 1.25)) * (0.67 + 0.23 * edge) * (1.0 - smoothstep(0.04, 1.1, y));
  float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584))));
  alpha += (grain - 0.5) * 0.065 * smoothstep(0.0, 0.16, alpha);
  fragColor = vec4(c, clamp(alpha, 0.0, 1.0));
}`;

function createLight(canvas) {
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: false, antialias: false, depth: false });
  if (!gl) return null;
  const program = gl.createProgram();
  if (!program) return null;
  const attach = (type, source) => {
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
  const time = gl.getUniformLocation(program, 'time');
  const power = gl.getUniformLocation(program, 'power');
  return {
    draw(t, energy) {
      gl.uniform1f(time, t);
      gl.uniform1f(power, energy);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.useProgram(null);
      gl.deleteProgram(program);
    }
  };
}

export default function ProCardLight() {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const link = canvas.parentElement;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let light;
    let visible = false;
    let frame = 0;
    let last = 0;
    let time = 0;
    let charge = 0;
    let energy = 0;
    let stopAt = 0;

    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const draw = now => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      charge *= Math.exp(-3.2 * dt);
      energy += (charge - energy) * (1 - Math.exp(-12 * dt));
      time += dt * (0.35 + energy * 0.36);
      light.draw(time, energy);
      frame = now < stopAt ? requestAnimationFrame(draw) : 0;
    };
    const sync = () => {
      if (!visible || reduced.matches || document.hidden) return stop();
      if (!link.matches(':hover, :focus-visible')) {
        stopAt = performance.now() + 340;
        return;
      }
      light ??= createLight(canvas);
      if (!light) return;
      stopAt = Infinity;
      charge = 1;
      if (!frame) {
        last = performance.now();
        draw(last);
      }
    };
    const lost = event => {
      event.preventDefault();
      stop();
      light = null;
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(canvas);
    const events = ['pointerenter', 'pointerleave', 'focus', 'blur'];
    events.forEach(event => link.addEventListener(event, sync));
    reduced.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', sync);
    return () => {
      stop();
      light?.dispose();
      observer.disconnect();
      events.forEach(event => link.removeEventListener(event, sync));
      reduced.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', sync);
    };
  }, []);

  return <canvas ref={ref} width={576} height={92} className="pro-card-cta-light" aria-hidden="true" />;
}

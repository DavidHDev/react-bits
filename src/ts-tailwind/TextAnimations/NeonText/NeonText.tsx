'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';

export type TubeLayout = 'single' | 'outline';
export type GlassShape = 'contour' | 'panel';

export interface NeonTextProps {
  text?: string;
  colors?: string | string[];
  fontFamily?: string;
  fontUrl?: string;
  fontWeight?: number | string;
  fontStyle?: string;
  letterSpacing?: number;
  lineHeight?: number;
  scale?: number;
  tubes?: TubeLayout;
  thickness?: number;
  brightness?: number;
  core?: number;
  glow?: number;
  spread?: number;
  plasma?: number;
  grain?: number;
  flicker?: number;
  faultyLetters?: number;
  on?: boolean;
  intro?: boolean;
  introDelay?: number;
  glass?: boolean;
  glassShape?: GlassShape;
  glassPadding?: number;
  glassColor?: string;
  glassOpacity?: number;
  interactive?: boolean;
  tilt?: number;
  clickable?: boolean;
  dpr?: number;
  className?: string;
  style?: CSSProperties;
}

type Point = [number, number];

interface Curve {
  points: Point[];
  closed: boolean;
  joints?: (Point | null)[];
  reach?: number;
}

interface Tracing {
  curves: { points: Point[]; closed: boolean; joined: [boolean, boolean]; letters: number[] }[];
  width: number;
  height: number;
  letters: number;
  circuits: number[];
}

interface TextLook {
  text: string;
  fontFamily: string;
  fontWeight: number | string;
  fontStyle: string;
  letterSpacing: number;
  lineHeight: number;
  tubes: TubeLayout;
  radius: number;
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

const splitGraphemes = (text: string): string[] => {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    return Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text), part => part.segment);
  }
  return Array.from(text);
};

const sweepRow = (
  grid: Float64Array,
  offset: number,
  length: number,
  f: Float64Array,
  v: Uint16Array,
  z: Float64Array
) => {
  v[0] = 0;
  z[0] = -1e20;
  z[1] = 1e20;
  f[0] = grid[offset];
  for (let q = 1, k = 0, s = 0; q < length; q++) {
    f[q] = grid[offset + q];
    const q2 = q * q;
    do {
      const r = v[k];
      s = (f[q] - f[r] + q2 - r * r) / (q - r) / 2;
    } while (s <= z[k] && --k > -1);
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = 1e20;
  }
  for (let q = 0, k = 0; q < length; q++) {
    while (z[k + 1] < q) k++;
    const r = v[k];
    grid[offset + q] = f[r] + (q - r) * (q - r);
  }
};

const signedDistance = (alpha: Uint8ClampedArray, width: number, height: number): Float32Array => {
  const size = width * height;
  const outer = new Float64Array(size);
  const inner = new Float64Array(size);
  for (let i = 0; i < size; i++) {
    const a = alpha[i * 4 + 3] / 255;
    if (a >= 1) {
      outer[i] = 0;
      inner[i] = 1e20;
    } else if (a <= 0) {
      outer[i] = 1e20;
      inner[i] = 0;
    } else {
      const d = 0.5 - a;
      outer[i] = d > 0 ? d * d : 0;
      inner[i] = d < 0 ? d * d : 0;
    }
  }
  const f = new Float64Array(width);
  const v = new Uint16Array(width);
  const z = new Float64Array(width + 1);
  for (const grid of [outer, inner]) {
    // Initial finite costs are below 1, so only the nearest site in each
    // direction can win in a column. Keep the fractional cost at that site.
    for (let x = 0; x < width; x++) {
      let site = -1;
      for (let y = 0, i = x; y < height; y++, i += width) {
        if (grid[i] < 1) site = y;
        else if (site >= 0) grid[i] = grid[site * width + x] + (y - site) * (y - site);
      }
      site = -1;
      for (let y = height - 1, i = y * width + x; y >= 0; y--, i -= width) {
        if (grid[i] < 1) site = y;
        else if (site >= 0) grid[i] = Math.min(grid[i], grid[site * width + x] + (y - site) * (y - site));
      }
    }
    for (let y = 0; y < height; y++) sweepRow(grid, y * width, width, f, v, z);
  }
  const field = new Float32Array(size);
  for (let i = 0; i < size; i++) field[i] = Math.sqrt(inner[i]) - Math.sqrt(outer[i]);
  return field;
};

const sampleField = (field: Float32Array, width: number, height: number, x: number, y: number) => {
  const cx = clamp(x, 0, width - 1.001);
  const cy = clamp(y, 0, height - 1.001);
  const ix = Math.floor(cx);
  const iy = Math.floor(cy);
  const fx = cx - ix;
  const fy = cy - iy;
  const i = iy * width + ix;
  return (
    (field[i] * (1 - fx) + field[i + 1] * fx) * (1 - fy) +
    (field[i + width] * (1 - fx) + field[i + width + 1] * fx) * fy
  );
};

const CELL_EDGES: number[][] = [
  [],
  [3, 2],
  [2, 1],
  [3, 1],
  [1, 0],
  [],
  [2, 0],
  [3, 0],
  [0, 3],
  [0, 2],
  [],
  [0, 1],
  [1, 3],
  [1, 2],
  [2, 3],
  []
];

const traceContours = (field: Float32Array, width: number, height: number, level: number): Point[][] => {
  const next = new Map<number, number>();
  const spots = new Map<number, Point>();
  const edgeOf = (x: number, y: number, side: number) => {
    if (side === 0) return (y * width + x) * 2;
    if (side === 2) return ((y + 1) * width + x) * 2;
    if (side === 3) return (y * width + x) * 2 + 1;
    return (y * width + x + 1) * 2 + 1;
  };
  const place = (x: number, y: number, side: number, key: number) => {
    if (spots.has(key)) return;
    const x0 = side === 1 ? x + 1 : x;
    const y0 = side === 2 ? y + 1 : y;
    const across = side === 0 || side === 2;
    const a = field[y0 * width + x0] - level;
    const b = (across ? field[y0 * width + x0 + 1] : field[(y0 + 1) * width + x0]) - level;
    const t = clamp(a / (a - b), 0, 1);
    spots.set(key, across ? [x0 + t, y0] : [x0, y0 + t]);
  };
  const link = (x: number, y: number, from: number, to: number) => {
    const a = edgeOf(x, y, from);
    const b = edgeOf(x, y, to);
    place(x, y, from, a);
    place(x, y, to, b);
    next.set(a, b);
  };
  for (let y = 0; y < height - 1; y++) {
    for (let x = 0; x < width - 1; x++) {
      const i = y * width + x;
      const kind =
        (field[i] > level ? 8 : 0) |
        (field[i + 1] > level ? 4 : 0) |
        (field[i + width + 1] > level ? 2 : 0) |
        (field[i + width] > level ? 1 : 0);
      if (kind === 0 || kind === 15) continue;
      if (kind === 5 || kind === 10) {
        const joined = (field[i] + field[i + 1] + field[i + width] + field[i + width + 1]) / 4 > level;
        if (kind === 5) {
          link(x, y, joined ? 3 : 3, joined ? 0 : 2);
          link(x, y, 1, joined ? 2 : 0);
        } else {
          link(x, y, 0, joined ? 1 : 3);
          link(x, y, 2, joined ? 3 : 1);
        }
        continue;
      }
      const [from, to] = CELL_EDGES[kind];
      link(x, y, from, to);
    }
  }
  const loops: Point[][] = [];
  while (next.size) {
    const start = next.keys().next().value as number;
    const loop: Point[] = [];
    let at: number | undefined = start;
    while (at !== undefined && next.has(at)) {
      loop.push(spots.get(at) as Point);
      const to: number = next.get(at) as number;
      next.delete(at);
      at = to;
    }
    if (loop.length > 8) loops.push(loop);
  }
  return loops;
};

const NEIGHBOURS = [
  [0, -1],
  [1, -1],
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1]
];

const thin = (field: Float32Array, width: number, height: number): Uint8Array => {
  const ink = new Uint8Array(width * height);
  let active: number[] = [];
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      if (field[i] > 0) {
        ink[i] = 1;
        active.push(i);
      }
    }
  }
  const around = NEIGHBOURS.map(([dx, dy]) => dy * width + dx);
  const ring = new Uint8Array(8);
  let changed = true;
  while (changed) {
    changed = false;
    for (let phase = 0; phase < 2; phase++) {
      const drop: number[] = [];
      for (const i of active) {
        let count = 0;
        let turns = 0;
        for (let k = 0; k < 8; k++) {
          ring[k] = ink[i + around[k]];
          count += ring[k];
        }
        if (count < 2 || count > 6) continue;
        for (let k = 0; k < 8; k++) if (!ring[k] && ring[(k + 1) & 7]) turns++;
        if (turns !== 1) continue;
        const a = phase ? ring[0] * ring[2] * ring[6] : ring[0] * ring[2] * ring[4];
        const b = phase ? ring[0] * ring[4] * ring[6] : ring[2] * ring[4] * ring[6];
        if (!a && !b) drop.push(i);
      }
      if (drop.length) {
        changed = true;
        for (const i of drop) ink[i] = 0;
        active = active.filter(i => ink[i]);
      }
    }
  }
  for (const i of active) {
    const [n, , e, , s, , w] = around.map(step => ink[i + step]);
    const ne = ink[i + around[1]];
    const se = ink[i + around[3]];
    const sw = ink[i + around[5]];
    const nw = ink[i + around[7]];
    if (
      (n && e && !sw && !s && !w) ||
      (e && s && !nw && !n && !w) ||
      (s && w && !ne && !n && !e) ||
      (w && n && !se && !s && !e)
    ) {
      ink[i] = 0;
    }
  }
  return ink;
};

interface Strand {
  from: number;
  to: number;
  points: Point[];
}

const lengthOf = (points: Point[]) => {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  }
  return total;
};

const cutStart = (points: Point[], amount: number): Point[] => {
  let left = amount;
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1];
    const [bx, by] = points[i];
    const step = Math.hypot(bx - ax, by - ay);
    if (step > left) {
      const t = left / step;
      return [[ax + (bx - ax) * t, ay + (by - ay) * t], ...points.slice(i)];
    }
    left -= step;
  }
  return points.slice(-1);
};

const pointAt = (points: Point[], amount: number): Point => cutStart(points, amount)[0];

const reversed = (points: Point[]) => points.slice().reverse();

const buildStrands = (field: Float32Array, width: number, height: number) => {
  const ink = thin(field, width, height);
  const around = NEIGHBOURS.map(([dx, dy]) => dy * width + dx);
  const degree = (i: number) => around.reduce((sum, step) => sum + ink[i + step], 0);
  const nodeOf = new Int32Array(width * height).fill(-1);
  const nodes: Point[] = [];
  const pixels: number[] = [];
  for (let i = 0; i < ink.length; i++) if (ink[i]) pixels.push(i);
  for (const start of pixels) {
    if (nodeOf[start] >= 0 || degree(start) < 3) continue;
    const id = nodes.length;
    const stack = [start];
    nodeOf[start] = id;
    let sx = 0;
    let sy = 0;
    let count = 0;
    while (stack.length) {
      const i = stack.pop() as number;
      sx += i % width;
      sy += Math.floor(i / width);
      count++;
      for (const step of around) {
        const j = i + step;
        if (ink[j] && nodeOf[j] < 0 && degree(j) >= 3) {
          nodeOf[j] = id;
          stack.push(j);
        }
      }
    }
    nodes.push([sx / count, sy / count]);
  }
  const used = new Uint8Array(width * height);
  const spot = (i: number): Point => [i % width, Math.floor(i / width)];
  const strands: Strand[] = [];
  const loops: Point[][] = [];
  const walk = (first: number, from: number) => {
    const points: Point[] = from >= 0 ? [nodes[from]] : [];
    let at = first;
    let to = -1;
    for (;;) {
      used[at] = 1;
      points.push(spot(at));
      let forward = -1;
      let hub = -1;
      for (const step of around) {
        const j = at + step;
        if (!ink[j]) continue;
        if (nodeOf[j] >= 0) {
          if (nodeOf[j] !== from || points.length > 4) hub = nodeOf[j];
        } else if (!used[j]) forward = forward < 0 ? j : forward;
      }
      if (hub >= 0 && (forward < 0 || points.length > 2)) {
        to = hub;
        points.push(nodes[hub]);
        break;
      }
      if (forward < 0) break;
      at = forward;
    }
    return { from, to, points };
  };
  for (const i of pixels) {
    if (nodeOf[i] < 0) continue;
    for (const step of around) {
      const j = i + step;
      if (ink[j] && nodeOf[j] < 0 && !used[j]) strands.push(walk(j, nodeOf[i]));
    }
  }
  for (const i of pixels) if (nodeOf[i] < 0 && !used[i] && degree(i) <= 1) strands.push(walk(i, -1));
  for (const i of pixels) if (nodeOf[i] < 0 && !used[i]) loops.push(walk(i, -1).points);
  return { nodes, strands, loops };
};

const centerlines = (field: Float32Array, width: number, height: number, radius: number): Curve[] => {
  const { nodes, strands, loops } = buildStrands(field, width, height);
  const depth = ([x, y]: Point) => sampleField(field, width, height, x, y);
  const curves: Curve[] = loops.filter(points => points.length > 4).map(points => ({ points, closed: true }));
  let edges = strands.slice();
  const incident = (node: number) =>
    edges.flatMap(edge => {
      const list: { edge: Strand; start: boolean }[] = [];
      if (edge.from === node) list.push({ edge, start: true });
      if (edge.to === node) list.push({ edge, start: false });
      return list;
    });
  const join = (node: number) => {
    const ends = incident(node);
    if (ends.length !== 2 || ends[0].edge === ends[1].edge) return;
    const [a, b] = ends;
    const first = a.start ? reversed(a.edge.points) : a.edge.points;
    const second = b.start ? b.edge.points : reversed(b.edge.points);
    const merged = {
      from: a.start ? a.edge.to : a.edge.from,
      to: b.start ? b.edge.to : b.edge.from,
      points: [...first, ...second.slice(1)]
    };
    edges = edges.filter(edge => edge !== a.edge && edge !== b.edge);
    edges.push(merged);
  };
  for (let round = 0; round < 3; round++) {
    const arms = edges.flatMap(edge => {
      if (edge.from >= 0 === edge.to >= 0) return [];
      const base = nodes[edge.from >= 0 ? edge.from : edge.to];
      const tip = edge.from >= 0 ? edge.points[edge.points.length - 1] : edge.points[0];
      const deep = depth(base);
      const size = lengthOf(edge.points);
      if (size >= Math.max(deep * 1.55 + 1, deep + radius * 1.5)) return [];
      const span = Math.hypot(tip[0] - base[0], tip[1] - base[1]) || 1;
      return [{ edge, base, deep, size, x: (tip[0] - base[0]) / span, y: (tip[1] - base[1]) / span }];
    });
    const spurs = arms
      .filter(
        a =>
          a.size < a.deep * 1.1 ||
          !arms.some(
            b =>
              b !== a &&
              b.size > b.deep * 1.1 &&
              a.x * b.x + a.y * b.y < -0.9 &&
              Math.hypot(a.base[0] - b.base[0], a.base[1] - b.base[1]) < a.deep
          )
      )
      .map(arm => arm.edge);
    if (!spurs.length) break;
    edges = edges.filter(edge => !spurs.includes(edge));
    for (let node = 0; node < nodes.length; node++) join(node);
  }
  for (;;) {
    const short = edges.find(
      edge =>
        edge.from >= 0 &&
        edge.to >= 0 &&
        edge.from !== edge.to &&
        lengthOf(edge.points) < Math.max(depth(nodes[edge.from]), depth(nodes[edge.to])) * 1.5
    );
    if (!short) break;
    const { from, to } = short;
    nodes[from] = [(nodes[from][0] + nodes[to][0]) / 2, (nodes[from][1] + nodes[to][1]) / 2];
    edges = edges.filter(edge => edge !== short);
    for (const edge of edges) {
      if (edge.from === to) edge.from = from;
      if (edge.to === to) edge.to = from;
    }
  }
  const trimEnd = (points: Point[]) => {
    const total = lengthOf(points);
    const thick = depth(pointAt(points, total * 0.5));
    const back = Math.min(total * 0.3, thick * 1.1);
    const cut = cutStart(points, back);
    const ahead = pointAt(cut, Math.min(lengthOf(cut) * 0.5, Math.max(thick * 1.6, 5)));
    const dx = cut[0][0] - ahead[0];
    const dy = cut[0][1] - ahead[1];
    const span = Math.hypot(dx, dy) || 1;
    const reach = Math.min(radius, thick * 0.9);
    let far = 0;
    while (
      far < thick * 4 &&
      depth([cut[0][0] + (dx / span) * (far + 1), cut[0][1] + (dy / span) * (far + 1)]) > reach
    ) {
      far++;
    }
    return far > 0 ? [[cut[0][0] + (dx / span) * far, cut[0][1] + (dy / span) * far] as Point, ...cut] : cut;
  };
  for (const edge of edges) {
    if (edge.from < 0) edge.points = trimEnd(edge.points);
    if (edge.to < 0) edge.points = reversed(trimEnd(reversed(edge.points)));
  }
  type Link = { edge: Strand; start: boolean };
  const partner = new Map<string, Link>();
  const jointOf = new Map<string, Point>();
  let widest = radius;
  const ids = new Map(edges.map((edge, index) => [edge, index] as [Strand, number]));
  const keyOf = (link: Link) => `${ids.get(link.edge)}${link.start ? 's' : 'e'}`;
  for (let node = 0; node < nodes.length; node++) {
    const ends = incident(node);
    if (ends.length < 2) continue;
    const reach = Math.max(depth(nodes[node]), 2);
    widest = Math.max(widest, reach);
    const rays = ends.map(link => {
      const points = link.start ? link.edge.points : reversed(link.edge.points);
      const total = lengthOf(points);
      const near = pointAt(points, Math.min(reach * 0.9, total * 0.3));
      const far = pointAt(points, Math.min(reach * 2.6, total * 0.7));
      const size = Math.hypot(far[0] - near[0], far[1] - near[1]) || 1;
      return { link, x: (far[0] - near[0]) / size, y: (far[1] - near[1]) / size, total };
    });
    const pairs: [number, number, number][] = [];
    for (let a = 0; a < rays.length; a++) {
      for (let b = a + 1; b < rays.length; b++) pairs.push([rays[a].x * rays[b].x + rays[a].y * rays[b].y, a, b]);
    }
    pairs.sort((p, q) => p[0] - q[0]);
    const taken = new Set<number>();
    for (const [dot, a, b] of pairs) {
      if (taken.has(a) || taken.has(b) || (dot > -0.35 && rays.length > 2)) continue;
      taken.add(a);
      taken.add(b);
      partner.set(keyOf(rays[a].link), rays[b].link);
      partner.set(keyOf(rays[b].link), rays[a].link);
    }
    for (const { link, total } of rays) {
      const paired = partner.has(keyOf(link));
      if (!paired) jointOf.set(keyOf(link), nodes[node]);
      const amount = Math.min(reach * 0.85, total * 0.45);
      if (link.start) link.edge.points = cutStart(link.edge.points, amount);
      else link.edge.points = reversed(cutStart(reversed(link.edge.points), amount));
    }
  }
  const done = new Set<Strand>();
  for (const seed of edges) {
    if (done.has(seed)) continue;
    let link: Link = { edge: seed, start: true };
    const visited = new Set<Strand>([seed]);
    let closed = false;
    for (;;) {
      const before = partner.get(keyOf(link));
      if (!before) break;
      if (visited.has(before.edge)) {
        closed = true;
        break;
      }
      visited.add(before.edge);
      link = { edge: before.edge, start: !before.start };
    }
    const points: Point[] = [];
    const head = jointOf.get(keyOf(link)) || null;
    let tail: Point | null = null;
    let at: Link | undefined = link;
    while (at && !done.has(at.edge)) {
      done.add(at.edge);
      points.push(...(at.start ? at.edge.points : reversed(at.edge.points)));
      const exit: string = keyOf({ edge: at.edge, start: !at.start });
      tail = jointOf.get(exit) || null;
      at = partner.get(exit);
    }
    curves.push({ points, closed, joints: closed ? undefined : [head, tail], reach: widest });
  }
  return curves;
};

const resample = (points: Point[], closed: boolean, step: number): Point[] => {
  const path = closed ? [...points, points[0]] : points;
  const total = lengthOf(path);
  const count = Math.max(closed ? 8 : 3, Math.round(total / step));
  const result: Point[] = [];
  let i = 1;
  let walked = 0;
  let size = Math.hypot(path[1][0] - path[0][0], path[1][1] - path[0][1]);
  for (let k = 0; k < (closed ? count : count + 1); k++) {
    const goal = (total * k) / count;
    while (walked + size < goal && i < path.length - 1) {
      walked += size;
      i++;
      size = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
    }
    const t = size > 0 ? clamp((goal - walked) / size, 0, 1) : 0;
    result.push([
      path[i - 1][0] + (path[i][0] - path[i - 1][0]) * t,
      path[i - 1][1] + (path[i][1] - path[i - 1][1]) * t
    ]);
  }
  return result;
};

const relax = (points: Point[], closed: boolean, sigma: number): Point[] => {
  const half = Math.max(1, Math.ceil(sigma * 2.6));
  const weights = Array.from({ length: half * 2 + 1 }, (_, i) => Math.exp(-((i - half) ** 2) / (2 * sigma * sigma)));
  const count = points.length;
  const read = (list: Point[], i: number): Point => {
    if (closed) return list[((i % count) + count) % count];
    if (i < 0) {
      const mirror = list[Math.min(-i, count - 1)];
      return [2 * list[0][0] - mirror[0], 2 * list[0][1] - mirror[1]];
    }
    if (i >= count) {
      const mirror = list[Math.max(2 * count - 2 - i, 0)];
      return [2 * list[count - 1][0] - mirror[0], 2 * list[count - 1][1] - mirror[1]];
    }
    return list[i];
  };
  const blur = (list: Point[]) =>
    list.map((_, i): Point => {
      let x = 0;
      let y = 0;
      let sum = 0;
      for (let k = -half; k <= half; k++) {
        const p = read(list, i + k);
        const w = weights[k + half];
        x += p[0] * w;
        y += p[1] * w;
        sum += w;
      }
      return [x / sum, y / sum];
    });
  const once = blur(points);
  const twice = blur(once);
  return once.map((p, i): Point => [p[0] + (p[0] - twice[i][0]) * 0.9, p[1] + (p[1] - twice[i][1]) * 0.9]);
};

const plugHoles = (field: Float32Array, width: number, limit: number) => {
  const seen = new Uint8Array(field.length);
  for (let i = 0; i < field.length; i++) {
    if (field[i] > 0 || seen[i]) continue;
    const pool = [i];
    seen[i] = 1;
    for (let k = 0; k < pool.length; k++) {
      const at = pool[k];
      for (const step of [-1, 1, -width, width]) {
        const next = at + step;
        if (next >= 0 && next < field.length && field[next] <= 0 && !seen[next]) {
          seen[next] = 1;
          pool.push(next);
        }
      }
    }
    if (pool.length < limit) for (const at of pool) field[at] = 1;
  }
};

const isScript = (font: string): boolean => {
  const canvas = document.createElement('canvas');
  canvas.width = 260;
  canvas.height = 120;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return false;
  context.font = font;
  context.fillText('nun', 30, 78);
  const { data } = context.getImageData(0, 0, 260, 120);
  let start = -1;
  let gaps = 0;
  let last = -1;
  for (let x = 0; x < 260; x++) {
    let inked = false;
    for (let y = 0; y < 120 && !inked; y++) inked = data[(y * 260 + x) * 4 + 3] > 100;
    if (!inked) continue;
    if (start < 0) start = x;
    else if (x - last > 1) gaps++;
    last = x;
  }
  return start >= 0 && gaps === 0;
};

const weld = (curves: Curve[], radius: number, loose: number): [number, number][] => {
  const snapshot = curves.map(curve => curve.points);
  const links: [number, number][] = [];
  curves.forEach((curve, id) => {
    if (curve.closed || lengthOf(curve.points) < radius * 2) return;
    const joints = curve.joints || [null, null];
    curve.joints = [0, 1].map(side => {
      const joint = joints[side];
      const points = side ? reversed(curve.points) : curve.points;
      const [ex, ey] = points[0];
      const inner = points[Math.min(4, points.length - 1)];
      const size = Math.hypot(ex - inner[0], ey - inner[1]) || 1;
      const dx = (ex - inner[0]) / size;
      const dy = (ey - inner[1]) / size;
      const limit = joint ? (curve.reach || 1) * 3.2 : loose;
      let goal = joint;
      let owner = -1;
      let spot = -1;
      let best = Infinity;
      const strict = !joint;
      snapshot.forEach((other, k) => {
        const own = Math.ceil((radius * 7) / Math.max(size / 4, 0.5));
        const from = k === id && !side ? own : 0;
        const to = k === id && side ? other.length - own : other.length;
        for (let i = from; i < to; i++) {
          const qx = other[i][0] - ex;
          const qy = other[i][1] - ey;
          const away = Math.hypot(qx, qy);
          if (away > limit || (strict && away > radius * 1.6 && qx * dx + qy * dy < away * 0.6)) continue;
          const cost = away + Math.abs(qx * dy - qy * dx) * 1.5 + (qx * dx + qy * dy < 0 ? away : 0);
          if (cost < best) {
            best = cost;
            goal = other[i];
            owner = k;
            spot = i;
          }
        }
      });
      if (!goal) return null;
      let ax = dx;
      let ay = dy;
      if (owner >= 0) {
        links.push([id, owner]);
        const other = snapshot[owner];
        const back = other[Math.max(0, spot - 2)];
        const ahead = other[Math.min(other.length - 1, spot + 2)];
        const span = Math.hypot(ahead[0] - back[0], ahead[1] - back[1]) || 1;
        const tx = (ahead[0] - back[0]) / span;
        const ty = (ahead[1] - back[1]) / span;
        const dot = tx * dx + ty * dy;
        const flow = clamp((Math.abs(dot) - 0.25) / 0.6, 0, 1);
        const heading = Math.sign(dot) || 1;
        ax = dx * (1 - flow) + tx * heading * flow;
        ay = dy * (1 - flow) + ty * heading * flow;
        let slide = flow * radius * 3.2;
        while (slide > 0 && other[spot + heading]) {
          slide -= Math.hypot(other[spot + heading][0] - other[spot][0], other[spot + heading][1] - other[spot][1]);
          spot += heading;
        }
        goal = other[spot];
      }
      const gap = Math.hypot(goal[0] - ex, goal[1] - ey);
      if (gap < 0.5) return goal;
      const count = Math.max(3, Math.ceil(gap / 2));
      const target = goal;
      const bridge = Array.from({ length: count }, (_, i): Point => {
        const t = 1 - i / count;
        const u = 1 - t;
        const a = u * u * u;
        const b = 3 * u * u * t;
        const c = 3 * u * t * t;
        const d = t * t * t;
        const pull = gap / 3;
        return [
          ex * a + (ex + dx * pull) * b + (target[0] - ax * pull) * c + target[0] * d,
          ey * a + (ey + dy * pull) * b + (target[1] - ay * pull) * c + target[1] * d
        ];
      });
      const joined = [...bridge, ...points];
      curve.points = side ? reversed(joined) : joined;
      return target;
    });
  });
  return links;
};

const MAX_TRACE_PIXELS = 1100000;
const TRACE_SIZE = 200;

const traceText = (look: TextLook): Tracing | null => {
  const lines = look.text.split('\n').map(splitGraphemes);
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context || !lines.some(line => line.some(mark => mark.trim()))) return null;
  const fontAt = (size: number) => `${look.fontStyle} ${look.fontWeight} ${size}px ${look.fontFamily}`;
  const measure = (size: number) => {
    context.font = fontAt(size);
    return lines.map(line => {
      const starts: number[] = [];
      let joined = '';
      for (const mark of line) {
        const alone = context.measureText(mark).width;
        joined += mark;
        starts.push(
          context.measureText(joined).width - alone + (starts.length ? starts.length * look.letterSpacing * size : 0)
        );
      }
      const box = context.measureText(joined);
      return {
        starts,
        joined,
        width: box.width + Math.max(0, line.length - 1) * look.letterSpacing * size,
        left: Math.max(0, box.actualBoundingBoxLeft),
        right: Math.max(0, box.actualBoundingBoxRight - box.width),
        up: box.actualBoundingBoxAscent,
        down: box.actualBoundingBoxDescent
      };
    });
  };
  const layoutAt = (size: number) => {
    const rows = measure(size);
    const pad = Math.ceil(size * 0.12 + look.radius * size * 4);
    const widest = Math.max(...rows.map(row => row.width + row.left + row.right));
    const gap = size * look.lineHeight;
    const top = Math.max(rows[0].up, 0);
    const bottom = Math.max(rows[rows.length - 1].down, 0);
    return {
      rows,
      pad,
      gap,
      top,
      widest,
      width: Math.ceil(widest + pad * 2),
      height: Math.ceil(top + bottom + gap * (rows.length - 1) + pad * 2)
    };
  };
  let size = TRACE_SIZE;
  let layout = layoutAt(size);
  const shrink = Math.sqrt(MAX_TRACE_PIXELS / (layout.width * layout.height));
  if (shrink < 1) {
    size = Math.max(24, Math.floor(size * shrink));
    layout = layoutAt(size);
  }
  const { width, height, rows, pad, gap, top, widest } = layout;
  canvas.width = width;
  canvas.height = height;
  context.font = fontAt(size);
  context.fillStyle = '#fff';
  const spans: { letter: number; from: number; to: number; row: number }[] = [];
  let letters = 0;
  rows.forEach((row, index) => {
    const x = pad + row.left + (widest - row.width - row.left - row.right) / 2;
    const y = pad + top + gap * index;
    if (look.letterSpacing) lines[index].forEach((mark, i) => context.fillText(mark, x + row.starts[i], y));
    else context.fillText(row.joined, x, y);
    lines[index].forEach((mark, i) => {
      if (!mark.trim()) return;
      const end = i + 1 < row.starts.length ? row.starts[i + 1] : row.width;
      spans.push({ letter: letters++, from: x + row.starts[i], to: x + end, row: y - size * 0.35 });
    });
  });
  const field = signedDistance(context.getImageData(0, 0, width, height).data, width, height);
  const radius = look.radius * size;
  const step = Math.max(1, radius * 0.4);
  const found: Curve[] = [];
  const add = (curve: Curve, strength: number) => {
    if (curve.points.length < 2) return;
    const total = lengthOf(curve.points) + (curve.closed ? 1 : 0);
    if (total < radius * (curve.closed ? 13 : 2.4)) {
      if (!curve.closed && curve.joints?.some(joint => joint)) return;
      const middle: Point = curve.closed
        ? [
            curve.points.reduce((sum, p) => sum + p[0], 0) / curve.points.length,
            curve.points.reduce((sum, p) => sum + p[1], 0) / curve.points.length
          ]
        : pointAt(curve.points, total / 2);
      const reach = radius * 0.3;
      found.push({
        points: resample(
          [
            [middle[0] - reach, middle[1]],
            [middle[0] + reach, middle[1]]
          ],
          false,
          step
        ),
        closed: false,
        joints: [middle, middle]
      });
      return;
    }
    const even = resample(curve.points, curve.closed, step);
    const smooth = relax(even, curve.closed, Math.min((strength * radius) / step, even.length / 6));
    found.push({ ...curve, points: resample(smooth, curve.closed, step) });
  };
  const ridge = () => {
    const widths: number[] = [];
    for (let i = width + 1; i < field.length - width - 1; i += 3) {
      const d = field[i];
      if (d > 0.7 && d >= field[i - 1] && d >= field[i + 1] && d >= field[i - width] && d >= field[i + width])
        widths.push(d);
    }
    widths.sort((a, b) => a - b);
    return widths[Math.floor(widths.length * 0.6)] || radius;
  };
  if (look.tubes === 'single') {
    plugHoles(field, width, Math.min(radius * radius * 0.8, 20));
    centerlines(field, width, height, radius).forEach(curve => add(curve, 1.5));
  } else {
    const deep = ridge();
    const level = Math.min(radius * 1.05, deep - radius * 1.35);
    traceContours(field, width, height, level).forEach(points => add({ points, closed: true }, 1.1));
  }
  const script = isScript(fontAt(64));
  const links = weld(found, radius, script ? Math.max(radius * 2.3, radius + size * 0.095) : radius * 2.3);
  const scale = 1 / size;
  const curves = found.map(({ points, closed, joints }) => {
    let x = 0;
    let y = 0;
    for (const p of points) {
      x += p[0] / points.length;
      y += p[1] / points.length;
    }
    let own = spans[0];
    let best = Infinity;
    for (const span of spans) {
      const away = Math.max(span.from - x, x - span.to, 0) + Math.abs(span.row - y) * 0.6;
      if (away < best) {
        best = away;
        own = span;
      }
    }
    const xs = points.map(p => p[0]);
    const low = Math.min(...xs);
    const high = Math.max(...xs);
    const crossed = spans.filter(
      span => span.row === own.row && (span.from + span.to) / 2 > low && (span.from + span.to) / 2 < high
    );
    const band = size * 0.13;
    const letterAt = (px: number) => {
      if (crossed.length < 2) return own.letter;
      let value = crossed[0].letter;
      for (let i = 1; i < crossed.length; i++) {
        const edge = (crossed[i - 1].to + crossed[i].from) / 2;
        const t = clamp((px - edge) / (band * 2) + 0.5, 0, 1);
        value += t * t * (3 - 2 * t);
      }
      return value;
    };
    return {
      points: points.map((p): Point => [(p[0] + 0.5) * scale, (p[1] + 0.5) * scale]),
      closed,
      joined: [!!joints?.[0], !!joints?.[1]] as [boolean, boolean],
      letters: xs.map(letterAt)
    };
  });
  if (!curves.length) return null;
  const parent = Array.from({ length: letters }, (_, i) => i);
  const rootOf = (i: number): number => (parent[i] === i ? i : (parent[i] = rootOf(parent[i])));
  const unite = (a: number, b: number) => {
    const [x, y] = [rootOf(a), rootOf(b)];
    parent[Math.max(x, y)] = Math.min(x, y);
  };
  curves.forEach(curve => {
    const low = Math.round(Math.min(...curve.letters));
    const high = Math.round(Math.max(...curve.letters));
    for (let i = low; i < high; i++) unite(i, i + 1);
  });
  links.forEach(([a, b]) => unite(Math.round(curves[a].letters[0]), Math.round(curves[b].letters[0])));
  if (script) {
    const touching = (radius * 3 * scale) ** 2;
    for (let a = 0; a < curves.length; a++) {
      for (let b = a + 1; b < curves.length; b++) {
        const near = curves[a].points.some((p, i) =>
          i % 3 ? false : curves[b].points.some(q => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 < touching)
        );
        if (near) unite(Math.round(curves[a].letters[0]), Math.round(curves[b].letters[0]));
      }
    }
  }
  const roots = [...new Set(parent.map((_, i) => rootOf(i)))].sort((a, b) => a - b);
  const circuits = parent.map((_, i) => roots.indexOf(rootOf(i)));
  return { curves, width: width * scale, height: height * scale, letters, circuits };
};

const roomyRadius = (tracing: Tracing, radius: number): number => {
  const reach = radius * 2.2;
  const cell = reach;
  const grid = new Map<string, [number, number, number][]>();
  tracing.curves.forEach(({ points }, id) =>
    points.forEach(([x, y]) => {
      const key = `${Math.floor(x / cell)},${Math.floor(y / cell)}`;
      const list = grid.get(key);
      if (list) list.push([x, y, id]);
      else grid.set(key, [[x, y, id]]);
    })
  );
  const gaps: number[] = [];
  tracing.curves.forEach(({ points }, id) =>
    points.forEach(([x, y]) => {
      const kx = Math.floor(x / cell);
      const ky = Math.floor(y / cell);
      let gap = Infinity;
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          for (const [px, py, other] of grid.get(`${kx + ox},${ky + oy}`) || []) {
            if (other !== id) gap = Math.min(gap, Math.hypot(px - x, py - y));
          }
        }
      }
      gaps.push(gap);
    })
  );
  gaps.sort((a, b) => a - b);
  return Math.min(radius, gaps[Math.floor(gaps.length * 0.35)] / 2.2);
};

const letterShapes = (look: Omit<TextLook, 'radius'>): string => {
  const context = document.createElement('canvas').getContext('2d');
  if (!context) return 'none';
  context.font = `${look.fontStyle} ${look.fontWeight} 100px ${look.fontFamily}`;
  return splitGraphemes(look.text)
    .map(mark => {
      const box = context.measureText(mark);
      return [box.width, box.actualBoundingBoxLeft, box.actualBoundingBoxAscent, box.actualBoundingBoxDescent].map(n =>
        n.toFixed(1)
      );
    })
    .join('|');
};

type Vec3 = [number, number, number];

interface SignMesh {
  data: Float32Array;
  index: Uint32Array;
  letters: number;
  circuits: number[];
  width: number;
  height: number;
}

interface Sheet {
  field: Float32Array;
  width: number;
  height: number;
  halfX: number;
  halfY: number;
  reachX: number;
  reachY: number;
}

const TUBE_STRIDE = 10;

const boundsOf = (tracing: Tracing) => {
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { points } of tracing.curves) {
    for (const [x, y] of points) {
      box[0] = Math.min(box[0], x);
      box[1] = Math.min(box[1], y);
      box[2] = Math.max(box[2], x);
      box[3] = Math.max(box[3], y);
    }
  }
  return box;
};

const buildSign = (tracing: Tracing, radius: number): SignMesh => {
  const box = boundsOf(tracing);
  const cx = (box[0] + box[2]) / 2;
  const cy = (box[1] + box[3]) / 2;
  const sides = radius > 0.02 ? 24 : 18;
  const capSteps = 7;
  const data: number[] = [];
  const index: number[] = [];
  const ring = Array.from({ length: sides }, (_, i) => {
    const angle = (i / sides) * Math.PI * 2;
    return [Math.cos(angle), Math.sin(angle)];
  });
  tracing.curves.forEach(({ points, closed, joined, letters }, id) => {
    const path = points.map(([x, y]): Point => [x - cx, cy - y]);
    const last = path.length - 1;
    const direction = (i: number): Point => {
      const a = path[closed ? (i + path.length - 1) % path.length : Math.max(0, i - 1)];
      const b = path[closed ? (i + 1) % path.length : Math.min(last, i + 1)];
      const size = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [(b[0] - a[0]) / size, (b[1] - a[1]) / size];
    };
    const travelled = [0];
    for (let i = 1; i <= last; i++) {
      travelled.push(travelled[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    }
    const total = travelled[last];
    const seed = (id * 0.618034) % 1;
    const start = data.length / TUBE_STRIDE;
    let rows = 0;
    const addRing = (i: number, tangent: Point, lean: number) => {
      const [tx, ty] = tangent;
      const flat = Math.cos(lean);
      const push = Math.sin(lean);
      for (const [c, s] of ring) {
        const nx = -ty * c * flat + tx * push;
        const ny = tx * c * flat + ty * push;
        const nz = s * flat;
        data.push(
          path[i][0] + nx * radius,
          path[i][1] + ny * radius,
          nz * radius,
          nx,
          ny,
          nz,
          closed ? Math.abs(travelled[i] - total / 2) : travelled[i],
          closed ? 9 : Math.min(joined[0] ? 9 : travelled[i], joined[1] ? 9 : total - travelled[i]),
          letters[i],
          seed
        );
      }
      if (rows) {
        const base = start + (rows - 1) * sides;
        for (let k = 0; k < sides; k++) {
          const a = base + k;
          const b = base + ((k + 1) % sides);
          index.push(a, b, a + sides, b, b + sides, a + sides);
        }
      }
      rows++;
    };
    if (!closed) {
      const head = direction(0);
      for (let k = 0; k < capSteps; k++) addRing(0, head, -(1 - k / capSteps) * Math.PI * 0.5);
    }
    let kept = -99;
    let heading = direction(0);
    for (let i = 0; i <= last; i++) {
      const tangent = direction(i);
      const turned = tangent[0] * heading[0] + tangent[1] * heading[1] < 0.9995;
      if (i === 0 || i === last || turned || i - kept > 8) {
        addRing(i, tangent, 0);
        kept = i;
        heading = tangent;
      }
    }
    if (closed) addRing(0, direction(0), 0);
    else {
      const tail = direction(last);
      for (let k = 1; k <= capSteps; k++) addRing(last, tail, (k / capSteps) * Math.PI * 0.5);
    }
  });
  return {
    data: new Float32Array(data),
    index: new Uint32Array(index),
    letters: tracing.letters,
    circuits: tracing.circuits,
    width: box[2] - box[0] + radius * 2,
    height: box[3] - box[1] + radius * 2
  };
};

const fillOutside = (solid: Uint8Array, width: number, height: number) => {
  const open = new Uint8Array(solid.length);
  const stack: number[] = [];
  const visit = (i: number) => {
    if (!solid[i] && !open[i]) {
      open[i] = 1;
      stack.push(i);
    }
  };
  for (let x = 0; x < width; x++) {
    visit(x);
    visit((height - 1) * width + x);
  }
  for (let y = 0; y < height; y++) {
    visit(y * width);
    visit(y * width + width - 1);
  }
  while (stack.length) {
    const i = stack.pop() as number;
    const x = i % width;
    if (x > 0) visit(i - 1);
    if (x < width - 1) visit(i + 1);
    if (i >= width) visit(i - width);
    if (i < solid.length - width) visit(i + width);
  }
  return open;
};

const countPieces = (inside: Uint8Array, width: number) => {
  const seen = new Uint8Array(inside.length);
  let pieces = 0;
  for (let i = 0; i < inside.length; i++) {
    if (!inside[i] || seen[i]) continue;
    pieces++;
    const stack = [i];
    seen[i] = 1;
    while (stack.length) {
      const at = stack.pop() as number;
      for (const step of [-1, 1, -width, width]) {
        const next = at + step;
        if (next >= 0 && next < inside.length && inside[next] && !seen[next]) {
          seen[next] = 1;
          stack.push(next);
        }
      }
    }
  }
  return pieces;
};

const distanceOf = (inside: Uint8Array, width: number, height: number) => {
  const alpha = new Uint8ClampedArray(inside.length * 4);
  for (let i = 0; i < inside.length; i++) alpha[i * 4 + 3] = inside[i] ? 255 : 0;
  return signedDistance(alpha, width, height);
};

const softenField = (field: Float32Array, width: number, height: number, passes: number) => {
  let from: Float32Array = field;
  let to: Float32Array = new Float32Array(field.length);
  for (let pass = 0; pass < passes * 2; pass++) {
    const step = pass % 2 ? width : 1;
    for (let i = 0; i < from.length; i++) {
      const x = i % width;
      const y = (i - x) / width;
      const edge = pass % 2 ? y < 2 || y > height - 3 : x < 2 || x > width - 3;
      to[i] = edge
        ? from[i]
        : (from[i - 2 * step] + from[i + 2 * step] + 4 * (from[i - step] + from[i + step]) + 6 * from[i]) / 16;
    }
    [from, to] = [to, from];
  }
  return from;
};

const cutSheet = (tracing: Tracing, radius: number, padding: number, shape: GlassShape): Sheet | null => {
  const box = boundsOf(tracing);
  const wide = box[2] - box[0];
  const tall = box[3] - box[1];
  const margin = padding * 3 + radius + 0.12;
  const spanX = wide + margin * 2;
  const spanY = tall + margin * 2;
  const density = Math.min(150, 1100 / spanX, 700 / spanY);
  const width = Math.max(16, Math.ceil(spanX * density));
  const height = Math.max(16, Math.ceil(spanY * density));
  const finish = (field: Float32Array, reach: number): Sheet => ({
    field: field.map(value => value / density),
    width,
    height,
    halfX: width / density / 2,
    halfY: height / density / 2,
    reachX: wide / 2 + reach,
    reachY: tall / 2 + reach
  });
  if (shape === 'panel') {
    const field = new Float32Array(width * height);
    const reach = radius + padding * 1.5;
    const round = Math.min(padding * 1.1, (tall / 2 + reach) * 0.6);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const qx = Math.abs(x + 0.5 - width / 2) - (wide / 2 + reach - round) * density;
        const qy = Math.abs(y + 0.5 - height / 2) - (tall / 2 + reach - round) * density;
        const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0);
        field[y * width + x] = round * density - out;
      }
    }
    return finish(field, reach);
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return null;
  context.setTransform(density, 0, 0, density, (margin - box[0]) * density, (margin - box[1]) * density);
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.lineWidth = radius * 2;
  for (const { points, closed } of tracing.curves) {
    context.beginPath();
    points.forEach(([x, y], i) => (i ? context.lineTo(x, y) : context.moveTo(x, y)));
    if (closed) context.closePath();
    context.stroke();
  }
  const text = signedDistance(context.getImageData(0, 0, width, height).data, width, height);
  const pad = padding * density;
  let result: Float32Array | null = null;
  for (const close of [0.9, 1.5, 2]) {
    const extra = pad * close;
    const grown = new Uint8Array(text.length);
    for (let i = 0; i < text.length; i++) grown[i] = text[i] > -(pad + extra) ? 1 : 0;
    const outside = fillOutside(grown, width, height);
    const solid = outside.map(value => 1 - value);
    const field = distanceOf(solid, width, height).map(value => value - extra);
    result = field;
    if (
      countPieces(
        Uint8Array.from(field, value => (value > 0 ? 1 : 0)),
        width
      ) <= 1
    )
      break;
  }
  return result && finish(softenField(result, width, height, 12), radius + padding);
};

const SCREEN_VERTEX = `#version 300 es
layout(location = 0) in vec2 aCorner;
out vec2 vUv;
void main() {
  vUv = aCorner;
  gl_Position = vec4(aCorner * 2.0 - 1.0, 0.0, 1.0);
}`;

const TUBE_VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aAt;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec4 aTrack;
uniform highp sampler2D uStates;
uniform mat3 uTurn;
uniform vec2 uHalf;
uniform float uDepth;
out vec3 vNormal;
out vec3 vView;
out vec3 vAt;
out vec3 vTint;
out vec4 vState;
out vec3 vTrack;
vec4 stateOf(float index, int row) {
  ivec2 size = textureSize(uStates, 0);
  int i = int(index);
  return texelFetch(uStates, ivec2(i % size.x, (i / size.x) * 2 + row), 0);
}
void main() {
  float low = floor(aTrack.z + 0.0001);
  float high = ceil(aTrack.z - 0.0001);
  float part = clamp(aTrack.z - low, 0.0, 1.0);
  vState = mix(stateOf(low, 0), stateOf(high, 0), part);
  vTint = mix(stateOf(low, 1), stateOf(high, 1), part).rgb;
  vTrack = vec3(aTrack.xy, aTrack.w);
  vAt = aAt;
  vec3 at = uTurn * aAt;
  vNormal = uTurn * aNormal;
  vView = vec3(0.0, 0.0, uDepth) - at;
  float w = uDepth - at.z;
  gl_Position = vec4(at.xy * uDepth / uHalf, (-at.z / uDepth) * w, w);
}`;

const TUBE_FRAGMENT = `#version 300 es
precision highp float;
in vec3 vNormal;
in vec3 vView;
in vec3 vAt;
in vec3 vTint;
in vec4 vState;
in vec3 vTrack;
uniform sampler2D uNear;
uniform vec2 uPixels;
uniform float uTime;
uniform float uPlasma;
uniform float uBore;
uniform vec4 uTouch;
out vec4 outColor;
float ripple(float x) {
  float i = floor(x);
  float f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(fract(sin(i * 127.1) * 43758.5453), fract(sin((i + 1.0) * 127.1) * 43758.5453), f);
}
void main() {
  vec3 n = normalize(vNormal);
  vec3 v = normalize(vView);
  float facing = clamp(dot(n, v), 0.0, 1.0);
  float side = sqrt(1.0 - facing * facing);
  float seed = vTrack.z * 91.7;
  float along = vTrack.x / uBore;
  float level = vState.x;
  float drift = ripple(along * 0.13 - uTime * 0.8 + seed) + ripple(along * 0.31 + uTime * 1.5 + seed * 2.0) * 0.5 - 0.75;
  level *= 1.0 + uPlasma * drift * 0.8;
  float rough = ripple(along * 0.9 - uTime * 26.0 + seed) * ripple(along * 0.27 + uTime * 11.0);
  level *= mix(rough * 2.2, 1.0, vState.y);
  float rest = vTrack.y / uBore;
  level *= mix(0.42, 1.0, smoothstep(-0.6, 3.6, rest));
  vec2 away = vAt.xy - uTouch.xy;
  level *= 1.0 + uTouch.z * exp(-dot(away, away) / (uTouch.w * uTouch.w));

  float chord = sqrt(max(0.0, 1.0 - pow(side / 0.9, 2.0)));
  float gas = chord * chord * (0.35 + 0.65 * chord);
  float shell = smoothstep(0.86, 0.97, side);
  float lip = shell * (1.0 - smoothstep(0.985, 1.0, side) * 0.6);
  float swell = 0.82 + 0.36 * ripple(along * 0.045 + seed * 3.0);
  vec3 glow = vTint * level * swell * (9.5 * gas + 0.42 + lip * (0.55 + 0.5 * n.y));

  vec3 around = texture(uNear, gl_FragCoord.xy / uPixels).rgb;
  vec3 key = normalize(vec3(-0.45, 0.8, 0.62));
  vec3 bounce = reflect(-v, n);
  float fresnel = 0.04 + 0.96 * pow(1.0 - facing, 5.0);
  float wrap = clamp(dot(n, key) * 0.5 + 0.5, 0.0, 1.0);
  vec3 body = vec3(0.34, 0.345, 0.36) * (0.16 + 0.84 * wrap * wrap) * mix(1.0, 0.45, shell);
  body = mix(body, body * (0.6 + vTint * 0.8), 0.35);
  float lobe = pow(max(dot(bounce, key), 0.0), 60.0) * 1.5 + pow(max(dot(bounce, key), 0.0), 9.0) * 0.09;
  float low = pow(max(dot(bounce, normalize(vec3(0.5, -0.75, 0.5))), 0.0), 14.0) * 0.05;
  vec3 color = glow + body * 0.42 + around * (0.32 + 0.4 * fresnel) + vec3(1.0, 0.985, 0.96) * (lobe + low + fresnel * 0.1);
  color = max(color, 0.0);
  float veil = mix(0.4 + 0.45 * fresnel + 0.25 * shell, 1.0, smoothstep(0.0, 0.25, level));
  outColor = vec4(color / (1.0 + max(color.r, max(color.g, color.b))), min(veil, 1.0));
}`;

const BLUR_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uSource;
uniform vec2 uStep;
uniform float uSpan;
uniform float uUnpack;
out vec4 outColor;
vec4 tap(vec2 uv) {
  vec4 c = texture(uSource, uv);
  float peak = max(c.r, max(c.g, c.b));
  return uUnpack > 0.5 ? vec4(c.rgb / max(1.0 - peak, 0.012), c.a) : c;
}
void main() {
  vec4 sum = tap(vUv);
  float total = 1.0;
  int reach = int(ceil(uSpan * 1.45));
  for (int i = 0; i < 24; i++) {
    if (i >= reach) break;
    float a = float(i) * 2.0 + 1.0;
    float wa = exp(-a * a / (2.0 * uSpan * uSpan));
    float wb = exp(-(a + 1.0) * (a + 1.0) / (2.0 * uSpan * uSpan));
    float w = wa + wb;
    vec2 o = uStep * (a + wb / w);
    sum += (tap(vUv + o) + tap(vUv - o)) * w;
    total += w * 2.0;
  }
  outColor = sum / total;
}`;

const FINISH_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTubes;
uniform sampler2D uB0;
uniform sampler2D uB1;
uniform sampler2D uB2;
uniform sampler2D uB3;
uniform sampler2D uB4;
uniform sampler2D uSheet;
uniform mat3 uTurn;
uniform vec2 uHalf;
uniform vec2 uSheetHalf;
uniform float uDepth;
uniform float uBore;
uniform float uGlow;
uniform float uSpread;
uniform float uCore;
uniform float uFade;
uniform float uGlass;
uniform vec3 uGlassColor;
uniform float uGlassOpacity;
uniform vec2 uPixels;
uniform float uTime;
uniform float uGrain;
uniform float uDot;
out vec4 outColor;

vec2 project(vec3 at) {
  vec3 p = uTurn * at;
  return p.xy * uDepth / (uDepth - p.z) / uHalf * 0.5 + 0.5;
}
float sheetAt(vec2 p) {
  return texture(uSheet, vec2(p.x, -p.y) / uSheetHalf * 0.5 + 0.5).r;
}
vec3 unpack(vec4 c) {
  return c.rgb / max(1.0 - max(c.r, max(c.g, c.b)), 0.012);
}
float window(vec2 uv) {
  vec2 edge = min(uv, 1.0 - uv) * uPixels / min(uPixels.x, uPixels.y);
  vec2 f = clamp(edge / 0.26, 0.0, 1.0);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return f.x * f.y;
}
vec3 wide(vec2 uv) {
  float s = uSpread;
  return texture(uB2, uv).rgb * 0.08 + texture(uB3, uv).rgb * 0.045 * s + texture(uB4, uv).rgb * 0.014 * s * s;
}
vec3 develop(vec3 x) {
  float power = dot(x, vec3(0.32, 0.36, 0.32));
  float peak = max(x.r, max(x.g, x.b));
  x = mix(x, vec3(mix(power, peak, 0.35)), 0.17 * uCore * smoothstep(0.6, 7.0, peak));
  vec3 y = 1.0 - exp(-x * 1.1);
  y = y * (y + 0.012) / (y + 0.05);
  return pow(y, vec3(1.0 / 2.0));
}
float hash(vec2 p);
float speck(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

void main() {
  vec4 raw = texture(uTubes, vUv);
  vec3 tubes = unpack(raw) * step(0.0001, raw.a);
  float cover = raw.a;
  vec3 eye = transpose(uTurn) * vec3(0.0, 0.0, uDepth);
  vec3 ray = transpose(uTurn) * vec3((vUv * 2.0 - 1.0) * uHalf, -uDepth);
  float gap = uBore * 2.4;
  float slab = uBore * 0.95;
  float room = window(vUv);

  vec2 wallAt = eye.xy + ray.xy * ((-uBore * 7.0 - eye.z) / ray.z);
  vec2 wallUv = project(vec3(wallAt, 0.0));
  vec3 wall = wide(wallUv) * uGlow * room;
  vec3 lens = (texture(uB0, vUv).rgb * 0.045 + texture(uB1, vUv).rgb * 0.05 + texture(uB2, vUv).rgb * 0.02) * uGlow * room;

  vec3 back = wall;
  float solid = 0.0;
  if (uGlass > 0.001) {
    vec2 p = eye.xy + ray.xy * ((-gap - eye.z) / ray.z);
    vec2 q = eye.xy + ray.xy * ((-gap - slab - eye.z) / ray.z);
    float d = sheetAt(p);
    float e = sheetAt(q);
    float px = max(fwidth(d), 0.00001);
    vec2 h = vec2(uBore * 0.6, 0.0);
    vec2 slope = vec2(sheetAt(p + h.xy) - sheetAt(p - h.xy), sheetAt(p + h.yx) - sheetAt(p - h.yx));
    vec2 out2 = -slope / max(length(slope), 0.0001);
    float inside = smoothstep(-px, px, d);
    float behind = smoothstep(-px, px, e);
    float thin = max(uBore * 0.1, px * 0.85);
    float rim = smoothstep(thin + px, thin * 0.35, abs(d - thin));
    float far = smoothstep(thin * 1.1 + px, thin * 0.3, abs(e - thin)) * (1.0 - inside * 0.45);
    float wallBand = clamp(behind + inside, 0.0, 1.0) - inside * behind;
    vec2 uv = project(vec3(p, 0.0));
    vec2 inward = project(vec3(p - out2 * uBore * 2.0, 0.0));
    vec3 spill = texture(uB2, inward).rgb * 0.16 + texture(uB3, inward).rgb * 0.3 + texture(uB4, inward).rgb * 0.2;
    float key = max(dot(out2, normalize(vec2(-0.5, 0.86))), 0.0);
    float kick = max(dot(out2, normalize(vec2(0.62, -0.78))), 0.0);
    float gleam = 0.05 + 0.75 * pow(key, 5.0) + 0.3 * pow(kick, 7.0);
    vec2 mirror = eye.xy + ray.xy * ((-gap * 2.0 - eye.z) / ray.z);
    vec2 mirrorUv = project(vec3(mirror, 0.0));
    vec3 reflection = texture(uB0, mirrorUv).rgb * 0.028;
    vec3 veil = uGlassColor * uGlassOpacity * 0.045 * (0.75 + 0.5 * smoothstep(-0.6, 0.6, p.y + p.x * 0.35));
    vec3 scatter = wide(uv) * uGlassOpacity * 0.45 * uGlow;
    float drop = sheetAt(wallAt + vec2(0.0, uBore * 3.2));
    float shade = smoothstep(-uBore * 4.5, uBore * 4.5, drop) * 0.3 * room * (1.0 - inside * 0.8);
    back = wall * (1.0 - shade * 0.5) * mix(1.0, 0.92, inside);
    back += inside * (veil + scatter + reflection) * uGlass;
    back += (rim * (gleam * 0.8 + spill * 1.5) + far * (gleam * 0.22 + spill * 0.6) + wallBand * (0.012 + spill * 0.35)) * uGlass;
    solid = max(shade, inside * uGlassOpacity * 0.12) * uGlass;
    float seam = smoothstep(thin * 2.6 + px, thin * 0.6, abs(d + thin * 0.6));
    solid = max(solid, max(rim * 0.5, max(seam * 0.3, max(wallBand, far) * 0.22)) * uGlass);
  }
  vec3 light = tubes + back * (1.0 - cover) + lens;
  vec3 color = develop(light);
  vec2 seat = gl_FragCoord.xy + vec2(uTime * 37.0, uTime * 71.0);
  float fine = hash(gl_FragCoord.xy + 11.0) + hash(gl_FragCoord.yx + 17.0) - 1.0;
  float film = (speck(seat / uDot) - 0.5) * 1.3 + (hash(floor(seat / uDot) + 43.0) - 0.5) * 0.6;
  float peak = max(color.r, max(color.g, color.b));
  float body = mix(1.0, 0.3, smoothstep(0.55, 1.0, peak));
  color *= 1.0 + film * uGrain * 1.5 * body;
  color = max(color + (fine * 0.004 + film * uGrain * 0.05 * smoothstep(0.0, 0.2, peak) * body) * step(0.002, peak), 0.0);
  float alpha = clamp(max(max(color.r, max(color.g, color.b)), 1.0 - (1.0 - cover) * (1.0 - solid)), 0.0, 1.0);
  outColor = vec4(min(color, alpha), alpha) * uFade;
}`;

interface Look extends Omit<TextLook, 'radius'> {
  colors: string[];
  fontUrl: string;
  scale: number;
  thickness: number;
  brightness: number;
  core: number;
  glow: number;
  spread: number;
  plasma: number;
  grain: number;
  flicker: number;
  faultyLetters: number;
  on: boolean;
  intro: boolean;
  introDelay: number;
  glass: boolean;
  glassShape: GlassShape;
  glassPadding: number;
  glassColor: string;
  glassOpacity: number;
  interactive: boolean;
  tilt: number;
  clickable: boolean;
  dpr: number;
}

interface Sign {
  update: (look: Look) => void;
  resize: () => void;
  refit: () => void;
  point: (x: number, y: number, inside: boolean) => void;
  zap: (x: number, y: number) => void;
  show: (visible: boolean) => void;
  destroy: () => void;
}

interface Program {
  program: WebGLProgram;
  at: (name: string) => WebGLUniformLocation | null;
}

interface Target {
  texture: WebGLTexture;
  frame: WebGLFramebuffer;
  width: number;
  height: number;
}

interface Beat {
  time: number;
  level: number;
  steady: number;
}

interface Circuit {
  beats: Beat[];
  level: number;
  steady: number;
  warmth: number;
  lit: boolean;
  faulty: boolean;
  wait: number;
}

const GLOW_SIGMAS = [0.8, 2.1, 5, 11, 24];
const STATE_WIDTH = 64;

const toLinear = (value: number) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);

let probe: CanvasRenderingContext2D | null = null;

const parseColor = (color: string): Vec3 => {
  if (!probe) {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    probe = canvas.getContext('2d', { willReadFrequently: true });
  }
  if (!probe) return [1, 1, 1];
  probe.fillStyle = '#ffffff';
  probe.fillStyle = color;
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
  return [toLinear(r / 255), toLinear(g / 255), toLinear(b / 255)];
};

const sheets = new Map<string, Promise<void>>();
const sheetsReady = new Set<string>();

const loadSheet = (url: string): Promise<void> => {
  if (!url) return Promise.resolve();
  const known = sheets.get(url);
  if (known) return known;
  const loading = new Promise<void>(resolve => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = url;
    link.onload = () => resolve();
    link.onerror = () => resolve();
    window.setTimeout(resolve, 4000);
    document.head.append(link);
  });
  sheets.set(url, loading);
  return loading;
};

const strikeBeats = (delay: number): Beat[] => {
  const r = Math.random;
  return [
    { time: delay, level: 0, steady: 0 },
    { time: 0.05 + r() * 0.03, level: 0.5, steady: 0 },
    { time: 0.06 + r() * 0.09, level: 0.01, steady: 0 },
    { time: 0.05 + r() * 0.03, level: 0.8, steady: 0.15 },
    { time: 0.09 + r() * 0.12, level: 0.03, steady: 0.2 },
    { time: 0.04 + r() * 0.05, level: 1, steady: 0.5 },
    { time: 0.04 + r() * 0.05, level: 0.4, steady: 0.7 }
  ];
};

const stutterBeats = (count: number): Beat[] =>
  Array.from({ length: count }, () => [
    { time: 0.03 + Math.random() * 0.06, level: Math.random() * 0.3, steady: 0.6 },
    { time: 0.03 + Math.random() * 0.13, level: 0.7 + Math.random() * 0.35, steady: 1 }
  ]).flat();

const pickFaulty = (letters: number, count: number): Set<number> => {
  const order = Array.from({ length: letters }, (_, i) => i).sort(
    (a, b) => ((Math.sin(a * 78.233 + 1.7) * 43758.5453) % 1) - ((Math.sin(b * 78.233 + 1.7) * 43758.5453) % 1)
  );
  return new Set(order.slice(0, clamp(Math.round(count), 0, letters)));
};

const createSign = (canvas: HTMLCanvasElement, first: Look, onFail: () => void): Sign | null => {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    depth: false,
    premultipliedAlpha: true,
    powerPreference: 'high-performance'
  });
  if (!gl) return null;
  const wide = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const resting = gl.createVertexArray();
  const corners = gl.createBuffer();
  gl.bindVertexArray(resting);
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 2, 0, 0, 2]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  let look = first;
  let alive = true;
  let visible = true;
  let frame = 0;
  let last = 0;
  let time = 0;
  let mesh: SignMesh | null = null;
  let bore = clamp(first.thickness, 0.004, 0.12) / 2;
  let letters: Circuit[] = [];
  let traceKey = '';
  let shapeKey = '';
  let sheetKey = '';
  let traced: Tracing | null = null;
  let sheet: Sheet | null = null;
  let glassed = first.glass ? 1 : 0;
  let half: Point = [1, 1];
  let started = false;
  let still = false;
  let reveal = first.intro ? 0 : 1;
  let job = 0;
  const pointer = { x: 0, y: 0, inside: 0, goal: 0 };
  const eye = { x: 0, y: 0, vx: 0, vy: 0 };
  const touch = { x: 0, y: 0 };
  const turn = new Float32Array(9);
  let states = new Float32Array(STATE_WIDTH * 2 * 4);

  const start = (vertex: string, fragment: string) => {
    const program = gl.createProgram() as WebGLProgram;
    const shaders = [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment]
    ].map(([type, source]) => {
      const shader = gl.createShader(type as number) as WebGLShader;
      gl.shaderSource(shader, source as string);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      return shader;
    });
    gl.linkProgram(program);
    return { program, shaders };
  };

  const sources = {
    tube: [TUBE_VERTEX, TUBE_FRAGMENT],
    blur: [SCREEN_VERTEX, BLUR_FRAGMENT],
    finish: [SCREEN_VERTEX, FINISH_FRAGMENT]
  };
  type Name = keyof typeof sources;
  const names = Object.keys(sources) as Name[];
  const pending = names.map(name => ({ name, ...start(sources[name][0], sources[name][1]) }));
  const programs = {} as Record<Name, Program>;
  let ready = false;

  const finish = () => {
    if (ready) return true;
    if (parallel && pending.some(item => !gl.getProgramParameter(item.program, parallel.COMPLETION_STATUS_KHR))) {
      return false;
    }
    for (const { name, program, shaders } of pending) {
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        if (!gl.isContextLost()) {
          console.error(name, gl.getProgramInfoLog(program), ...shaders.map(shader => gl.getShaderInfoLog(shader)));
          alive = false;
          onFail();
        }
        return false;
      }
      shaders.forEach(shader => gl.deleteShader(shader));
      const cache = new Map<string, WebGLUniformLocation | null>();
      programs[name] = {
        program,
        at: key => {
          if (!cache.has(key)) cache.set(key, gl.getUniformLocation(program, key));
          return cache.get(key) as WebGLUniformLocation | null;
        }
      };
    }
    ready = true;
    return true;
  };

  const makeTexture = (filter: number) => {
    const texture = gl.createTexture() as WebGLTexture;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  };

  const targets = new Map<string, Target>();
  const target = (key: string, width: number, height: number): Target => {
    const w = Math.max(2, Math.round(width));
    const h = Math.max(2, Math.round(height));
    const known = targets.get(key);
    if (known && known.width === w && known.height === h) return known;
    const texture = known?.texture || makeTexture(gl.LINEAR);
    const buffer = known?.frame || (gl.createFramebuffer() as WebGLFramebuffer);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    if (wide) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    const made = { texture, frame: buffer, width: w, height: h };
    targets.set(key, made);
    return made;
  };
  const dropTarget = (key: string) => {
    const known = targets.get(key);
    if (!known) return;
    gl.deleteTexture(known.texture);
    gl.deleteFramebuffer(known.frame);
    targets.delete(key);
  };

  const stateTexture = makeTexture(gl.NEAREST);
  const sheetTexture = makeTexture(gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, 1, 1, 0, gl.RED, gl.FLOAT, new Float32Array([-9]));
  const tube = { vao: gl.createVertexArray(), data: gl.createBuffer(), index: gl.createBuffer(), count: 0 };
  const stage = { frame: gl.createFramebuffer(), color: gl.createRenderbuffer(), key: '' };

  const upload = (built: SignMesh) => {
    gl.bindVertexArray(tube.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, tube.data);
    gl.bufferData(gl.ARRAY_BUFFER, built.data, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, tube.index);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, built.index, gl.STATIC_DRAW);
    [3, 3, 4].forEach((size, slot) => {
      gl.enableVertexAttribArray(slot);
      gl.vertexAttribPointer(slot, size, gl.FLOAT, false, TUBE_STRIDE * 4, slot * 12);
    });
    tube.count = built.index.length;
    gl.bindVertexArray(null);
  };

  const prepareStage = (width: number, height: number) => {
    const key = `${width}x${height}`;
    if (key === stage.key) return;
    stage.key = key;
    const format = wide ? gl.RGBA16F : gl.RGBA8;
    const counts = gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES) as Int32Array | null;
    const samples = Math.min(4, counts?.length ? Math.max(...Array.from(counts)) : 0);
    gl.bindRenderbuffer(gl.RENDERBUFFER, stage.color);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, format, width, height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, stage.frame);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, stage.color);
  };

  const use = (name: Name) => {
    const item = programs[name];
    gl.useProgram(item.program);
    return item;
  };

  const bind = (item: Program, name: string, texture: WebGLTexture, slot: number) => {
    gl.activeTexture(gl.TEXTURE0 + slot);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform1i(item.at(name), slot);
  };

  const into = (place: Target | null) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, place ? place.frame : null);
    gl.viewport(0, 0, place ? place.width : canvas.width, place ? place.height : canvas.height);
  };

  const screen = () => {
    gl.bindVertexArray(resting);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const wake = () => {
    still = false;
    if (alive && visible && !frame) frame = requestAnimationFrame(tick);
  };

  const measure = () => {
    if (!mesh) return;
    const aspect = canvas.width / Math.max(1, canvas.height);
    const scale = clamp(look.scale, 0.05, 1);
    const width = look.glass && sheet ? Math.max(mesh.width, sheet.reachX * 2) : mesh.width;
    const height = look.glass && sheet ? Math.max(mesh.height, sheet.reachY * 2) : mesh.height;
    const across = Math.max(width / scale / 2, (height / scale / 2) * aspect);
    half = [across, across / aspect];
    still = false;
  };

  const colorize = () => {
    const tints = (look.colors.length ? look.colors : ['#b14dff']).map(parseColor);
    mesh?.circuits.forEach((_, i) => {
      const slot = (Math.floor(i / STATE_WIDTH) * 2 + 1) * STATE_WIDTH * 4 + (i % STATE_WIDTH) * 4;
      const tint = tints[i % tints.length];
      const peak = Math.max(tint[0], tint[1], tint[2], 0.02);
      states.set([tint[0] / peak, tint[1] / peak, tint[2] / peak, 1], slot);
    });
    still = false;
  };

  const layGlass = () => {
    if (!look.glass || !traced) return;
    const padding = clamp(look.glassPadding, 0.02, 0.6);
    const key = [traceKey, shapeKey, look.glassShape, padding].join();
    if (key === sheetKey) return;
    sheetKey = key;
    sheet = cutSheet(traced, bore, padding, look.glassShape);
    if (!sheet) return;
    gl.bindTexture(gl.TEXTURE_2D, sheetTexture);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, sheet.width, sheet.height, 0, gl.RED, gl.FLOAT, sheet.field);
  };

  const rebuild = () => {
    const radius = clamp(look.thickness, 0.004, 0.12) / 2;
    const key = JSON.stringify([
      look.text,
      look.fontFamily,
      look.fontUrl,
      look.fontWeight,
      look.fontStyle,
      look.letterSpacing,
      look.lineHeight,
      look.tubes,
      radius
    ]);
    if (key === traceKey) return;
    traceKey = key;
    const ticket = ++job;
    const build = () => {
      if (!alive || ticket !== job) return;
      shapeKey = letterShapes(look);
      let tracing = traceText({ ...look, radius });
      bore = tracing ? roomyRadius(tracing, radius) : radius;
      if (tracing && bore < radius) tracing = traceText({ ...look, radius: bore });
      if (!tracing) {
        mesh = null;
        traced = null;
        tube.count = 0;
        still = false;
        wake();
        return;
      }
      const before = letters;
      traced = tracing;
      mesh = buildSign(tracing, bore);
      const rows = Math.ceil(mesh.letters / STATE_WIDTH) * 2;
      states = new Float32Array(STATE_WIDTH * rows * 4);
      upload(mesh);
      layGlass();
      const quick = calm.matches || !look.intro;
      letters = Array.from({ length: Math.max(...mesh.circuits) + 1 }, (_, i) => {
        const known = before[i];
        if (known && known.lit) return known;
        const letter: Circuit = {
          beats: [],
          level: 0,
          steady: 1,
          warmth: 1,
          lit: look.on,
          faulty: false,
          wait: 1 + Math.random() * 4
        };
        if (look.on) {
          if (quick) letter.level = 1;
          else {
            letter.beats = strikeBeats(
              (started ? 0 : look.introDelay + 0.25) + (started ? 0 : i * 0.16) + Math.random() * 0.12
            );
            letter.warmth = 0;
          }
        }
        return letter;
      });
      started = true;
      markFaulty();
      colorize();
      measure();
      wake();
    };
    const face = `${look.fontStyle} ${look.fontWeight} 40px ${look.fontFamily}`;
    let loaded = true;
    try {
      loaded = !document.fonts || document.fonts.check(face, look.text);
    } catch {
      loaded = true;
    }
    if (loaded && (!look.fontUrl || sheetsReady.has(look.fontUrl))) {
      build();
      if (document.fonts) requestAnimationFrame(() => document.fonts.load(face, look.text).then(refit, refit));
      return;
    }
    loadSheet(look.fontUrl)
      .then(() => {
        sheetsReady.add(look.fontUrl);
        return document.fonts.load(face, look.text);
      })
      .then(build, build);
  };

  const refit = () => {
    if (!alive || !shapeKey || shapeKey === letterShapes(look)) return;
    traceKey = '';
    rebuild();
  };

  const markFaulty = () => {
    const picked = pickFaulty(letters.length, look.faultyLetters);
    letters.forEach((letter, i) => {
      letter.faulty = picked.has(i);
      if (letter.faulty) letter.wait = Math.min(letter.wait, 1.2);
    });
  };

  const blur = (from: Target, key: string, sigma: number, width: number, height: number, unpack: boolean) => {
    const item = use('blur');
    const side = target(`${key}x`, width, from.height);
    const done = target(key, width, height);
    const span = sigma / (half[0] * 2);
    bind(item, 'uSource', from.texture, 0);
    gl.uniform1f(item.at('uUnpack'), unpack ? 1 : 0);
    gl.uniform2f(item.at('uStep'), 1 / from.width, 0);
    gl.uniform1f(item.at('uSpan'), Math.max(span * from.width, 0.4));
    into(side);
    screen();
    bind(item, 'uSource', side.texture, 0);
    gl.uniform1f(item.at('uUnpack'), 0);
    gl.uniform2f(item.at('uStep'), 0, 1 / from.height);
    gl.uniform1f(item.at('uSpan'), Math.max((sigma / (half[1] * 2)) * from.height, 0.4));
    into(done);
    screen();
    return done;
  };

  const render = () => {
    const width = canvas.width;
    const height = canvas.height;
    const depth = Math.max(half[0], half[1]) * 3.4;
    const [cx, sx, cy, sy] = [Math.cos(eye.y), Math.sin(eye.y), Math.cos(eye.x), Math.sin(eye.x)];
    turn.set([cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy]);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, stateTexture);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA32F,
      STATE_WIDTH,
      states.length / STATE_WIDTH / 4,
      0,
      gl.RGBA,
      gl.FLOAT,
      states
    );
    const flat = target('tubes', width, height);
    const near = target('b2', 32, 32);
    prepareStage(width, height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, stage.frame);
    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.disable(gl.BLEND);
    if (tube.count) {
      const item = use('tube');
      bind(item, 'uStates', stateTexture, 0);
      bind(item, 'uNear', near.texture, 1);
      gl.uniformMatrix3fv(item.at('uTurn'), false, turn);
      gl.uniform2f(item.at('uHalf'), half[0], half[1]);
      gl.uniform1f(item.at('uDepth'), depth);
      gl.uniform2f(item.at('uPixels'), width, height);
      gl.uniform1f(item.at('uTime'), time);
      gl.uniform1f(item.at('uPlasma'), calm.matches ? 0 : clamp(look.plasma, 0, 1));
      gl.uniform1f(item.at('uBore'), bore);
      gl.uniform4f(item.at('uTouch'), touch.x, touch.y, pointer.inside * 0.6, 0.24);
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.MAX);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
      gl.bindVertexArray(tube.vao);
      gl.drawElements(gl.TRIANGLES, tube.count, gl.UNSIGNED_INT, 0);
      gl.disable(gl.CULL_FACE);
      gl.blendEquation(gl.FUNC_ADD);
      gl.disable(gl.BLEND);
    }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, stage.frame);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, flat.frame);
    gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0]);
    let from = flat;
    let previous = 0;
    GLOW_SIGMAS.forEach((ratio, i) => {
      const sigma = Math.min(ratio * bore, half[0] * 0.5);
      const texels = clamp((half[0] * 2) / (sigma / 2.6), 24, width / 2);
      from = blur(
        from,
        `b${i}`,
        Math.sqrt(Math.max(sigma * sigma - previous * previous, 0)),
        texels,
        Math.max(16, (texels * height) / width),
        i === 0
      );
      previous = sigma;
    });
    into(null);
    const item = use('finish');
    bind(item, 'uTubes', flat.texture, 0);
    for (let i = 0; i < 5; i++) bind(item, `uB${i}`, (targets.get(`b${i}`) as Target).texture, 1 + i);
    bind(item, 'uSheet', sheetTexture, 6);
    gl.uniformMatrix3fv(item.at('uTurn'), false, turn);
    gl.uniform2f(item.at('uHalf'), half[0], half[1]);
    gl.uniform2f(item.at('uSheetHalf'), sheet?.halfX || 1, sheet?.halfY || 1);
    gl.uniform1f(item.at('uDepth'), depth);
    gl.uniform1f(item.at('uBore'), bore);
    gl.uniform1f(item.at('uGlow'), clamp(look.glow, 0, 4));
    gl.uniform1f(item.at('uSpread'), clamp(look.spread, 0, 3));
    gl.uniform1f(item.at('uCore'), clamp(look.core, 0, 3));
    gl.uniform1f(item.at('uFade'), reveal * reveal * (3 - 2 * reveal));
    gl.uniform1f(item.at('uGlass'), sheet && mesh ? glassed * glassed * (3 - 2 * glassed) : 0);
    const paint = parseColor(look.glassColor);
    gl.uniform3f(item.at('uGlassColor'), paint[0], paint[1], paint[2]);
    gl.uniform1f(item.at('uGlassOpacity'), clamp(look.glassOpacity, 0, 1));
    gl.uniform2f(item.at('uPixels'), width, height);
    gl.uniform1f(item.at('uTime'), calm.matches ? 0 : Math.floor(time * 24) % 997);
    gl.uniform1f(item.at('uGrain'), clamp(look.grain, 0, 1));
    gl.uniform1f(item.at('uDot'), Math.max(1, (width / Math.max(1, canvas.clientWidth)) * 0.8));
    screen();
    gl.bindVertexArray(null);
  };

  const advance = (dt: number) => {
    const quiet = calm.matches;
    let moved = 0;
    if (reveal < 1 && mesh) {
      reveal = Math.min(1, reveal + dt / 0.55);
      moved = 0.001;
    }
    letters.forEach(letter => {
      if (letter.lit !== look.on) {
        letter.lit = look.on;
        letter.beats = look.on && !quiet ? strikeBeats(Math.random() * 0.25) : [];
        if (look.on) letter.warmth = quiet ? 1 : 0;
      }
      let goal = letter.lit ? 1 : 0;
      let steady = 1;
      let left = dt;
      while (letter.beats.length && left > 0) {
        const beat = letter.beats[0];
        const used = Math.min(beat.time, left);
        beat.time -= used;
        left -= used;
        goal = beat.level;
        steady = beat.steady;
        if (beat.time <= 0.0001) letter.beats.shift();
      }
      if (letter.beats.length) {
        goal = letter.beats[0].level;
        steady = letter.beats[0].steady;
      } else if (letter.lit && !quiet) {
        letter.warmth = Math.min(1, letter.warmth + dt / 2.4);
        letter.wait -= dt * (letter.faulty ? 1 : clamp(look.flicker, 0, 1));
        if (letter.wait <= 0) {
          const roll = Math.random();
          if (letter.faulty) {
            letter.beats = stutterBeats(2 + Math.floor(Math.random() * 6));
            if (roll < 0.4) {
              letter.beats.push({ time: 0.25 + Math.random() * 1.3, level: 0.012, steady: 0.3 }, ...strikeBeats(0));
            }
            letter.wait = 0.3 + Math.random() * 2.6;
          } else {
            letter.beats = roll < 0.72 ? stutterBeats(1) : stutterBeats(2 + Math.floor(Math.random() * 3));
            letter.wait = 1.4 + Math.random() * 5;
          }
        }
      }
      const pull = 1 - Math.exp(-dt / (goal > letter.level ? 0.011 : 0.032));
      const next = letter.level + (goal - letter.level) * pull;
      moved = Math.max(moved, Math.abs(next - letter.level), Math.abs(steady - letter.steady));
      letter.level = Math.abs(next - goal) < 0.0005 ? goal : next;
      letter.steady = steady;
      if (letter.warmth < 1) moved = Math.max(moved, 0.004);
    });
    mesh?.circuits.forEach((circuit, i) => {
      const letter = letters[circuit];
      const slot = Math.floor(i / STATE_WIDTH) * 2 * STATE_WIDTH * 4 + (i % STATE_WIDTH) * 4;
      states[slot] = letter.level * (0.72 + 0.28 * (1 - (1 - letter.warmth) ** 2)) * clamp(look.brightness, 0, 4);
      states[slot + 1] = letter.steady;
    });
    const glassGoal = look.glass ? 1 : 0;
    if (glassed !== glassGoal) {
      glassed = quiet ? glassGoal : clamp(glassed + Math.sign(glassGoal - glassed) * (dt / 0.45), 0, 1);
      moved = 0.01;
    }
    const lean = look.interactive && !quiet ? clamp(look.tilt, 0, 3) : 0;
    const goalX = pointer.goal * pointer.x * lean * 0.24;
    const goalY = -pointer.goal * pointer.y * lean * 0.17;
    const steps = Math.max(1, Math.ceil(dt / 0.008));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      eye.vx += ((goalX - eye.x) * 46 - eye.vx * 13.5) * h;
      eye.vy += ((goalY - eye.y) * 46 - eye.vy * 13.5) * h;
      eye.x += eye.vx * h;
      eye.y += eye.vy * h;
    }
    const near = look.interactive ? pointer.goal : 0;
    const inside = pointer.inside + (near - pointer.inside) * (1 - Math.exp(-dt / (near ? 0.18 : 0.4)));
    const ease = 1 - Math.exp(-dt / 0.09);
    const tx = pointer.x * half[0];
    const ty = pointer.y * half[1];
    if (pointer.inside < 0.02 && near) {
      touch.x = tx;
      touch.y = ty;
    }
    const shift = Math.hypot(tx - touch.x, ty - touch.y) * near;
    touch.x += (tx - touch.x) * ease * near;
    touch.y += (ty - touch.y) * ease * near;
    if (Math.abs(inside - pointer.inside) > 0.001 || shift > 0.002) moved = Math.max(moved, 0.01);
    pointer.inside = inside < 0.001 ? 0 : inside;
    const drift = Math.abs(eye.vx) + Math.abs(eye.vy) + Math.abs(goalX - eye.x) + Math.abs(goalY - eye.y);
    still = moved < 0.0005 && drift < 0.0004 && (quiet || look.plasma <= 0);
  };

  const waiting = () =>
    letters.some(letter => letter.beats.length > 0) ||
    (!calm.matches && look.on && (look.flicker > 0 || look.faultyLetters > 0));

  function tick(now: number) {
    frame = 0;
    if (!alive || !visible) return;
    if (gl?.isContextLost()) return;
    if (!finish()) {
      if (alive) frame = requestAnimationFrame(tick);
      return;
    }
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0.016;
    last = now;
    time += dt;
    const settled = still;
    advance(dt);
    if (!settled || !still) render();
    if (!still || waiting()) frame = requestAnimationFrame(tick);
    else last = 0;
  }

  const resize = () => {
    const ratio = Math.min(look.dpr || window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (width === canvas.width && height === canvas.height) return;
    canvas.width = width;
    canvas.height = height;
    measure();
    if (ready && mesh) {
      render();
      still = false;
    }
    wake();
  };

  const nearest = (x: number, y: number) => {
    if (!mesh) return -1;
    const px = x * half[0];
    const py = y * half[1];
    let best = 0.35;
    let found = -1;
    for (let i = 0; i < mesh.data.length; i += TUBE_STRIDE * 18) {
      const away = Math.hypot(mesh.data[i] - px, mesh.data[i + 1] - py);
      if (away < best) {
        best = away;
        found = mesh.circuits[Math.round(mesh.data[i + 8])];
      }
    }
    return found;
  };

  const sign: Sign = {
    update: next => {
      const previous = look;
      look = next;
      rebuild();
      if (previous.colors.join() !== next.colors.join()) colorize();
      layGlass();
      if (
        previous.scale !== next.scale ||
        previous.glass !== next.glass ||
        previous.glassPadding !== next.glassPadding ||
        previous.glassShape !== next.glassShape
      ) {
        measure();
      }
      if (previous.faultyLetters !== next.faultyLetters) markFaulty();
      if (previous.dpr !== next.dpr) resize();
      still = false;
      wake();
    },
    resize,
    refit,
    point: (x, y, inside) => {
      if (inside) {
        pointer.x = x;
        pointer.y = y;
      }
      pointer.goal = inside ? 1 : 0;
      wake();
    },
    zap: (x, y) => {
      const letter = letters[nearest(x, y)];
      if (!letter || !letter.lit || calm.matches) return;
      letter.beats = [...stutterBeats(3), { time: 0.35, level: 0.01, steady: 0.3 }, ...strikeBeats(0.1)];
      letter.warmth = 0.2;
      wake();
    },
    show: next => {
      visible = next;
      last = 0;
      if (next) wake();
    },
    destroy: () => {
      alive = false;
      cancelAnimationFrame(frame);
      if (document.fonts) document.fonts.removeEventListener('loadingdone', refit);
      names.forEach(name => programs[name] && gl.deleteProgram(programs[name].program));
      Array.from(targets.keys()).forEach(dropTarget);
      gl.deleteTexture(stateTexture);
      gl.deleteTexture(sheetTexture);
      gl.deleteFramebuffer(stage.frame);
      gl.deleteRenderbuffer(stage.color);
      gl.deleteVertexArray(tube.vao);
      gl.deleteBuffer(tube.data);
      gl.deleteBuffer(tube.index);
      gl.deleteVertexArray(resting);
      gl.deleteBuffer(corners);
    }
  };
  if (document.fonts) document.fonts.addEventListener('loadingdone', refit);
  resize();
  rebuild();
  return sign;
};

const NeonText = ({
  text = 'Neon',
  colors = '#b14dff',
  fontFamily = 'Sacramento, cursive',
  fontUrl = 'https://fonts.googleapis.com/css2?family=Sacramento&display=swap',
  fontWeight = 400,
  fontStyle = 'normal',
  letterSpacing = 0,
  lineHeight = 1,
  scale = 0.7,
  tubes = 'single',
  thickness = 0.055,
  brightness = 1,
  core = 1,
  glow = 1,
  spread = 1,
  plasma = 0.3,
  grain = 0.3,
  flicker = 0.25,
  faultyLetters = 0,
  on = true,
  intro = true,
  introDelay = 0,
  glass = false,
  glassShape = 'contour',
  glassPadding = 0.12,
  glassColor = '#ffffff',
  glassOpacity = 0.35,
  interactive = true,
  tilt = 1,
  clickable = true,
  dpr = 0,
  className = '',
  style
}: NeonTextProps) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const signRef = useRef<Sign | null>(null);
  const [failed, setFailed] = useState(false);
  const palette = Array.isArray(colors) ? colors : [colors];
  const look: Look = {
    text,
    colors: palette,
    fontFamily,
    fontUrl,
    fontWeight,
    fontStyle,
    letterSpacing,
    lineHeight,
    scale,
    tubes,
    thickness,
    brightness,
    core,
    glow,
    spread,
    plasma,
    grain,
    flicker,
    faultyLetters,
    on,
    intro,
    introDelay,
    glass,
    glassShape,
    glassPadding,
    glassColor,
    glassOpacity,
    interactive,
    tilt,
    clickable,
    dpr
  };
  const lookRef = useRef(look);
  lookRef.current = look;

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.className = 'absolute inset-0 block h-full w-full';
    root.prepend(canvas);
    let sign: Sign | null = null;
    const open = () => {
      sign = createSign(canvas, lookRef.current, () => setFailed(true));
      signRef.current = sign;
      if (!sign) setFailed(true);
    };
    open();
    const place = (event: PointerEvent): Point => {
      const box = root.getBoundingClientRect();
      return [((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2];
    };
    const move = (event: PointerEvent) => sign?.point(...place(event), true);
    const leave = () => sign?.point(0, 0, false);
    const press = (event: PointerEvent) => {
      if (lookRef.current.clickable) sign?.zap(...place(event));
    };
    const lost = (event: Event) => {
      event.preventDefault();
      sign?.destroy();
      sign = null;
      signRef.current = null;
    };
    const restored = () => open();
    const resizer = new ResizeObserver(() => sign?.resize());
    const typeWatcher = new ResizeObserver(() => sign?.refit());
    const label = root.querySelector('span');
    if (label) typeWatcher.observe(label);
    const watcher = new IntersectionObserver(([entry]) => sign?.show(entry.isIntersecting && !document.hidden));
    const toggle = () => {
      const box = root.getBoundingClientRect();
      sign?.show(!document.hidden && box.bottom > 0 && box.top < window.innerHeight);
    };
    resizer.observe(root);
    watcher.observe(root);
    root.addEventListener('pointermove', move);
    root.addEventListener('pointerleave', leave);
    root.addEventListener('pointercancel', leave);
    root.addEventListener('pointerdown', press);
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', restored);
    document.addEventListener('visibilitychange', toggle);
    return () => {
      resizer.disconnect();
      typeWatcher.disconnect();
      watcher.disconnect();
      root.removeEventListener('pointermove', move);
      root.removeEventListener('pointerleave', leave);
      root.removeEventListener('pointercancel', leave);
      root.removeEventListener('pointerdown', press);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
      document.removeEventListener('visibilitychange', toggle);
      sign?.destroy();
      signRef.current = null;
      canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    };
  }, []);

  useEffect(() => {
    if (failed) loadSheet(fontUrl);
  }, [failed, fontUrl]);

  const signature = JSON.stringify(look);
  useEffect(() => {
    signRef.current?.update(lookRef.current);
  }, [signature]);

  return (
    <div ref={rootRef} className={`relative h-full w-full overflow-hidden ${className}`} style={style}>
      <span
        className={
          failed
            ? 'absolute inset-0 grid place-items-center text-[clamp(2rem,12vw,8rem)] whitespace-pre [text-shadow:0_0_0.12em_currentColor]'
            : 'absolute h-px overflow-hidden whitespace-pre [clip-path:inset(50%)]'
        }
        style={{ fontFamily, fontWeight, fontStyle, color: palette[0] }}
      >
        {text}
      </span>
    </div>
  );
};

export default NeonText;

function Waves() {
  const lines = Array.from({ length: 28 }, (_, index) => {
    const y = index * 12 - 40;
    const offset = 100 * Math.sin(index / 6);
    return `M0 ${y} C 130 ${y + offset}, 210 ${y - offset}, 300 ${y} S 460 ${y - 60}, 600 ${y + 10}`;
  });
  return (
    <svg className="tl-backdrop" viewBox="0 0 600 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path d={lines.join('')} fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Contours() {
  return (
    <svg
      className="tl-backdrop"
      viewBox="-200 -120 400 240"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
    >
      {Array.from({ length: 18 }, (_, i) => {
        const r = 30 + i * 11;
        return (
          <rect
            key={i}
            x={-r}
            y={-r}
            width={r * 2}
            height={r * 2}
            rx={r * 0.35}
            transform={`rotate(${i * 3 - 20})`}
            vectorEffect="non-scaling-stroke"
          />
        );
      })}
    </svg>
  );
}

function Halftone() {
  const dots = Array(15).fill('');
  for (let x = 5; x < 400; x += 10) {
    for (let y = 5; y < 240; y += 10) {
      const size = Math.round(7 + 7 * Math.cos((y - x * 0.42) / 40 + Math.sin(x / 45)));
      dots[size] += `M${x} ${y}h0`;
    }
  }
  return (
    <svg
      className="tl-backdrop"
      viewBox="0 0 400 240"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      stroke="currentColor"
      strokeLinecap="round"
    >
      {dots.map((path, i) => (
        <path key={i} d={path} strokeWidth={0.75 + i * 0.5} />
      ))}
    </svg>
  );
}

function Stage() {
  return (
    <svg
      className="tl-backdrop tl-stage"
      viewBox="-270 -132 540 306"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
    >
      <ellipse cx="0" cy="122" rx="262" ry="22" vectorEffect="non-scaling-stroke" />
      <path d="M-262 122V132A262 22 0 0 0 262 132V122" vectorEffect="non-scaling-stroke" />
      <rect className="tl-solid" x="-246" y="-60" width="138" height="158" rx="13" vectorEffect="non-scaling-stroke" />
      <rect x="-239" y="-53" width="124" height="144" rx="7" vectorEffect="non-scaling-stroke" />
      <rect className="tl-solid" x="-160" y="-106" width="320" height="208" rx="12" vectorEffect="non-scaling-stroke" />
      <rect x="-152" y="-98" width="304" height="192" rx="5" vectorEffect="non-scaling-stroke" />
      <circle cx="0" cy="-102" r="1.4" vectorEffect="non-scaling-stroke" />
      <path
        className="tl-solid"
        d="M-178 102H178L194 110Q197 114 192 114H-192Q-197 114 -194 110Z"
        vectorEffect="non-scaling-stroke"
      />
      <path d="M-24 114Q-22 110.5 -17 110.5H17Q22 110.5 24 114" vectorEffect="non-scaling-stroke" />
      <rect className="tl-solid" x="132" y="-24" width="76" height="156" rx="16" vectorEffect="non-scaling-stroke" />
      <rect x="137" y="-19" width="66" height="146" rx="12" vectorEffect="non-scaling-stroke" />
      <rect x="158" y="-13" width="24" height="6" rx="3" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Waveform() {
  const bars = Array.from({ length: 81 }, (_, i) => {
    const x = i * 5;
    const peak = Math.sin(i * 0.17) ** 2 * 62 + Math.cos(i * 0.23) ** 2 * 42;
    const h = Math.round(6 + peak * (0.77 + 0.23 * Math.cos(i * 2.8)));
    return `M${x} -${h}V${h}`;
  });
  return (
    <svg className="tl-backdrop" viewBox="0 -120 400 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path d={bars.join('')} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

const TOOL_BACKDROPS = {
  'background-studio': Waves,
  'center-stage': Stage,
  'shape-magic': Contours,
  'texture-lab': Halftone,
  'sound-lab': Waveform
};

export default function ToolBackdrop({ id }) {
  const Art = TOOL_BACKDROPS[id];
  return Art ? <Art /> : null;
}

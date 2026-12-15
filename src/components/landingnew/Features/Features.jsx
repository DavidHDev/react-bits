import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ArrowRight, Boxes, Layers, MousePointerClick, Sparkles, Star, Type } from 'lucide-react';
import { HugeiconsIcon } from '@hugeicons/react';
import { TOOL_ICONS } from '../../../tools/toolIcons';
import { TOOLS } from '../../../constants/Tools';
import { GITHUB_URL } from '../../../constants/Site';
import useNearOnce from '../../../hooks/useNearOnce';
import { formatStars, useStars } from '../../../hooks/useStars';
import { TOTAL_COMPONENTS } from '../../../constants/Categories';
import { componentMetadata } from '../../../constants/Information';
import rbLogo from '../../../assets/logos/react-bits-logo-small.svg';
import { LANGUAGES, STYLES } from '../../../constants/codePreferences';
import CopyAction from '../CopyAction';
import AgentIcon from '../Agents/AgentIcon';
import './Features.css';

const COVERS = [
  'Backgrounds/HoloMosaic',
  'Backgrounds/LineSpiral',
  'Animations/DitherVeil',
  'Backgrounds/LiquidChrome',
  'Components/MorphSlider'
];

function Collection() {
  const [ref, near] = useNearOnce('160px 0px');
  return (
    <div ref={ref} className="ln-feat-covers">
      {COVERS.map((key, index) => {
        const { name, docsUrl, videoUrl } = componentMetadata[key];
        return (
          <Link
            key={key}
            to={new URL(docsUrl).pathname}
            style={{ '--n': index - 2, '--d': Math.abs(index - 2) }}
            aria-label={name.replace(/([a-z])([A-Z])/g, '$1 $2')}
          >
            <span>{near && <img src={videoUrl.replace('.webm', '.webp')} alt="" decoding="async" />}</span>
          </Link>
        );
      })}
    </div>
  );
}

function Editors() {
  const [ref, near] = useNearOnce('320px 0px');
  const [active, setActive] = useState(0);
  return (
    <div ref={ref} className="ln-feat-tools">
      {near && <img src="/assets/video/beams.webp" alt="" decoding="async" />}
      <div className="ln-feat-dock" style={{ '--active': active }}>
        {TOOLS.map((tool, index) => (
          <Link
            to={tool.path}
            key={tool.id}
            aria-label={tool.label}
            onPointerEnter={() => setActive(index)}
            onFocus={() => setActive(index)}
          >
            <HugeiconsIcon icon={TOOL_ICONS[tool.id]} size={20} strokeWidth={1.7} />
          </Link>
        ))}
        <div className="ln-feat-labels" aria-hidden="true">
          {TOOLS.map((tool, index) => (
            <span key={tool.id} data-active={index === active} style={{ '--offset': Math.sign(index - active) }}>
              {tool.label} <ArrowUpRight size={13} />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

const COLLECTIONS = [
  ['Text Animations', 'text-animations', Type, ['TechText', 'EchoText', 'DepthText']],
  ['Animations', 'animations', Sparkles, ['DitherVeil', 'CrystalizedBall', 'ElectricLogo']],
  ['Backgrounds', 'backgrounds', Layers, ['HoloMosaic', 'GradientWaves', 'LineSpiral']],
  ['Components', 'components', Boxes, ['FlexCarousel', 'CircularCarousel', 'MorphSlider']],
  ['Micro', 'micro', MousePointerClick, ['PulseHeart', 'SquishSwitch', 'TearTicket']]
];

function Discover() {
  const [ref, near] = useNearOnce('320px 0px');
  return (
    <nav ref={ref} className="ln-feat-collections" aria-label="Component categories">
      {COLLECTIONS.map(([name, slug, Icon, samples]) => (
        <Link key={slug} to={'/c/' + slug}>
          <Icon size={16} strokeWidth={1.6} aria-hidden="true" />
          {name}
          <span>
            {near &&
              samples.map(sample => (
                <img
                  key={sample}
                  src={componentMetadata[name.replace(' ', '') + '/' + sample].videoUrl.replace('.webm', '.webp')}
                  alt=""
                  decoding="async"
                />
              ))}
          </span>
        </Link>
      ))}
    </nav>
  );
}

function StackChoice({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="ln-feat-choice">
      {options.map(([id, name, icon]) => (
        <button key={id} type="button" aria-pressed={id === value} onClick={() => onChange(id)}>
          <i data-icon={id} style={{ '--icon': 'url(' + icon + ')' }} aria-hidden="true" />
          {name}
        </button>
      ))}
    </div>
  );
}

function Stack() {
  const [language, setLanguage] = useState('TS');
  const [styles, setStyles] = useState('TW');
  const item = '@react-bits/Aurora-' + language + '-' + styles;
  return (
    <div className="ln-feat-stack">
      <StackChoice label="Language" options={LANGUAGES} value={language} onChange={setLanguage} />
      <StackChoice label="Styling" options={STYLES} value={styles} onChange={setStyles} />
      <CopyAction
        key={item}
        label={'Copy install command for ' + item}
        text={'npx shadcn@latest add ' + item}
        className="ln-feat-install"
      >
        <code>
          @react-bits/Aurora-
          <b>
            {language}-{styles}
          </b>
        </code>
      </CopyAction>
    </div>
  );
}

const WIRES = [
  ['Claude Code', 'M0 41H17C50 41 45 4 78 4H100'],
  ['Cursor', 'M0 54H100'],
  ['Codex', 'M0 67H17C50 67 45 104 78 104H100']
];

function Connections() {
  const id = useId();
  return (
    <div className="ln-feat-connect" aria-hidden="true">
      <div className="ln-feat-node">
        <img src={rbLogo} alt="" width="42" height="38" />
      </div>
      <svg className="ln-feat-cables" viewBox="0 0 100 108" preserveAspectRatio="none" fill="none">
        {WIRES.map(([name, path], index) => (
          <g key={name} data-agent={name}>
            <linearGradient id={id + index} gradientUnits="userSpaceOnUse" x1="0" x2="100" y1="0" y2="0">
              <stop stopColor="var(--feat-track)" />
              <stop offset="0.7" stopColor="currentColor" />
            </linearGradient>
            <path vectorEffect="non-scaling-stroke" d={path} stroke="var(--feat-track)" />
            <path
              className="ln-feat-signal"
              pathLength="1"
              d={path}
              stroke={'url(#' + id + index + ')'}
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </g>
        ))}
      </svg>
      <div className="ln-feat-clients">
        {WIRES.map(([name]) => (
          <div className="ln-feat-client" data-agent={name} key={name}>
            <AgentIcon name={name} />
            <span>{name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Community() {
  const stars = formatStars(useStars());
  return (
    <div className="ln-feat-sky" aria-hidden="true">
      <div className="ln-feat-starfield" />
      <span>
        <Star size={15} strokeWidth={1.6} /> GitHub Stars
      </span>
      <strong>{stars}</strong>
      <div className="ln-feat-horizon" />
    </div>
  );
}

const FEATURES = [
  {
    title: TOTAL_COMPONENTS + ' components',
    body: 'Explore text animations, galleries, menus and interactive backgrounds.',
    size: 5,
    visual: <Collection />,
    to: '/get-started/index'
  },
  {
    title: 'Visual editors',
    body: 'Make graphics, mockups and sounds in your browser.',
    size: 3,
    visual: <Editors />,
    to: '/tools'
  },
  {
    title: 'Organized by category',
    body: 'Browse by category or search by name, effect or interaction.',
    size: 4,
    visual: <Discover />,
    to: '/get-started/index'
  },
  {
    title: 'Pick your stack',
    body: 'Choose JavaScript or TypeScript, then style it with plain CSS or Tailwind.',
    size: 4,
    visual: <Stack />,
    to: '/get-started/installation'
  },
  {
    title: 'Use your coding agent',
    body: 'Connect your editor to the registry or copy a prompt with your exact settings.',
    size: 5,
    visual: <Connections />,
    to: '/get-started/mcp'
  },
  {
    title: 'Open source',
    body: 'Read the source, report a bug or contribute on GitHub.',
    size: 3,
    visual: <Community />,
    to: GITHUB_URL
  }
];

export default function Features() {
  return (
    <section className="ln-features-section" aria-labelledby="features-title">
      <div className="ln-features-inner">
        <header className="ln-section-heading">
          <h2 className="ln-features-title" id="features-title">
            What&apos;s inside
          </h2>
          <p>Every component comes with an interactive preview, editable source and installation instructions.</p>
        </header>
        <div className="ln-features-grid">
          {FEATURES.map(({ title, body, size, visual, to }) => (
            <article key={title} className="ln-features-card" style={{ '--cols': size }}>
              <div className="ln-features-art">{visual}</div>
              <div className="ln-features-caption">
                <h3>
                  {to === GITHUB_URL ? (
                    <a href={to} target="_blank" rel="noopener noreferrer">
                      {title}
                      <ArrowUpRight size={17} aria-hidden="true" />
                    </a>
                  ) : (
                    <Link to={to}>
                      {title}
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  )}
                </h3>
                <p>{body}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

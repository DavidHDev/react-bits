import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Check, CodeXml, Eye, Terminal } from 'lucide-react';
import useNearOnce from '../../../hooks/useNearOnce';
import useReducedMotion from '../../../hooks/useReducedMotion';
import { PRESETS } from '../../../demo/Backgrounds/presets/Grainient';
import { registryUrl } from '../../../utils/aiExport';
import AgentIcon from '../Agents/AgentIcon';
import CopyAction from '../CopyAction';
import './HowItWorks.css';

const Grainient = lazy(() => import('../../../content/Backgrounds/Grainient/Grainient'));
const METHODS = ['Terminal', 'Claude Code', 'Cursor', 'Codex'];
const PALETTES = ['Ember', 'Lagoon', 'Dusk', 'Satin'];
const COMMAND = 'npx shadcn@latest add @react-bits/Grainient-TS-TW';

function InstallPanel({ palette, usage }) {
  const [method, setMethod] = useState('Terminal');
  const cli = method === 'Terminal';
  const request = 'Add the React Bits Grainient background to my hero section using the ' + palette + ' palette.';
  const prompt = [
    request,
    'Install the TypeScript and Tailwind version with ' + COMMAND + '.',
    'Registry source and dependencies: ' + registryUrl('Grainient', 'TS', 'TW'),
    'Apply these settings behind the existing hero content and keep the text readable.',
    usage
  ].join('\n\n');
  return (
    <div className="ln-how-window" id="agents">
      <div className="ln-how-methods" role="group" aria-label="Installation method">
        {METHODS.map(name => (
          <button
            type="button"
            key={name}
            data-agent={name}
            aria-pressed={name === method}
            onClick={() => setMethod(name)}
          >
            {name === 'Terminal' ? <Terminal size={17} aria-hidden="true" /> : <AgentIcon name={name} />}
            <span>{name}</span>
          </button>
        ))}
      </div>
      <div className="ln-how-term">
        <div className="ln-how-input">
          <span aria-hidden="true">{cli ? '$' : '›'}</span>
          <code>{cli ? COMMAND : request}</code>
          <CopyAction
            key={cli ? 'cli' : prompt}
            label={cli ? 'Copy install command' : 'Copy prompt for ' + method}
            text={cli ? COMMAND : prompt}
            className="ln-how-copy"
            size={15}
          />
        </div>
        <div className="ln-how-output" key={method} aria-label="Example output">
          <span>
            <Check size={14} aria-hidden="true" />
            {cli ? 'Checked registry' : 'Installed Grainient.tsx'}
          </span>
          <span>
            <Check size={14} aria-hidden="true" />
            {cli ? 'Created components/Grainient.tsx' : 'Applied the ' + palette + ' palette'}
          </span>
        </div>
      </div>
    </div>
  );
}

function GrainientPreview({ settings }) {
  const [ref, near] = useNearOnce('240px 0px');
  const reduced = useReducedMotion();
  const lite = document.documentElement.hasAttribute('data-lite');
  return (
    <div
      className="ln-how-preview"
      ref={ref}
      role="img"
      aria-label="Grainient background preview"
      style={{ background: 'linear-gradient(45deg,' + settings.colors.join(',') + ')' }}
    >
      {near && !reduced && (
        <Suspense fallback={null}>
          <Grainient {...settings} intro={false} dpr={lite ? 0.8 : Math.min(window.devicePixelRatio || 1, 1.15)} />
        </Suspense>
      )}
    </div>
  );
}

export default function HowItWorks() {
  const [palette, setPalette] = useState(PALETTES[0]);
  const [showCode, setShowCode] = useState(false);
  const settings = PRESETS[palette.toLowerCase()];
  const usage = [
    "import Grainient from './Grainient';",
    '',
    '<Grainient',
    "  colors={['" + settings.colors.join("', '") + "']}",
    '  angle={' + settings.angle + '}',
    '  flow={' + settings.flow + '}',
    '  bands={' + settings.bands + '}',
    '  silk={' + settings.silk + '}',
    '  softness={' + settings.softness + '}',
    '  intro={false}',
    '/>'
  ].join('\n');
  return (
    <section className="ln-how-section" aria-labelledby="ln-how-title">
      <div className="ln-how-inner">
        <div className="ln-how-copy-block">
          <h2 className="ln-how-title" id="ln-how-title">
            One command. Your code.
          </h2>
          <p className="ln-how-sub">
            Install a component from your terminal or copy a prompt for your coding agent. The source goes straight into
            your project.
          </p>
          <div className="ln-how-links">
            <Link to="/get-started/installation">
              Installation guide <ArrowRight size={15} />
            </Link>
            <Link to="/get-started/mcp">
              Set up MCP <ArrowRight size={15} />
            </Link>
          </div>
          <InstallPanel palette={palette} usage={usage} />
        </div>
        <div className="ln-how-visual">
          <div className="ln-how-stage">
            {showCode ? (
              <div className="ln-how-source">
                <CopyAction className="ln-how-copy" text={usage} label="Copy usage code" size={16} />
                <pre>
                  <code>{usage}</code>
                </pre>
              </div>
            ) : (
              <GrainientPreview settings={settings} />
            )}
          </div>
          <div className="ln-how-controls">
            <Link to="/backgrounds/grainient">
              Grainient <ArrowUpRight size={15} />
            </Link>
            <div className="ln-how-colors" role="group" aria-label="Grainient palette">
              {PALETTES.map(name => (
                <button
                  key={name}
                  type="button"
                  aria-label={name}
                  aria-pressed={name === palette}
                  onClick={() => setPalette(name)}
                >
                  <span
                    style={{
                      background: 'linear-gradient(45deg,' + PRESETS[name.toLowerCase()].colors.join(',') + ')'
                    }}
                  />
                </button>
              ))}
            </div>
            <button
              type="button"
              className="ln-how-mode"
              aria-label={showCode ? 'Show preview' : 'Show code'}
              onClick={() => setShowCode(!showCode)}
            >
              {showCode ? <Eye size={16} /> : <CodeXml size={16} />}
              <span>{showCode ? 'Preview' : 'Code'}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

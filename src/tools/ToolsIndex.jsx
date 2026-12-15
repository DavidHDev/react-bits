import { Link } from 'react-router-dom';
import { ArrowUpRight, BriefcaseBusiness } from 'lucide-react';
import ProCard from '../components/common/ProCard';
import SponsorsCard from '../components/common/SponsorsCard';
import ReactBitsLogo from '../assets/logos/react-bits-logo.svg';
import { TOOLS } from '../constants/Tools';
import ToolBackdrop from './ToolBackdrop';
import '../css/category.css';
import '../css/tools-index.css';

const BLURBS = {
  'background-studio':
    'Pick a preset, tune the motion and colors, then export React code, a 4K image or a looping video.',
  'center-stage':
    'Frame a screenshot or recording in a phone, laptop or browser. Adjust the camera, lighting and depth of field.',
  'shape-magic': 'Build a mark from shapes or import your SVG. Try finishes like chrome, glass and neon.',
  'texture-lab': 'Layer grain, halftone and ASCII effects on photos, video or a live camera feed.',
  'sound-lab': 'Adjust pitch, tone and timing. Download the audio or install it with one command.'
};

function ToolCard({ tool }) {
  const { id, label, icon: Icon, path, tagline } = tool;
  return (
    <Link to={path} className={`pg-tile tl-card tl-card--${id}`}>
      <div className="pg-well tl-well">
        <ToolBackdrop id={id} />
        <img className="tl-logo" src={ReactBitsLogo} alt="" width="115" height="23" />
        <h2 className="tl-pill">
          <span className="tl-icon">
            <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
          </span>
          {label}
        </h2>
      </div>
      <div className="tl-caption">
        <div className="tl-caption-row">
          {tagline}
          <ArrowUpRight size={17} strokeWidth={1.7} aria-hidden="true" />
        </div>
        <p>{BLURBS[id] || tool.description}</p>
      </div>
    </Link>
  );
}

export default function ToolsIndex() {
  return (
    <main className="pg tl">
      <div className="tl-layout">
        <div className="tl-main">
          <header className="tl-head">
            <p className="tl-eyebrow">
              <BriefcaseBusiness size={16} strokeWidth={1.7} aria-hidden="true" />
              Free creative tools
            </p>
            <h1 className="pg-title">Make your product look and sound its best</h1>
          </header>
          <div className="tl-grid">
            {TOOLS.map(tool => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </div>
        </div>
        <aside className="tl-rail">
          <ProCard />
          <SponsorsCard />
        </aside>
      </div>
    </main>
  );
}

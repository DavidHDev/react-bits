import { Link } from 'react-router-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import ArrowRight02Icon from '@hugeicons/core-free-icons/ArrowRight02Icon';
import { TOTAL_COMPONENTS } from '../../../constants/Categories';
import { GITHUB_URL } from '../../../constants/Site';
import useActiveUsers from '../../../hooks/useActiveUsers';
import HeroChip from './HeroChip';

function HeroAudience() {
  const count = useActiveUsers();

  return (
    <div className="lh-audience">
      {count !== null && (
        <>
          <span className="lh-live-dot" aria-hidden="true" />
          <span>
            <strong>{count.toLocaleString('en-US')}</strong> {count === 1 ? 'user' : 'users'} active recently
          </span>
        </>
      )}
    </div>
  );
}

export default function HeroIntro() {
  return (
    <header className="lh-top">
      <HeroChip />
      <h1 className="lh-title">
        Animated React components <br />
        for memorable websites.
      </h1>
      <p className="lh-lede">
        <span>
          Customize <strong>{TOTAL_COMPONENTS} free React components</strong>
          <span className="lh-lede-detail"> in your browser</span>.
        </span>{' '}
        <span>
          Copy the code or let <span className="lh-lede-detail">your </span>AI
          <span className="lh-lede-detail"> agent</span> install them.
        </span>
      </p>
      <div className="lh-actions">
        <Link to="/get-started/index" className="lh-btn lh-btn--primary">
          Browse components
          <HugeiconsIcon icon={ArrowRight02Icon} size={17} strokeWidth={1.8} />
        </Link>
        <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="lh-btn lh-btn--ghost">
          Star on GitHub
        </a>
      </div>
      <HeroAudience />
    </header>
  );
}

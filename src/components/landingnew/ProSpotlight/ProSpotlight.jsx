import Reveal from '../Reveal';
import { HugeiconsIcon } from '@hugeicons/react';
import ArrowRight02Icon from '@hugeicons/core-free-icons/ArrowRight02Icon';

import { PRO_LIBRARY_SUMMARY } from '../../../constants/Pro';
import ProPillars from '../../common/Pro/ProPillars';
import useProImpression from '../../../hooks/useProImpression';
import { proLinkProps } from '../../../utils/pro';
import './ProSpotlight.css';

const PLACEMENT = 'landing-pro-spotlight';

const ProSpotlight = () => {
  const impressionRef = useProImpression(PLACEMENT);

  return (
    <section className="ln-prospot-section" ref={impressionRef}>
      <Reveal className="ln-prospot-inner">
        <header className="ln-prospot-header">
          <div className="ln-prospot-copy">
            <h2>Build the whole product</h2>
            <p>Explore {PRO_LIBRARY_SUMMARY} with source you can edit.</p>
          </div>

          <a
            className="ln-prospot-btn ln-prospot-btn--primary"
            {...proLinkProps('/#pricing', PLACEMENT, { sameTab: true })}
          >
            Get React Bits Pro
            <HugeiconsIcon icon={ArrowRight02Icon} size={17} strokeWidth={1.8} />
          </a>
        </header>

        <ProPillars placement="landing-pro" />
      </Reveal>
    </section>
  );
};

export default ProSpotlight;

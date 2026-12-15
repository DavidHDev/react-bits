import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import { Copy01Icon, Tick02Icon } from '@hugeicons/core-free-icons';
import useProImpression from '../../hooks/useProImpression';
import { PRO_LIBRARY_SUMMARY, PRO_UPSELLS } from '../../constants/Pro';
import { proLinkProps } from '../../utils/pro';
import ProCardDither from './ProCardDither';
import ProCardLight from './ProCardLight';
import proLogo from '../../assets/logos/react-bits-pro-logo.svg';

const PROMO = {
  code: 'JOY40',
  label: '40% off',
  dates: 'until 31 Dec',
  start: new Date('2026-12-01T00:00:00+14:00'),
  end: new Date('2027-01-01T00:00:00-12:00')
};

const promoActive = () => {
  const now = Date.now();
  return now >= PROMO.start.getTime() && now < PROMO.end.getTime();
};

const ProCardPromo = () => {
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  const offer = `${PROMO.label} lifetime plans ${PROMO.dates}`;

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(PROMO.code);
    } catch {
      return;
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1600);
  };

  return (
    <>
      <button
        type="button"
        className="pro-card-promo"
        onClick={copy}
        title={offer}
        aria-label={`${offer}. ${copied ? 'Copied' : 'Copy discount code'} ${PROMO.code}`}
      >
        <span className="pro-card-promo-text">
          <span className="pro-card-promo-label">{PROMO.label}</span> {PROMO.dates}
        </span>
        <span className="pro-card-promo-code">
          {PROMO.code}
          <HugeiconsIcon icon={copied ? Tick02Icon : Copy01Icon} size={14} strokeWidth={1.8} aria-hidden="true" />
        </span>
      </button>
      <span className="pro-card-promo-status" aria-live="polite">
        {copied ? 'Discount code copied' : ''}
      </span>
    </>
  );
};

const ProCard = () => {
  const { pathname } = useLocation();
  const category = pathname.split('/').filter(Boolean)[0];
  const config = PRO_UPSELLS.default;
  const isProRoute = pathname.startsWith('/pro');
  const destination = isProRoute ? '/#pricing' : config.path;
  const ctaLabel = isProRoute ? 'Get React Bits Pro' : 'Explore React Bits Pro';
  const impressionRef = useProImpression('right-panel-card', { category: category || 'unknown' });
  const link = proLinkProps(destination, 'right-panel-card', {
    params: { category: category || 'unknown' },
    sameTab: true
  });

  return (
    <div ref={impressionRef} className="pro-card-link">
      <article className="pro-card">
        <a {...link} className="pro-card-cover" tabIndex={-1} aria-hidden="true" />
        <div className="pro-card-preview" aria-hidden="true">
          <ProCardDither className="pro-card-dither" />
          <img className="pro-card-logo" src={proLogo} alt="" width={144} height={21} />
        </div>

        <div className="pro-card-content">
          <h3 className="pro-card-title">{config.title}</h3>
          <p className="pro-card-desc">{PRO_LIBRARY_SUMMARY}.</p>

          {promoActive() && <ProCardPromo />}

          <a {...link} className="pro-card-cta">
            <ProCardLight />
            <span>{ctaLabel}</span>
          </a>
        </div>
      </article>
    </div>
  );
};

export default ProCard;

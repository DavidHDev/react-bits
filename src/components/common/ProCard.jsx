import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import { Copy01Icon, Tick02Icon } from '@hugeicons/core-free-icons';
import useProImpression from '../../hooks/useProImpression';
import { PRO_COUNTS, PRO_UPSELLS } from '../../constants/Pro';
import { proLinkProps } from '../../utils/pro';
import ProCardDither from './ProCardDither';

const PROMO = {
  code: 'JOY40',
  label: 'Winter Discount (40% off)',
  dates: 'Dec 1–31',
  start: new Date(2026, 11, 1),
  end: new Date(2027, 0, 1)
};

const promoActive = () => {
  const now = Date.now();
  return now >= PROMO.start.getTime() && now < PROMO.end.getTime();
};

const ProCardPromo = () => {
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);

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
    <div className="pro-card-promo">
      <div className="pro-card-promo-text">
        <span className="pro-card-promo-label">{PROMO.label}</span>
        <span className="pro-card-promo-dates">{PROMO.dates}</span>
      </div>
      <button
        type="button"
        className="pro-card-promo-code"
        onClick={copy}
        aria-label={copied ? `Copied ${PROMO.code}` : `Copy discount code ${PROMO.code}`}
      >
        <span className="pro-card-promo-value">{PROMO.code}</span>
        <HugeiconsIcon
          icon={copied ? Tick02Icon : Copy01Icon}
          size={14}
          strokeWidth={1.8}
          className="pro-card-promo-icon"
          aria-hidden="true"
        />
      </button>
      <span className="pro-card-promo-status" aria-live="polite">
        {copied ? 'Discount code copied' : ''}
      </span>
    </div>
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
          <img
            className="pro-card-og pro-card-og-dark"
            src="/assets/pro-card/og-dark.webp"
            alt=""
            width={800}
            height={420}
            loading="lazy"
            decoding="async"
          />
          <img
            className="pro-card-og pro-card-og-light"
            src="/assets/pro-card/og-light.webp"
            alt=""
            width={800}
            height={420}
            loading="lazy"
            decoding="async"
          />
        </div>

        <div className="pro-card-content">
          <h3 className="pro-card-title">{config.title}</h3>
          <p className="pro-card-desc">{config.description}</p>
          <div className="pro-card-counts">
            <span>
              {PRO_COUNTS.components} Components · {PRO_COUNTS.blocks} Blocks
            </span>
            <span>
              {PRO_COUNTS.appUi} App UI · {PRO_COUNTS.templates} Templates · {PRO_COUNTS.agentKit} Agent Skills
            </span>
          </div>

          {promoActive() && <ProCardPromo />}

          <a {...link} className="pro-card-cta ln-navbar-pro">
            <span>{ctaLabel}</span>
          </a>
        </div>
      </article>
    </div>
  );
};

export default ProCard;

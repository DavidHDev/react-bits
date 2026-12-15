import { useState } from 'react';
import { LuArrowUpRight, LuPlus } from 'react-icons/lu';

import Navbar from '../components/landingnew/Navbar/Navbar';
import Footer from '../components/landingnew/Footer/Footer';
import Testimonials from '../components/landingnew/Testimonials/Testimonials';
import ProCta from '../components/common/Pro/ProCta';
import ProShowcase from '../components/common/Pro/ProShowcase';
import ProComparison from '../components/common/Pro/ProComparison';
import ProPillars from '../components/common/Pro/ProPillars';
import {
  PRO_COUNTS,
  PRO_LIBRARY_SUMMARY,
  PRO_NEW_COUNTS,
  PRO_FAQ,
  PRO_TESTIMONIALS,
  PRO_FREE_COPY
} from '../constants/Pro';
import { PAGE_METADATA } from '../constants/pageMetadata';
import { proUrl, proLinkProps, trackProClick, proAgentKitPreview } from '../utils/pro';
import useProManifest from '../hooks/useProManifest';
import useInView from '../hooks/useInView';
import usePreviewMediaAllowed from '../hooks/usePreviewMediaAllowed';
import useProImpression from '../hooks/useProImpression';
import usePageSEO from '../hooks/usePageSEO';
import useScrollToTop from '../hooks/useScrollToTop';
import ReactBitsProLogo from '../assets/logos/react-bits-pro-logo.svg';

const HERO_PLACEMENT = 'pro-hub-hero';

const CTA_PLACEMENT = 'pro-hub-cta';

/** Template recordings often open on a black or half-painted frame. */
const VIDEO_START_TIME = 0.4;

function TemplatePreview({ src }) {
  const [ref, visible] = useInView('0px');
  const allowVideo = usePreviewMediaAllowed({ requirePointer: false });
  const poster = '/assets/pro/showcase/templates/portfolio-poster.webp';

  return (
    <span className="prox-free-media" ref={ref}>
      {visible && allowVideo ? (
        <video
          src={src}
          poster={poster}
          muted
          loop
          playsInline
          autoPlay
          aria-hidden="true"
          onLoadedMetadata={event => {
            event.currentTarget.currentTime = VIDEO_START_TIME;
          }}
        />
      ) : (
        <img src={poster} alt="" loading="lazy" decoding="async" />
      )}
    </span>
  );
}

const ProPage = () => {
  useScrollToTop();
  usePageSEO({ ...PAGE_METADATA['/pro'], path: '/pro' });

  const [openFaq, setOpenFaq] = useState(null);
  const heroImpressionRef = useProImpression(HERO_PLACEMENT);
  const comparisonImpressionRef = useProImpression('pro-hub-comparison');

  const { manifest } = useProManifest();

  const templates = manifest?.templates || [];

  // The free template and free skill are the strongest proof on the page, so
  // they get their own strip rather than hiding inside a grid.
  const freeTemplate = templates.find(t => t.isFree);
  const freeSkill = manifest?.agentKit?.find(a => a.tier === 'free');

  return (
    <div className="pro-landing">
      <Navbar showDocs />

      <main className="prox">
        <section className="prox-hero" ref={heroImpressionRef}>
          <div className="prox-inner prox-hero-inner">
            <span
              className="prox-hero-mark"
              style={{ '--prox-mark': `url(${ReactBitsProLogo})` }}
              role="img"
              aria-label="React Bits Pro"
            />

            <h1 className="prox-hero-title">
              The UI Library for <br />
              Humans and AI Agents
            </h1>

            <p className="prox-hero-desc">
              <strong>{PRO_LIBRARY_SUMMARY}.</strong> Browse the library yourself or let your agent do the searching.
            </p>

            <div className="prox-actions">
              <a className="prox-btn prox-btn-primary" href="#plans">
                Compare plans
              </a>
              <a
                className="prox-btn prox-btn-ghost"
                {...proLinkProps('/docs/components', 'pro-hub-hero-catalogue', { sameTab: true })}
              >
                Browse the library
              </a>
            </div>
          </div>

          <ProShowcase />
        </section>

        <section className="prox-section">
          <div className="prox-inner">
            <header className="prox-head ln-section-heading">
              <h2 className="prox-title">Five libraries in one</h2>
              <p className="prox-sub">
                <span>Explore {PRO_NEW_COUNTS.appUi} new App UI blocks and</span>{' '}
                <span>{PRO_NEW_COUNTS.templates} new templates for Next.js and Astro.</span>
              </p>
            </header>

            <ProPillars placement="pro-hub" />
          </div>
        </section>

        {(freeTemplate || freeSkill) && (
          <section className="prox-section">
            <div className="prox-inner">
              <header className="prox-head ln-section-heading">
                <h2 className="prox-title">Try it in your project</h2>
                <p className="prox-sub">
                  <span>A full website and a design skill</span> <span>for your agent, both free to use.</span>
                </p>
              </header>

              <div className="prox-free">
                {freeTemplate && (
                  <article className="prox-free-card">
                    {freeTemplate.videoUrl && <TemplatePreview src={freeTemplate.videoUrl} />}
                    <div className="prox-free-body">
                      <span className="prox-free-kind">Free template</span>
                      <h3 className="prox-free-title">{freeTemplate.name}</h3>
                      <p className="prox-free-desc">{PRO_FREE_COPY[freeTemplate.slug] || freeTemplate.description}</p>
                      <div className="prox-free-actions">
                        <a
                          className="prox-btn prox-btn-sm prox-btn-primary"
                          href={proUrl(freeTemplate.href, 'pro-hub-free-template', { rb_item: freeTemplate.slug })}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => trackProClick('pro-hub-free-template', { item: freeTemplate.slug })}
                        >
                          Download template
                        </a>
                        {freeTemplate.livePreviewUrl && (
                          <a
                            className="prox-free-link"
                            href={proUrl(freeTemplate.livePreviewUrl, 'pro-hub-free-template-live', {
                              rb_item: freeTemplate.slug
                            })}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => trackProClick('pro-hub-free-template-live', { item: freeTemplate.slug })}
                          >
                            Live site
                            <LuArrowUpRight size={14} aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                )}

                {freeSkill && (
                  <article className="prox-free-card">
                    <span className="prox-free-media">
                      <img src={proAgentKitPreview(freeSkill)} alt="" loading="lazy" decoding="async" />
                    </span>
                    <div className="prox-free-body">
                      <span className="prox-free-kind">Free agent skill</span>
                      <h3 className="prox-free-title">{freeSkill.name}</h3>
                      <p className="prox-free-desc">{PRO_FREE_COPY[freeSkill.slug] || freeSkill.summary}</p>
                      <div className="prox-free-actions">
                        <a
                          className="prox-btn prox-btn-sm prox-btn-primary"
                          href={proUrl(freeSkill.href, 'pro-hub-free-skill', { rb_item: freeSkill.slug })}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => trackProClick('pro-hub-free-skill', { item: freeSkill.slug })}
                        >
                          Install skill
                        </a>
                        <a
                          className="prox-free-link"
                          {...proLinkProps('/docs/agent-kit', 'pro-hub-free-skill-catalogue', { sameTab: true })}
                        >
                          All skills
                          <LuArrowUpRight size={14} aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  </article>
                )}
              </div>
            </div>
          </section>
        )}

        <Testimonials tweets={PRO_TESTIMONIALS} />

        <section id="plans" className="prox-section" ref={comparisonImpressionRef}>
          <div className="prox-inner">
            <header className="prox-head ln-section-heading">
              <h2 className="prox-title">Compare plans</h2>
              <p className="prox-sub">
                <span>Every paid plan adds {PRO_COUNTS.components} components</span>{' '}
                <span>and access to the Pro MCP server.</span>
              </p>
            </header>

            <ProComparison />
          </div>
        </section>

        <section className="prox-section">
          <div className="prox-inner prox-faq-layout">
            <div className="prox-faq-aside">
              <h2 className="prox-title">Questions, answered</h2>
              <p className="prox-sub">
                The things people ask before buying. If yours is not here, email{' '}
                <a href="mailto:pro@reactbits.dev">pro@reactbits.dev</a>.
              </p>
            </div>

            <div className="prox-faq">
              {PRO_FAQ.map((item, i) => {
                const isOpen = openFaq === i;
                return (
                  <div className={`prox-faq-item${isOpen ? ' open' : ''}`} key={item.q}>
                    <button
                      type="button"
                      className="prox-faq-q"
                      id={`prox-faq-q-${i}`}
                      aria-expanded={isOpen}
                      aria-controls={`prox-faq-panel-${i}`}
                      onClick={() => setOpenFaq(isOpen ? null : i)}
                    >
                      <span>{item.q}</span>
                      <LuPlus className="prox-faq-icon" size={17} />
                    </button>

                    <div
                      className="prox-faq-panel"
                      id={`prox-faq-panel-${i}`}
                      role="region"
                      aria-labelledby={`prox-faq-q-${i}`}
                      aria-hidden={!isOpen}
                    >
                      <div className="prox-faq-panel-inner">
                        <p className="prox-faq-a">{item.a}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <Footer
        lead={
          <ProCta
            title="Build with React Bits Pro"
            description="Get editable source code and lifetime updates for your plan."
            placement={CTA_PLACEMENT}
            secondary={{ to: 'https://pro.reactbits.dev/docs/introduction', label: 'Explore the library' }}
            showArrows={false}
          />
        }
      />
    </div>
  );
};

export default ProPage;

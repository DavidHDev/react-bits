import { lazy, Suspense } from 'react';
import Navbar from '@/components/landingnew/Navbar/Navbar';
import Hero from '@/components/landingnew/Hero/Hero';
import useScrollToTop from '../hooks/useScrollToTop';
import usePageSEO from '../hooks/usePageSEO';
import { HOME_SEO } from '../utils/siteSeo';

const LandingSections = lazy(async () => {
  // Let the hero paint before fetching the rest of the page, unless a link targets a section.
  if (!window.location.hash && window.requestIdleCallback) {
    await new Promise(resolve => window.requestIdleCallback(resolve, { timeout: 200 }));
  }
  return import('@/components/landingnew/LandingSections');
});

export default function LandingPage() {
  useScrollToTop();
  usePageSEO(HOME_SEO);

  return (
    <section className="landing-wrapper">
      <Navbar />
      <Hero />
      <Suspense fallback={null}>
        <LandingSections />
      </Suspense>
    </section>
  );
}

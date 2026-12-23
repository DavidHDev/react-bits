import { lazy, Suspense, useDeferredValue } from 'react';
import LandingShell from '@/components/landingnew/LandingShell';
import useHydrated from '../hooks/useHydrated';
import Navbar from '@/components/landingnew/Navbar/Navbar';
import Hero from '@/components/landingnew/Hero/Hero';
import useScrollToTop from '../hooks/useScrollToTop';
import usePageSEO from '../hooks/usePageSEO';
import { HOME_SEO } from '../utils/siteSeo';

async function importSections() {
  // Let the hero paint before fetching the rest of the page, unless a link targets a section.
  if (!window.location.hash && window.requestIdleCallback) {
    await new Promise(resolve => window.requestIdleCallback(resolve, { timeout: 200 }));
  }
  return import('@/components/landingnew/LandingSections');
}

let sectionsPromise;
const loadSections = () => (sectionsPromise ??= importSections());
const LandingSections = lazy(loadSections);
const LandingFooter = lazy(() => loadSections().then(module => ({ default: module.LandingFooter })));

export default function LandingPage() {
  useScrollToTop();
  usePageSEO(HOME_SEO);

  // Keep the prerendered links usable while React mounts the interactive preview in the background.
  const interactive = useDeferredValue(useHydrated());
  if (!interactive) return <LandingShell />;

  return (
    <LandingShell
      navbar={<Navbar />}
      preview={<Hero />}
      sections={
        <Suspense fallback={null}>
          <LandingSections />
        </Suspense>
      }
      footer={
        <Suspense fallback={null}>
          <LandingFooter />
        </Suspense>
      }
    />
  );
}

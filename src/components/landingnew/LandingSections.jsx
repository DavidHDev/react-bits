import { useEffect } from 'react';
import Features from './Features/Features';
import Testimonials from './Testimonials/Testimonials';
import LiveDemo from './LiveDemo/LiveDemo';
import Tools from './Tools/Tools';
import ProSpotlight from './ProSpotlight/ProSpotlight';
import HowItWorks from './HowItWorks/HowItWorks';
import Sponsors from './Sponsors/Sponsors';
import FAQ from './FAQ/FAQ';
import CTA from './CTA/CTA';
import Footer from './Footer/Footer';
import usePauseOffscreenAnimations from '../../hooks/usePauseOffscreenAnimations';

export default function LandingSections() {
  usePauseOffscreenAnimations();

  useEffect(() => {
    const hash = window.location.hash;
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, []);

  return (
    <>
      <Features />
      <LiveDemo />
      <HowItWorks />
      <ProSpotlight />
      <Tools />
      <Sponsors />
      <Testimonials />
      <FAQ />
    </>
  );
}

export function LandingFooter() {
  return <Footer lead={<CTA />} />;
}

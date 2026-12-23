import HeroIntro from './Hero/HeroIntro';

// Shared with the build so the headline and links stay in place during hydration.
export default function LandingShell({ navbar, preview, sections, footer }) {
  return (
    <div className={preview ? 'landing-wrapper' : 'landing-wrapper rb-intro'}>
      {navbar}
      <main>
        <section className="ln-hero lh">
          <div className="lh-inner">
            <HeroIntro />
            {preview}
          </div>
        </section>
        {sections}
      </main>
      {footer}
    </div>
  );
}

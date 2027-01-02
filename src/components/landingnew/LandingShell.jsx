import HeroIntro from './Hero/HeroIntro';

// Shared with the build so the headline and links stay in place during hydration.
export default function LandingShell({ navbar, preview, sections, footer }) {
  return (
    <div className={preview ? 'landing-wrapper' : 'landing-wrapper rb-intro'}>
      {navbar}
      <main>
        <section className="ln-hero lh">
          <div className="lh-inner">
            <aside className="ln-email-warning" aria-label="Security notice">
              <p>
                <strong>Security notice.</strong> Beware of unexpected &ldquo;Confirm Email Change&rdquo; emails claiming
                to be from React Bits Pro. Don&apos;t click any links in them.
              </p>
            </aside>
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

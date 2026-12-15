import { LuArrowUpRight } from 'react-icons/lu';
import { Link } from 'react-router-dom';
import { diamondSponsors, platinumSponsors, silverSponsors } from '../../constants/Sponsors';

const tiers = [
  { tier: 'diamond', label: 'Diamond', sponsors: diamondSponsors },
  { tier: 'platinum', label: 'Platinum', sponsors: platinumSponsors },
  { tier: 'silver', label: 'Silver', sponsors: silverSponsors }
];

const buildSponsorUrl = (url, tier) => {
  if (!url) return null;
  try {
    const u = new URL(url);
    u.searchParams.set('utm_source', 'reactbits');
    u.searchParams.set('utm_medium', 'sponsor');
    u.searchParams.set('utm_campaign', tier);
    u.searchParams.set('ref', 'reactbits');
    return u.toString();
  } catch {
    return `${url}${url.includes('?') ? '&' : '?'}utm_source=reactbits&utm_medium=sponsor&utm_campaign=${tier}&ref=reactbits`;
  }
};

const SponsorLogo = ({ sponsor, tier }) => {
  const logo = <img src={sponsor.imageUrl} alt={sponsor.name} />;

  if (!sponsor.url) return <div className="sc-sponsor">{logo}</div>;

  return (
    <a href={buildSponsorUrl(sponsor.url, tier)} target="_blank" rel="noopener noreferrer" className="sc-sponsor">
      {logo}
      {tier !== 'silver' && <LuArrowUpRight size={14} aria-hidden="true" />}
    </a>
  );
};

const SponsorsCard = () => {
  const hasOpenSlot = silverSponsors.length % 2 === 1;
  const sponsorLink = (
    <Link to="/sponsors#sponsor-plans" className="sc-become-link">
      Become a sponsor
      <LuArrowUpRight size={13} aria-hidden="true" />
    </Link>
  );

  return (
    <section className="sc-card" aria-label="Sponsors">
      {tiers.map(({ tier, label, sponsors }) =>
        sponsors.length ? (
          <div className={`sc-tier sc-tier-${tier}`} key={tier}>
            <h3 className="sc-tier-title">{label} sponsors</h3>
            <div className="sc-tier-grid">
              {sponsors.map(sponsor => (
                <SponsorLogo key={sponsor.id} sponsor={sponsor} tier={tier} />
              ))}
              {tier === 'silver' && hasOpenSlot && sponsorLink}
            </div>
          </div>
        ) : null
      )}
      {!hasOpenSlot && sponsorLink}
    </section>
  );
};

export default SponsorsCard;

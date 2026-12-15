import { useId, useLayoutEffect, useRef, useState } from 'react';
import Reveal from '../Reveal';
import { FaXTwitter } from 'react-icons/fa6';
import './Testimonials.css';

const TWEETS = [
  {
    handle: '@shadcn',
    avatar: 'https://pbs.twimg.com/profile_images/1593304942210478080/TUYae5z7_400x400.jpg',
    text: 'Everything about this is next level: the components, the registry, dynamic items.',
    url: 'https://x.com/shadcn/status/1962854085587275932'
  },
  {
    handle: '@gregberge_',
    avatar: 'https://pbs.twimg.com/profile_images/1722358890807861248/75S7CB3G_400x400.jpg',
    text: 'React Bits: A stellar collection of React components to make your landing pages shine ✨',
    url: 'https://x.com/gregberge_/status/1896425347866059041'
  },
  {
    handle: '@GibsonSMurray',
    avatar: null,
    text: 'React Bits has got to be the most artistic ui component lib I have seen in a while 🤌',
    url: 'https://x.com/GibsonSMurray/status/1889909058838339626'
  },
  {
    handle: '@orcdev',
    avatar: 'https://pbs.twimg.com/profile_images/1756766826736893952/6Gvg6jha_400x400.jpg',
    text: "React Bits has become the ultimate visual animation library for React. This level of flexibility doesn't exist anywhere else.",
    url: 'https://x.com/orcdev/status/2005627805938422123'
  },
  {
    handle: '@Logreg_n_coffee',
    avatar: 'https://pbs.twimg.com/profile_images/1554006663853592576/Gxtolzbo_400x400.jpg',
    text: 'Literally the coolest react library in react —',
    url: 'https://x.com/Logreg_n_coffee/status/1889573533425991992'
  },
  {
    handle: '@syskey_dmg',
    avatar: null,
    text: 'Just discovered reactbits.dev — a sleek, minimal, and super dev-friendly React component library. Clean UI, easy to use, and perfect for modern projects.',
    url: 'https://x.com/syskey_dmg/status/1929762648922398754'
  },
  {
    handle: '@DIYDevs',
    avatar: 'https://pbs.twimg.com/profile_images/1880284612062056448/4Y2C8Xnv_400x400.jpg',
    text: 'Have you heard of react bits? David Haz has lovingly put together a collection of animated and fully customizable React components.',
    url: 'https://x.com/DIYDevs/status/1892964440900763761'
  },
  {
    handle: '@irohandev',
    avatar: null,
    text: 'Got to know about React Bits and its just wow, the components are incredibly well designed! Really loved the overall feel and quality.',
    url: 'https://x.com/irohandev/status/1934877463064268822'
  },
  {
    handle: '@makwanadeepam',
    avatar: 'https://pbs.twimg.com/profile_images/1794450494686932992/wqRqF4dt_400x400.jpg',
    text: 'Really impressed by reactbits.dev. Check it out. The Splash Cursor effect is amazing.',
    url: 'https://x.com/makwanadeepam/status/1879416558461890864'
  }
];

const AUTHORS = {
  '@shadcn': 'shadcn',
  '@gregberge_': 'Greg Bergé',
  '@GibsonSMurray': 'Gibson',
  '@orcdev': 'OrcDev',
  '@theorcdev': 'OrcDev',
  '@Logreg_n_coffee': 'Rui',
  '@syskey_dmg': 'Tanmay',
  '@JuzzBk': 'BK',
  '@MajorBaguette': 'Dany',
  '@juandadotdev': 'Juan Martínez',
  '@MaartenSlebos': 'Maarten',
  '@NeuralAA': '0xA',
  '@justine_chang39': 'Justine Chang',
  '@adeelibr': 'Adeel Imran',
  '@nolansym': 'Jordan',
  '@mrterrycarson': 'Terry Carson'
};

const COLLAPSED_HEIGHT = 420;
const FADE_HEIGHT = 176;

const columnsFor = tweets => {
  const columns = [[], [], []];
  const heights = [0, 0, 0];
  for (const tweet of tweets) {
    const index = heights.indexOf(Math.min(...heights));
    columns[index].push(tweet);
    heights[index] += 5 + Math.ceil(tweet.text.length / 43);
  }
  return columns;
};

const TweetAvatar = ({ tweet }) => {
  const [failed, setFailed] = useState(false);
  if (tweet.avatar && !failed) {
    return <img src={tweet.avatar} alt="" className="ln-test-avatar" loading="lazy" onError={() => setFailed(true)} />;
  }
  return (
    <span className="ln-test-avatar ln-test-avatar-fallback" aria-hidden="true">
      {tweet.handle.replace(/^@/, '').slice(0, 2).toUpperCase()}
    </span>
  );
};

const TweetCard = ({ tweet }) => (
  <figure className="ln-test-card">
    <blockquote cite={tweet.url}>{tweet.text}</blockquote>
    <figcaption>
      <TweetAvatar tweet={tweet} />
      <span className="ln-test-author">
        <span>{tweet.name || AUTHORS[tweet.handle] || tweet.handle.slice(1)}</span>
        <span>{tweet.handle}</span>
      </span>
      <a href={tweet.url} target="_blank" rel="noopener noreferrer" aria-label={`View ${tweet.handle} on X`}>
        <FaXTwitter size={15} aria-hidden="true" />
      </a>
    </figcaption>
  </figure>
);

const Testimonials = ({ tweets = TWEETS, title = 'Straight from the timeline', className = '' }) => {
  const id = useId();
  const wall = useRef(null);
  const [expanded, setExpanded] = useState(false);
  const columns = columnsFor(tweets.slice(2));

  useLayoutEffect(() => {
    const node = wall.current;
    if (!node || expanded) return;
    const cards = node.querySelectorAll('figure');
    const sync = () => {
      const cutoff = node.getBoundingClientRect().top + COLLAPSED_HEIGHT - FADE_HEIGHT;
      const hidden = Array.from(cards, card => card.getBoundingClientRect().bottom > cutoff);
      cards.forEach((card, index) => {
        if (card.inert !== hidden[index]) card.inert = hidden[index];
      });
    };
    const observer = new ResizeObserver(sync);
    observer.observe(node);
    return () => {
      observer.disconnect();
      cards.forEach(card => {
        card.inert = false;
      });
    };
  }, [expanded, tweets]);

  const reveal = event => {
    const next = event.detail === 0 && wall.current.querySelector('[inert] a');
    setExpanded(true);
    if (next) requestAnimationFrame(() => next.focus());
  };

  return (
    <section className={`ln-test-section${className ? ` ${className}` : ''}`} aria-labelledby={`${id}-title`}>
      <div className="ln-test-inner">
        <header className="ln-test-heading">
          <h2 className="ln-test-title" id={`${id}-title`}>
            {title}
          </h2>
          <p>
            Real posts from developers and designers <span>building with React Bits.</span>
          </p>
        </header>
        <Reveal className="ln-test-tray">
          <div className="ln-test-featured">
            {tweets.slice(0, 2).map(tweet => (
              <TweetCard key={tweet.url} tweet={tweet} />
            ))}
          </div>
          <div className="ln-test-window" style={{ height: expanded ? 'auto' : COLLAPSED_HEIGHT }}>
            <div className="ln-test-grid" id={id} ref={wall}>
              {columns.map((column, index) => (
                <div key={index} className="ln-test-column">
                  {column.map(tweet => (
                    <TweetCard key={tweet.url} tweet={tweet} />
                  ))}
                </div>
              ))}
            </div>
            <div className="ln-test-fade" inert={expanded} style={{ height: FADE_HEIGHT }}>
              <button
                type="button"
                className="ln-test-toggle"
                aria-expanded={expanded}
                aria-controls={id}
                onClick={reveal}
              >
                Show all {tweets.length} posts
              </button>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
};

export default Testimonials;

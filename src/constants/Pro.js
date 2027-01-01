import proSummary from './pro-summary.generated.json';
import { Blocks, Box, LayoutTemplate, Bot, Component } from 'lucide-react';

export const PRO_COUNTS = proSummary.counts;
export const PRO_LIBRARY_SUMMARY = `${PRO_COUNTS.total.toLocaleString('en-US')} components, marketing blocks, app UI patterns, full templates and agent skills`;
export const PRO_NEW_COUNTS = proSummary.newCounts;
export const PRO_RELEASES = proSummary.releases;
export const PRO_TIERS = proSummary.tiers;
export const PRO_PLAN_ACCESS = proSummary.plans;
export const PRO_SHOWCASE_ITEMS = proSummary.showcase;

export const PRO_PROMO = {
  code: 'RBP2027',
  label: '20% off',
  dates: 'until 14 Jan',
  start: new Date('2027-01-01T00:00:00+02:00'),
  end: new Date('2027-01-15T00:00:00-12:00')
};

export const isProPromoActive = () => {
  const now = Date.now();
  return now >= PRO_PROMO.start.getTime() && now < PRO_PROMO.end.getTime();
};

export const PRO_SECTIONS = [
  {
    slug: 'components',
    label: 'Components',
    pageTitle: 'Pro Components',
    icon: Component,
    manifestKey: 'components',
    groupKey: 'components',
    countKey: 'components',
    countNoun: 'components',
    countLabel: 'animated components',
    tagline: 'Text effects, galleries, shaders and 3D in Tailwind or plain CSS.',
    description:
      'Explore live presets for text effects, galleries, backgrounds and more. Install the source in TypeScript with Tailwind or plain CSS.',
    seoTitle: 'React Bits Pro - Animated React Components',
    seoDescription:
      'Browse every animated React component in React Bits Pro. Shader effects, custom cursors, galleries, 3D text and more, with Tailwind and CSS variants.',
    proPath: '/docs/components'
  },
  {
    slug: 'blocks',
    label: 'Blocks',
    pageTitle: 'Animated Blocks',
    icon: Blocks,
    manifestKey: 'blocks',
    variantLevel: true,
    previewDir: 'blocks',
    countKey: 'blocks',
    countNoun: 'blocks',
    categoryCountKey: 'blockCategories',
    categoryNoun: 'categories',
    countLabel: 'page sections',
    tagline: 'Mix heroes, pricing sections and more in the Landing Builder.',
    description:
      'Pick a hero, pricing section or footer, or put a full page together in the Landing Builder. Each block comes as an editable React file.',
    seoTitle: 'React Bits Pro - React UI Blocks & Page Sections',
    seoDescription:
      'Browse React UI blocks from React Bits Pro: hero sections, pricing tables, FAQs, footers, auth screens and more, each in multiple ready-to-ship variants.',
    proPath: '/docs/blocks'
  },
  {
    slug: 'app-ui',
    label: 'App UI',
    countLabel: 'app UI blocks',
    pageTitle: 'Application UI',
    icon: Box,
    manifestKey: 'appUi',
    variantLevel: true,
    previewDir: 'app-ui',
    countKey: 'appUi',
    countNoun: 'app UI blocks',
    categoryCountKey: 'appUiCategories',
    categoryNoun: 'categories',
    tagline: 'Dashboards, tables and AI interfaces in two styles, with RTL support.',
    description:
      'Dashboards, tables, forms and AI interfaces built with UI-SDK. Choose Default or Sorbet, customize the shared theme and preview every block in left-to-right or right-to-left layouts.',
    seoTitle: 'React Bits Pro - React App UI, Dashboards & AI Interfaces',
    seoDescription:
      'Explore React dashboards, data tables, forms and AI agent interfaces in Default and Sorbet, with shared themes and right-to-left support.',
    proPath: '/docs/app-ui'
  },
  {
    slug: 'templates',
    label: 'Templates',
    pageTitle: 'Templates',
    icon: LayoutTemplate,
    manifestKey: 'templates',
    freeCount: PRO_PLAN_ACCESS.free.templates,
    countKey: 'templates',
    countNoun: 'templates',
    countLabel: 'full templates',
    tagline: 'Complete sites with source code for both Next.js and Astro.',
    description:
      'Every template includes Next.js and Astro versions. Preview the live site, download your preferred version and make it your own. The Portfolio template is free.',
    seoTitle: 'React Bits Pro - Next.js & Astro Website Templates',
    seoDescription:
      'Preview complete Next.js and Astro website templates for SaaS, agencies, portfolios and more. Download the Portfolio template for free.',
    proPath: '/docs/templates'
  },
  {
    slug: 'agent-kit',
    label: 'Agent Kit',
    countLabel: 'Agent Kit items',
    pageTitle: 'Agent Kit',
    icon: Bot,
    manifestKey: 'agentKit',
    freeCount: PRO_PLAN_ACCESS.free.agentKit,
    countKey: 'agentKit',
    countNoun: 'skills, prompts & recipes',
    tagline: 'Design skills, page prompts and recipes for your coding agent.',
    description:
      'Give Claude Code, Cursor or Codex a design direction with a skill, start a page from a prompt or follow a recipe to combine components and blocks.',
    seoTitle: 'React Bits Pro - Agent Kit for Claude Code, Cursor & Codex',
    seoDescription:
      'Browse design skills, page prompts and recipes for Claude Code, Cursor and Codex. Try the free Terminal Dark skill.',
    proPath: '/docs/agent-kit'
  }
];

export const PRO_FAQ = [
  {
    q: 'Is the free React Bits going away?',
    a: 'No. Every component on this site stays free, open source and maintained. Pro is a separate library that sits on top of it, and it is what funds the free one.'
  },
  {
    q: 'Do I need to install a package?',
    a: 'No. The shadcn CLI copies real source files into your project, or you can paste them in by hand. There is no react-bits dependency to add or upgrade, and nothing to rip out later.'
  },
  {
    q: 'Can I use it on client work and SaaS?',
    a: 'Yes. One license covers one developer for unlimited commercial projects, including client work and your own products. The only thing you cannot do is repackage the code as a competing library or template.'
  },
  {
    q: 'Is it a subscription?',
    a: 'Your choice. Lifetime is a one-time payment that includes every future update. Annual is a yearly subscription you can cancel any time. Either way, code already in your project stays there permanently.'
  },
  {
    q: 'Can I match it to my brand?',
    a: 'Yes. Pick Default or Sorbet, then adjust the accent, base gray, font and radius in the theme panel. Your settings apply across App UI, and you can preview every block in either text direction.'
  },
  {
    q: 'How does this work with AI?',
    a: 'Run npx react-bits-pro init to set up the registry and MCP server for Claude Code, Cursor or Codex. Your agent can search the library, preview components, check their props and install the source into your project.'
  },
  {
    q: 'What stack does it use?',
    a: 'The library uses React 19, TypeScript and Tailwind CSS 4. Components also come in plain CSS, with Motion, GSAP or Three.js where needed. Every website template ships for both Next.js and Astro.'
  },
  {
    q: 'How often does it get updates?',
    a: 'New components and blocks arrive monthly, with new templates added periodically. Lifetime plans include future updates for your tier. Annual plans include them while your subscription is active.'
  },
  {
    q: 'Can I judge the quality before paying?',
    a: 'Yes, and you should. The full catalogue is previewable on the Pro site, the Pro docs are open to browse, and a complete template plus an agent skill are free. All sales are final, so please look first.'
  }
];

export const PRO_FREE_COPY = {
  'portfolio-template': 'A portfolio for Next.js and Astro.',
  'terminal-dark': 'Teach agents to design dev tools.'
};

export const PRO_TESTIMONIALS = [
  {
    handle: '@shadcn',
    avatar: 'https://pbs.twimg.com/profile_images/1593304942210478080/TUYae5z7_400x400.jpg',
    text: 'Everything about this is next level.',
    url: 'https://x.com/shadcn/status/1962854085587275932'
  },
  {
    handle: '@JuzzBk',
    avatar: null,
    text: "I don't really invest in so many digital products but this is one of those I won't ever regret.",
    url: 'https://x.com/JuzzBk/status/2076791586374181298'
  },
  {
    handle: '@MajorBaguette',
    avatar: 'https://pbs.twimg.com/profile_images/1671069355872796677/l5NFDO8o_400x400.png',
    text: 'A product so well crafted that it becomes an instant classic in your stack? My last one is React Bits.',
    url: 'https://x.com/MajorBaguette/status/1968616151421776293'
  },
  {
    handle: '@juandadotdev',
    avatar: null,
    text: "Paid once, and he keeps shipping updates. Easiest value I've gotten from any tool.",
    url: 'https://x.com/juandadotdev/status/2082117331103162412'
  },
  {
    handle: '@MaartenSlebos',
    avatar: null,
    text: 'I start from a template and customize it with my agents using the React Bits skill. Makes my life so much easier.',
    url: 'https://x.com/MaartenSlebos'
  },
  {
    handle: '@NeuralAA',
    avatar: null,
    text: 'Incredibly creative components, with the hard things made fluid and performant.',
    url: 'https://x.com/NeuralAA/status/2083487874196890071'
  },
  {
    handle: '@gregberge_',
    avatar: 'https://pbs.twimg.com/profile_images/1722358890807861248/75S7CB3G_400x400.jpg',
    text: 'React Bits: A stellar collection of React components to make your landing pages shine ✨',
    url: 'https://x.com/gregberge_/status/1896425347866059041'
  },
  {
    handle: '@justine_chang39',
    avatar: 'https://pbs.twimg.com/profile_images/2038292993556533248/p5lPVFXv_400x400.jpg',
    text: '@davidhaz is cooking some of the most beautiful components I have ever seen with React Bits.',
    url: 'https://x.com/justine_chang39/status/1968195651457724550'
  },
  {
    handle: '@theorcdev',
    avatar: 'https://pbs.twimg.com/profile_images/1756766826736893952/6Gvg6jha_400x400.jpg',
    text: "If you haven't seen React Bits yet, you need to. David is grinding harder than any warrior you've seen before.",
    url: 'https://x.com/theorcdev/status/1963881697205715128'
  },
  {
    handle: '@adeelibr',
    avatar: 'https://pbs.twimg.com/profile_images/1859351824576245760/k0aPYRHF_400x400.jpg',
    text: 'An amazing list of curated react components - from text animation, hover effects, to really cool backgrounds.',
    url: 'https://x.com/adeelibr/status/1969517849065422974'
  },
  {
    handle: '@nolansym',
    avatar: 'https://pbs.twimg.com/profile_images/1882700369060642816/CU7TLjtQ_400x400.jpg',
    text: 'Genuinely blown away by the animation quality.',
    url: 'https://x.com/nolansym'
  },
  {
    handle: '@GibsonSMurray',
    avatar: 'https://pbs.twimg.com/profile_images/2072160805710143488/J0uL0tQ1_400x400.jpg',
    text: 'React Bits has got to be the most artistic component lib I have seen in a while 🤌',
    url: 'https://x.com/GibsonSMurray/status/1889909058838339626'
  },
  {
    handle: '@Logreg_n_coffee',
    avatar: 'https://pbs.twimg.com/profile_images/1554006663853592576/Gxtolzbo_400x400.jpg',
    text: 'Literally the coolest library for React.',
    url: 'https://x.com/Logreg_n_coffee/status/1889573533425991992'
  },
  {
    handle: '@syskey_dmg',
    avatar: null,
    text: 'A sleek, minimal, and super dev-friendly React component library. Clean UI, easy to use, and perfect for modern projects.',
    url: 'https://x.com/syskey_dmg/status/1929762648922398754'
  },
  {
    handle: '@mrterrycarson',
    avatar: 'https://pbs.twimg.com/profile_images/833004663142117377/SjMv4aVQ_400x400.jpg',
    text: 'Great one to have for sure.',
    url: 'https://x.com/mrterrycarson/status/2077031484712493338'
  }
];

export { CATEGORY_PRO_GROUPS, PRO_UPSELLS, HIDDEN_TEMPLATE_SLUGS, PRO_SHOWCASE } from './pro-categories';

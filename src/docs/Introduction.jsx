import { Link } from 'react-router-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  AiChat02Icon,
  AiMagicIcon,
  ArrowRight02Icon,
  ArrowTurnBackwardIcon,
  ArrowUpRight01Icon,
  Copy01Icon,
  File02Icon,
  McpServerIcon,
  Search01Icon,
  Tick02Icon,
  Image01Icon,
  Motion01Icon,
  MousePointerClickIcon,
  PuzzleIcon,
  TextFontIcon
} from '@hugeicons/core-free-icons';
import useScrollToTop from '../hooks/useScrollToTop';
import DocsButtonBar from './DocsButtonBar';
import CopyPageButton from './CopyPageButton';
import CommandList from './CommandList';
import CodePreferenceFields from '../components/common/CodePreferenceFields';
import { CATEGORIES, TOTAL_COMPONENTS } from '../constants/Categories';
import { TOOLS } from '../constants/Tools';
import { TOOL_ICONS } from '../tools/toolIcons';
import { useOptions } from '../components/context/OptionsContext/useOptions';

const SLIDERS = [
  { label: 'Delay', value: '40ms', fill: '34%' },
  { label: 'Duration', value: '0.6s', fill: '64%' },
  { label: 'Threshold', value: '0.1', fill: '22%' }
];

const quickStartSteps = variant => [
  {
    title: 'Browse components',
    path: '/get-started/index',
    description: 'Find an effect by name or explore a category.',
    visual: (
      <>
        <span className="docs-qs-field">
          <HugeiconsIcon icon={Search01Icon} size={14} />
          split
          <span className="docs-qs-caret" />
        </span>
        {['Split Text', 'Split Flap Text'].map((name, index) => (
          <span className="docs-qs-result" key={name}>
            <HugeiconsIcon icon={TextFontIcon} size={13} />
            {name}
            {index === 0 && <HugeiconsIcon icon={ArrowTurnBackwardIcon} size={13} />}
          </span>
        ))}
      </>
    )
  },
  {
    title: 'Try Split Text',
    path: '/text-animations/split-text',
    description: 'Adjust the timing and see each change live.',
    visual: SLIDERS.map(({ label, value, fill }) => (
      <span className="docs-qs-slider" key={label} style={{ '--fill': fill }}>
        {label}
        <span>{value}</span>
      </span>
    ))
  },
  {
    title: 'Installation guide',
    path: '/get-started/installation',
    description: 'Add it with one command or copy the source.',
    visual: (
      <span className="docs-qs-cli">
        <span className="docs-qs-terminal">Terminal</span>
        <span className="docs-qs-command">
          <span className="docs-qs-install">
            <span>$</span> npx shadcn@latest add
            <br />
            @react-bits/SplitText-{variant}
          </span>
          <span className="docs-qs-files">
            SplitText.{variant.startsWith('TS') ? 'tsx' : 'jsx'}
            {variant.endsWith('CSS') && <span>SplitText.css</span>}
          </span>
          <span className="docs-qs-success">
            <HugeiconsIcon icon={Tick02Icon} size={12} /> Installed
          </span>
        </span>
      </span>
    )
  }
];

const CATEGORY_DETAILS = {
  'Text Animations': {
    icon: TextFontIcon,
    description: 'Split, scramble, blur and morph text, from headlines to scroll-driven reveals.'
  },
  Animations: {
    icon: Motion01Icon,
    description: 'Cursor effects, hover interactions and reveals that wrap around any element.'
  },
  Components: {
    icon: PuzzleIcon,
    description: 'Carousels, galleries, cards, menus and docks with the motion built in.'
  },
  Micro: {
    icon: MousePointerClickIcon,
    description: 'Small interactive pieces like toggles, sliders, buttons and loaders.'
  },
  Backgrounds: {
    icon: Image01Icon,
    description: 'Shader and canvas backgrounds for heroes and full pages, most with presets.'
  }
};

const LIBRARY = CATEGORIES.filter(category => CATEGORY_DETAILS[category.name]).map(category => ({
  name: category.name,
  path: `/c/${category.name.replace(/\s+/g, '-').toLowerCase()}`,
  count: category.subcategories.length,
  ...CATEGORY_DETAILS[category.name]
}));

const TOOL_BLURBS = {
  'background-studio':
    'Start from a preset, tune any animated background live, then export the code, a 4K image or a looping video.',
  'center-stage':
    'Put a screenshot or recording on lifelike devices with depth and shadows. Perfect for launch videos or demos.',
  'shape-magic':
    'Design a logo mark or style your own logo with 3D materials. Export SVG, PNG, favicons, video or React.',
  'texture-lab':
    'Run photos, videos or your camera through 160 styles and 75+ effects, then export images, videos or GIFs.',
  'sound-lab':
    'Tune polished interface and video sounds live, then install one with a single command or download WAV, MP3 or OGG.'
};

const PRINCIPLES = [
  {
    title: 'You own the code',
    text: 'Components land in your project as source files, not an import, so you can change anything.'
  },
  {
    title: 'Props first',
    text: 'The details you would want to adjust are exposed as props, so most tweaks need no code edits.'
  },
  {
    title: 'Nothing to depend on',
    text: 'React Bits is not an npm package. Install only what you use; each component lists its own dependencies.'
  },
  {
    title: 'Your stack',
    text: 'JavaScript or TypeScript, plain CSS or Tailwind. All four flavours share the same props.'
  }
];

const Introduction = () => {
  useScrollToTop();
  const { languagePreset, stylePreset } = useOptions();
  const variant = `${languagePreset === 'TS' ? 'TS' : 'JS'}-${stylePreset === 'TW' ? 'TW' : 'CSS'}`;

  return (
    <section className="docs-section docs-intro">
      <div className="docs-page-header">
        <h1 className="docs-title">Introduction</h1>
        <CopyPageButton />
      </div>

      <p className="docs-lead">
        React Bits is a free, open source library of {TOTAL_COMPONENTS} animated React components and backgrounds.
        Customize them in the browser, then add the source to your project.
      </p>

      <div className="docs-quickstart">
        {quickStartSteps(variant).map(({ title, path, description, visual }) => (
          <Link className="docs-quickstart-step" to={path} key={title}>
            <div className="docs-quickstart-well" aria-hidden="true">
              <div className="docs-qs-preview">{visual}</div>
            </div>
            <div className="docs-quickstart-text">
              <h2>
                {title}
                <HugeiconsIcon icon={ArrowRight02Icon} size={15} strokeWidth={1.8} aria-hidden="true" />
              </h2>
              <p>{description}</p>
            </div>
          </Link>
        ))}
      </div>

      <h2 className="docs-section-title">What&apos;s inside</h2>

      <p className="docs-paragraph">
        Browse all {TOTAL_COMPONENTS} components across {LIBRARY.length} categories.
      </p>

      <div className="docs-intro-cats">
        {LIBRARY.map(category => (
          <Link key={category.name} to={category.path} className="docs-intro-cat">
            <span className="docs-intro-cat-icon" aria-hidden="true">
              <HugeiconsIcon icon={category.icon} size={22} strokeWidth={1.6} />
            </span>
            <div className="docs-intro-cat-text">
              <h3>
                {category.name} <span className="docs-intro-count">{category.count}</span>
              </h3>
              <p>{category.description}</p>
            </div>
            <HugeiconsIcon className="docs-intro-arrow" icon={ArrowUpRight01Icon} size={16} strokeWidth={1.8} />
          </Link>
        ))}
      </div>

      <h2 className="docs-section-title">Choose your stack</h2>

      <p className="docs-paragraph">
        Set the language and styling for every Code tab and install command. You can change them here or in Preferences.
      </p>

      <div className="docs-intro-setup">
        <div className="docs-code-options">
          <CodePreferenceFields />
        </div>
        <CommandList
          items={[
            {
              key: variant,
              label: 'Install Split Text with shadcn',
              command: 'npx shadcn@latest add',
              target: `@react-bits/SplitText-${variant}`
            }
          ]}
        />
      </div>

      <p className="docs-intro-after">
        The{' '}
        <Link className="docs-inline-link" to="/get-started/installation">
          installation guide
        </Link>{' '}
        also covers jsrepo and copying the source files.
      </p>

      <h2 className="docs-section-title">Working with AI</h2>

      <ul className="docs-intro-ai">
        <li>
          <HugeiconsIcon icon={AiChat02Icon} size={19} aria-hidden="true" />
          <div>
            <strong>Copy for AI</strong>{' '}
            <p>Copy code or an install command, or open a prompt in ChatGPT, Claude or v0.</p>
          </div>
        </li>
        <li>
          <HugeiconsIcon icon={Copy01Icon} size={19} aria-hidden="true" />
          <div>
            <strong>Copy as Markdown</strong> <p>Copy any docs page, including its code examples, into a chat.</p>
          </div>
        </li>
        <li>
          <HugeiconsIcon icon={McpServerIcon} size={19} aria-hidden="true" />
          <div>
            <Link to="/get-started/mcp">
              Set up MCP <HugeiconsIcon icon={ArrowRight02Icon} size={15} aria-hidden="true" />
            </Link>{' '}
            <p>Let your agent find and install components through the shadcn MCP server.</p>
          </div>
        </li>
        <li>
          <HugeiconsIcon icon={AiMagicIcon} size={19} aria-hidden="true" />
          <div>
            <Link to="/get-started/skill">
              Install the skill <HugeiconsIcon icon={ArrowRight02Icon} size={15} aria-hidden="true" />
            </Link>{' '}
            <p>Teach your agent which components to use, how to combine them and when to keep things still.</p>
          </div>
        </li>
        <li>
          <HugeiconsIcon icon={File02Icon} size={19} aria-hidden="true" />
          <div>
            <a href="/llms.txt" target="_blank" rel="noopener noreferrer">
              Open llms.txt <HugeiconsIcon icon={ArrowUpRight01Icon} size={15} aria-hidden="true" />
            </a>{' '}
            <p>Give your agent a plain-text index of the library with links to each component.</p>
          </div>
        </li>
      </ul>

      <h2 className="docs-section-title">Free tools</h2>

      <p className="docs-paragraph">Five browser tools, free to use.</p>

      <div className="docs-intro-cats">
        {TOOLS.map(tool => (
          <Link key={tool.id} to={tool.path} className="docs-intro-cat">
            <span className="docs-intro-cat-icon" aria-hidden="true">
              <HugeiconsIcon icon={TOOL_ICONS[tool.id]} size={22} strokeWidth={1.6} />
            </span>
            <div className="docs-intro-cat-text">
              <h3>{tool.label}</h3>
              <p>{TOOL_BLURBS[tool.id]}</p>
            </div>
            <HugeiconsIcon className="docs-intro-arrow" icon={ArrowUpRight01Icon} size={16} strokeWidth={1.8} />
          </Link>
        ))}
      </div>

      <h2 className="docs-section-title">Principles</h2>

      <p className="docs-paragraph">
        React Bits exists to make expressive interfaces easy to build, and free. Four ideas shape every component:
      </p>

      <div className="docs-intro-principles">
        {PRINCIPLES.map(principle => (
          <div className="docs-intro-principle" key={principle.title}>
            <h3>{principle.title}</h3>
            <p>{principle.text}</p>
          </div>
        ))}
      </div>

      <h2 className="docs-section-title">Use motion with care</h2>

      <ul className="docs-list docs-intro-list">
        <li className="docs-list-item">
          <strong>Two or three per page.</strong> Effects compete for attention and for the GPU, so save them for the
          moments that matter.
        </li>
        <li className="docs-list-item">
          <strong>Plan for mobile.</strong> Swap heavy effects for lighter versions or static images on small screens.
        </li>
        <li className="docs-list-item">
          <strong>Test on real devices.</strong> Your machine is likely faster than your users&apos;, so check low-end
          phones and laptops before you ship.
        </li>
      </ul>

      <h2 className="docs-section-title">License</h2>

      <p className="docs-paragraph">
        React Bits is free for personal and commercial work under the MIT + Commons Clause license. Use the components
        in any app, website or product, client work included. What you can&apos;t do is sell, sublicense or redistribute
        the components themselves, on their own, in a bundle or as a port.{' '}
        <a
          className="docs-inline-link"
          href="https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md"
          target="_blank"
          rel="noopener noreferrer"
        >
          Read the license
        </a>
      </p>

      <h2 className="docs-section-title">Keep exploring</h2>

      <ul className="docs-list docs-intro-list">
        <li className="docs-list-item">
          <strong>What&apos;s new.</strong> The{' '}
          <Link className="docs-inline-link" to="/get-started/changelog">
            changelog
          </Link>{' '}
          lists every new component and update by month, with an RSS feed.
        </li>
        <li className="docs-list-item">
          <strong>Vue, Svelte and Solid.</strong> Official ports live at{' '}
          <a className="docs-inline-link" href="https://vue-bits.dev/" target="_blank" rel="noopener noreferrer">
            Vue Bits
          </a>
          ,{' '}
          <a className="docs-inline-link" href="https://sveltebits.xyz/" target="_blank" rel="noopener noreferrer">
            Svelte Bits
          </a>{' '}
          and{' '}
          <a className="docs-inline-link" href="https://solid-bits.dev/" target="_blank" rel="noopener noreferrer">
            Solid Bits
          </a>
          .
        </li>
        <li className="docs-list-item">
          <strong>The whole product.</strong>{' '}
          <Link className="docs-inline-link" to="/pro">
            React Bits Pro
          </Link>{' '}
          adds animated components, marketing blocks, App UI, Next.js and Astro templates, and the Agent Kit. You can
          browse and install components from your editor through the Pro MCP server.
        </li>
      </ul>

      <DocsButtonBar next={{ label: 'Installation', route: '/get-started/installation' }} />
    </section>
  );
};

export default Introduction;

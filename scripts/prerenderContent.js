import { readFileSync } from 'node:fs';
import { SKILL_PATH, SKILL_COMMAND, SKILL_PROMPTS } from '../src/constants/skill.js';
import { CATEGORY_SEO } from '../src/utils/seo.js';
import { TOOLS } from '../src/constants/Tools.js';
import { getChangelogEntries } from '../src/utils/changelog.js';

export const escapeHtml = value =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const link = (href, label) => `<a href="${escapeHtml(href)}">${escapeHtml(label)}</a>`;
const paragraph = text => `<p>${escapeHtml(text)}</p>`;
const grid = entries =>
  `<ul class="rb-static-grid">${entries.map(item => `<li>${link(item.path, item.name)}${item.description ? paragraph(item.description) : ''}</li>`).join('')}</ul>`;
const categories = () =>
  grid(Object.values(CATEGORY_SEO).map(page => ({ name: page.heading, path: page.path, description: page.intro })));

const pageBody = page => {
  if (page.kind === 'home')
    return `<h2>Explore the library</h2>${categories()}
    <h2>Install the source you need</h2>${paragraph('Choose JavaScript or TypeScript, with plain CSS or Tailwind. Copy the source or install a component with the CLI.')}
    ${link('/get-started/installation', 'Installation guide')}`;
  if (page.kind === 'catalog')
    return grid(page.items.map(item => ({ name: item.name, path: item.path, description: item.meta.description })));
  if (page.kind === 'component')
    return `
    <nav aria-label="Component category">${link(page.category.path, page.category.name)}</nav>
    ${page.previewImage ? `<img src="${escapeHtml(page.previewImage)}" alt="${escapeHtml(page.imageAlt)}" width="1200" height="630" />` : ''}
    <h2>Use ${escapeHtml(page.heading)} in your project</h2>
    ${paragraph('Choose JavaScript or TypeScript and plain CSS or Tailwind. Enable JavaScript for the interactive preview, customization controls and source tabs.')}
    ${page.installCommand ? `<pre><code>${escapeHtml(page.installCommand)}</code></pre>` : ''}
    ${link('/get-started/installation', 'How to install React Bits components')}
    <h2>Related components</h2>${grid(page.related)}`;
  if (page.kind === 'tool')
    return paragraph(
      'Enable JavaScript to use the interactive editor. Your editor settings can be adjusted in the browser.'
    );
  switch (page.canonicalPath) {
    case '/tools':
      return grid(TOOLS.map(tool => ({ name: tool.label, path: tool.path, description: tool.description })));
    case '/get-started/installation':
      return `<h2>With the CLI</h2><pre><code>npx shadcn@latest add @react-bits/SplitText-TS-TW</code></pre>
        ${paragraph('Swap SplitText for your chosen component. The ending picks the variant: JS or TS, then CSS or TW. Import the installed component and render it in your React app.')}
        <h2>By hand</h2>${paragraph('Open a component’s Code tab, choose your language and styling, copy the files into your project and install the dependencies listed there.')}
        ${link('/text-animations/split-text', 'Try the Split Text example')}`;
    case '/get-started/changelog':
      return `<ol>${getChangelogEntries()
        .map(
          entry =>
            `<li><time datetime="${escapeHtml(entry.date)}">${escapeHtml(entry.date)}</time> ${link(entry.path, entry.name)}${paragraph(entry.note)}</li>`
        )
        .join('')}</ol>`;
    case '/get-started/introduction':
      return `<h2>What is inside</h2>${categories()}
        <h2>Choose your stack</h2>${paragraph('Choose JavaScript or TypeScript with plain CSS or Tailwind. Your preferences apply to every Code tab and install command.')}<pre><code>npx shadcn@latest add @react-bits/SplitText-JS-CSS</code></pre>
        <h2>Working with AI</h2>${paragraph('Copy a prompt, code or install command from a component page, or copy any docs page as Markdown.')}<p>${link('/get-started/mcp', 'Set up MCP')} to find and install components with your agent. ${link('/get-started/skill', 'Install the React Bits skill')} for help choosing and composing components. ${link('/llms.txt', 'Open llms.txt')} for a plain-text index of the library.</p>
        <h2>Free tools</h2>${grid(TOOLS.map(tool => ({ name: tool.label, path: tool.path, description: tool.description })))}
        <h2>License</h2>${paragraph('Free for personal and commercial work under the MIT + Commons Clause license. Use the components in any app, website or product, but do not sell, sublicense or redistribute the components themselves.')}
        <h2>Official ports</h2><p>React Bits is also available for Vue, Svelte and Solid: ${link('https://vue-bits.dev/', 'Vue Bits')}, ${link('https://sveltebits.xyz/', 'Svelte Bits')} and ${link('https://solid-bits.dev/', 'Solid Bits')}.</p>
        ${link('/get-started/installation', 'Installation guide')}`;
    case '/get-started/mcp':
      return `<h2>Registry configuration</h2><pre><code>${escapeHtml(JSON.stringify({ registries: { '@react-bits': 'https://reactbits.dev/r/{name}.json' } }, null, 2))}</code></pre>
        ${paragraph('Add the registry to components.json. Follow the shadcn MCP setup for your coding client.')}
        ${link('https://ui.shadcn.com/docs/mcp', 'shadcn MCP documentation')}`;
    case '/get-started/skill':
      return `<h2>Install the skill</h2>${paragraph('Run this in your project to install the skill and its guides.')}
        <pre><code>${escapeHtml(SKILL_COMMAND)}</code></pre>
        <p>${link(SKILL_PATH, 'Download SKILL.md')} and save the all-in-one file as <code>react-bits/SKILL.md</code> in your agent’s skills folder.</p>
        <h2>Try a prompt</h2><ul>${SKILL_PROMPTS.map(prompt => `<li>${escapeHtml(prompt)}</li>`).join('')}</ul>
        <h2>Do I need MCP?</h2><p>No. Your agent can use the registry directly. The optional ${link('/get-started/mcp', 'MCP server')} helps it search, inspect components and prepare install commands.</p>`;
    case '/pro': {
      const { counts } = JSON.parse(
        readFileSync(new URL('../src/constants/pro-summary.generated.json', import.meta.url), 'utf8')
      );
      const sections = [
        ['components', counts.components, 'animated components'],
        ['blocks', counts.blocks, 'marketing blocks'],
        ['app-ui', counts.appUi, 'App UI blocks'],
        ['templates', counts.templates, 'Next.js and Astro templates'],
        ['agent-kit', counts.agentKit, 'Agent Kit items']
      ];
      return `<h2>The UI Library for Humans and AI Agents</h2>
        ${grid(sections.map(([slug, count, label]) => ({ name: `${count} ${label}`, path: `https://pro.reactbits.dev/docs/${slug}` })))}
        ${link('https://pro.reactbits.dev/#pricing', 'Compare plans')}`;
    }
    case '/favorites':
      return paragraph('Enable JavaScript to view the components saved on this browser.');
    case '/sponsors':
      return `${link('https://github.com/sponsors/DavidHDev', 'Support React Bits on GitHub')}`;
    default:
      return '';
  }
};

export const renderContent = (page, intro = '') => {
  const tag = intro ? 'div' : 'main';
  return `${intro}<div class="rb-static" data-prerendered="true">
  <header>${link('/', 'React Bits')}<nav aria-label="Main navigation">
    ${link('/get-started/index', 'Components')}${link('/get-started/installation', 'Installation')}${link('/tools', 'Tools')}${link('/pro', 'Pro')}
  </nav></header>
  <${tag}>${intro ? '' : `<h1>${escapeHtml(page.heading)}</h1>`}${paragraph(page.intro ?? page.description)}${pageBody(page)}</${tag}>
  <footer>${link('/get-started/index', 'Browse all components')} · ${link('https://github.com/DavidHDev/react-bits', 'Source on GitHub')}</footer>
</div>`;
};

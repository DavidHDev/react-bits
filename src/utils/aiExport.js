const SITE_ORIGIN = 'https://reactbits.dev';

const SKIP_SELECTOR = [
  '.docs-button-bar',
  '.docs-page-actions',
  '.docs-code-header',
  '.docs-step-marker',
  '.docs-segmented',
  '.docs-code-options',
  '.linenumber',
  'button',
  'select',
  'svg'
].join(',');

const shouldSkip = el => typeof el.matches === 'function' && el.matches(SKIP_SELECTOR);

const collapse = text => text.replace(/\s+/g, ' ');

const absoluteUrl = href => {
  if (!href) return '';
  try {
    return new URL(href, window.location.origin).href.replace(window.location.origin, SITE_ORIGIN);
  } catch {
    return href;
  }
};

function inlineToMarkdown(node) {
  if (node.nodeType === Node.TEXT_NODE) return collapse(node.textContent);
  if (node.nodeType !== Node.ELEMENT_NODE) return '';
  if (shouldSkip(node)) return '';

  const inner = Array.from(node.childNodes).map(inlineToMarkdown).join('');
  const tag = node.tagName.toLowerCase();

  switch (tag) {
    case 'code':
      return inner.trim() ? `\`${inner.trim()}\`` : '';
    case 'strong':
    case 'b':
      return inner.trim() ? `**${inner.trim()}**` : '';
    case 'em':
    case 'i':
      return inner.trim() ? `*${inner.trim()}*` : '';
    case 'br':
      return '\n';
    case 'a':
      return linkToMarkdown(node, inner.trim());
    case 'span':
      if (node.classList.contains('docs-highlight')) {
        return inner.trim() ? `**${inner.trim()}**` : '';
      }
      return inner;
    default:
      return inner;
  }
}

const inlineOf = el =>
  inlineToMarkdown(el)
    .replace(/[ \t]+/g, ' ')
    .trim();

function linkToMarkdown(link, label) {
  if (!label) return '';
  const href = absoluteUrl(link.getAttribute('href'));
  return href ? `[${label}](${href})` : label;
}

function codeBlockToMarkdown(pre) {
  const clone = pre.cloneNode(true);
  clone.querySelectorAll('.linenumber').forEach(n => n.remove());

  const code = clone.textContent.trim();
  if (!code) return '';

  const classNames = `${pre.className || ''} ${pre.querySelector('code')?.className || ''}`;
  const langMatch = /language-([a-z0-9]+)/i.exec(classNames);
  const lang = langMatch && langMatch[1] !== 'null' ? langMatch[1] : '';

  return `\`\`\`${lang}\n${code}\n\`\`\``;
}

const blocksOf = el => Array.from(el.children).map(blockToMarkdown).filter(Boolean).join('\n\n');

function listToMarkdown(list, ordered) {
  const items = Array.from(list.children)
    .filter(li => li.tagName.toLowerCase() === 'li' && !shouldSkip(li))
    .map((li, i) => {
      const text = li.matches('.docs-step, .docs-cmd, .changelog-day, .changelog-entry') ? blocksOf(li) : inlineOf(li);
      if (!text) return '';
      const marker = ordered ? `${i + 1}. ` : '- ';
      // Continuation blocks, including nested lists and code fences, start beneath the first character.
      return marker + text.replace(/\n(?=.)/g, '\n' + ' '.repeat(marker.length));
    })
    .filter(Boolean);
  return items.join(items.some(item => item.includes('\n')) ? '\n\n' : '\n');
}

function controlStateToMarkdown(el) {
  if (el.classList.contains('docs-segmented')) {
    const label = el.querySelector('.docs-segment.is-active .docs-segment-label');
    const text = label ? collapse(label.textContent).trim() : '';
    return text ? `_Selected: **${text}**_` : '';
  }

  if (el.classList.contains('docs-code-options')) {
    const parts = Array.from(el.querySelectorAll('select, button[aria-pressed="true"]'))
      .map(control => (control.selectedOptions?.[0] ?? control).textContent.trim())
      .filter(Boolean);
    return parts.length ? `_Selected stack: **${parts.join(' + ')}**_` : '';
  }

  return '';
}

function blockToMarkdown(el) {
  if (el.classList && (el.classList.contains('docs-segmented') || el.classList.contains('docs-code-options'))) {
    return controlStateToMarkdown(el);
  }
  if (shouldSkip(el) || el.getAttribute('aria-hidden') === 'true') return '';
  const tag = el.tagName.toLowerCase();

  switch (tag) {
    case 'h1':
      return `# ${inlineOf(el)}`;
    case 'h2':
      return `## ${inlineOf(el)}`;
    case 'h3':
      return el.classList.contains('docs-step-title') ? `**${inlineOf(el)}**` : `### ${inlineOf(el)}`;
    case 'h4':
      return `#### ${inlineOf(el)}`;
    case 'h5':
    case 'h6':
      return `##### ${inlineOf(el)}`;
    case 'a': {
      const title = el.querySelector('h2, h3, .docs-link-tile-title');
      if (!title) return inlineOf(el);
      const description = el.querySelector('p, .docs-link-tile-desc');
      const link = linkToMarkdown(el, inlineOf(title));
      return description ? `${link} — ${inlineOf(description)}` : link;
    }
    case 'span': {
      const command = el.querySelector(':scope.docs-cmd-line > code');
      return command ? codeBlockToMarkdown(command) : inlineOf(el);
    }
    case 'time':
    case 'p':
      return inlineOf(el);
    case 'ul':
      return listToMarkdown(el, false);
    case 'ol':
      return listToMarkdown(el, true);
    case 'pre':
      return codeBlockToMarkdown(el);
    case 'blockquote':
      return inlineOf(el)
        .split('\n')
        .map(l => `> ${l}`)
        .join('\n');
    case 'hr':
      return '---';
    default: {
      const pre = tag === 'div' && el.classList.contains('docs-code') ? el.querySelector('pre') : null;
      if (pre) return codeBlockToMarkdown(pre);
      return blocksOf(el);
    }
  }
}

export function sectionToMarkdown(section, { sourceUrl } = {}) {
  if (!section) return '';

  const body = blocksOf(section);

  const source = sourceUrl || absoluteUrl(window.location.pathname);
  const attribution = `> Source: ${source}\n> React Bits is an open source collection of animated React components.`;

  const [firstLine, ...rest] = body.split('\n\n');
  if (firstLine && firstLine.startsWith('# ')) {
    return `${firstLine}\n\n${attribution}\n\n${rest.join('\n\n')}`.trim() + '\n';
  }
  return `${attribution}\n\n${body}`.trim() + '\n';
}

export const variantCode = (language, style) =>
  `${(language || 'JS').toUpperCase()}-${(style || 'CSS').toUpperCase().replace('TAILWIND', 'TW')}`;

export const registryUrl = (componentName, language, style) =>
  `${SITE_ORIGIN}/r/${componentName}-${variantCode(language, style)}.json`;

export const componentDocsUrl = (category, subcategory) => `${SITE_ORIGIN}/${category}/${subcategory}`;

export function buildCompactPrompt({ componentName, category, subcategory, language, style, installCommand, usage }) {
  const lines = [
    `Help me add the <${componentName} /> component from React Bits to my project.`,
    '',
    `Variant: ${variantCode(language, style)} (${language === 'TS' ? 'TypeScript' : 'JavaScript'}, ${style === 'TW' ? 'Tailwind' : 'plain CSS'})`,
    `Docs: ${componentDocsUrl(category, subcategory)}`,
    `Component source + dependencies (JSON): ${registryUrl(componentName, language, style)}`
  ];

  if (installCommand) {
    lines.push('', 'Install it with:', installCommand);
  }

  if (usage) {
    lines.push('', 'Use this configuration:', usage);
  }

  lines.push(
    '',
    'Please fetch the registry JSON above for the exact source, install any listed dependencies, add the component to my project, and wire it into the right place.',
    `If this is not the right component, the full library index is at ${SITE_ORIGIN}/llms.txt.`
  );

  return lines.join('\n');
}

const MAX_URL_PROMPT = 6000;

export const AI_PROVIDERS = {
  chatgpt: {
    label: 'Open in ChatGPT',
    kind: 'prompt',
    build: p => `https://chatgpt.com/?q=${encodeURIComponent(p)}`
  },
  claude: {
    label: 'Open in Claude',
    kind: 'prompt',
    build: p => `https://claude.ai/new?q=${encodeURIComponent(p)}`
  },
  v0: {
    label: 'Open in v0',
    kind: 'registry',
    build: url => `https://v0.dev/chat/api/open?url=${encodeURIComponent(url)}`
  }
};

export function openInAI(providerKey, payload) {
  const provider = AI_PROVIDERS[providerKey];
  if (!provider) return false;

  const { prompt = '', registryUrl: itemUrl = '' } = typeof payload === 'string' ? { prompt: payload } : payload || {};

  let target;
  if (provider.kind === 'registry') {
    if (!itemUrl) return false;
    target = provider.build(itemUrl);
  } else {
    if (!prompt) return false;
    const trimmed = prompt.length > MAX_URL_PROMPT ? `${prompt.slice(0, MAX_URL_PROMPT)}\n\n[truncated]` : prompt;
    target = provider.build(trimmed);
  }

  window.open(target, '_blank', 'noopener,noreferrer');
  return true;
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:absolute;left:-9999px;top:0;';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

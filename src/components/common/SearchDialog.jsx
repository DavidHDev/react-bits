import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  AiMagicIcon,
  ArrowDown01Icon,
  ArrowRight01Icon,
  ArrowTurnBackwardIcon,
  ArrowUp01Icon,
  ArrowUpRight01Icon,
  Cancel01Icon,
  CubeIcon,
  DashboardSquare01Icon,
  Image01Icon,
  Layers01Icon,
  Motion01Icon,
  MousePointerClickIcon,
  PuzzleIcon,
  Search01Icon,
  TextFontIcon,
  WebDesign01Icon
} from '@hugeicons/core-free-icons';
import { useNavigate } from 'react-router-dom';
import { CATEGORIES } from '../../constants/Categories';
import { componentMetadata } from '../../constants/Information';
import { getComponentMatchLabel, rankComponentSearch } from '../../utils/componentSearch';
import { findProResult, searchPro } from '../../utils/proSearch';
import { proUrl, trackProClick } from '../../utils/pro';
import { useProManifest } from '../../hooks/useProManifest';
import './SearchDialog.css';

const PRO_PLACEMENT = 'search';
const FREE_ONLY_KEY = 'reactbits:search-free-only';
const RECENTS_KEY = 'reactbits:search-recents';
const MAX_RECENTS = 5;

const readPreference = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};

const savePreference = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The dialog also works when storage is disabled.
  }
};

const categoryIcons = {
  'Text Animations': TextFontIcon,
  Animations: Motion01Icon,
  Components: PuzzleIcon,
  Micro: MousePointerClickIcon,
  Backgrounds: Image01Icon
};

const proIcons = {
  components: CubeIcon,
  blocks: Layers01Icon,
  appUi: DashboardSquare01Icon,
  templates: WebDesign01Icon,
  agentKit: AiMagicIcon
};

const slug = value => value.replace(/\s+/g, '-').toLowerCase();
const categories = CATEGORIES.filter(category => category.name !== 'Get Started');
const shortcuts = [
  { name: 'All components', href: '/get-started/index', icon: DashboardSquare01Icon },
  ...categories.map(({ name }) => ({ name, href: '/c/' + slug(name), icon: categoryIcons[name] }))
];

const metadataByPath = new Map(
  Object.values(componentMetadata).map(metadata => [new URL(metadata.docsUrl).pathname, metadata])
);

const components = categories.flatMap(({ name: category, subcategories }) =>
  subcategories.map(name => {
    const href = '/' + slug(category) + '/' + slug(name);
    const metadata = metadataByPath.get(href);
    return {
      name,
      href,
      category,
      description: metadata?.description,
      tags: metadata?.tags,
      icon: categoryIcons[category]
    };
  })
);

const searchItems = [
  ...components,
  {
    name: 'React Bits Skill',
    href: '/get-started/skill',
    category: 'Get Started',
    tags: ['skills', 'skill.md', 'ai', 'agent', 'codex', 'claude code', 'cursor'],
    icon: AiMagicIcon
  }
];

function searchComponents(query) {
  const results = [];
  for (const item of searchItems) {
    const match = rankComponentSearch(item, query);
    if (match)
      results.push({ ...item, context: getComponentMatchLabel(item.category, match.type), score: match.score });
  }
  return results.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)).slice(0, 8);
}

function getGroups(query, manifest, history) {
  if (!query) {
    const recents = history
      .map(href => searchItems.find(item => item.href === href) ?? findProResult(manifest, href))
      .filter(Boolean);
    return [
      { title: 'Recent', items: recents },
      { title: 'Jump to', items: shortcuts, grid: true }
    ];
  }
  return [
    { title: 'React Bits', items: searchComponents(query) },
    { title: 'React Bits Pro', items: searchPro(manifest, query), external: true }
  ];
}

const Glyph = ({ icon, size = 17 }) => <HugeiconsIcon icon={icon} size={size} strokeWidth={1.7} aria-hidden="true" />;

function SearchDialog({ onClose }) {
  const [input, setInput] = useState('');
  const [selectedHref, setSelectedHref] = useState(null);
  const [freeOnly, setFreeOnly] = useState(() => readPreference(FREE_ONLY_KEY, false) === true);
  const [history] = useState(() => {
    const saved = readPreference(RECENTS_KEY, []);
    return Array.isArray(saved) ? saved.filter(href => typeof href === 'string').slice(0, MAX_RECENTS) : [];
  });
  const dialogRef = useRef(null);
  const resultsRef = useRef(null);
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const { manifest, loading } = useProManifest({ enabled: !freeOnly });
  const query = input.trim();
  const groups = useMemo(
    () => getGroups(query, freeOnly ? null : manifest, history),
    [query, freeOnly, manifest, history]
  );
  const rows = groups.flatMap(group => group.items);
  const selected = Math.max(
    0,
    rows.findIndex(item => item.href === selectedHref)
  );
  const active = rows[selected];
  const tokens = query.match(/[a-z0-9]+/gi);
  const highlight = tokens && new RegExp('(' + tokens.join('|') + ')', 'gi');

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.showModal();
    inputRef.current.focus({ preventScroll: true });
    return () => {
      dialog.close();
      document.body.style.overflow = previous;
    };
  }, []);

  const resetSelection = () => {
    setSelectedHref(null);
    resultsRef.current.scrollTop = 0;
  };

  const clear = () => {
    setInput('');
    resetSelection();
    inputRef.current.focus();
  };

  const select = item => {
    if (!shortcuts.includes(item)) {
      savePreference(RECENTS_KEY, [item.href, ...history.filter(href => href !== item.href)].slice(0, MAX_RECENTS));
    }
    if (item.section) {
      trackProClick(PRO_PLACEMENT, { section: item.section, item: item.name });
      window.open(proUrl(item.href, PRO_PLACEMENT), '_blank', 'noopener,noreferrer');
    } else {
      navigate(item.href);
    }
    onClose();
  };

  const onKeyDown = event => {
    if (event.nativeEvent.isComposing || !rows.length) return;
    if (event.key === 'Enter' && active) {
      event.preventDefault();
      select(active);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const next = (selected + (event.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length;
      setSelectedHref(rows[next].href);
      const results = resultsRef.current;
      if (next === 0) results.scrollTop = 0;
      else results.querySelector('#search-result-' + next)?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
  };

  return (
    <dialog
      className="search-backdrop"
      ref={dialogRef}
      aria-label="Search"
      onCancel={onClose}
      onClick={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="search-dialog">
        <div className="search-input-row">
          <Glyph icon={Search01Icon} size={19} />
          <input
            ref={inputRef}
            className="search-input"
            role="combobox"
            aria-label="Search components"
            aria-controls="search-results"
            aria-activedescendant={active ? 'search-result-' + selected : undefined}
            aria-expanded={rows.length > 0}
            aria-autocomplete="list"
            autoComplete="off"
            spellCheck={false}
            value={input}
            onChange={event => {
              setInput(event.target.value);
              resetSelection();
            }}
            onKeyDown={onKeyDown}
            placeholder="Search React Bits…"
          />
          <button
            type="button"
            className="search-dismiss"
            onClick={input ? clear : onClose}
            aria-label={input ? 'Clear search' : 'Close search'}
          >
            {!input && <kbd>esc</kbd>}
            <Glyph icon={Cancel01Icon} size={16} />
          </button>
        </div>

        <div className="search-results" ref={resultsRef}>
          <div id="search-results" role="listbox" aria-label="Search results" hidden={!rows.length}>
            {groups.map(
              group =>
                group.items.length > 0 && (
                  <div key={group.title} role="group" aria-label={group.title}>
                    <div className="search-group-label">
                      {group.title}
                      {group.external && (
                        <span>
                          pro.reactbits.dev <Glyph icon={ArrowUpRight01Icon} size={13} />
                        </span>
                      )}
                    </div>
                    <div className={group.grid ? 'search-shortcuts' : 'search-list'}>
                      {group.items.map(item => {
                        const index = rows.indexOf(item);
                        const context = item.context ?? item.category;
                        return (
                          <div
                            key={item.href}
                            id={'search-result-' + index}
                            className="search-row"
                            role="option"
                            aria-selected={selected === index}
                            onPointerMove={event => {
                              if (event.pointerType === 'mouse' && (event.movementX || event.movementY))
                                setSelectedHref(item.href);
                            }}
                            onMouseDown={event => event.preventDefault()}
                            onClick={() => select(item)}
                          >
                            <span className="search-row-icon">
                              <Glyph icon={item.icon ?? proIcons[item.section] ?? Search01Icon} size={18} />
                            </span>
                            <span className="search-row-text">
                              <span className="search-row-title">
                                {highlight
                                  ? item.name
                                      .split(highlight)
                                      .map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part))
                                  : item.name}
                              </span>
                              {context && <span className="search-row-meta">{context}</span>}
                            </span>
                            {item.isFree && <span className="search-row-badge">Free</span>}
                            <span className="search-row-trail">
                              <Glyph icon={item.section ? ArrowUpRight01Icon : ArrowRight01Icon} size={16} />
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )
            )}
          </div>
          {!rows.length && (
            <div className="search-no-results">
              <span className="search-row-icon">
                <Glyph icon={Search01Icon} size={21} />
              </span>
              <p role="status">
                {loading && query.length >= 2 ? 'Searching' : 'No results for'} <strong>“{query}”</strong>
              </p>
              <button type="button" onClick={clear}>
                Clear search
              </button>
            </div>
          )}
        </div>

        <div className="search-footer">
          <div className="search-hints" aria-hidden="true">
            <span>
              <kbd>
                <Glyph icon={ArrowUp01Icon} size={13} />
              </kbd>
              <kbd>
                <Glyph icon={ArrowDown01Icon} size={13} />
              </kbd>
              Navigate
            </span>
            <span>
              <kbd>
                <Glyph icon={ArrowTurnBackwardIcon} size={13} />
              </kbd>{' '}
              Open
            </span>
          </div>
          <span role="status">
            {query && rows.length ? rows.length + (rows.length === 1 ? ' result' : ' results') : ''}
          </span>
          <label className="search-toggle">
            Free only
            <input
              type="checkbox"
              role="switch"
              checked={freeOnly}
              onChange={event => {
                const next = event.target.checked;
                setFreeOnly(next);
                savePreference(FREE_ONLY_KEY, next);
                resetSelection();
                inputRef.current.focus();
              }}
            />
            <span className="search-switch" aria-hidden="true" />
          </label>
        </div>
      </div>
    </dialog>
  );
}

export default SearchDialog;

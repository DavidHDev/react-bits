import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Box, Flex, Icon, IconButton, Portal, Select, Text, createListCollection } from '@chakra-ui/react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowDown01Icon,
  Cancel01Icon,
  GridViewIcon,
  Search01Icon,
  Sorting01Icon,
  Tick02Icon,
  Undo03Icon
} from '@hugeicons/core-free-icons';
import { Grid as RVGrid, AutoSizer, WindowScroller } from 'react-virtualized';
import { Link as RouterLink } from 'react-router-dom';
import { FiTrash2 } from 'react-icons/fi';
import { RiHeartFill, RiHeartLine } from 'react-icons/ri';
import { toast } from 'sonner';
import { componentMetadata } from '../../constants/Information';
import { rankComponentSearch } from '../../utils/componentSearch';
import {
  getSavedComponents,
  isComponentSaved,
  removeSavedComponent,
  toggleSavedComponent
} from '../../utils/favorites';
import { colors } from '../../constants/colors';
import { CATEGORIES } from '../../constants/Categories';
import { NEW_KEYS } from '../../constants/Badges';
import usePreviewMediaAllowed from '../../hooks/usePreviewMediaAllowed';
import { useColorMode } from '../setup/color-mode';
import { FluidSelectContent } from './FluidMenuContent';
import '../../css/docs-overview.css';

const CARD_RADIUS = 22;
const ALL_COMPONENTS = 'All components';
const SORT_NAME = 'A to Z';
const SORT_NEWEST = 'Newest';
const EMPTY_SET = new Set();

const FAV_BTN_STYLE = {
  size: 'xs',
  variant: 'unstyled',
  borderRadius: '8px',
  position: 'absolute',
  top: '8px',
  right: '8px',
  zIndex: 2,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  w: '28px',
  h: '28px',
  minW: 'unset',
  bg: 'rgba(0,0,0,0.4)',
  backdropFilter: 'var(--surface-ghost-blur)',
  border: '1px solid transparent',
  boxShadow: 'var(--surface-ghost-highlight)',
  transition: 'opacity 0.2s ease, background-color 0.2s ease, transform 0.2s ease',
  css: {
    '@media (hover: none), (pointer: coarse)': {
      opacity: 1,
      pointerEvents: 'auto',
      width: '36px',
      height: '36px'
    }
  },
  _focusVisible: { opacity: 1, pointerEvents: 'auto' },
  _hover: { bg: 'rgba(0,0,0,0.6)', transform: 'scale(1.1)' }
};

const PILL_BTN_STYLE = {
  px: 4,
  h: '42px',
  borderRadius: '10px',
  cursor: 'pointer',
  border: '1px solid transparent',
  transition: 'background var(--transition-base), transform var(--dur-press) var(--ease-out)',
  color: 'var(--text-on-accent)',
  fontSize: '14px',
  fontWeight: 500,
  bg: 'var(--color-primary)',
  _hover: { opacity: 0.9 },
  _active: { transform: 'scale(0.97)' }
};

const ToolbarSelect = ({ collection, value, onChange, name, label, icon, width }) => (
  <Select.Root
    className="docs-catalog-picker"
    width={width}
    collection={collection}
    value={[value]}
    onValueChange={({ value: next }) => onChange(next[0])}
    positioning={{ sameWidth: true, gutter: 8 }}
    name={name}
  >
    <Select.HiddenSelect />
    <Select.Label srOnly>{label}</Select.Label>
    <Select.Control>
      <Select.Trigger className="docs-catalog-trigger">
        <HugeiconsIcon icon={icon} size={15} strokeWidth={1.7} aria-hidden="true" />
        <Select.ValueText />
        <HugeiconsIcon icon={ArrowDown01Icon} size={13} strokeWidth={1.8} aria-hidden="true" />
      </Select.Trigger>
    </Select.Control>
    <Portal>
      <Select.Positioner>
        <FluidSelectContent className="docs-catalog-menu">
          {collection.items.map(option => (
            <Select.Item key={option} item={option} className="docs-menu-item">
              {option}
              <Select.ItemIndicator>
                <HugeiconsIcon icon={Tick02Icon} size={14} strokeWidth={1.8} aria-hidden="true" />
              </Select.ItemIndicator>
            </Select.Item>
          ))}
        </FluidSelectContent>
      </Select.Positioner>
    </Portal>
  </Select.Root>
);

const slug = str => (str || '').replace(/\s+/g, '-').toLowerCase();
const fromPascal = str =>
  (str || '')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/_/g, ' ')
    .trim();

const squash = value => value.toLowerCase().replace(/[^a-z0-9]/g, '');

const revealsHidden = (item, term) => {
  const query = squash(term);
  return query.length >= 4 && squash(item.title).startsWith(query);
};

const ComponentList = ({
  list,
  hasDeleteButton = false,
  hasFavoriteButton = false,
  sorting = 'none',
  title,
  newSinceLastVisit = EMPTY_SET,
  basePath = '',
  showCategoryFilter = true,
  showSortControl = false,
  showDirectory = false
}) => {
  const scrollRef = useRef(null);
  const GAP_PX = 12;
  const [hoveredKey, setHoveredKey] = useState(null);
  const defaultSort = sorting === 'newest' ? SORT_NEWEST : sorting === 'alphabetical' ? SORT_NAME : null;
  const [sortMode, setSortMode] = useState(defaultSort);
  const previewMediaAllowed = usePreviewMediaAllowed();
  const searchRef = useRef(null);

  const setHoverToItemAtPoint = useCallback((x, y) => {
    try {
      const el = document.elementFromPoint(x, y);
      let node = el;
      while (node && node !== document.body) {
        if (node.dataset && node.dataset.itemKey) {
          setHoveredKey(node.dataset.itemKey);
          return;
        }
        node = node.parentElement;
      }
      setHoveredKey(null);
    } catch (e) {
      // noop
    }
  }, []);

  const items = useMemo(() => {
    if (!list) return [];
    const entries = Array.isArray(list) ? list : Object.entries(list).map(([key, meta]) => ({ key, ...meta }));

    const mapToItem = entry => {
      const key = entry.key ?? entry?.id ?? null;
      const meta = entry.key ? entry : (componentMetadata?.[entry] ?? {});
      const fullKey = key || entry;
      const [cat, comp] = (fullKey || '').split('/');
      const title = fromPascal(meta?.name ?? comp);
      return {
        key: fullKey,
        categoryKey: cat,
        componentKey: comp,
        categoryLabel: fromPascal(meta?.category ?? cat),
        title,
        description: meta?.description ?? '',
        videoUrl: meta?.videoUrl ?? '',
        tags: Array.isArray(meta?.tags) ? meta.tags : [],
        docsUrl: meta?.docsUrl,
        isNew: NEW_KEYS.has(fullKey),
        added: meta?.added ?? '',
        hidden: Boolean(meta?.hidden),
        isNewSinceLastVisit: newSinceLastVisit.has(fullKey)
      };
    };

    let arr = entries
      .filter(e => {
        const key = (e.key ?? e)?.toString?.() ?? '';
        return key.includes('/') && (e.key ? true : !!componentMetadata[key]);
      })
      .map(mapToItem);

    if (sortMode === SORT_NEWEST) {
      arr = arr.sort((a, b) => b.added.localeCompare(a.added) || a.title.localeCompare(b.title));
    } else if (sortMode === SORT_NAME) {
      arr = arr.sort((a, b) => {
        if (a.isNewSinceLastVisit !== b.isNewSinceLastVisit) return a.isNewSinceLastVisit ? -1 : 1;
        if (a.isNew !== b.isNew) return a.isNew ? -1 : 1;
        return a.title.localeCompare(b.title);
      });
    }
    return arr;
  }, [list, newSinceLastVisit, sortMode]);

  const categoriesList = useMemo(
    () => [
      ALL_COMPONENTS,
      ...CATEGORIES.filter(c => c.name !== 'Get Started')
        .map(c => c.name)
        .sort((a, b) => a.localeCompare(b))
    ],
    []
  );
  const categories = useMemo(() => createListCollection({ items: categoriesList }), [categoriesList]);
  const sortOptions = useMemo(() => createListCollection({ items: [SORT_NAME, SORT_NEWEST] }), []);

  const [selectedCategory, setSelectedCategory] = useState(categories.items[0]);
  const [search, setSearch] = useState('');
  const [newOnly, setNewOnly] = useState(false);

  useEffect(() => {
    setSelectedCategory(prev => (categories.items.includes(prev) ? prev : categories.items[0]));
  }, [categories.items]);

  const [savedSet, setSavedSet] = useState(() => new Set(getSavedComponents()));
  useEffect(() => {
    const update = () => setSavedSet(new Set(getSavedComponents()));
    const onStorage = e => {
      if (!e || e.key === 'savedComponents') update();
    };
    window.addEventListener('favorites:updated', update);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('favorites:updated', update);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim();
    const all = !showCategoryFilter || selectedCategory === ALL_COMPONENTS;
    return items
      .filter(item => !item.hidden || revealsHidden(item, term))
      .filter(item => (all || item.categoryLabel === selectedCategory) && (!newOnly || item.isNewSinceLastVisit))
      .map(item => ({ item, match: term ? rankComponentSearch(item, term) : { score: 1 } }))
      .filter(({ match }) => Boolean(match))
      .sort((a, b) => (term ? b.match.score - a.match.score : 0))
      .map(({ item }) => item);
  }, [items, newOnly, selectedCategory, search, showCategoryFilter]);
  const hasCategoryFilter = showCategoryFilter && selectedCategory !== ALL_COMPONENTS;
  const newSinceLastVisitCount = useMemo(
    () => items.filter(item => !item.hidden && item.isNewSinceLastVisit).length,
    [items]
  );
  const hasActiveFilters = hasCategoryFilter || newOnly || search.trim().length > 0;
  const canReset = hasActiveFilters || (showSortControl && sortMode !== defaultSort);
  const showNewStatus = newSinceLastVisitCount > 0 && (!hasActiveFilters || newOnly);

  const getColumnsForWidth = useCallback(w => (w >= 700 ? 3 : w >= 480 ? 2 : 1), []);

  const changeFilter = (setFilter, value) => {
    setFilter(value);
    if (window.scrollY > 0) scrollRef.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
  };

  const clearSearch = () => {
    changeFilter(setSearch, '');
    searchRef.current?.focus({ preventScroll: true });
  };

  const clearFilters = () => {
    clearSearch();
    setSelectedCategory(ALL_COMPONENTS);
    setNewOnly(false);
    setSortMode(defaultSort);
  };

  return (
    <Box className="category-page docs-catalog" ref={scrollRef}>
      <header className="docs-catalog-header page-transition-fade">
        {title ? (
          <div className="docs-catalog-heading">
            <h1 className="docs-catalog-title">{title}</h1>
            <div className="docs-catalog-status" aria-live="polite">
              {showNewStatus ? (
                <button
                  type="button"
                  onClick={() => changeFilter(setNewOnly, !newOnly)}
                  aria-pressed={newOnly}
                  title={newOnly ? 'Show all components' : 'Show new components'}
                >
                  {newOnly ? filtered.length : newSinceLastVisitCount} new since your last visit
                </button>
              ) : items.length ? (
                <span>
                  {filtered.length} {filtered.length === 1 ? 'component' : 'components'}
                  {hasActiveFilters ? ' found' : ''}
                </span>
              ) : null}
            </div>
          </div>
        ) : null}

        {items.length > 0 && (
          <div className="docs-catalog-controls" role="group" aria-label="Component filters">
            {canReset && (
              <button
                type="button"
                className="docs-catalog-reset"
                aria-label="Clear filters"
                title="Clear filters"
                onClick={clearFilters}
              >
                <HugeiconsIcon icon={Undo03Icon} size={15} strokeWidth={1.7} aria-hidden="true" />
                <span>Clear filters</span>
              </button>
            )}
            <div className="docs-catalog-toolbar">
              <div className="docs-catalog-search">
                <HugeiconsIcon icon={Search01Icon} size={15} strokeWidth={1.7} aria-hidden="true" />
                <input
                  ref={searchRef}
                  type="search"
                  value={search}
                  onChange={e => changeFilter(setSearch, e.target.value)}
                  placeholder="Search components"
                  aria-label="Search components"
                />
                {search && (
                  <button type="button" aria-label="Clear search" onClick={clearSearch}>
                    <HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={1.8} aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="docs-catalog-pickers">
                {showCategoryFilter && (
                  <ToolbarSelect
                    collection={categories}
                    value={selectedCategory}
                    onChange={value => changeFilter(setSelectedCategory, value)}
                    name="component-list-category-filter"
                    label="Category"
                    icon={GridViewIcon}
                    width="158px"
                  />
                )}

                {showSortControl && (
                  <ToolbarSelect
                    collection={sortOptions}
                    value={sortMode}
                    onChange={value => changeFilter(setSortMode, value)}
                    name="component-list-sort"
                    label="Sort by"
                    icon={Sorting01Icon}
                    width="108px"
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <Box mt={4}>
        {filtered.length === 0 ? (
          <Box role="status" className="docs-catalog-empty">
            <Box position="relative">
              <span className="docs-catalog-empty-icon" aria-hidden="true">
                {items.length ? <HugeiconsIcon icon={Search01Icon} size={22} /> : <RiHeartLine size={22} />}
              </span>
              <Text color="var(--text-primary)" fontWeight={500} fontSize="24px" mb={1}>
                {items.length > 0 ? 'No matching components' : 'No favorites yet'}
              </Text>
              <Text color="var(--text-muted)" fontSize="15px" mb={6}>
                {items.length > 0
                  ? 'Try a different search or clear the filters.'
                  : 'Select the heart on a component to save it here.'}
              </Text>

              <Flex gap={2} justify="center" wrap="wrap">
                {items.length > 0 ? (
                  <Box as="button" onClick={clearFilters} {...PILL_BTN_STYLE}>
                    Clear filters
                  </Box>
                ) : (
                  <Box
                    as={RouterLink}
                    to="/get-started/index"
                    lineHeight={0}
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                    px={6}
                    {...PILL_BTN_STYLE}
                  >
                    Browse components
                  </Box>
                )}
              </Flex>
            </Box>
          </Box>
        ) : (
          <>
            <WindowScroller scrollElement={typeof window !== 'undefined' ? window : undefined}>
              {({ height, isScrolling, onChildScroll, scrollTop }) => (
                <Box>
                  <AutoSizer disableHeight>
                    {({ width }) => {
                      const columnCount = getColumnsForWidth(width);
                      const columnWidth = Math.floor(width / columnCount);
                      const cardHeight = 260;
                      const rowHeight = cardHeight + GAP_PX;
                      const rowCount = Math.ceil(filtered.length / columnCount);

                      const cellRenderer = ({ columnIndex, rowIndex, key, style }) => {
                        const index = rowIndex * columnCount + columnIndex;
                        if (index >= filtered.length) {
                          return <div key={key} style={style} />;
                        }
                        const item = filtered[index];
                        const to = `${basePath}/${slug(fromPascal(item.categoryKey))}/${slug(fromPascal(item.componentKey))}`;
                        const isSaved = savedSet.has(item.key) || isComponentSaved(item.key);
                        const stride = (width + GAP_PX) / columnCount;

                        const cellStyle = {
                          ...style,
                          left: columnIndex * stride,
                          width: stride - GAP_PX,
                          paddingBottom: GAP_PX
                        };
                        return (
                          <div key={key} style={cellStyle}>
                            <Box
                              key={item.key}
                              as={RouterLink}
                              to={to}
                              data-item-key={item.key}
                              display="block"
                              role="group"
                              className="browse-card"
                              borderRadius={`${CARD_RADIUS}px`}
                              p="6px"
                              textDecoration="none"
                              overflow="hidden"
                              onMouseEnter={() => setHoveredKey(item.key)}
                              onMouseLeave={() => setHoveredKey(prev => (prev === item.key ? null : prev))}
                            >
                              <Box
                                className="browse-card-media"
                                position="relative"
                                overflow="hidden"
                                borderRadius="16px"
                              >
                                <LazyCardMedia
                                  key={item.videoUrl || item.key}
                                  videoUrl={item.videoUrl}
                                  title={item.title}
                                  playing={previewMediaAllowed && hoveredKey === item.key}
                                />

                                {item.isNew || item.isNewSinceLastVisit ? (
                                  <Box
                                    position="absolute"
                                    top="8px"
                                    left="8px"
                                    zIndex={2}
                                    px="8px"
                                    py="3px"
                                    borderRadius="6px"
                                    fontSize="10px"
                                    fontWeight={500}
                                    lineHeight={1}
                                    letterSpacing="0.06em"
                                    textTransform="uppercase"
                                    color="var(--new-badge-text)"
                                    border="1px solid transparent"
                                    bg="var(--new-badge-bg)"
                                    boxShadow="var(--surface-ghost-highlight)"
                                    backdropFilter="var(--surface-ghost-blur)"
                                    pointerEvents="none"
                                  >
                                    {item.isNewSinceLastVisit ? 'Since last visit' : 'New'}
                                  </Box>
                                ) : null}

                                {hasDeleteButton ? (
                                  <IconButton
                                    aria-label="Remove from favorites"
                                    {...FAV_BTN_STYLE}
                                    opacity={hoveredKey === item.key ? 1 : 0}
                                    pointerEvents={hoveredKey === item.key ? 'auto' : 'none'}
                                    color="rgba(255,255,255,0.85)"
                                    _hover={{ bg: 'rgba(0,0,0,0.55)', transform: 'scale(1.1)', color: '#ef4444' }}
                                    onClick={e => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      const { clientX, clientY } = e;
                                      const next = removeSavedComponent(item.key);
                                      setSavedSet(new Set(next));

                                      if (e.detail && typeof window !== 'undefined') {
                                        const schedule = window.requestAnimationFrame
                                          ? window.requestAnimationFrame
                                          : fn => setTimeout(fn, 0);
                                        schedule(() => setHoverToItemAtPoint(clientX, clientY));
                                      }
                                    }}
                                  >
                                    <Icon as={FiTrash2} fontSize="13px" />
                                  </IconButton>
                                ) : null}

                                {!hasDeleteButton && hasFavoriteButton ? (
                                  <IconButton
                                    aria-label={isSaved ? 'Remove from favorites' : 'Add to favorites'}
                                    {...FAV_BTN_STYLE}
                                    opacity={isSaved || hoveredKey === item.key ? 1 : 0}
                                    pointerEvents={isSaved || hoveredKey === item.key ? 'auto' : 'none'}
                                    color={isSaved ? '#fff' : 'rgba(255,255,255,0.85)'}
                                    onClick={e => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      const { saved, list: next } = toggleSavedComponent(item.key);
                                      setSavedSet(new Set(next));
                                      toast?.[saved ? 'success' : 'error']?.(
                                        <>
                                          {saved ? 'Added' : 'Removed'}{' '}
                                          <span style={{ color: colors.accent, fontWeight: 700 }}>
                                            &lt;{item.title} /&gt;
                                          </span>{' '}
                                          {saved ? 'to favorites' : 'from favorites'}
                                        </>
                                      );
                                    }}
                                  >
                                    <Icon as={isSaved ? RiHeartFill : RiHeartLine} fontSize="13px" />
                                  </IconButton>
                                ) : null}
                              </Box>
                              <Box px={2.5} pt={3} pb={2}>
                                <Text
                                  className="browse-card-title"
                                  color="var(--text-primary)"
                                  fontSize="14.5px"
                                  fontWeight={500}
                                  lineHeight="1.25"
                                  letterSpacing="-0.25px"
                                >
                                  {item.title}
                                </Text>
                                <Text color="var(--text-dimmed)" fontWeight={500} fontSize="12px" mt="3px">
                                  {item.categoryLabel}
                                </Text>
                              </Box>
                            </Box>
                          </div>
                        );
                      };

                      return (
                        <RVGrid
                          autoHeight
                          height={height}
                          width={width}
                          rowCount={rowCount}
                          columnCount={columnCount}
                          columnWidth={columnWidth}
                          rowHeight={rowHeight}
                          cellRenderer={cellRenderer}
                          overscanRowCount={2}
                          isScrolling={isScrolling}
                          onScroll={onChildScroll}
                          scrollTop={scrollTop}
                        />
                      );
                    }}
                  </AutoSizer>
                </Box>
              )}
            </WindowScroller>
          </>
        )}
      </Box>
      {showDirectory && filtered.length > 0 && (
        <details className="docs-directory">
          <summary>Browse by name</summary>
          <nav aria-label="Component directory">
            <ul>
              {[...filtered]
                .sort((a, b) => a.title.localeCompare(b.title))
                .map(item => (
                  <li key={item.key}>
                    <RouterLink
                      to={`${basePath}/${slug(fromPascal(item.categoryKey))}/${slug(fromPascal(item.componentKey))}`}
                    >
                      {item.title}
                    </RouterLink>
                  </li>
                ))}
            </ul>
          </nav>
        </details>
      )}
    </Box>
  );
};

const LazyCardMedia = ({ videoUrl, playing, title }) => {
  const videoRef = useRef(null);
  const [failed, setFailed] = useState(false);

  const show = !!videoUrl && !failed;

  const { colorMode } = useColorMode();
  const base = useMemo(() => {
    const plain = videoUrl ? videoUrl.replace(/\.(webm|mp4)$/i, '') : '';
    return plain && colorMode === 'light' ? `${plain}-light` : plain;
  }, [videoUrl, colorMode]);
  const webm = base ? `${base}.webm` : '';
  const mp4 = base ? `${base}.mp4` : '';

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;

    if (playing) {
      const p = v.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } else {
      v.pause();
    }
  }, [playing]);

  return (
    <Box className="browse-card-well" h="190px" borderRadius="16px" overflow="hidden">
      {show ? (
        <video
          key={base}
          ref={videoRef}
          loop
          muted
          playsInline
          preload="none"
          poster={`${base}.webp`}
          className="browse-card-video"
        >
          <source src={webm} type="video/webm" />
          <source src={mp4} type="video/mp4" onError={() => setFailed(true)} />
        </video>
      ) : (
        <Flex className="browse-card-empty" h="100%" align="center" justify="center" aria-hidden="true">
          <Text
            fontFamily="'Geist Mono', monospace"
            fontSize="12px"
            fontWeight={500}
            letterSpacing="-0.2px"
            color="var(--text-muted)"
            px={4}
            textAlign="center"
          >
            {`<${(title || '').replace(/\s+/g, '')} />`}
          </Text>
        </Flex>
      )}
    </Box>
  );
};

export default ComponentList;

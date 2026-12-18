import { useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { Logo } from '../../common/SVGComponents';
import { formatStars, useStars } from '../../../hooks/useStars';
import { GITHUB_URL } from '../../../constants/Site';
import { proLinkProps } from '../../../utils/pro';
import useProImpression from '../../../hooks/useProImpression';
import { FaGithub } from 'react-icons/fa6';
import { LuLayoutGrid, LuSearch, LuSettings2, LuSun, LuMoon } from 'react-icons/lu';
import { useColorMode } from '../../setup/color-mode';
import { useSearch } from '../../context/SearchContext/useSearch';
import CodePreferenceFields, { MotionPreferenceField } from '../../common/CodePreferenceFields';
import { CATEGORIES, TOTAL_COMPONENTS } from '../../../constants/Categories';
import { PRO_SECTIONS } from '../../../constants/Pro';
import { TOOLS } from '../../../constants/Tools';
import './Navbar.css';

const slugify = value => value.replace(/\s+/g, '-').toLowerCase();
const DOCS_MATCHES = ['/c', '/favorites', ...CATEGORIES.map(category => `/${slugify(category.name)}`)];

const NAV_LINKS = [
  { label: 'Docs', to: '/get-started/introduction', match: DOCS_MATCHES },
  { label: 'Tools', to: '/tools', match: '/tools' },
  { label: 'Pro', to: '/pro', match: '/pro' },
  { label: 'Sponsors', to: '/sponsors', match: '/sponsors' }
];

const MOBILE_MORE_LINKS = [
  { label: 'Pro', to: '/pro' },
  { label: 'Sponsors', to: '/sponsors' }
];

function Preferences({ onOpen }) {
  const [open, setOpen] = useState(false);
  const closeTimer = useRef(null);
  const wrapper = useRef(null);
  const trigger = useRef(null);

  useEffect(() => {
    if (!open) return;
    const dismiss = event => {
      if (!wrapper.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = event => {
      if (event.key !== 'Escape') return;
      if (wrapper.current?.contains(document.activeElement)) trigger.current?.focus();
      setOpen(false);
    };
    document.addEventListener('keydown', closeOnEscape);
    document.addEventListener('pointerdown', dismiss);
    return () => {
      clearTimeout(closeTimer.current);
      document.removeEventListener('keydown', closeOnEscape);
      document.removeEventListener('pointerdown', dismiss);
    };
  }, [open]);

  return (
    <div
      ref={wrapper}
      className="ln-navbar-prefs-wrapper"
      onPointerEnter={event => {
        clearTimeout(closeTimer.current);
        if (event.pointerType === 'mouse') {
          onOpen();
          setOpen(true);
        }
      }}
      onPointerLeave={event => {
        if (event.pointerType === 'mouse' && !event.currentTarget.querySelector(':focus-visible')) {
          closeTimer.current = setTimeout(() => setOpen(false), 160);
        }
      }}
      onFocus={() => clearTimeout(closeTimer.current)}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={trigger}
        className="ln-navbar-icon-btn ln-navbar-prefs-trigger"
        aria-label="Preferences"
        aria-expanded={open}
        aria-controls={open ? 'code-preferences' : undefined}
        onClick={event => {
          onOpen();
          if (event.detail && window.matchMedia('(hover: hover)').matches) setOpen(true);
          else setOpen(current => !current);
        }}
      >
        <LuSettings2 size={16} />
      </button>
      {open && (
        <div className="ln-navbar-prefs-menu" id="code-preferences">
          <CodePreferenceFields />
          <MotionPreferenceField />
        </div>
      )}
    </div>
  );
}

const Navbar = ({ showDocs }) => {
  const stars = useStars();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileFilter, setMobileFilter] = useState('');
  const menuButtonRef = useRef(null);
  const mobileMenuRef = useRef(null);
  const linksRef = useRef(null);
  const highlightRef = useRef(null);

  const { toggleSearch } = useSearch();
  const { resolvedTheme, toggleColorMode } = useColorMode();
  const isLightTheme = resolvedTheme === 'light';
  const location = useLocation();
  const docsCategory = location.pathname.split('/').filter(Boolean)[0] || 'unknown';
  const showDocsProCta = showDocs;
  const docsProRef = useProImpression('docs-navbar', { category: docsCategory }, showDocsProCta);
  const landingProRef = useProImpression('navbar', { surface: 'marketing' }, !showDocs);
  const mobileFilterQuery = mobileFilter.trim().toLowerCase();
  const onIndexPage = location.pathname === '/get-started/index';
  const mobileCategories = useMemo(
    () =>
      CATEGORIES.map((category, index) => ({
        ...category,
        index,
        subcategories:
          mobileFilterQuery && !category.name.toLowerCase().includes(mobileFilterQuery)
            ? category.subcategories.filter(item => item.toLowerCase().includes(mobileFilterQuery))
            : category.subcategories
      })),
    [mobileFilterQuery]
  );
  const mobileProSections = useMemo(
    () =>
      mobileFilterQuery
        ? PRO_SECTIONS.filter(section =>
            `${section.sidebarLabel || ''} ${section.label}`.toLowerCase().includes(mobileFilterQuery)
          )
        : PRO_SECTIONS,
    [mobileFilterQuery]
  );
  const mobileTools = useMemo(
    () => (mobileFilterQuery ? TOOLS.filter(tool => tool.label.toLowerCase().includes(mobileFilterQuery)) : TOOLS),
    [mobileFilterQuery]
  );
  const mobileMoreLinks = useMemo(
    () =>
      mobileFilterQuery
        ? MOBILE_MORE_LINKS.filter(link => link.label.toLowerCase().includes(mobileFilterQuery))
        : MOBILE_MORE_LINKS,
    [mobileFilterQuery]
  );
  const showMobileFavorites = !mobileFilterQuery || 'favorites saved'.includes(mobileFilterQuery);
  const mobileHasResults =
    showMobileFavorites ||
    mobileProSections.length > 0 ||
    mobileTools.length > 0 ||
    mobileMoreLinks.length > 0 ||
    mobileCategories.some(category => category.subcategories.length > 0);

  const handleMobileMenuKey = event => {
    if (event.defaultPrevented || event.nativeEvent.isComposing) return;
    const button = menuButtonRef.current;
    if (event.key === 'Escape') {
      event.preventDefault();
      setMenuOpen(false);
      button.focus({ preventScroll: true });
      return;
    }

    // The docs menu is portaled after the page, outside the header's native tab order.
    if (!showDocs || event.key !== 'Tab') return;
    const items = mobileMenuRef.current.querySelectorAll('a[href]:not([tabindex="-1"]), input');
    const first = items[0];
    const last = items[items.length - 1];
    if (event.target === button && !event.shiftKey) {
      event.preventDefault();
      first.focus();
    } else if (event.target === (event.shiftKey ? first : last)) {
      event.preventDefault();
      button.focus({ preventScroll: true });
    }
  };

  const isActive = useCallback(
    match => {
      const matches = Array.isArray(match) ? match : [match];
      return matches.some(path => location.pathname === path || location.pathname.startsWith(`${path}/`));
    },
    [location.pathname]
  );

  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen && mobileFilter) setMobileFilter('');
  }, [menuOpen, mobileFilter]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const wide = window.matchMedia(`(min-width: ${showDocs ? 968 : 769}px)`);
    const close = () => wide.matches && setMenuOpen(false);
    wide.addEventListener('change', close);
    return () => wide.removeEventListener('change', close);
  }, [menuOpen, showDocs]);

  useEffect(() => {
    if (showDocs) return;
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [showDocs]);

  const positionHighlight = useCallback(el => {
    const highlight = highlightRef.current;
    const container = linksRef.current;
    if (!highlight || !container || !el) return;
    const linkRect = el.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    highlight.style.width = `${linkRect.width}px`;
    highlight.style.height = `${linkRect.height}px`;
    highlight.style.transform = `translateX(${linkRect.left - containerRect.left}px)`;
    highlight.style.opacity = '1';
  }, []);

  const getActiveEl = useCallback(() => {
    const container = linksRef.current;
    if (!container) return null;
    return container.querySelector('.ln-navbar-link-active');
  }, []);

  const handleLinkHover = useCallback(
    e => {
      positionHighlight(e.currentTarget);
    },
    [positionHighlight]
  );

  const handleLinksLeave = useCallback(() => {
    const activeEl = getActiveEl();
    if (activeEl) {
      positionHighlight(activeEl);
    } else {
      const highlight = highlightRef.current;
      if (highlight) highlight.style.opacity = '0';
    }
  }, [positionHighlight, getActiveEl]);

  useLayoutEffect(() => {
    const links = linksRef.current;
    if (!links) return;
    handleLinksLeave();
    // The desktop links can first appear after a breakpoint change or a font load.
    const observer = new ResizeObserver(handleLinksLeave);
    observer.observe(links);
    return () => observer.disconnect();
  }, [location.pathname, handleLinksLeave]);

  const formattedStars = formatStars(stars);

  return (
    <header
      className={`ln-navbar ${showDocs ? 'ln-navbar-docs' : 'ln-navbar-landing'}${scrolled ? ' ln-navbar-scrolled' : ''}`}
      onKeyDown={menuOpen ? handleMobileMenuKey : undefined}
    >
      <div className="ln-navbar-inner">
        <div className="ln-navbar-left">
          <Link to="/" className="ln-navbar-logo" aria-label="React Bits home">
            <Logo />
          </Link>

          <span className="ln-navbar-divider" aria-hidden="true">
            /
          </span>

          <nav className="ln-navbar-links" ref={linksRef} onMouseLeave={handleLinksLeave}>
            <div className="ln-navbar-link-highlight" ref={highlightRef} />
            {NAV_LINKS.map(({ label, to, match }) => (
              <Link
                key={to}
                className={`ln-navbar-link${isActive(match) ? ' ln-navbar-link-active' : ''}`}
                to={to}
                onMouseEnter={handleLinkHover}
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="ln-navbar-right">
          {showDocs && (
            <button className="ln-navbar-icon-btn ln-navbar-search-btn" onClick={toggleSearch} aria-label="Search">
              <LuSearch size={15} />
              <span className="ln-navbar-search-text">Search components</span>
              <kbd className="ln-navbar-kbd">/</kbd>
            </button>
          )}

          {showDocs && <Preferences onOpen={() => setMenuOpen(false)} />}

          <div className="ln-navbar-actions">
            {showDocs && (
              <button
                className="ln-navbar-icon-btn ln-navbar-theme-btn"
                onClick={toggleColorMode}
                aria-label={isLightTheme ? 'Switch to dark mode' : 'Switch to light mode'}
                title={isLightTheme ? 'Dark mode' : 'Light mode'}
              >
                {isLightTheme ? <LuMoon size={16} /> : <LuSun size={16} />}
              </button>
            )}

            <a
              className="ln-navbar-github"
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`React Bits on GitHub, ${formattedStars} stars`}
            >
              <FaGithub size={16} />
              <span>{formattedStars}</span>
            </a>

            {showDocsProCta && (
              <a
                ref={docsProRef}
                {...proLinkProps('/#pricing', 'docs-navbar', {
                  params: { category: docsCategory },
                  sameTab: true
                })}
                className="ln-navbar-pro ln-navbar-pro-docs"
              >
                <span className="ln-navbar-pro-label ln-navbar-pro-label-desktop">Get React Bits Pro</span>
                <span className="ln-navbar-pro-label ln-navbar-pro-label-mobile">Get Pro</span>
              </a>
            )}

            {!showDocs && (
              <a ref={landingProRef} {...proLinkProps('/', 'navbar', { sameTab: true })} className="ln-navbar-pro">
                <span className="ln-navbar-pro-label ln-navbar-pro-label-desktop">Get React Bits Pro</span>
                <span className="ln-navbar-pro-label ln-navbar-pro-label-mobile">Get Pro</span>
              </a>
            )}
          </div>
          <button
            ref={menuButtonRef}
            className={`ln-navbar-hamburger${menuOpen ? ' open' : ''}`}
            onClick={event => {
              // WebKit can leave focus on the page, outside the menu's keyboard handler.
              if (!menuOpen) event.currentTarget.focus({ preventScroll: true });
              setMenuOpen(open => !open);
            }}
            aria-label="Menu"
            aria-expanded={menuOpen}
            aria-controls={menuOpen ? 'mobile-navigation' : undefined}
          >
            <span />
            <span />
            <span />
          </button>
        </div>

        {menuOpen && !showDocs && (
          <div className="ln-navbar-mobile-menu" id="mobile-navigation">
            {NAV_LINKS.map(({ label, to }) => (
              <Link key={to} className="ln-navbar-mobile-link" to={to} onClick={() => setMenuOpen(false)}>
                {label}
              </Link>
            ))}
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="ln-navbar-mobile-link"
              onClick={() => setMenuOpen(false)}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <FaGithub size={14} /> GitHub
              </span>
              <span style={{ opacity: 0.6 }}>{formattedStars}</span>
            </a>
          </div>
        )}

        {menuOpen &&
          showDocs &&
          createPortal(
            <>
              <div className="ln-navbar-mobile-backdrop" onClick={() => setMenuOpen(false)} />
              <div
                className="ln-navbar-mobile-menu ln-navbar-mobile-menu-docs"
                id="mobile-navigation"
                ref={mobileMenuRef}
              >
                <div className="ln-navbar-mobile-scroll">
                  <Link
                    className="sidebar-browse sidebar-browse--menu"
                    to="/get-started/index"
                    aria-current={onIndexPage ? 'page' : undefined}
                    tabIndex={onIndexPage ? -1 : undefined}
                    onClick={() => setMenuOpen(false)}
                  >
                    <LuLayoutGrid size={14} aria-hidden="true" className="sidebar-browse__icon" />
                    <span className="sidebar-browse__label">
                      {onIndexPage ? 'Viewing all components' : 'Browse all components'}
                    </span>
                  </Link>

                  <label className="ln-navbar-mobile-filter">
                    <LuSearch size={14} aria-hidden="true" />
                    <input
                      value={mobileFilter}
                      onChange={event => setMobileFilter(event.target.value)}
                      placeholder={`Filter ${TOTAL_COMPONENTS} components...`}
                      aria-label="Filter navigation"
                    />
                  </label>

                  {mobileCategories.map(cat => {
                    return (
                      <div className="ln-navbar-mobile-section" key={cat.name}>
                        {(cat.subcategories.length > 0 || (cat.index === 0 && showMobileFavorites)) && (
                          <>
                            <span className="ln-navbar-mobile-label">{cat.name}</span>
                            <div className="ln-navbar-mobile-group">
                              {cat.subcategories.map(sub => {
                                const path = `/${slugify(cat.name)}/${slugify(sub)}`;
                                return (
                                  <Link
                                    key={sub}
                                    className={`ln-navbar-mobile-link${location.pathname === path ? ' ln-navbar-mobile-link-active' : ''}`}
                                    to={path}
                                    onClick={() => setMenuOpen(false)}
                                  >
                                    {sub}
                                  </Link>
                                );
                              })}
                              {cat.index === 0 && showMobileFavorites && (
                                <Link
                                  className={`ln-navbar-mobile-link${location.pathname === '/favorites' ? ' ln-navbar-mobile-link-active' : ''}`}
                                  to="/favorites"
                                  onClick={() => setMenuOpen(false)}
                                >
                                  Favorites
                                </Link>
                              )}
                            </div>
                          </>
                        )}

                        {cat.index === 0 && (
                          <>
                            {/* Mirrors the desktop sidebar, where Pro sits directly
                                below Get Started and above Tools. */}
                            {mobileProSections.length > 0 && (
                              <div className="ln-navbar-mobile-subsection">
                                <span className="ln-navbar-mobile-label ln-navbar-mobile-label-pro">Explore Pro</span>
                                <div className="ln-navbar-mobile-group">
                                  {mobileProSections.map(section => {
                                    const linkProps = proLinkProps(section.proPath, 'mobile-menu', {
                                      params: { section: section.slug }
                                    });
                                    const SectionIcon = section.icon;
                                    return (
                                      <a
                                        key={section.slug}
                                        className="ln-navbar-mobile-link ln-navbar-mobile-pro-link"
                                        {...linkProps}
                                        onClick={() => {
                                          linkProps.onClick();
                                          setMenuOpen(false);
                                        }}
                                      >
                                        <SectionIcon size={14} aria-hidden="true" />
                                        <span>{section.sidebarLabel || section.label}</span>
                                        {section.freeCount && (
                                          <span className="ln-navbar-mobile-free-tag">{section.freeCount} Free</span>
                                        )}
                                      </a>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            {mobileTools.length > 0 && (
                              <div className="ln-navbar-mobile-subsection">
                                <span className="ln-navbar-mobile-label">Tools</span>
                                <div className="ln-navbar-mobile-group">
                                  {mobileTools.map(tool => (
                                    <Link
                                      key={tool.id}
                                      className={`ln-navbar-mobile-link${location.pathname === tool.path ? ' ln-navbar-mobile-link-active' : ''}`}
                                      to={tool.path}
                                      onClick={() => setMenuOpen(false)}
                                    >
                                      {tool.label}
                                    </Link>
                                  ))}
                                </div>
                              </div>
                            )}

                            {mobileMoreLinks.length > 0 && (
                              <div className="ln-navbar-mobile-subsection">
                                <span className="ln-navbar-mobile-label">More</span>
                                <div className="ln-navbar-mobile-group">
                                  {mobileMoreLinks.map(link => (
                                    <Link
                                      key={link.to}
                                      className={`ln-navbar-mobile-link${location.pathname === link.to ? ' ln-navbar-mobile-link-active' : ''}`}
                                      to={link.to}
                                      onClick={() => setMenuOpen(false)}
                                    >
                                      {link.label}
                                    </Link>
                                  ))}
                                </div>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })}

                  {!mobileHasResults && <p className="ln-navbar-mobile-empty">No matching pages</p>}
                </div>
              </div>
            </>,
            document.body
          )}
      </div>
    </header>
  );
};

export default Navbar;

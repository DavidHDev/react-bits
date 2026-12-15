/* eslint-disable react-refresh/only-export-components */
import { createContext, lazy, Suspense, useCallback, useEffect, useState } from 'react';

const SearchDialog = lazy(() => import('../../common/SearchDialog'));

export const SearchContext = createContext();

export function SearchProvider({ children }) {
  const [isSearchOpen, setSearchOpen] = useState(false);
  const openSearch = useCallback(() => setSearchOpen(true), []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);
  const toggleSearch = useCallback(() => setSearchOpen(prev => !prev), []);

  useEffect(() => {
    const onKey = e => {
      if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape') closeSearch();
      if (e.key !== '/' || e.target.isContentEditable || e.target.closest?.('input, textarea, select')) return;
      e.preventDefault();
      openSearch();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openSearch, closeSearch]);

  return (
    <SearchContext.Provider value={{ openSearch, closeSearch, toggleSearch, isSearchOpen }}>
      {children}
      {isSearchOpen && (
        <Suspense fallback={null}>
          <SearchDialog onClose={closeSearch} />
        </Suspense>
      )}
    </SearchContext.Provider>
  );
}

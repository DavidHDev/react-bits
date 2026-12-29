import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, BrowserRouter as Router, Routes, useLocation, useParams } from 'react-router-dom';
import Providers from './components/layout/Providers';
import { ActiveRouteProvider } from './components/context/ActiveRouteContext/ActiveRouteContext';
import LandingPage from './pages/LandingPage';
import { TOOLS } from './constants/Tools';
import useHydrated from './hooks/useHydrated';
import usePrefetchOnIntent from './hooks/usePrefetchOnIntent';

const loadDocs = () => import('./routes/DocsRoutes');
const loadSponsors = () => import('./pages/SponsorsPage');
const loadTools = () => import('./pages/ToolsPage');
const loadPro = () => import('./pages/ProPage');
const loadChakra = () => import('./components/setup/ChakraScope');

const DocsRoute = lazy(() => loadDocs().then(module => ({ default: module.DocsRoute })));
const CategoryIndexRoute = lazy(() => loadDocs().then(module => ({ default: module.CategoryIndexRoute })));
const FavoritesRoute = lazy(() => loadDocs().then(module => ({ default: module.FavoritesRoute })));
const SponsorsPage = lazy(loadSponsors);
const ToolsPage = lazy(loadTools);
const ProPage = lazy(loadPro);
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const AdventGiftPage = lazy(() => import('./pages/AdventGiftPage'));
const AnnouncementModal = lazy(() => import('./components/common/AnnouncementModal/AnnouncementModal'));
const AdventGift = lazy(() => import('./components/common/AdventCalendar/AdventGift'));
const ChakraScope = lazy(loadChakra);

const withChakra = load => () => Promise.all([load(), loadChakra()]);

const PREFETCH_RULES = [
  { test: path => path === '/pro', load: loadPro },
  { test: path => path.startsWith('/tools'), load: withChakra(loadTools) },
  { test: path => path === '/sponsors', load: loadSponsors },
  { test: path => path !== '/', load: withChakra(loadDocs) }
];

const ToolsRoute = () => {
  const { toolId } = useParams();
  return !toolId || TOOLS.some(tool => tool.id === toolId) ? <ToolsPage /> : <NotFoundPage />;
};

function AppContent() {
  usePrefetchOnIntent(PREFETCH_RULES);
  const hydrated = useHydrated();
  const { pathname, search, hash } = useLocation();
  const previewAnnouncement = import.meta.env.DEV && new URLSearchParams(search).has('announcement');
  const previewAdvent = import.meta.env.DEV && new URLSearchParams(search).has('advent');
  const routes = (
    <Routes>
      <Route exact path="/" element={<LandingPage />} />
      <Route exact path="/sponsors" element={<SponsorsPage />} />
      <Route exact path="/docs" element={<Navigate to="/get-started/introduction" replace />} />
      <Route exact path="/changelog" element={<Navigate to="/get-started/changelog" replace />} />
      <Route exact path="/pro" element={<ProPage />} />
      <Route path="/advent/:day" element={<AdventGiftPage />} />
      <Route
        element={
          <ChakraScope>
            <Outlet />
          </ChakraScope>
        }
      >
        <Route path="/tools/:toolId?" element={<ToolsRoute />} />
        <Route path="/c/:category" element={<CategoryIndexRoute />} />
        <Route path="/c/:category/:subcategory" element={<DocsRoute prefix="/c" />} />
        <Route path="/:category/:subcategory" element={<DocsRoute />} />
        <Route path="/favorites" element={<FavoritesRoute />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );

  return (
    <>
      <Providers>
        <Suspense fallback={null}>{routes}</Suspense>
        {previewAnnouncement && (
          <Suspense fallback={null}>
            <AnnouncementModal preview />
          </Suspense>
        )}
        {hydrated && !pathname.startsWith('/tools') && (previewAdvent || hash === '#advent') && (
          <Suspense fallback={null}>
            <AdventGift showLauncher={previewAdvent} />
          </Suspense>
        )}
      </Providers>
    </>
  );
}

export default function App() {
  return (
    <Router future={{ v7_startTransition: true }}>
      <ActiveRouteProvider>
        <AppContent />
      </ActiveRouteProvider>
    </Router>
  );
}

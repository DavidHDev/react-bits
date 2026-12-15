import { Suspense } from 'react';
import { Box, useMediaQuery } from '@chakra-ui/react';
import Navbar from '../landingnew/Navbar/Navbar';
import Sidebar from '../../components/navs/Sidebar';
import ProCard from '../common/ProCard';
import ProCardMobile from '../common/ProCardMobile';
import SponsorsCard from '../common/SponsorsCard';
import { GetStartedLoader } from '../common/SkeletonLoader';

export default function SidebarLayout({ children }) {
  const [showSidebar, showMobileBar] = useMediaQuery(['(min-width: 968px)', '(max-width: 1000px)'], { ssr: false });

  return (
    <main className="app-container">
      <Navbar showDocs />
      <section className="category-wrapper">
        {showSidebar && <Sidebar />}

        <Suspense
          fallback={
            <div className="category-page">
              <GetStartedLoader />
            </div>
          }
        >
          {children}
        </Suspense>

        {!showMobileBar && (
          <aside className="right-panel">
            <Box className="right-panel-inner">
              <ProCard />
              <SponsorsCard />
            </Box>
          </aside>
        )}
      </section>
      {showMobileBar && <ProCardMobile />}
    </main>
  );
}

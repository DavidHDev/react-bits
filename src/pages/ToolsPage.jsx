import { Box, Flex, Text } from '@chakra-ui/react';
import { Suspense, lazy } from 'react';
import { useParams } from 'react-router-dom';
import Navbar from '../components/landingnew/Navbar/Navbar';
import Footer from '../components/landingnew/Footer/Footer';
import ToolSwitcher from '../tools/ToolSwitcher';
import ToolsIndex from '../tools/ToolsIndex';
import { TOOLS } from '../constants/Tools';
import { colors } from '../constants/colors';
import usePageSEO from '../hooks/usePageSEO';
import { PAGE_METADATA, getToolSEO } from '../constants/pageMetadata';
import '../tools/tools.css';
import '../css/site-page.css';

const TOOL_COMPONENTS = {
  'background-studio': lazy(() => import('../tools/background-studio/BackgroundStudio')),
  'shape-magic': lazy(() => import('../tools/shape-magic/ShapeMagic')),
  'texture-lab': lazy(() => import('../tools/texture-lab/TextureLab')),
  'center-stage': lazy(() => import('../tools/center-stage/CenterStage')),
  'sound-lab': lazy(() => import('../tools/sound-lab/SoundLab'))
};

const ToolFallback = () => (
  <Flex w="100%" h="100%" align="center" justify="center">
    <Text color={colors.accentMuted}>Loading...</Text>
  </Flex>
);

export default function ToolsPage() {
  const { toolId } = useParams();
  const tool = TOOLS.find(item => item.id === toolId);
  usePageSEO(tool ? getToolSEO(tool) : { ...PAGE_METADATA['/tools'], path: '/tools' });

  if (!tool) {
    return (
      <>
        <Navbar showDocs />
        <ToolsIndex />
        <Footer wide />
      </>
    );
  }

  const Tool = TOOL_COMPONENTS[tool.id];

  return (
    <Box className="rb-tools-page" bg={colors.bgBody} overflow="hidden">
      <Navbar showDocs />

      <Box
        px="var(--docs-gutter)"
        pt="var(--docs-header-height)"
        pb="var(--docs-gutter)"
        h="100%"
        overflow="hidden"
        display="flex"
        flexDirection="column"
      >
        <Box display="block" css={{ '@media (min-width: 1024px)': { display: 'none' } }} mb={3} flexShrink={0}>
          <ToolSwitcher activeId={tool.id} />
        </Box>

        <Box flex={1} overflow="hidden">
          <Suspense fallback={<ToolFallback />}>
            <Tool toolSelector={<ToolSwitcher activeId={tool.id} />} />
          </Suspense>
        </Box>
      </Box>
    </Box>
  );
}

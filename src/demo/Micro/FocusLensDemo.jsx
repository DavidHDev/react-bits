import { Box } from '@chakra-ui/react';
import { CodeTab, PreviewTab, TabsLayout } from '../../components/common/TabsLayout';
import useComponentProps from '../../hooks/useComponentProps';
import { ComponentPropsProvider } from '../../components/context/ComponentPropsContext';
import CodeExample from '../../components/code/CodeExample';
import Dependencies from '../../components/code/Dependencies';
import Customize from '../../components/common/Preview/Customize';
import PropTable from '../../components/common/Preview/PropTable';
import PreviewSlider from '../../components/common/Preview/PreviewSlider';
import PreviewSelect from '../../components/common/Preview/PreviewSelect';
import PreviewSwitch from '../../components/common/Preview/PreviewSwitch';
import FocusLens from '../../content/Micro/FocusLens/FocusLens';
import { focusLens } from '../../constants/code/Micro/focusLensCode';

const DEFAULT_PROPS = {
  zoom: 2.4,
  diameter: 140,
  refraction: 0.8,
  dispersion: 0.42,
  softness: 0.18,
  width: 384,
  aspectRatio: '4 / 3',
  radius: 19,
  showBadge: true
};
const propData = [
  {
    name: 'src',
    type: 'string',
    default: '-',
    description: 'Image URL. Use a same-origin image to enable the WebGL lens.'
  },
  { name: 'alt', type: 'string', default: '"Image"', description: 'Description of the image.' },
  { name: 'zoom', type: 'number', default: '2.4', description: 'Magnification at the center.' },
  {
    name: 'diameter',
    type: 'number',
    default: '140',
    description: 'Size of the lens in pixels, limited by the image.'
  },
  { name: 'refraction', type: 'number', default: '0.8', description: 'Strength of the bend near the glass edge.' },
  { name: 'dispersion', type: 'number', default: '0.42', description: 'Color separation at the rim.' },
  {
    name: 'softness',
    type: 'number',
    default: '0.18',
    description: 'How far the lens trails the pointer. Set to zero for direct tracking.'
  },
  { name: 'width', type: 'number', default: '384', description: 'Maximum image width in pixels.' },
  { name: 'aspectRatio', type: 'string', default: '"4 / 3"', description: 'Shape of the image crop.' },
  { name: 'radius', type: 'number', default: '19', description: 'Corner radius in pixels.' },
  { name: 'showBadge', type: 'boolean', default: 'true', description: 'Display the zoom and pin status.' },
  {
    name: 'onPinChange',
    type: '(point: { x: number, y: number } | null) => void',
    default: '-',
    description: 'Receives the pinned coordinates from 0 to 1, or null when released. Arrow keys move the lens.'
  },
  { name: 'className', type: 'string', default: '""', description: 'Class applied to the outer button.' }
];

const FocusLensDemo = () => {
  const { props, updateProp, resetProps, hasChanges } = useComponentProps(DEFAULT_PROPS);

  return (
    <ComponentPropsProvider props={props} defaultProps={DEFAULT_PROPS} resetProps={resetProps} hasChanges={hasChanges}>
      <TabsLayout>
        <PreviewTab>
          <Box
            className="demo-container"
            h={Math.max(
              400,
              props.width / ({ '1 / 1': 1, '4 / 3': 4 / 3, '16 / 9': 16 / 9 }[props.aspectRatio] ?? 1) + 32
            )}
            position="relative"
            overflow="hidden"
            p="16px"
          >
            <FocusLens {...props} src="/assets/demo/night-portrait.webp" alt="The pier at dusk" />
          </Box>
          <Customize>
            <PreviewSlider
              title="Zoom"
              min={1.1}
              max={4}
              step={0.1}
              value={props.zoom}
              onChange={v => updateProp('zoom', v)}
            />
            <PreviewSlider
              title="Diameter"
              min={64}
              max={240}
              step={2}
              valueUnit="px"
              value={props.diameter}
              onChange={v => updateProp('diameter', v)}
            />
            <PreviewSlider
              title="Refraction"
              min={0}
              max={2}
              step={0.05}
              value={props.refraction}
              onChange={v => updateProp('refraction', v)}
            />
            <PreviewSlider
              title="Dispersion"
              min={0}
              max={1.5}
              step={0.02}
              value={props.dispersion}
              onChange={v => updateProp('dispersion', v)}
            />
            <PreviewSlider
              title="Softness"
              min={0}
              max={1}
              step={0.01}
              value={props.softness}
              onChange={v => updateProp('softness', v)}
            />
            <PreviewSlider
              title="Width"
              min={220}
              max={490}
              step={2}
              valueUnit="px"
              value={props.width}
              onChange={v => updateProp('width', v)}
            />
            <PreviewSelect
              title="Aspect Ratio"
              options={['4 / 3', '16 / 9', '1 / 1']}
              value={props.aspectRatio}
              onChange={v => updateProp('aspectRatio', v)}
            />
            <PreviewSlider
              title="Radius"
              min={0}
              max={48}
              step={1}
              valueUnit="px"
              value={props.radius}
              onChange={v => updateProp('radius', v)}
            />
            <PreviewSwitch title="Show Badge" isChecked={props.showBadge} onChange={v => updateProp('showBadge', v)} />
          </Customize>
          <PropTable data={propData} />
          <Dependencies dependencyList={[]} />
        </PreviewTab>
        <CodeTab>
          <CodeExample codeObject={focusLens} componentName="FocusLens" />
        </CodeTab>
      </TabsLayout>
    </ComponentPropsProvider>
  );
};
export default FocusLensDemo;

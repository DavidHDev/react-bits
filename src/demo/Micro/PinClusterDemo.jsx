import { Box } from '@chakra-ui/react';
import { CodeTab, PreviewTab, TabsLayout } from '../../components/common/TabsLayout';
import useComponentProps from '../../hooks/useComponentProps';
import { ComponentPropsProvider } from '../../components/context/ComponentPropsContext';
import { useColorModeValue } from '../../components/setup/color-mode';
import CodeExample from '../../components/code/CodeExample';
import Dependencies from '../../components/code/Dependencies';
import PropTable from '../../components/common/Preview/PropTable';
import Customize from '../../components/common/Preview/Customize';
import PreviewColorPickerCustom from '../../components/common/Preview/PreviewColorPickerCustom';
import PreviewSlider from '../../components/common/Preview/PreviewSlider';
import PreviewSwitch from '../../components/common/Preview/PreviewSwitch';

import PinCluster from '../../content/Micro/PinCluster/PinCluster';
import { pinCluster } from '../../constants/code/Micro/pinClusterCode';
const DEFAULT_PROPS = {
  surfaceColor: '#19191b',
  inkColor: '#fafafa',
  radius: 74,
  pinSize: 38,
  rotation: 0,
  stagger: 0.024,
  bounce: 0.2,
  showLines: true,
  showDetails: true,
  disabled: false
};

const propData = [
  {
    name: 'surfaceColor',
    type: 'string',
    default: '"#19191b"',
    description: 'Background of the marker group and place details.'
  },
  {
    name: 'inkColor',
    type: 'string',
    default: '"#fafafa"',
    description: 'Colour of the place count, labels and confirmation.'
  },
  { name: 'radius', type: 'number', default: '74', description: 'Distance from the central button to each marker.' },
  { name: 'pinSize', type: 'number', default: '38', description: 'Diameter of each circular marker.' },
  { name: 'rotation', type: 'number', default: '0', description: 'Angle of the first marker from the top.' },
  {
    name: 'stagger',
    type: 'number',
    default: '0.024',
    description: 'Delay in seconds between markers as the cluster opens.'
  },
  { name: 'bounce', type: 'number', default: '0.2', description: 'Spring overshoot as markers fan out or return.' },
  { name: 'showLines', type: 'boolean', default: 'true', description: 'Draw spokes from the cluster to the markers.' },
  {
    name: 'showDetails',
    type: 'boolean',
    default: 'true',
    description: 'Preview the focused or selected place below the cluster.'
  },
  { name: 'disabled', type: 'boolean', default: 'false', description: 'Stop selection and expansion.' },
  {
    name: 'pins',
    type: 'ClusterPin[]',
    default: 'Sample places',
    description:
      'Each place needs an id and title. Supply an optional detail, color and icon. Seven places fit per page.'
  },
  {
    name: 'children',
    type: 'ReactNode',
    default: 'Local street map',
    description: 'Replace the illustrated map with your own backdrop.'
  },
  { name: 'value', type: 'string', default: 'undefined', description: 'Controlled selected place ID.' },
  { name: 'defaultValue', type: 'string', default: 'undefined', description: 'Initial selected place ID.' },
  { name: 'onChange', type: '(id: string) => void', default: '-', description: 'Receives the selected place ID.' },
  { name: 'open', type: 'boolean', default: 'undefined', description: 'Control whether the markers are expanded.' },
  { name: 'defaultOpen', type: 'boolean', default: 'false', description: 'Start with the markers expanded.' },
  {
    name: 'onOpenChange',
    type: '(open: boolean) => void',
    default: '-',
    description: 'Reports requests to expand or collapse the group.'
  },
  { name: 'ariaLabel', type: 'string', default: 'Nearby places', description: 'Accessible name of the marker group.' },
  { name: 'className', type: 'string', default: '""', description: 'Extra classes for the container.' }
];

export default function PinClusterDemo() {
  const { props, updateProp, resetProps, hasChanges } = useComponentProps(DEFAULT_PROPS);
  const surfaceColor = useColorModeValue(
    props.surfaceColor === DEFAULT_PROPS.surfaceColor ? '#ffffff' : props.surfaceColor,
    props.surfaceColor
  );
  const inkColor = useColorModeValue(
    props.inkColor === DEFAULT_PROPS.inkColor ? '#18181b' : props.inkColor,
    props.inkColor
  );
  return (
    <ComponentPropsProvider props={props} defaultProps={DEFAULT_PROPS} resetProps={resetProps} hasChanges={hasChanges}>
      <TabsLayout>
        <PreviewTab>
          <Box
            position="relative"
            className="demo-container"
            h={400}
            overflow="hidden"
            display="flex"
            alignItems="center"
            justifyContent="center"
          >
            <PinCluster {...props} surfaceColor={surfaceColor} inkColor={inkColor} />
          </Box>
          <Customize>
            <PreviewColorPickerCustom
              title="Surface"
              color={surfaceColor}
              onChange={v => updateProp('surfaceColor', v)}
            />
            <PreviewColorPickerCustom title="Text" color={inkColor} onChange={v => updateProp('inkColor', v)} />
            <PreviewSlider
              title="Spread"
              value={props.radius}
              min={52}
              max={80}
              step={2}
              valueUnit="px"
              onChange={v => updateProp('radius', v)}
            />
            <PreviewSlider
              title="Marker size"
              value={props.pinSize}
              min={32}
              max={44}
              step={2}
              valueUnit="px"
              onChange={v => updateProp('pinSize', v)}
            />
            <PreviewSlider
              title="Rotation"
              value={props.rotation}
              min={-180}
              max={180}
              step={5}
              valueUnit="°"
              onChange={v => updateProp('rotation', v)}
            />
            <PreviewSlider
              title="Stagger"
              value={props.stagger}
              min={0}
              max={0.07}
              step={0.002}
              valueUnit="s"
              onChange={v => updateProp('stagger', v)}
            />
            <PreviewSlider
              title="Bounce"
              value={props.bounce}
              min={0}
              max={0.4}
              step={0.02}
              onChange={v => updateProp('bounce', v)}
            />
            <PreviewSwitch title="Connectors" isChecked={props.showLines} onChange={v => updateProp('showLines', v)} />
            <PreviewSwitch
              title="Place details"
              isChecked={props.showDetails}
              onChange={v => updateProp('showDetails', v)}
            />
            <PreviewSwitch title="Disabled" isChecked={props.disabled} onChange={v => updateProp('disabled', v)} />
          </Customize>
          <PropTable data={propData} />
          <Dependencies dependencyList={['motion', '@hugeicons/react', '@hugeicons/core-free-icons']} />
        </PreviewTab>
        <CodeTab>
          <CodeExample codeObject={pinCluster} componentName="PinCluster" />
        </CodeTab>
      </TabsLayout>
    </ComponentPropsProvider>
  );
}

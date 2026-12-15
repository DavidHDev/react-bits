import { useState } from 'react';
import { Box } from '@chakra-ui/react';
import { CodeTab, PreviewTab, TabsLayout } from '../../components/common/TabsLayout';
import useComponentProps from '../../hooks/useComponentProps';
import { ComponentPropsProvider } from '../../components/context/ComponentPropsContext';
import { useColorModeValue } from '../../components/setup/color-mode';
import CodeExample from '../../components/code/CodeExample';
import Dependencies from '../../components/code/Dependencies';
import PropTable from '../../components/common/Preview/PropTable';
import Customize from '../../components/common/Preview/Customize';
import RefreshButton from '../../components/common/Preview/RefreshButton';
import PreviewColorPickerCustom from '../../components/common/Preview/PreviewColorPickerCustom';
import PreviewInput from '../../components/common/Preview/PreviewInput';
import PreviewSlider from '../../components/common/Preview/PreviewSlider';
import PreviewSwitch from '../../components/common/Preview/PreviewSwitch';
import ContextMeter from '../../content/Micro/ContextMeter/ContextMeter';
import { contextMeter } from '../../constants/code/Micro/contextMeterCode';
const DEFAULT_PROPS = {
  title: 'Context window',
  limit: 128000,
  segments: 48,
  defaultOpen: false,
  showRemaining: true,
  surfaceColor: '#19191b',
  color: '#fafafa',
  duration: 360,
  width: 320,
  radius: 22
};
const propData = [
  { name: 'title', type: 'string', default: '"Context window"', description: 'Label for the total token budget.' },
  {
    name: 'limit',
    type: 'number',
    default: '128000',
    description: 'Token capacity. An overage is shown when the total exceeds this number.'
  },
  { name: 'segments', type: 'number', default: '48', description: 'Number of marks around the dial.' },
  { name: 'defaultOpen', type: 'boolean', default: 'false', description: 'Reveal the breakdown on mount.' },
  {
    name: 'showRemaining',
    type: 'boolean',
    default: 'true',
    description: 'Show the unused tokens below the breakdown.'
  },
  {
    name: 'surfaceColor',
    type: 'string',
    default: "'light-dark(#f5f5f6, #19191b)'",
    description: 'Background of the outer surface.'
  },
  { name: 'color', type: 'string', default: "'light-dark(#18181b, #fafafa)'", description: 'Primary text and icons.' },
  {
    name: 'duration',
    type: 'number',
    default: '360',
    description: 'Transition duration in milliseconds. Use zero for an instant change.'
  },
  {
    name: 'width',
    type: 'number',
    default: '320',
    description: 'Maximum width in pixels, capped by the available space.'
  },
  { name: 'radius', type: 'number', default: '22', description: 'Corner radius of the outer surface in pixels.' },
  {
    name: 'items',
    type: 'ContextItem[]',
    default: 'Example usage',
    description: 'Each entry contains a label, a token count named tokens and an optional color.'
  },
  {
    name: 'onSelect',
    type: '(item) => void',
    default: 'undefined',
    description: 'Receives a pinned item or null when cleared.'
  },
  {
    name: 'onOpenChange',
    type: '(open) => void',
    default: 'undefined',
    description: 'Runs when the breakdown opens or closes.'
  },
  { name: 'className', type: 'string', default: '""', description: 'Additional classes on the outer element.' },
  { name: 'style', type: 'CSSProperties', default: 'undefined', description: 'Inline styles for the outer element.' }
];
export default function ContextMeterDemo() {
  const [version, setVersion] = useState(0);
  const { props, updateProp, resetProps, hasChanges } = useComponentProps(DEFAULT_PROPS);
  const surfaceColor = useColorModeValue(
    props.surfaceColor === DEFAULT_PROPS.surfaceColor ? '#f5f5f6' : props.surfaceColor,
    props.surfaceColor
  );
  const color = useColorModeValue(props.color === DEFAULT_PROPS.color ? '#18181b' : props.color, props.color);
  const displayProps = { ...props, surfaceColor, color };
  return (
    <ComponentPropsProvider
      props={displayProps}
      defaultProps={DEFAULT_PROPS}
      resetProps={resetProps}
      hasChanges={hasChanges}
    >
      <TabsLayout>
        <PreviewTab>
          <Box
            className="demo-container"
            h={400}
            px="16px"
            display="flex"
            alignItems="center"
            justifyContent="center"
            position="relative"
          >
            <RefreshButton onClick={() => setVersion(v => v + 1)} />
            <ContextMeter key={[version, props.defaultOpen].join('-')} {...displayProps} />
          </Box>
          <Customize>
            <PreviewInput
              title="Title"
              value={props.title}
              maxLength={26}
              onChange={value => updateProp('title', value)}
            />{' '}
            <PreviewSlider
              title="Budget"
              value={props.limit}
              min={32000}
              max={256000}
              step={1000}
              valueUnit=""
              onChange={value => updateProp('limit', value)}
            />{' '}
            <PreviewSlider
              title="Segments"
              value={props.segments}
              min={16}
              max={96}
              step={4}
              valueUnit=""
              onChange={value => updateProp('segments', value)}
            />{' '}
            <PreviewSwitch
              title="Start open"
              isChecked={props.defaultOpen}
              onChange={value => updateProp('defaultOpen', value)}
            />{' '}
            <PreviewSwitch
              title="Available tokens"
              isChecked={props.showRemaining}
              onChange={value => updateProp('showRemaining', value)}
            />{' '}
            <PreviewColorPickerCustom
              title="Surface"
              color={surfaceColor}
              onChange={value => updateProp('surfaceColor', value)}
            />{' '}
            <PreviewColorPickerCustom title="Text" color={color} onChange={value => updateProp('color', value)} />{' '}
            <PreviewSlider
              title="Motion"
              value={props.duration}
              min={0}
              max={600}
              step={20}
              valueUnit="ms"
              onChange={value => updateProp('duration', value)}
            />{' '}
            <PreviewSlider
              title="Width"
              value={props.width}
              min={300}
              max={490}
              step={2}
              valueUnit="px"
              onChange={value => updateProp('width', value)}
            />{' '}
            <PreviewSlider
              title="Radius"
              value={props.radius}
              min={10}
              max={28}
              step={1}
              valueUnit="px"
              onChange={value => updateProp('radius', value)}
            />
          </Customize>
          <PropTable data={propData} />
          <Dependencies dependencyList={['motion', '@hugeicons/react', '@hugeicons/core-free-icons']} />
        </PreviewTab>
        <CodeTab>
          <CodeExample codeObject={contextMeter} componentName="ContextMeter" />
        </CodeTab>
      </TabsLayout>
    </ComponentPropsProvider>
  );
}

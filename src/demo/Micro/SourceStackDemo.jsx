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
import SourceStack from '../../content/Micro/SourceStack/SourceStack';
import { sourceStack } from '../../constants/code/Micro/sourceStackCode';
const DEFAULT_PROPS = {
  label: 'Sources',
  defaultOpen: false,
  defaultIndex: 0,
  iconSize: 30,
  overlap: 9,
  showExcerpt: true,
  newTab: true,
  surfaceColor: '#19191b',
  color: '#fafafa',
  duration: 340,
  width: 332,
  radius: 22
};
const propData = [
  { name: 'label', type: 'string', default: '"Sources"', description: 'Text beside the collapsed stack.' },
  { name: 'defaultOpen', type: 'boolean', default: 'false', description: 'Show the first preview on mount.' },
  { name: 'defaultIndex', type: 'number', default: '0', description: 'Zero-based index of the first preview.' },
  { name: 'iconSize', type: 'number', default: '30', description: 'Diameter of a source mark.' },
  { name: 'overlap', type: 'number', default: '9', description: 'Overlap between adjacent marks while closed.' },
  { name: 'showExcerpt', type: 'boolean', default: 'true', description: 'Show the source summary under the title.' },
  { name: 'newTab', type: 'boolean', default: 'true', description: 'Open the selected page in a separate tab.' },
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
    default: '340',
    description: 'Transition duration in milliseconds. Use zero for an instant change.'
  },
  {
    name: 'width',
    type: 'number',
    default: '332',
    description: 'Maximum width in pixels, capped by the available space.'
  },
  { name: 'radius', type: 'number', default: '22', description: 'Corner radius of the outer surface in pixels.' },
  {
    name: 'sources',
    type: 'Citation[]',
    default: 'Example sources',
    description:
      'Each entry has a publisher, title and href. Optionally add an excerpt, color and React icon. Use trusted links.'
  },
  {
    name: 'onSourceChange',
    type: '(index, source) => void',
    default: 'undefined',
    description: 'Runs when a new source is selected.'
  },
  {
    name: 'onOpenChange',
    type: '(open) => void',
    default: 'undefined',
    description: 'Runs when the stack opens or closes.'
  },
  { name: 'className', type: 'string', default: '""', description: 'Additional classes on the outer element.' },
  { name: 'style', type: 'CSSProperties', default: 'undefined', description: 'Inline styles for the outer element.' }
];
export default function SourceStackDemo() {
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
            <SourceStack key={[version, props.defaultIndex, props.defaultOpen].join('-')} {...displayProps} />
          </Box>
          <Customize>
            <PreviewInput
              title="Label"
              value={props.label}
              maxLength={14}
              onChange={value => updateProp('label', value)}
            />{' '}
            <PreviewSwitch
              title="Start open"
              isChecked={props.defaultOpen}
              onChange={value => updateProp('defaultOpen', value)}
            />{' '}
            <PreviewSlider
              title="Start index"
              value={props.defaultIndex}
              min={0}
              max={2}
              step={1}
              valueUnit=""
              onChange={value => updateProp('defaultIndex', value)}
            />{' '}
            <PreviewSlider
              title="Icon size"
              value={props.iconSize}
              min={22}
              max={40}
              step={1}
              valueUnit="px"
              onChange={value => updateProp('iconSize', value)}
            />{' '}
            <PreviewSlider
              title="Overlap"
              value={props.overlap}
              min={0}
              max={16}
              step={1}
              valueUnit="px"
              onChange={value => updateProp('overlap', value)}
            />{' '}
            <PreviewSwitch
              title="Excerpt"
              isChecked={props.showExcerpt}
              onChange={value => updateProp('showExcerpt', value)}
            />{' '}
            <PreviewSwitch title="New tab" isChecked={props.newTab} onChange={value => updateProp('newTab', value)} />{' '}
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
          <CodeExample codeObject={sourceStack} componentName="SourceStack" />
        </CodeTab>
      </TabsLayout>
    </ComponentPropsProvider>
  );
}

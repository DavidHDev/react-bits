import { Box } from '@chakra-ui/react';
import { CodeTab, PreviewTab, TabsLayout } from '../../components/common/TabsLayout';
import useComponentProps from '../../hooks/useComponentProps';
import { ComponentPropsProvider } from '../../components/context/ComponentPropsContext';
import CodeExample from '../../components/code/CodeExample';
import Dependencies from '../../components/code/Dependencies';
import Customize from '../../components/common/Preview/Customize';
import PropTable from '../../components/common/Preview/PropTable';
import PreviewColorPickerCustom from '../../components/common/Preview/PreviewColorPickerCustom';
import PreviewSlider from '../../components/common/Preview/PreviewSlider';
import PreviewSwitch from '../../components/common/Preview/PreviewSwitch';
import ActivityRibbon from '../../content/Micro/ActivityRibbon/ActivityRibbon';
import { activityRibbon } from '../../constants/code/Micro/activityRibbonCode';

const DEFAULT_PROPS = {
  color: '#9280ff',
  width: 388,
  height: 115,
  strokeWidth: 2.25,
  rounded: true,
  showGrid: true,
  showDelta: true,
  showRange: true
};
const propData = [
  {
    name: 'data',
    type: 'ActivityPoint[]',
    default: 'Sample data',
    description: 'A series of labels and non-negative numeric values, in display order.'
  },
  {
    name: 'label',
    type: 'string',
    default: '"Token usage"',
    description: 'Heading and accessible name of the slider.'
  },
  { name: 'unit', type: 'string', default: '"tokens"', description: 'Unit shown beside the number.' },
  { name: 'index', type: 'number', default: '-', description: 'Selected sample when controlled.' },
  { name: 'defaultIndex', type: 'number', default: 'Last sample', description: 'Initial selection.' },
  {
    name: 'onIndexChange',
    type: '(index: number, point: ActivityPoint) => void',
    default: '-',
    description: 'Receives the selected index and data point as you scrub.'
  },
  {
    name: 'formatValue',
    type: '(value: number) => string',
    default: 'English number format',
    description: 'Format the selected value for display and screen readers.'
  },
  { name: 'color', type: 'string', default: '"#9280ff"', description: 'Color of the active curve, fill and scrubber.' },
  { name: 'width', type: 'number', default: '388', description: 'Maximum chart card width in pixels.' },
  { name: 'height', type: 'number', default: '115', description: 'Height of the plot in pixels.' },
  { name: 'strokeWidth', type: 'number', default: '2.25', description: 'Weight of the line in pixels.' },
  {
    name: 'rounded',
    type: 'boolean',
    default: 'true',
    description: 'Smooth the curve between values without overshooting peaks.'
  },
  { name: 'showGrid', type: 'boolean', default: 'true', description: 'Display scale labels and grid lines.' },
  {
    name: 'showDelta',
    type: 'boolean',
    default: 'true',
    description: 'Compare the selected value with the preceding one.'
  },
  { name: 'showRange', type: 'boolean', default: 'true', description: 'Show reference labels on the horizontal axis.' },
  { name: 'className', type: 'string', default: '""', description: 'Class applied to the outer element.' }
];

const ActivityRibbonDemo = () => {
  const { props, updateProp, resetProps, hasChanges } = useComponentProps(DEFAULT_PROPS);

  return (
    <ComponentPropsProvider props={props} defaultProps={DEFAULT_PROPS} resetProps={resetProps} hasChanges={hasChanges}>
      <TabsLayout>
        <PreviewTab>
          <Box className="demo-container" h={400} position="relative" overflow="hidden" p="16px">
            <ActivityRibbon {...props} defaultIndex={32} />
          </Box>
          <Customize>
            <PreviewColorPickerCustom title="Color" color={props.color} onChange={v => updateProp('color', v)} />
            <PreviewSlider
              title="Width"
              min={250}
              max={480}
              step={2}
              valueUnit="px"
              value={props.width}
              onChange={v => updateProp('width', v)}
            />
            <PreviewSlider
              title="Height"
              min={65}
              max={180}
              step={1}
              valueUnit="px"
              value={props.height}
              onChange={v => updateProp('height', v)}
            />
            <PreviewSlider
              title="Stroke Width"
              min={1}
              max={4}
              step={0.25}
              valueUnit="px"
              value={props.strokeWidth}
              onChange={v => updateProp('strokeWidth', v)}
            />
            <PreviewSwitch title="Rounded" isChecked={props.rounded} onChange={v => updateProp('rounded', v)} />
            <PreviewSwitch title="Show Grid" isChecked={props.showGrid} onChange={v => updateProp('showGrid', v)} />
            <PreviewSwitch title="Show Delta" isChecked={props.showDelta} onChange={v => updateProp('showDelta', v)} />
            <PreviewSwitch title="Show Range" isChecked={props.showRange} onChange={v => updateProp('showRange', v)} />
          </Customize>
          <PropTable data={propData} />
          <Dependencies dependencyList={[]} />
        </PreviewTab>
        <CodeTab>
          <CodeExample codeObject={activityRibbon} componentName="ActivityRibbon" />
        </CodeTab>
      </TabsLayout>
    </ComponentPropsProvider>
  );
};
export default ActivityRibbonDemo;

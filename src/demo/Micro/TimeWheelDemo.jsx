import { Box } from '@chakra-ui/react';
import { CodeTab, PreviewTab, TabsLayout } from '../../components/common/TabsLayout';
import useComponentProps from '../../hooks/useComponentProps';
import { ComponentPropsProvider } from '../../components/context/ComponentPropsContext';
import { useColorModeValue } from '../../components/setup/color-mode';
import CodeExample from '../../components/code/CodeExample';
import Dependencies from '../../components/code/Dependencies';
import PropTable from '../../components/common/Preview/PropTable';
import Customize from '../../components/common/Preview/Customize';
import PreviewSelect from '../../components/common/Preview/PreviewSelect';
import PreviewSlider from '../../components/common/Preview/PreviewSlider';
import PreviewColorPickerCustom from '../../components/common/Preview/PreviewColorPickerCustom';
import PreviewSwitch from '../../components/common/Preview/PreviewSwitch';

import TimeWheel from '../../content/Micro/TimeWheel/TimeWheel';
import { timeWheel } from '../../constants/code/Micro/timeWheelCode';
const DEFAULT_PROPS = {
  format: '12h',
  minuteStep: 1,
  visibleRows: 5,
  rowHeight: 40,
  fontSize: 22,
  inertia: 0.15,
  settle: 0.32,
  surfaceColor: '#171719',
  selectionColor: '#2b2b2e',
  inkColor: '#fafafa',
  disabled: false
};

const propData = [
  {
    name: 'format',
    type: "'12h' | '24h'",
    default: '"12h"',
    description: 'Show a 12-hour picker with AM and PM or a 24-hour clock.'
  },
  {
    name: 'minuteStep',
    type: 'number',
    default: '1',
    description: 'Minute spacing on the wheel. The value is rounded to a visible minute.'
  },
  {
    name: 'visibleRows',
    type: 'number',
    default: '5',
    description: 'Number of time values in view, including the selected row.'
  },
  { name: 'rowHeight', type: 'number', default: '40', description: 'Vertical spacing between values.' },
  { name: 'fontSize', type: 'number', default: '22', description: 'Size of the selected digits.' },
  {
    name: 'inertia',
    type: 'number',
    default: '0.15',
    description: 'Seconds of drag velocity carried into the release.'
  },
  {
    name: 'settle',
    type: 'number',
    default: '0.32',
    description: 'Spring duration as the chosen time moves into the selection band.'
  },
  { name: 'surfaceColor', type: 'string', default: '"#171719"', description: 'Background of the picker.' },
  { name: 'selectionColor', type: 'string', default: '"#2b2b2e"', description: 'Background of the active row.' },
  { name: 'inkColor', type: 'string', default: '"#fafafa"', description: 'Selected value and fading adjacent values.' },
  { name: 'disabled', type: 'boolean', default: 'false', description: 'Stop wheel, touch and keyboard input.' },
  { name: 'value', type: 'string', default: 'undefined', description: 'Controlled time in 24-hour HH:mm format.' },
  { name: 'defaultValue', type: 'string', default: '09:41', description: 'Initial time in 24-hour HH:mm format.' },
  {
    name: 'onChange',
    type: '(time: string) => void',
    default: '-',
    description: 'Receives the chosen time as HH:mm, regardless of display format.'
  },
  { name: 'ariaLabel', type: 'string', default: 'Time', description: 'Accessible label for the whole time picker.' },
  { name: 'className', type: 'string', default: '""', description: 'Extra classes for the container.' }
];

export default function TimeWheelDemo() {
  const { props, updateProp, resetProps, hasChanges } = useComponentProps(DEFAULT_PROPS);
  const surfaceColor = useColorModeValue(
    props.surfaceColor === DEFAULT_PROPS.surfaceColor ? '#f5f5f6' : props.surfaceColor,
    props.surfaceColor
  );
  const selectionColor = useColorModeValue(
    props.selectionColor === DEFAULT_PROPS.selectionColor ? '#ffffff' : props.selectionColor,
    props.selectionColor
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
            <TimeWheel {...props} surfaceColor={surfaceColor} selectionColor={selectionColor} inkColor={inkColor} />
          </Box>
          <Customize>
            <PreviewSelect
              title="Format"
              value={props.format}
              options={[
                { value: '12h', label: '12 hour' },
                { value: '24h', label: '24 hour' }
              ]}
              width={110}
              onChange={v => updateProp('format', v)}
            />
            <PreviewSlider
              title="Minute step"
              value={props.minuteStep}
              min={1}
              max={15}
              step={1}
              onChange={v => updateProp('minuteStep', v)}
            />
            <PreviewSlider
              title="Visible rows"
              value={props.visibleRows}
              min={3}
              max={7}
              step={2}
              onChange={v => updateProp('visibleRows', v)}
            />
            <PreviewSlider
              title="Row height"
              value={props.rowHeight}
              min={34}
              max={48}
              step={2}
              valueUnit="px"
              onChange={v => updateProp('rowHeight', v)}
            />
            <PreviewSlider
              title="Type size"
              value={props.fontSize}
              min={16}
              max={28}
              step={1}
              valueUnit="px"
              onChange={v => updateProp('fontSize', v)}
            />
            <PreviewSlider
              title="Momentum"
              value={props.inertia}
              min={0}
              max={0.3}
              step={0.01}
              valueUnit="s"
              onChange={v => updateProp('inertia', v)}
            />
            <PreviewSlider
              title="Snap time"
              value={props.settle}
              min={0.1}
              max={0.6}
              step={0.02}
              valueUnit="s"
              onChange={v => updateProp('settle', v)}
            />
            <PreviewColorPickerCustom
              title="Surface"
              color={surfaceColor}
              onChange={v => updateProp('surfaceColor', v)}
            />
            <PreviewColorPickerCustom
              title="Selection"
              color={selectionColor}
              onChange={v => updateProp('selectionColor', v)}
            />
            <PreviewColorPickerCustom title="Digits" color={inkColor} onChange={v => updateProp('inkColor', v)} />
            <PreviewSwitch title="Disabled" isChecked={props.disabled} onChange={v => updateProp('disabled', v)} />
          </Customize>
          <PropTable data={propData} />
          <Dependencies dependencyList={['motion']} />
        </PreviewTab>
        <CodeTab>
          <CodeExample codeObject={timeWheel} componentName="TimeWheel" />
        </CodeTab>
      </TabsLayout>
    </ComponentPropsProvider>
  );
}

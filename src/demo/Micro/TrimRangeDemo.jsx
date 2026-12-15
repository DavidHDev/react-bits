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

import TrimRange from '../../content/Micro/TrimRange/TrimRange';
import { trimRange } from '../../constants/code/Micro/trimRangeCode';
const DEFAULT_PROPS = {
  accentColor: '#9acbff',
  mutedColor: '#525259',
  inkColor: '#f7f7f8',
  surfaceColor: '#1b1b1e',
  trackColor: '#0e0e10',
  height: 78,
  bars: 128,
  barRadius: 2,
  handleWidth: 14,
  minLength: 1,
  step: 0.1,
  moveSelection: true,
  showTimes: true,
  showRuler: true,
  showPreview: true,
  disabled: false
};

const propData = [
  {
    name: 'accentColor',
    type: 'string',
    default: '"#9acbff"',
    description: 'Colour of the handles, selected waveform and duration.'
  },
  { name: 'mutedColor', type: 'string', default: '"#525259"', description: 'Waveform outside the selected interval.' },
  { name: 'inkColor', type: 'string', default: '"#f7f7f8"', description: 'Colour of the start and end times.' },
  { name: 'surfaceColor', type: 'string', default: '"#1b1b1e"', description: 'Background colour of the editor.' },
  { name: 'trackColor', type: 'string', default: '"#0e0e10"', description: 'Background colour behind the waveform.' },
  { name: 'height', type: 'number', default: '78', description: 'Height of the trim window.' },
  {
    name: 'bars',
    type: 'number',
    default: '128',
    description: 'Number of waveform bars. Each shows the peak of its sample group.'
  },
  { name: 'barRadius', type: 'number', default: '2', description: 'Round the ends of each waveform bar.' },
  { name: 'handleWidth', type: 'number', default: '14', description: 'Width of each grip.' },
  { name: 'minLength', type: 'number', default: '1', description: 'Shortest interval you can select in seconds.' },
  { name: 'step', type: 'number', default: '0.1', description: 'Drag and keyboard increment in seconds.' },
  {
    name: 'moveSelection',
    type: 'boolean',
    default: 'true',
    description: 'Drag inside the interval or hold Shift while using the arrow keys to move both ends.'
  },
  {
    name: 'showTimes',
    type: 'boolean',
    default: 'true',
    description: 'Show start, duration and end above the waveform.'
  },
  { name: 'showRuler', type: 'boolean', default: 'true', description: 'Display time divisions above the waveform.' },
  {
    name: 'showPreview',
    type: 'boolean',
    default: 'true',
    description:
      'Play or pause the selection. Click inside the clip to cue a point, or use the arrow keys on Play. Home returns to the start. Requires an audio buffer or the built-in demo.'
  },
  { name: 'disabled', type: 'boolean', default: 'false', description: 'Disable dragging and keyboard changes.' },
  {
    name: 'audioBuffer',
    type: 'AudioBuffer',
    default: 'undefined',
    description: 'Decoded audio used for playback. Its duration and first channel supply the timeline.'
  },
  {
    name: 'samples',
    type: 'readonly number[] | Float32Array',
    default: 'Demo waveform',
    description: 'Provide amplitudes or precomputed peaks to replace the waveform. Pair with audioBuffer for playback.'
  },
  { name: 'duration', type: 'number', default: '30', description: 'Full length of the source audio in seconds.' },
  {
    name: 'value',
    type: '[number, number]',
    default: 'undefined',
    description: 'Controlled start and end in seconds.'
  },
  {
    name: 'defaultValue',
    type: '[number, number]',
    default: '20% to 75%',
    description: 'Starting interval for an uncontrolled selection, in seconds.'
  },
  {
    name: 'onChange',
    type: '(range: TrimPoints) => void',
    default: '-',
    description: 'Reports start and end as you edit.'
  },
  {
    name: 'onCommit',
    type: '(range: TrimPoints) => void',
    default: '-',
    description: 'Reports the final interval on release or each keyboard change.'
  },
  { name: 'ariaLabel', type: 'string', default: 'Trim audio', description: 'Accessible name of the slider group.' },
  { name: 'className', type: 'string', default: '""', description: 'Extra classes for the container.' }
];

export default function TrimRangeDemo() {
  const { props, updateProp, resetProps, hasChanges } = useComponentProps(DEFAULT_PROPS);
  const accentColor = useColorModeValue(
    props.accentColor === DEFAULT_PROPS.accentColor ? '#2469bf' : props.accentColor,
    props.accentColor
  );
  const mutedColor = useColorModeValue(
    props.mutedColor === DEFAULT_PROPS.mutedColor ? '#b9bec6' : props.mutedColor,
    props.mutedColor
  );
  const inkColor = useColorModeValue(
    props.inkColor === DEFAULT_PROPS.inkColor ? '#18181b' : props.inkColor,
    props.inkColor
  );
  const surfaceColor = useColorModeValue(
    props.surfaceColor === DEFAULT_PROPS.surfaceColor ? '#f5f5f6' : props.surfaceColor,
    props.surfaceColor
  );
  const trackColor = useColorModeValue(
    props.trackColor === DEFAULT_PROPS.trackColor ? '#ffffff' : props.trackColor,
    props.trackColor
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
            <TrimRange
              {...props}
              accentColor={accentColor}
              mutedColor={mutedColor}
              inkColor={inkColor}
              surfaceColor={surfaceColor}
              trackColor={trackColor}
            />
          </Box>
          <Customize>
            <PreviewColorPickerCustom
              title="Selection"
              color={accentColor}
              onChange={v => updateProp('accentColor', v)}
            />
            <PreviewColorPickerCustom title="Waveform" color={mutedColor} onChange={v => updateProp('mutedColor', v)} />
            <PreviewColorPickerCustom title="Text" color={inkColor} onChange={v => updateProp('inkColor', v)} />
            <PreviewColorPickerCustom
              title="Surface"
              color={surfaceColor}
              onChange={v => updateProp('surfaceColor', v)}
            />
            <PreviewColorPickerCustom title="Timeline" color={trackColor} onChange={v => updateProp('trackColor', v)} />
            <PreviewSlider
              title="Height"
              value={props.height}
              min={50}
              max={120}
              step={2}
              valueUnit="px"
              onChange={v => updateProp('height', v)}
            />
            <PreviewSlider
              title="Bars"
              value={props.bars}
              min={40}
              max={200}
              step={2}
              onChange={v => updateProp('bars', v)}
            />
            <PreviewSlider
              title="Bar radius"
              value={props.barRadius}
              min={0}
              max={4}
              step={0.5}
              valueUnit="px"
              onChange={v => updateProp('barRadius', v)}
            />
            <PreviewSlider
              title="Handle width"
              value={props.handleWidth}
              min={11}
              max={22}
              step={1}
              valueUnit="px"
              onChange={v => updateProp('handleWidth', v)}
            />
            <PreviewSlider
              title="Minimum clip"
              value={props.minLength}
              min={0.5}
              max={15}
              step={0.5}
              valueUnit="s"
              onChange={v => updateProp('minLength', v)}
            />
            <PreviewSlider
              title="Precision"
              value={props.step}
              min={0.01}
              max={0.5}
              step={0.01}
              valueUnit="s"
              onChange={v => updateProp('step', v)}
            />
            <PreviewSwitch
              title="Move selection"
              isChecked={props.moveSelection}
              onChange={v => updateProp('moveSelection', v)}
            />
            <PreviewSwitch title="Timestamps" isChecked={props.showTimes} onChange={v => updateProp('showTimes', v)} />
            <PreviewSwitch title="Time ruler" isChecked={props.showRuler} onChange={v => updateProp('showRuler', v)} />
            <PreviewSwitch
              title="Audio preview"
              isChecked={props.showPreview}
              onChange={v => updateProp('showPreview', v)}
            />
            <PreviewSwitch title="Disabled" isChecked={props.disabled} onChange={v => updateProp('disabled', v)} />
          </Customize>
          <PropTable data={propData} />
          <Dependencies dependencyList={['motion', '@hugeicons/react', '@hugeicons/core-free-icons']} />
        </PreviewTab>
        <CodeTab>
          <CodeExample codeObject={trimRange} componentName="TrimRange" />
        </CodeTab>
      </TabsLayout>
    </ComponentPropsProvider>
  );
}

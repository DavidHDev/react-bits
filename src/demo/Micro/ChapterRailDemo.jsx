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

import ChapterRail from '../../content/Micro/ChapterRail/ChapterRail';
import { chapterRail } from '../../constants/code/Micro/chapterRailCode';
const DEFAULT_PROPS = {
  accentColor: '#91caff',
  surfaceColor: '#19191b',
  inkColor: '#fafafa',
  height: 7,
  gap: 4,
  thumbSize: 14,
  previewWidth: 148,
  step: 1,
  showPreview: true,
  showTime: true,
  snap: true,
  disabled: false
};
const CHAPTERS = [
  { title: 'First light', start: 0, thumbnail: '/assets/demo/day-sky.webp' },
  { title: 'In bloom', start: 30, thumbnail: '/assets/demo/day-landscape.webp' },
  { title: 'The pier', start: 82, thumbnail: '/assets/demo/day-portrait.webp' },
  { title: 'Blue hour', start: 128, thumbnail: '/assets/demo/night-portrait.webp' },
  { title: 'After dark', start: 184, thumbnail: '/assets/demo/night-sky.webp' },
  { title: 'Moonrise', start: 212, thumbnail: '/assets/demo/night-landscape.webp' }
];
const propData = [
  {
    name: 'accentColor',
    type: 'string',
    default: '"#91caff"',
    description: 'Colour of the played segments and playhead.'
  },
  {
    name: 'surfaceColor',
    type: 'string',
    default: '"#19191b"',
    description: 'Background of the rail and its preview.'
  },
  {
    name: 'inkColor',
    type: 'string',
    default: '"#fafafa"',
    description: 'Colour of captions and unplayed track tint.'
  },
  { name: 'height', type: 'number', default: '7', description: 'Resting segment thickness in pixels.' },
  { name: 'gap', type: 'number', default: '4', description: 'Maximum space between chapters.' },
  { name: 'thumbSize', type: 'number', default: '14', description: 'Diameter of the playhead.' },
  { name: 'previewWidth', type: 'number', default: '148', description: 'Width of the preview in pixels.' },
  { name: 'step', type: 'number', default: '1', description: 'Seconds per arrow key or drag increment.' },
  {
    name: 'showPreview',
    type: 'boolean',
    default: 'true',
    description: 'Show a thumbnail and timestamp on hover, focus and drag.'
  },
  {
    name: 'showTime',
    type: 'boolean',
    default: 'true',
    description: 'Display elapsed time and duration beside the chapter title.'
  },
  {
    name: 'snap',
    type: 'boolean',
    default: 'true',
    description: 'Snap to chapter starts within five pixels while scrubbing.'
  },
  { name: 'disabled', type: 'boolean', default: 'false', description: 'Disable pointer and keyboard input.' },
  {
    name: 'chapters',
    type: 'Chapter[]',
    default: 'Sample chapters',
    description: 'Provide a title, start in seconds and optional thumbnail URL for each chapter.'
  },
  { name: 'duration', type: 'number', default: '240', description: 'Total playing time in seconds.' },
  { name: 'value', type: 'number', default: 'undefined', description: 'Controlled playback position in seconds.' },
  { name: 'defaultValue', type: 'number', default: '53', description: 'Initial position for an uncontrolled rail.' },
  {
    name: 'onChange',
    type: '(seconds: number) => void',
    default: '-',
    description: 'Reports positions during a drag or keyboard seek.'
  },
  {
    name: 'onCommit',
    type: '(seconds: number) => void',
    default: '-',
    description: 'Reports the final position on release or each keyboard seek.'
  },
  { name: 'ariaLabel', type: 'string', default: 'Playback position', description: 'Accessible name of the slider.' },
  { name: 'className', type: 'string', default: '""', description: 'Extra classes for the container.' }
];

export default function ChapterRailDemo() {
  const { props, updateProp, resetProps, hasChanges } = useComponentProps(DEFAULT_PROPS);
  const accentColor = useColorModeValue(
    props.accentColor === DEFAULT_PROPS.accentColor ? '#2878d7' : props.accentColor,
    props.accentColor
  );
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
            <ChapterRail
              {...props}
              accentColor={accentColor}
              surfaceColor={surfaceColor}
              inkColor={inkColor}
              chapters={CHAPTERS}
            />
          </Box>
          <Customize>
            <PreviewColorPickerCustom
              title="Progress"
              color={accentColor}
              onChange={v => updateProp('accentColor', v)}
            />
            <PreviewColorPickerCustom
              title="Surface"
              color={surfaceColor}
              onChange={v => updateProp('surfaceColor', v)}
            />
            <PreviewColorPickerCustom title="Text" color={inkColor} onChange={v => updateProp('inkColor', v)} />
            <PreviewSlider
              title="Track height"
              value={props.height}
              min={3}
              max={12}
              step={1}
              valueUnit="px"
              onChange={v => updateProp('height', v)}
            />
            <PreviewSlider
              title="Gap"
              value={props.gap}
              min={1}
              max={10}
              step={1}
              valueUnit="px"
              onChange={v => updateProp('gap', v)}
            />
            <PreviewSlider
              title="Playhead"
              value={props.thumbSize}
              min={10}
              max={22}
              step={1}
              valueUnit="px"
              onChange={v => updateProp('thumbSize', v)}
            />
            <PreviewSlider
              title="Preview size"
              value={props.previewWidth}
              min={120}
              max={172}
              step={4}
              valueUnit="px"
              onChange={v => updateProp('previewWidth', v)}
            />
            <PreviewSlider
              title="Seek step"
              value={props.step}
              min={0.5}
              max={10}
              step={0.5}
              valueUnit="s"
              onChange={v => updateProp('step', v)}
            />
            <PreviewSwitch title="Preview" isChecked={props.showPreview} onChange={v => updateProp('showPreview', v)} />
            <PreviewSwitch title="Time" isChecked={props.showTime} onChange={v => updateProp('showTime', v)} />
            <PreviewSwitch title="Snap" isChecked={props.snap} onChange={v => updateProp('snap', v)} />
            <PreviewSwitch title="Disabled" isChecked={props.disabled} onChange={v => updateProp('disabled', v)} />
          </Customize>
          <PropTable data={propData} />
          <Dependencies dependencyList={['motion']} />
        </PreviewTab>
        <CodeTab>
          <CodeExample codeObject={chapterRail} componentName="ChapterRail" />
        </CodeTab>
      </TabsLayout>
    </ComponentPropsProvider>
  );
}

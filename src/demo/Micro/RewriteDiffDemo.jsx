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
import RewriteDiff from '../../content/Micro/RewriteDiff/RewriteDiff';
import { rewriteDiff } from '../../constants/code/Micro/rewriteDiffCode';
const DEFAULT_PROPS = {
  original: 'We can meet on Friday to review the design.',
  suggestion: 'We can meet on Thursday to finalize the design.',
  title: 'Suggested edits',
  addedColor: '#70e1ac',
  removedColor: '#fc8d92',
  fontSize: 16,
  strikeThrough: true,
  surfaceColor: '#19191b',
  color: '#fafafa',
  duration: 260,
  width: 408,
  radius: 22
};
const propData = [
  {
    name: 'original',
    type: 'string',
    default: '"We can meet on Friday to review the design."',
    description: 'The starting text. A new string resets the review.'
  },
  {
    name: 'suggestion',
    type: 'string',
    default: '"We can meet on Thursday to finalize the design."',
    description: 'The proposed text, compared at word and punctuation boundaries.'
  },
  { name: 'title', type: 'string', default: '"Suggested edits"', description: 'Heading while edits are pending.' },
  {
    name: 'addedColor',
    type: 'string',
    default: "'light-dark(#08714b, #70e1ac)'",
    description: 'Color for proposed words.'
  },
  {
    name: 'removedColor',
    type: 'string',
    default: "'light-dark(#b82838, #fc8d92)'",
    description: 'Color for original words.'
  },
  { name: 'fontSize', type: 'number', default: '16', description: 'Text size in the review pane.' },
  { name: 'strikeThrough', type: 'boolean', default: 'true', description: 'Strike through deleted words.' },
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
    default: '260',
    description: 'Transition duration in milliseconds. Use zero for an instant change.'
  },
  {
    name: 'width',
    type: 'number',
    default: '408',
    description: 'Maximum width in pixels, capped by the available space.'
  },
  { name: 'radius', type: 'number', default: '22', description: 'Corner radius of the outer surface in pixels.' },
  {
    name: 'onChange',
    type: '(text, remaining) => void',
    default: 'undefined',
    description: 'Receives the text after each decision or Undo. Pending edits retain the original wording.'
  },
  {
    name: 'onComplete',
    type: '(text) => void',
    default: 'undefined',
    description: 'Receives the reviewed text when all edits have a decision.'
  },
  { name: 'className', type: 'string', default: '""', description: 'Additional classes on the outer element.' },
  { name: 'style', type: 'CSSProperties', default: 'undefined', description: 'Inline styles for the outer element.' }
];
export default function RewriteDiffDemo() {
  const [version, setVersion] = useState(0);
  const { props, updateProp, resetProps, hasChanges } = useComponentProps(DEFAULT_PROPS);
  const addedColor = useColorModeValue(
    props.addedColor === DEFAULT_PROPS.addedColor ? '#08714b' : props.addedColor,
    props.addedColor
  );
  const removedColor = useColorModeValue(
    props.removedColor === DEFAULT_PROPS.removedColor ? '#b82838' : props.removedColor,
    props.removedColor
  );
  const surfaceColor = useColorModeValue(
    props.surfaceColor === DEFAULT_PROPS.surfaceColor ? '#f5f5f6' : props.surfaceColor,
    props.surfaceColor
  );
  const color = useColorModeValue(props.color === DEFAULT_PROPS.color ? '#18181b' : props.color, props.color);
  const displayProps = { ...props, addedColor, removedColor, surfaceColor, color };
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
            <RewriteDiff key={version} {...displayProps} />
          </Box>
          <Customize>
            <PreviewInput
              title="Original"
              value={props.original}
              maxLength={120}
              onChange={value => updateProp('original', value)}
            />{' '}
            <PreviewInput
              title="Rewrite"
              value={props.suggestion}
              maxLength={120}
              onChange={value => updateProp('suggestion', value)}
            />{' '}
            <PreviewInput
              title="Title"
              value={props.title}
              maxLength={26}
              onChange={value => updateProp('title', value)}
            />{' '}
            <PreviewColorPickerCustom
              title="Insertions"
              color={addedColor}
              onChange={value => updateProp('addedColor', value)}
            />{' '}
            <PreviewColorPickerCustom
              title="Deletions"
              color={removedColor}
              onChange={value => updateProp('removedColor', value)}
            />{' '}
            <PreviewSlider
              title="Type size"
              value={props.fontSize}
              min={13}
              max={20}
              step={1}
              valueUnit="px"
              onChange={value => updateProp('fontSize', value)}
            />{' '}
            <PreviewSwitch
              title="Strikethrough"
              isChecked={props.strikeThrough}
              onChange={value => updateProp('strikeThrough', value)}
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
          <CodeExample codeObject={rewriteDiff} componentName="RewriteDiff" />
        </CodeTab>
      </TabsLayout>
    </ComponentPropsProvider>
  );
}

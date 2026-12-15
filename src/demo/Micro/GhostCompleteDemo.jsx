import { Box } from '@chakra-ui/react';
import { CodeTab, PreviewTab, TabsLayout } from '../../components/common/TabsLayout';
import useComponentProps from '../../hooks/useComponentProps';
import { ComponentPropsProvider } from '../../components/context/ComponentPropsContext';
import { useColorModeValue } from '../../components/setup/color-mode';
import CodeExample from '../../components/code/CodeExample';
import Dependencies from '../../components/code/Dependencies';
import Customize from '../../components/common/Preview/Customize';
import PropTable from '../../components/common/Preview/PropTable';
import PreviewColorPickerCustom from '../../components/common/Preview/PreviewColorPickerCustom';
import PreviewInput from '../../components/common/Preview/PreviewInput';
import PreviewSlider from '../../components/common/Preview/PreviewSlider';
import PreviewSelect from '../../components/common/Preview/PreviewSelect';
import PreviewSwitch from '../../components/common/Preview/PreviewSwitch';
import GhostComplete from '../../content/Micro/GhostComplete/GhostComplete';
import { ghostComplete } from '../../constants/code/Micro/ghostCompleteCode';

const DEFAULT_PROPS = {
  example: 'meeting',
  recipient: 'Mira Chen',
  placeholder: 'Write a reply…',
  background: '#19191b',
  editorColor: '#101012',
  color: '#fafafa',
  accent: '#c3aeff',
  width: 414,
  radius: 21,
  duration: 190,
  maxRows: 7,
  wordByWord: true,
  disabled: false
};

const propData = [
  { name: 'value', type: 'string', default: '–', description: 'Controlled draft.' },
  { name: 'defaultValue', type: 'string', default: '""', description: 'Initial draft when uncontrolled.' },
  {
    name: 'onChange',
    type: '(value: string) => void',
    default: '–',
    description: 'Called with the actual text, excluding any unaccepted suggestion.'
  },
  {
    name: 'onAccept',
    type: '(text, complete) => void',
    default: '–',
    description: 'Receives the resulting text and whether the whole suggestion was accepted.'
  },
  {
    name: 'suggestions',
    type: 'string[]',
    default: 'phrases',
    description: 'Local whole drafts to match against the typed prefix.'
  },
  {
    name: 'suggest',
    type: '(value, signal) => string | Promise<string>',
    default: '–',
    description:
      'Return the entire draft, including the typed prefix. The signal aborts stale requests. Overrides suggestions.'
  },
  {
    name: 'onSend',
    type: '(draft) => void | Promise<void>',
    default: '–',
    description:
      'Send only the written text with Send or Ctrl/Command + Enter. Omit for a Copy action. Reject to preserve the draft.'
  },
  {
    name: 'onError',
    type: '(error) => void',
    default: '–',
    description: 'Called if suggesting, copying or sending fails.'
  },
  { name: 'delay', type: 'number', default: '240', description: 'Delay before calling suggest, in milliseconds.' },
  { name: 'ariaLabel', type: 'string', default: '"Reply draft"', description: 'Accessible field label.' },
  { name: 'recipient', type: 'string', default: '""', description: 'Optional display name above the draft.' },
  { name: 'placeholder', type: 'string', default: '"Write a reply…"', description: 'Hint in an empty reply.' },
  { name: 'background', type: 'string', default: '"#19191b"', description: 'Background of the composer.' },
  {
    name: 'editorColor',
    type: 'string',
    default: '"#101012"',
    description: 'Writing surface and primary action text.'
  },
  { name: 'color', type: 'string', default: '"#fafafa"', description: 'Accepted text and primary action surface.' },
  { name: 'accent', type: 'string', default: '"#c3aeff"', description: 'Smart compose switch and insertion caret.' },
  { name: 'width', type: 'number', default: '414', description: 'Maximum width in pixels.' },
  { name: 'radius', type: 'number', default: '21', description: 'Outer corner radius in pixels.' },
  { name: 'duration', type: 'number', default: '190', description: 'Time for a new suggestion to fade in.' },
  { name: 'maxRows', type: 'number', default: '7', description: 'Lines before the draft scrolls.' },
  { name: 'wordByWord', type: 'boolean', default: 'true', description: 'Right arrow accepts one word at a time.' },
  { name: 'disabled', type: 'boolean', default: 'false', description: 'Disable input and hide completions.' },
  { name: 'className', type: 'string', default: '""', description: 'Extra classes for the root.' }
];

const replies = {
  meeting: ['Hi Mira,\n\nThursday at 2 works for me. I’ll', ' send a calendar invite with the meeting link.'],
  review: ['Thanks for the feedback!\n\nI’ve updated the layout', ' and added a mobile preview to the design file.'],
  update: ['Quick update on the launch.\n\nThe new site is live', ' and I’m monitoring the first few signups.']
};
const send = () => new Promise(resolve => setTimeout(resolve, 750));

const GhostCompleteDemo = () => {
  const { props, updateProp, resetProps, hasChanges } = useComponentProps(DEFAULT_PROPS);
  const background = useColorModeValue(
    props.background === DEFAULT_PROPS.background ? '#f5f5f6' : props.background,
    props.background
  );
  const editorColor = useColorModeValue(
    props.editorColor === DEFAULT_PROPS.editorColor ? '#ffffff' : props.editorColor,
    props.editorColor
  );
  const color = useColorModeValue(props.color === DEFAULT_PROPS.color ? '#18181b' : props.color, props.color);
  const accent = useColorModeValue(props.accent === DEFAULT_PROPS.accent ? '#7650ce' : props.accent, props.accent);
  const { example, ...config } = props;
  const [start, finish] = replies[example];
  return (
    <ComponentPropsProvider
      props={props}
      defaultProps={DEFAULT_PROPS}
      resetProps={resetProps}
      hasChanges={hasChanges}
      demoOnlyProps={['example']}
    >
      <TabsLayout>
        <PreviewTab>
          <Box position="relative" className="demo-container" h={400} overflow="hidden" px="16px">
            <GhostComplete
              {...config}
              background={background}
              editorColor={editorColor}
              color={color}
              accent={accent}
              key={example}
              defaultValue={start}
              suggestions={[start + finish]}
              onSend={send}
            />
          </Box>
          <Customize>
            <PreviewSelect
              title="Example"
              options={['meeting', 'review', 'update']}
              value={props.example}
              onChange={v => updateProp('example', v)}
            />
            <PreviewInput
              title="Reply to"
              maxLength={26}
              value={props.recipient}
              onChange={v => updateProp('recipient', v)}
            />
            <PreviewInput
              title="Placeholder"
              maxLength={40}
              value={props.placeholder}
              onChange={v => updateProp('placeholder', v)}
            />
            <PreviewColorPickerCustom title="Surface" color={background} onChange={v => updateProp('background', v)} />
            <PreviewColorPickerCustom title="Editor" color={editorColor} onChange={v => updateProp('editorColor', v)} />
            <PreviewColorPickerCustom title="Text" color={color} onChange={v => updateProp('color', v)} />
            <PreviewColorPickerCustom title="Assist" color={accent} onChange={v => updateProp('accent', v)} />
            <PreviewSlider
              title="Width"
              min={290}
              max={530}
              step={2}
              valueUnit="px"
              value={props.width}
              onChange={v => updateProp('width', v)}
            />
            <PreviewSlider
              title="Radius"
              min={10}
              max={28}
              step={1}
              valueUnit="px"
              value={props.radius}
              onChange={v => updateProp('radius', v)}
            />
            <PreviewSlider
              title="Reveal"
              min={0}
              max={480}
              step={10}
              valueUnit="ms"
              value={props.duration}
              onChange={v => updateProp('duration', v)}
            />
            <PreviewSlider
              title="Max lines"
              min={4}
              max={10}
              step={1}
              valueUnit=""
              value={props.maxRows}
              onChange={v => updateProp('maxRows', v)}
            />
            <PreviewSwitch
              title="Right arrow"
              isChecked={props.wordByWord}
              onChange={v => updateProp('wordByWord', v)}
            />
            <PreviewSwitch title="Disabled" isChecked={props.disabled} onChange={v => updateProp('disabled', v)} />
          </Customize>
          <PropTable data={propData} />
          <Dependencies dependencyList={['motion', '@hugeicons/react', '@hugeicons/core-free-icons']} />
        </PreviewTab>
        <CodeTab>
          <CodeExample codeObject={ghostComplete} />
        </CodeTab>
      </TabsLayout>
    </ComponentPropsProvider>
  );
};
export default GhostCompleteDemo;

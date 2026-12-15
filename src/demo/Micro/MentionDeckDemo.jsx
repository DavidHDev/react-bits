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
import MentionDeck from '../../content/Micro/MentionDeck/MentionDeck';
import { mentionDeck } from '../../constants/code/Micro/mentionDeckCode';

const DEFAULT_PROPS = {
  placeholder: 'Add context',
  side: 'top',
  background: '#19191b',
  color: '#fafafa',
  accent: '#bea4ff',
  width: 354,
  radius: 18,
  duration: 210,
  maxItems: 5,
  showType: true,
  disabled: false
};

const propData = [
  {
    name: 'items',
    type: 'Mention[]',
    default: 'sample',
    description: 'Each option has an id, name, optional color and a type of agent, document or person.'
  },
  { name: 'value', type: 'string[]', default: '–', description: 'Selected IDs in display order.' },
  { name: 'defaultValue', type: 'string[]', default: '[]', description: 'Initial selection when uncontrolled.' },
  {
    name: 'onChange',
    type: '(ids, items) => void',
    default: '–',
    description: 'Called with the new selection and matching item objects.'
  },
  {
    name: 'onQueryChange',
    type: '(query: string) => void',
    default: '–',
    description: 'Text to filter by, without the leading @.'
  },
  {
    name: 'ariaLabel',
    type: 'string',
    default: '"Mention people, agents or documents"',
    description: 'Accessible field label.'
  },
  { name: 'placeholder', type: 'string', default: '"Add context"', description: 'Prompt after the selected chips.' },
  { name: 'side', type: '"top" | "bottom"', default: '"top"', description: 'Where the suggestions open.' },
  { name: 'background', type: 'string', default: '"#19191b"', description: 'Background of the field and list.' },
  { name: 'color', type: 'string', default: '"#fafafa"', description: 'Primary text and icon color.' },
  {
    name: 'accent',
    type: 'string',
    default: '"#bea4ff"',
    description: 'Fallback badge tint for items without a color.'
  },
  { name: 'width', type: 'number', default: '354', description: 'Maximum field width.' },
  { name: 'radius', type: 'number', default: '18', description: 'Corner radius in pixels.' },
  { name: 'duration', type: 'number', default: '210', description: 'Duration of the menu and chip animation.' },
  { name: 'maxItems', type: 'number', default: '5', description: 'Maximum number of mentions.' },
  { name: 'showType', type: 'boolean', default: 'true', description: 'Show the type in each suggestion row.' },
  { name: 'disabled', type: 'boolean', default: 'false', description: 'Disable adding and removing mentions.' },
  { name: 'className', type: 'string', default: '""', description: 'Extra classes for the root.' }
];

const MentionDeckDemo = () => {
  const { props, updateProp, resetProps, hasChanges } = useComponentProps(DEFAULT_PROPS);
  const background = useColorModeValue(
    props.background === DEFAULT_PROPS.background ? '#f5f5f6' : props.background,
    props.background
  );
  const color = useColorModeValue(props.color === DEFAULT_PROPS.color ? '#18181b' : props.color, props.color);
  const accent = useColorModeValue(props.accent === DEFAULT_PROPS.accent ? '#7551d9' : props.accent, props.accent);
  return (
    <ComponentPropsProvider props={props} defaultProps={DEFAULT_PROPS} resetProps={resetProps} hasChanges={hasChanges}>
      <TabsLayout>
        <PreviewTab>
          <Box
            position="relative"
            className="demo-container"
            h={400}
            overflow="hidden"
            px="16px"
            alignItems={props.side === 'top' ? 'flex-end' : 'flex-start'}
            py="54px"
          >
            <MentionDeck {...props} background={background} color={color} accent={accent} defaultValue={['mira']} />
          </Box>
          <Customize>
            <PreviewInput
              title="Placeholder"
              maxLength={26}
              value={props.placeholder}
              onChange={v => updateProp('placeholder', v)}
            />
            <PreviewSelect
              title="Menu position"
              options={['top', 'bottom']}
              value={props.side}
              onChange={v => updateProp('side', v)}
            />
            <PreviewColorPickerCustom title="Surface" color={background} onChange={v => updateProp('background', v)} />
            <PreviewColorPickerCustom title="Text" color={color} onChange={v => updateProp('color', v)} />
            <PreviewColorPickerCustom title="Agent color" color={accent} onChange={v => updateProp('accent', v)} />
            <PreviewSlider
              title="Width"
              min={290}
              max={480}
              step={4}
              valueUnit="px"
              value={props.width}
              onChange={v => updateProp('width', v)}
            />
            <PreviewSlider
              title="Radius"
              min={8}
              max={26}
              step={1}
              valueUnit="px"
              value={props.radius}
              onChange={v => updateProp('radius', v)}
            />
            <PreviewSlider
              title="Motion"
              min={0}
              max={450}
              step={10}
              valueUnit="ms"
              value={props.duration}
              onChange={v => updateProp('duration', v)}
            />
            <PreviewSlider
              title="Limit"
              min={1}
              max={5}
              step={1}
              valueUnit=""
              value={props.maxItems}
              onChange={v => updateProp('maxItems', v)}
            />
            <PreviewSwitch title="Type labels" isChecked={props.showType} onChange={v => updateProp('showType', v)} />
            <PreviewSwitch title="Disabled" isChecked={props.disabled} onChange={v => updateProp('disabled', v)} />
          </Customize>
          <PropTable data={propData} />
          <Dependencies dependencyList={['motion', '@hugeicons/react', '@hugeicons/core-free-icons']} />
        </PreviewTab>
        <CodeTab>
          <CodeExample codeObject={mentionDeck} />
        </CodeTab>
      </TabsLayout>
    </ComponentPropsProvider>
  );
};
export default MentionDeckDemo;

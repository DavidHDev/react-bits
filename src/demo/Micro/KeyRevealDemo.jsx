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
import PreviewSlider from '../../components/common/Preview/PreviewSlider';
import PreviewSelect from '../../components/common/Preview/PreviewSelect';
import PreviewSwitch from '../../components/common/Preview/PreviewSwitch';
import KeyReveal from '../../content/Micro/KeyReveal/KeyReveal';
import { keyReveal } from '../../constants/code/Micro/keyRevealCode';

const DEFAULT_PROPS = {
  mode: 'hold',
  hideAfter: 5000,
  prefix: 3,
  suffix: 4,
  background: '#19191b',
  color: '#fafafa',
  accent: '#91dfbf',
  width: 352,
  radius: 18,
  stagger: 16,
  showIcon: true,
  copyable: true,
  disabled: false
};

const propData = [
  {
    name: 'value',
    type: 'string',
    default: '"rb_demo_9Vx2Lm74"',
    description: 'Text to mask. Use only values the viewer may access. Masking does not secure client-side data.'
  },
  { name: 'label', type: 'string', default: '"API key"', description: 'Accessible label for the field and buttons.' },
  {
    name: 'onCopy',
    type: '() => void',
    default: '–',
    description: 'Called after the browser confirms a successful copy.'
  },
  { name: 'onCopyError', type: '(error) => void', default: '–', description: 'Called if clipboard access fails.' },
  {
    name: 'mode',
    type: '"hold" | "toggle"',
    default: '"hold"',
    description: 'Hold with the pointer, Enter or Space, or use toggle for a timed reveal.'
  },
  {
    name: 'hideAfter',
    type: 'number',
    default: '5000',
    description: 'Maximum time in milliseconds to keep characters visible.'
  },
  { name: 'prefix', type: 'number', default: '3', description: 'Number of leading characters kept visible.' },
  {
    name: 'suffix',
    type: 'number',
    default: '4',
    description: 'Number of trailing characters kept visible. At least one character stays masked.'
  },
  { name: 'background', type: 'string', default: '"#19191b"', description: 'Background of the control.' },
  { name: 'color', type: 'string', default: '"#fafafa"', description: 'Value and action color.' },
  { name: 'accent', type: 'string', default: '"#91dfbf"', description: 'Tint on the key, countdown and confirmation.' },
  { name: 'width', type: 'number', default: '352', description: 'Maximum width in pixels.' },
  { name: 'radius', type: 'number', default: '18', description: 'Corner radius in pixels.' },
  {
    name: 'stagger',
    type: 'number',
    default: '16',
    description: 'Delay between digits in milliseconds. Capped at 300ms total.'
  },
  { name: 'showIcon', type: 'boolean', default: 'true', description: 'Show the key beside the value.' },
  { name: 'copyable', type: 'boolean', default: 'true', description: 'Allow copying the complete value while masked.' },
  { name: 'disabled', type: 'boolean', default: 'false', description: 'Mask the value and disable both actions.' },
  { name: 'className', type: 'string', default: '""', description: 'Extra classes for the root.' }
];

const KeyRevealDemo = () => {
  const { props, updateProp, resetProps, hasChanges } = useComponentProps(DEFAULT_PROPS);
  const background = useColorModeValue(
    props.background === DEFAULT_PROPS.background ? '#f5f5f6' : props.background,
    props.background
  );
  const color = useColorModeValue(props.color === DEFAULT_PROPS.color ? '#18181b' : props.color, props.color);
  const accent = useColorModeValue(props.accent === DEFAULT_PROPS.accent ? '#16805b' : props.accent, props.accent);
  return (
    <ComponentPropsProvider props={props} defaultProps={DEFAULT_PROPS} resetProps={resetProps} hasChanges={hasChanges}>
      <TabsLayout>
        <PreviewTab>
          <Box position="relative" className="demo-container" h={400} overflow="hidden" px="16px">
            <KeyReveal {...props} background={background} color={color} accent={accent} />
          </Box>
          <Customize>
            <PreviewSelect
              title="Reveal"
              options={['hold', 'toggle']}
              value={props.mode}
              onChange={v => updateProp('mode', v)}
            />
            <PreviewSlider
              title="Auto hide"
              min={1000}
              max={12000}
              step={500}
              valueUnit="ms"
              value={props.hideAfter}
              onChange={v => updateProp('hideAfter', v)}
            />
            <PreviewSlider
              title="Visible start"
              min={0}
              max={6}
              step={1}
              valueUnit=""
              value={props.prefix}
              onChange={v => updateProp('prefix', v)}
            />
            <PreviewSlider
              title="Visible end"
              min={0}
              max={6}
              step={1}
              valueUnit=""
              value={props.suffix}
              onChange={v => updateProp('suffix', v)}
            />
            <PreviewColorPickerCustom title="Surface" color={background} onChange={v => updateProp('background', v)} />
            <PreviewColorPickerCustom title="Text" color={color} onChange={v => updateProp('color', v)} />
            <PreviewColorPickerCustom title="Reveal" color={accent} onChange={v => updateProp('accent', v)} />
            <PreviewSlider
              title="Width"
              min={280}
              max={490}
              step={4}
              valueUnit="px"
              value={props.width}
              onChange={v => updateProp('width', v)}
            />
            <PreviewSlider
              title="Radius"
              min={7}
              max={25}
              step={1}
              valueUnit="px"
              value={props.radius}
              onChange={v => updateProp('radius', v)}
            />
            <PreviewSlider
              title="Stagger"
              min={0}
              max={45}
              step={1}
              valueUnit="ms"
              value={props.stagger}
              onChange={v => updateProp('stagger', v)}
            />
            <PreviewSwitch title="Key icon" isChecked={props.showIcon} onChange={v => updateProp('showIcon', v)} />
            <PreviewSwitch title="Copy button" isChecked={props.copyable} onChange={v => updateProp('copyable', v)} />
            <PreviewSwitch title="Disabled" isChecked={props.disabled} onChange={v => updateProp('disabled', v)} />
          </Customize>
          <PropTable data={propData} />
          <Dependencies dependencyList={['motion', '@hugeicons/react', '@hugeicons/core-free-icons']} />
        </PreviewTab>
        <CodeTab>
          <CodeExample codeObject={keyReveal} />
        </CodeTab>
      </TabsLayout>
    </ComponentPropsProvider>
  );
};
export default KeyRevealDemo;

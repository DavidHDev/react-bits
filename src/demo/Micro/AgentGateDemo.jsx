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
import PreviewSelect from '../../components/common/Preview/PreviewSelect';
import PreviewSlider from '../../components/common/Preview/PreviewSlider';
import PreviewSwitch from '../../components/common/Preview/PreviewSwitch';
import AgentGate from '../../content/Micro/AgentGate/AgentGate';
import { agentGate } from '../../constants/code/Micro/agentGateCode';
const DEFAULT_PROPS = {
  title: 'Read project files?',
  description: 'Atlas wants to read your project notes.',
  defaultScope: 'once',
  folderColor: '#ffbf4a',
  showScope: true,
  reversible: true,
  surfaceColor: '#19191b',
  color: '#fafafa',
  duration: 320,
  width: 348,
  radius: 22
};
const propData = [
  { name: 'title', type: 'string', default: '"Read project files?"', description: 'The specific action to authorize.' },
  {
    name: 'description',
    type: 'string',
    default: '"Atlas wants to read your project notes."',
    description: 'Identify the requesting agent and the data involved.'
  },
  { name: 'defaultScope', type: '"once" | "session"', default: '"once"', description: 'Initial permission duration.' },
  { name: 'folderColor', type: 'string', default: '"#ffbf4a"', description: 'Tint of the animated folder.' },
  {
    name: 'showScope',
    type: 'boolean',
    default: 'true',
    description: 'When hidden, only one request can be approved.'
  },
  {
    name: 'reversible',
    type: 'boolean',
    default: 'true',
    description: 'Offers Undo on the receipt. Turn this off for irreversible actions.'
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
    default: '320',
    description: 'Transition duration in milliseconds. Use zero for an instant change.'
  },
  {
    name: 'width',
    type: 'number',
    default: '348',
    description: 'Maximum width in pixels, capped by the available space.'
  },
  { name: 'radius', type: 'number', default: '22', description: 'Corner radius of the outer surface in pixels.' },
  { name: 'icon', type: 'ReactNode', default: 'undefined', description: 'Custom artwork in place of the folder.' },
  {
    name: 'decision',
    type: "'allow' | 'deny' | null",
    default: 'undefined',
    description: 'Pass a decision for controlled mode. Use null to request a choice again.'
  },
  {
    name: 'onDecision',
    type: '(decision, scope) => void',
    default: 'undefined',
    description: 'Receives allow, deny or null on Undo. Enforce access and revocation in your own application.'
  },
  {
    name: 'onScopeChange',
    type: '(scope) => void',
    default: 'undefined',
    description: 'Receives once or session as the user changes scope.'
  },
  { name: 'className', type: 'string', default: '""', description: 'Additional classes on the outer element.' },
  { name: 'style', type: 'CSSProperties', default: 'undefined', description: 'Inline styles for the outer element.' }
];
export default function AgentGateDemo() {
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
            <AgentGate
              key={[version, props.defaultScope, props.reversible, props.showScope].join('-')}
              {...displayProps}
            />
          </Box>
          <Customize>
            <PreviewInput
              title="Title"
              value={props.title}
              maxLength={48}
              onChange={value => updateProp('title', value)}
            />{' '}
            <PreviewInput
              title="Details"
              value={props.description}
              maxLength={80}
              onChange={value => updateProp('description', value)}
            />{' '}
            <PreviewSelect
              title="Scope"
              value={props.defaultScope}
              options={['once', 'session']}
              width={110}
              onChange={value => updateProp('defaultScope', value)}
            />{' '}
            <PreviewColorPickerCustom
              title="Folder"
              color={props.folderColor}
              onChange={value => updateProp('folderColor', value)}
            />{' '}
            <PreviewSwitch
              title="Scope choice"
              isChecked={props.showScope}
              onChange={value => updateProp('showScope', value)}
            />{' '}
            <PreviewSwitch
              title="Allow undo"
              isChecked={props.reversible}
              onChange={value => updateProp('reversible', value)}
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
          <CodeExample codeObject={agentGate} componentName="AgentGate" />
        </CodeTab>
      </TabsLayout>
    </ComponentPropsProvider>
  );
}

import { Box } from '@chakra-ui/react';
import { CodeTab, PreviewTab, TabsLayout } from '../../components/common/TabsLayout';
import useComponentProps from '../../hooks/useComponentProps';
import { ComponentPropsProvider } from '../../components/context/ComponentPropsContext';
import CodeExample from '../../components/code/CodeExample';
import Dependencies from '../../components/code/Dependencies';
import Customize from '../../components/common/Preview/Customize';
import PropTable from '../../components/common/Preview/PropTable';
import PreviewSlider from '../../components/common/Preview/PreviewSlider';
import PreviewSwitch from '../../components/common/Preview/PreviewSwitch';
import AgentRelay from '../../content/Micro/AgentRelay/AgentRelay';
import { agentRelay } from '../../constants/code/Micro/agentRelayCode';

const DEFAULT_PROPS = { width: 356, spacing: 12, duration: 720, showTasks: true, colored: true, disabled: false };
const propData = [
  {
    name: 'agents',
    type: 'RelayAgent[]',
    default: 'Built-in team',
    description:
      'Agent options with unique ids, names and optional task descriptions, icons, colors and disabled states.'
  },
  { name: 'value', type: 'string', default: '-', description: 'Selected id when controlled.' },
  {
    name: 'defaultValue',
    type: 'string',
    default: 'First available agent',
    description: 'Initial id when uncontrolled.'
  },
  {
    name: 'onChange',
    type: '(id: string) => void',
    default: '-',
    description: 'Runs when a different agent is selected. Use it to update routing.'
  },
  {
    name: 'label',
    type: 'string',
    default: '"Router"',
    description: 'Label under the source icon. Pass an empty string to hide it.'
  },
  { name: 'width', type: 'number', default: '356', description: 'Width of the diagram in pixels.' },
  { name: 'spacing', type: 'number', default: '12', description: 'Distance between agents.' },
  {
    name: 'duration',
    type: 'number',
    default: '720',
    description: 'Time for a signal to reach the selected agent. Set to zero to skip it.'
  },
  { name: 'showTasks', type: 'boolean', default: 'true', description: 'Display a short description of each role.' },
  { name: 'colored', type: 'boolean', default: 'true', description: 'Use individual agent colors.' },
  { name: 'disabled', type: 'boolean', default: 'false', description: 'Prevent reassignment.' },
  { name: 'className', type: 'string', default: '""', description: 'Class applied to the group.' }
];

const AgentRelayDemo = () => {
  const { props, updateProp, resetProps, hasChanges } = useComponentProps(DEFAULT_PROPS);

  return (
    <ComponentPropsProvider props={props} defaultProps={DEFAULT_PROPS} resetProps={resetProps} hasChanges={hasChanges}>
      <TabsLayout>
        <PreviewTab>
          <Box className="demo-container" h={400} position="relative" overflow="hidden" p="16px">
            <AgentRelay {...props} />
          </Box>
          <Customize>
            <PreviewSlider
              title="Width"
              min={270}
              max={500}
              step={2}
              valueUnit="px"
              value={props.width}
              onChange={v => updateProp('width', v)}
            />
            <PreviewSlider
              title="Spacing"
              min={4}
              max={40}
              step={1}
              valueUnit="px"
              value={props.spacing}
              onChange={v => updateProp('spacing', v)}
            />
            <PreviewSlider
              title="Duration"
              min={0}
              max={2000}
              step={20}
              valueUnit="ms"
              value={props.duration}
              onChange={v => updateProp('duration', v)}
            />
            <PreviewSwitch title="Show Tasks" isChecked={props.showTasks} onChange={v => updateProp('showTasks', v)} />
            <PreviewSwitch title="Colored" isChecked={props.colored} onChange={v => updateProp('colored', v)} />
            <PreviewSwitch title="Disabled" isChecked={props.disabled} onChange={v => updateProp('disabled', v)} />
          </Customize>
          <PropTable data={propData} />
          <Dependencies dependencyList={[]} />
        </PreviewTab>
        <CodeTab>
          <CodeExample codeObject={agentRelay} componentName="AgentRelay" />
        </CodeTab>
      </TabsLayout>
    </ComponentPropsProvider>
  );
};
export default AgentRelayDemo;

import useReducedMotion from '../../hooks/useReducedMotion';
import { Box } from '@chakra-ui/react';
import { CodeTab, PreviewTab, TabsLayout } from '../../components/common/TabsLayout';
import useComponentProps from '../../hooks/useComponentProps';
import { ComponentPropsProvider } from '../../components/context/ComponentPropsContext';
import CodeExample from '../../components/code/CodeExample';
import Dependencies from '../../components/code/Dependencies';
import Customize from '../../components/common/Preview/Customize';
import PropTable from '../../components/common/Preview/PropTable';
import PreviewSelect from '../../components/common/Preview/PreviewSelect';
import PreviewColorPickerCustom from '../../components/common/Preview/PreviewColorPickerCustom';
import PreviewSlider from '../../components/common/Preview/PreviewSlider';
import PreviewSwitch from '../../components/common/Preview/PreviewSwitch';
import SignalOrb from '../../content/Micro/SignalOrb/SignalOrb';
import { signalOrb } from '../../constants/code/Micro/signalOrbCode';

const DEFAULT_PROPS = {
  state: 'thinking',
  color: '#2852f5',
  highlight: '#7ec9ff',
  size: 204,
  speed: 1,
  intensity: 1,
  sensitivity: 1,
  followPointer: true,
  paused: false
};
const propData = [
  {
    name: 'state',
    type: 'string',
    default: '"thinking"',
    description: 'Voice state. The cloud drifts, lifts, spirals or moves to a speech rhythm.'
  },
  {
    name: 'level',
    type: 'number',
    default: '-',
    description: 'Optional audio amplitude from 0 to 1. Omit it for a built-in listening or speech rhythm.'
  },
  { name: 'color', type: 'string', default: '"#2852f5"', description: 'Deep color of the cloud, in hex.' },
  { name: 'highlight', type: 'string', default: '"#7ec9ff"', description: 'Sky color above the cloud, in hex.' },
  { name: 'size', type: 'number', default: '204', description: 'Diameter in pixels, limited by the parent width.' },
  { name: 'speed', type: 'number', default: '1', description: 'Speed of the swirling currents.' },
  { name: 'intensity', type: 'number', default: '1', description: 'Brightness of the cloud.' },
  { name: 'sensitivity', type: 'number', default: '1', description: 'Response to the audio level.' },
  {
    name: 'followPointer',
    type: 'boolean',
    default: 'true',
    description: 'Gently displace the cloud toward the pointer.'
  },
  {
    name: 'paused',
    type: 'boolean',
    default: 'false',
    description: 'Freeze the animation, keeping the current shape visible.'
  },
  { name: 'onClick', type: '() => void', default: '-', description: 'Makes the orb a button and runs on activation.' },
  {
    name: 'ariaLabel',
    type: 'string',
    default: '-',
    description: 'Accessible name, with the current state as the default.'
  },
  { name: 'className', type: 'string', default: '""', description: 'Class applied to the outer element.' }
];
const states = ['idle', 'listening', 'thinking', 'speaking'];
const SignalOrbDemo = () => {
  const { props, updateProp, resetProps, hasChanges } = useComponentProps(DEFAULT_PROPS);
  const reduce = useReducedMotion();
  return (
    <ComponentPropsProvider props={props} defaultProps={DEFAULT_PROPS} resetProps={resetProps} hasChanges={hasChanges}>
      <TabsLayout>
        <PreviewTab>
          <Box className="demo-container" h={400} position="relative" overflow="hidden" p="16px">
            <div style={{ width: '100%', display: 'grid', justifyItems: 'center', gap: 24 }}>
              <SignalOrb
                {...props}
                ariaLabel={`Assistant ${props.state}. Switch voice state`}
                onClick={() => updateProp('state', states[(states.indexOf(props.state) + 1) % states.length])}
              />
              <div
                style={{
                  position: 'relative',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4,1fr)',
                  width: 'min(100%,304px)',
                  padding: 4,
                  borderRadius: 15,
                  background: 'light-dark(#f2f2f4,#19191b)',
                  boxShadow: '0 0 0 1px light-dark(#0000000a,transparent)'
                }}
                role="group"
                aria-label="Assistant state"
              >
                {states.map(state => (
                  <button
                    type="button"
                    key={state}
                    aria-pressed={props.state === state}
                    onClick={() => updateProp('state', state)}
                    style={{
                      position: 'relative',
                      zIndex: 1,
                      height: 32,
                      fontWeight: 500,
                      letterSpacing: '-.015em',
                      fontSize: 12,
                      textTransform: 'capitalize',
                      color: props.state === state ? 'var(--text-primary)' : 'var(--text-muted)',
                      borderRadius: 11,
                      transition: 'color 200ms'
                    }}
                  >
                    {state}
                  </button>
                ))}
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    top: 4,
                    left: 4,
                    bottom: 4,
                    width: 'calc((100% - 8px) / 4)',
                    borderRadius: 11,
                    background: 'light-dark(#fff,#303033)',
                    boxShadow: '0 1px 3px #0001',
                    transform: `translateX(${states.indexOf(props.state) * 100}%)`,
                    transition: reduce ? 'none' : 'transform 340ms cubic-bezier(.2,.82,.23,1.06)'
                  }}
                />
              </div>
            </div>
          </Box>
          <Customize>
            <PreviewSelect
              title="State"
              options={['idle', 'listening', 'thinking', 'speaking']}
              value={props.state}
              onChange={v => updateProp('state', v)}
            />
            <PreviewColorPickerCustom title="Color" color={props.color} onChange={v => updateProp('color', v)} />
            <PreviewColorPickerCustom
              title="Highlight"
              color={props.highlight}
              onChange={v => updateProp('highlight', v)}
            />
            <PreviewSlider
              title="Size"
              min={56}
              max={276}
              step={4}
              valueUnit="px"
              value={props.size}
              onChange={v => updateProp('size', v)}
            />
            <PreviewSlider
              title="Speed"
              min={0.1}
              max={2.4}
              step={0.1}
              value={props.speed}
              onChange={v => updateProp('speed', v)}
            />
            <PreviewSlider
              title="Intensity"
              min={0.35}
              max={1.8}
              step={0.05}
              value={props.intensity}
              onChange={v => updateProp('intensity', v)}
            />
            <PreviewSlider
              title="Sensitivity"
              min={0}
              max={2.5}
              step={0.1}
              value={props.sensitivity}
              onChange={v => updateProp('sensitivity', v)}
            />
            <PreviewSwitch
              title="Follow Pointer"
              isChecked={props.followPointer}
              onChange={v => updateProp('followPointer', v)}
            />
            <PreviewSwitch title="Paused" isChecked={props.paused} onChange={v => updateProp('paused', v)} />
          </Customize>
          <PropTable data={propData} />
          <Dependencies dependencyList={[]} />
        </PreviewTab>
        <CodeTab>
          <CodeExample codeObject={signalOrb} componentName="SignalOrb" />
        </CodeTab>
      </TabsLayout>
    </ComponentPropsProvider>
  );
};
export default SignalOrbDemo;

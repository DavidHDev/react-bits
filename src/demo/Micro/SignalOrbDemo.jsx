import { useEffect, useState } from 'react';
import { ArrowUp, Square } from 'lucide-react';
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
import './SignalOrbDemo.css';

const DEFAULT_PROPS = {
  view: 'orb',
  promptState: 'idle',
  promptSize: 48,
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
    type: "'idle' | 'listening' | 'thinking' | 'speaking'",
    default: '"thinking"',
    description:
      'The orb drifts when idle, glows while listening, carries a wave through its center while thinking and ripples with speech.'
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
  { name: 'speed', type: 'number', default: '1', description: 'Speed of the moving currents.' },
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
const voiceSteps = {
  listening: { label: 'Listening…', duration: 2400, next: 'thinking' },
  thinking: { label: 'Thinking…', duration: 1800, next: 'speaking' },
  speaking: { label: 'Speaking…', duration: 3200, next: null }
};

const PromptBox = ({ orb, onStart, onStop }) => {
  const [draft, setDraft] = useState('');
  const active = orb.state !== 'idle';

  const send = () => {
    if (active || !draft.trim()) return;
    setDraft('');
    onStart('thinking');
  };

  return (
    <form
      className="signal-orb-prompt"
      aria-label="Voice assistant demo"
      onSubmit={event => {
        event.preventDefault();
        if (active) onStop();
        else send();
      }}
      onKeyDown={event => {
        if (event.key === 'Escape' && active && !event.nativeEvent.isComposing) onStop();
      }}
    >
      <textarea
        rows={2}
        aria-label="Prompt"
        enterKeyHint="send"
        placeholder="Ask anything"
        value={draft}
        onChange={event => setDraft(event.target.value)}
        onKeyDown={event => {
          if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
          event.preventDefault();
          send();
        }}
      />
      <div className="signal-orb-prompt__bar">
        <label title={active ? 'Stop demo' : 'Simulate a voice prompt without a microphone'}>
          <SignalOrb
            {...orb}
            ariaLabel={active ? 'Stop voice demo' : 'Start voice demo'}
            onClick={active ? onStop : () => onStart('listening')}
          />
          <span role="status">
            <span key={orb.state}>{voiceSteps[orb.state]?.label ?? 'Try voice demo'}</span>
          </span>
        </label>
        <button
          type="submit"
          className="signal-orb-prompt__send"
          disabled={!active && !draft.trim()}
          aria-label={active ? 'Stop response' : 'Send prompt'}
        >
          {active ? (
            <Square size={14} fill="currentColor" aria-hidden="true" />
          ) : (
            <ArrowUp size={21} aria-hidden="true" />
          )}
        </button>
      </div>
    </form>
  );
};

const SignalOrbDemo = () => {
  const { props, updateProp, resetProps, hasChanges } = useComponentProps(DEFAULT_PROPS);
  const { view, promptState, promptSize, ...orb } = props;
  const inPrompt = view === 'prompt-box';
  const [step, setStep] = useState(null);
  const preview = inPrompt ? { ...orb, state: step ?? promptState, size: promptSize } : orb;
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!inPrompt) {
      setStep(null);
      return;
    }
    if (!step || props.paused) return;
    const { next, duration } = voiceSteps[step];
    const timer = setTimeout(() => setStep(next), duration);
    return () => clearTimeout(timer);
  }, [inPrompt, step, props.paused]);

  const selectState = state => {
    setStep(null);
    updateProp(inPrompt ? 'promptState' : 'state', state);
  };

  return (
    <ComponentPropsProvider
      props={preview}
      defaultProps={DEFAULT_PROPS}
      resetProps={resetProps}
      hasChanges={hasChanges}
    >
      <TabsLayout>
        <PreviewTab>
          <Box className="demo-container" h={400} position="relative" overflow="hidden" p="16px">
            {inPrompt ? (
              <PromptBox orb={preview} onStart={setStep} onStop={() => selectState('idle')} />
            ) : (
              <div style={{ width: '100%', display: 'grid', justifyItems: 'center', gap: 24 }}>
                <SignalOrb
                  {...orb}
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
                      onClick={() => selectState(state)}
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
            )}
          </Box>
          <Customize>
            <PreviewSelect
              title="View"
              options={['orb', { value: 'prompt-box', label: 'Prompt box' }]}
              value={view}
              onChange={v => updateProp('view', v)}
            />
            <PreviewSelect title="State" options={states} value={preview.state} onChange={selectState} />
            <PreviewColorPickerCustom title="Color" color={props.color} onChange={v => updateProp('color', v)} />
            <PreviewColorPickerCustom
              title="Highlight"
              color={props.highlight}
              onChange={v => updateProp('highlight', v)}
            />
            <PreviewSlider
              title="Size"
              min={24}
              max={inPrompt ? 64 : 276}
              step={4}
              valueUnit="px"
              value={preview.size}
              onChange={v => updateProp(inPrompt ? 'promptSize' : 'size', v)}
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

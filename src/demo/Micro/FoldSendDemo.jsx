import { useRef } from 'react';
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
import PreviewSwitch from '../../components/common/Preview/PreviewSwitch';
import FoldSend from '../../content/Micro/FoldSend/FoldSend';
import { foldSend } from '../../constants/code/Micro/foldSendCode';

const DEFAULT_PROPS = {
  label: 'Send message',
  pendingLabel: 'Sending',
  successLabel: 'Sent',
  retryLabel: 'Try again',
  background: '#242426',
  color: '#fafafa',
  successColor: '#8cd8b6',
  errorColor: '#f29b91',
  width: 166,
  height: 50,
  radius: 15,
  foldDuration: 480,
  flightDuration: 570,
  resetDelay: 1700,
  disabled: false,
  failFirst: false
};

const propData = [
  {
    name: 'onSend',
    type: '() => void | Promise<void>',
    default: '–',
    description: 'Starts once per press. Resolve for takeoff, throw or reject to allow retry.'
  },
  { name: 'onSuccess', type: '() => void', default: '–', description: 'Called when the success state appears.' },
  {
    name: 'onError',
    type: '(reason: unknown) => void',
    default: '–',
    description: 'Called with the rejection reason when retry becomes available.'
  },
  { name: 'label', type: 'string', default: '"Send message"', description: 'Resting button text.' },
  {
    name: 'pendingLabel',
    type: 'string',
    default: '"Sending"',
    description: 'Accessible status during folding and flight.'
  },
  { name: 'successLabel', type: 'string', default: '"Sent"', description: 'Confirmation after the request succeeds.' },
  { name: 'retryLabel', type: 'string', default: '"Try again"', description: 'Button label after a failed attempt.' },
  { name: 'background', type: 'string', default: '"#242426"', description: 'Matte button color.' },
  { name: 'color', type: 'string', default: '"#fafafa"', description: 'Plane and label color.' },
  {
    name: 'successColor',
    type: 'string',
    default: '"#8cd8b6"',
    description: 'Checkmark color after a successful send.'
  },
  { name: 'errorColor', type: 'string', default: '"#f29b91"', description: 'Retry arrow after a failed attempt.' },
  { name: 'width', type: 'number', default: '166', description: 'Maximum width in pixels.' },
  { name: 'height', type: 'number', default: '50', description: 'Button height and icon scale.' },
  { name: 'radius', type: 'number', default: '15', description: 'Corner radius in pixels.' },
  { name: 'foldDuration', type: 'number', default: '480', description: 'Duration of the wing fold before launch.' },
  {
    name: 'flightDuration',
    type: 'number',
    default: '570',
    description: 'Duration of takeoff after a successful request.'
  },
  { name: 'resetDelay', type: 'number', default: '1700', description: 'Time before returning to the ready state.' },
  { name: 'disabled', type: 'boolean', default: 'false', description: 'Prevent a new send.' },
  { name: 'className', type: 'string', default: '""', description: 'Extra classes for the root.' }
];

const FoldSendDemo = () => {
  const { props, updateProp, resetProps, hasChanges } = useComponentProps(DEFAULT_PROPS);
  const background = useColorModeValue(
    props.background === DEFAULT_PROPS.background ? '#f1f1f3' : props.background,
    props.background
  );
  const color = useColorModeValue(props.color === DEFAULT_PROPS.color ? '#18181b' : props.color, props.color);
  const successColor = useColorModeValue(
    props.successColor === DEFAULT_PROPS.successColor ? '#237754' : props.successColor,
    props.successColor
  );
  const errorColor = useColorModeValue(
    props.errorColor === DEFAULT_PROPS.errorColor ? '#b53e4e' : props.errorColor,
    props.errorColor
  );
  const { failFirst, ...config } = props;
  const retry = useRef(false);
  const send = () =>
    new Promise((resolve, reject) =>
      setTimeout(() => {
        if (failFirst && !retry.current) {
          retry.current = true;
          reject(new Error('Delivery failed'));
        } else {
          retry.current = false;
          resolve();
        }
      }, 1120)
    );
  return (
    <ComponentPropsProvider
      props={props}
      defaultProps={DEFAULT_PROPS}
      resetProps={resetProps}
      hasChanges={hasChanges}
      demoOnlyProps={['failFirst']}
    >
      <TabsLayout>
        <PreviewTab>
          <Box position="relative" className="demo-container" h={400} overflow="hidden" px="16px">
            <FoldSend
              {...config}
              background={background}
              color={color}
              successColor={successColor}
              errorColor={errorColor}
              onSend={send}
            />
          </Box>
          <Customize>
            <PreviewInput title="Label" maxLength={20} value={props.label} onChange={v => updateProp('label', v)} />
            <PreviewInput
              title="Pending"
              maxLength={20}
              value={props.pendingLabel}
              onChange={v => updateProp('pendingLabel', v)}
            />
            <PreviewInput
              title="Success"
              maxLength={20}
              value={props.successLabel}
              onChange={v => updateProp('successLabel', v)}
            />
            <PreviewInput
              title="Retry"
              maxLength={20}
              value={props.retryLabel}
              onChange={v => updateProp('retryLabel', v)}
            />
            <PreviewColorPickerCustom title="Surface" color={background} onChange={v => updateProp('background', v)} />
            <PreviewColorPickerCustom title="Ink" color={color} onChange={v => updateProp('color', v)} />
            <PreviewColorPickerCustom
              title="Success"
              color={successColor}
              onChange={v => updateProp('successColor', v)}
            />
            <PreviewColorPickerCustom title="Failure" color={errorColor} onChange={v => updateProp('errorColor', v)} />
            <PreviewSlider
              title="Width"
              min={138}
              max={290}
              step={2}
              valueUnit="px"
              value={props.width}
              onChange={v => updateProp('width', v)}
            />
            <PreviewSlider
              title="Height"
              min={40}
              max={66}
              step={2}
              valueUnit="px"
              value={props.height}
              onChange={v => updateProp('height', v)}
            />
            <PreviewSlider
              title="Radius"
              min={0}
              max={32}
              step={1}
              valueUnit="px"
              value={props.radius}
              onChange={v => updateProp('radius', v)}
            />
            <PreviewSlider
              title="Fold"
              min={100}
              max={950}
              step={10}
              valueUnit="ms"
              value={props.foldDuration}
              onChange={v => updateProp('foldDuration', v)}
            />
            <PreviewSlider
              title="Flight"
              min={150}
              max={1100}
              step={10}
              valueUnit="ms"
              value={props.flightDuration}
              onChange={v => updateProp('flightDuration', v)}
            />
            <PreviewSlider
              title="Reset"
              min={400}
              max={4500}
              step={100}
              valueUnit="ms"
              value={props.resetDelay}
              onChange={v => updateProp('resetDelay', v)}
            />
            <PreviewSwitch title="Disabled" isChecked={props.disabled} onChange={v => updateProp('disabled', v)} />
            <PreviewSwitch
              title="Simulate failure"
              isChecked={props.failFirst}
              onChange={v => updateProp('failFirst', v)}
            />
          </Customize>
          <PropTable data={propData} />
          <Dependencies dependencyList={['motion']} />
        </PreviewTab>
        <CodeTab>
          <CodeExample codeObject={foldSend} />
        </CodeTab>
      </TabsLayout>
    </ComponentPropsProvider>
  );
};
export default FoldSendDemo;

import { useMemo } from 'react';
import { Box, Button, Flex } from '@chakra-ui/react';
import { CodeTab, PreviewTab, TabsLayout } from '../../components/common/TabsLayout';
import useComponentProps from '../../hooks/useComponentProps';
import { ComponentPropsProvider } from '../../components/context/ComponentPropsContext';
import { useColorModeValue } from '../../components/setup/color-mode';

import CodeExample from '../../components/code/CodeExample';
import Dependencies from '../../components/code/Dependencies';
import PropTable from '../../components/common/Preview/PropTable';
import Customize from '../../components/common/Preview/Customize';
import PreviewSlider from '../../components/common/Preview/PreviewSlider';
import PreviewSwitch from '../../components/common/Preview/PreviewSwitch';
import PreviewColorPickerCustom from '../../components/common/Preview/PreviewColorPickerCustom';

import SloshGauge from '../../content/Micro/SloshGauge/SloshGauge';
import { sloshGauge } from '../../constants/code/Micro/sloshGaugeCode';

const DEFAULT_PROPS = {
  value: 60,
  interactive: true,
  showValue: true,
  disabled: false,
  liquidColor: '#566d89',
  glassColor: '#1d1d20',
  width: 112,
  height: 220,
  radius: 24,
  ticks: 5,
  viscosity: 0.35,
  tilt: 0.3,
  splash: 0.2
};

const PRESETS = [
  { label: '0%', value: 0 },
  { label: '25%', value: 25 },
  { label: '60%', value: 60 },
  { label: '100%', value: 100 }
];

const SloshGaugeDemo = () => {
  const { props, updateProp, resetProps, hasChanges } = useComponentProps(DEFAULT_PROPS);
  const {
    value,
    interactive,
    showValue,
    disabled,
    liquidColor,
    glassColor,
    width,
    height,
    radius,
    ticks,
    viscosity,
    tilt,
    splash
  } = props;

  const renderedLiquid = useColorModeValue(
    liquidColor === DEFAULT_PROPS.liquidColor ? '#adc3dc' : liquidColor,
    liquidColor
  );
  const renderedGlass = useColorModeValue(glassColor === DEFAULT_PROPS.glassColor ? '#eeeff1' : glassColor, glassColor);

  const propData = useMemo(
    () => [
      {
        name: 'value',
        type: 'number',
        default: 'undefined',
        description: 'The level, 0 to 100, controlled. The liquid settles at this value.'
      },
      { name: 'defaultValue', type: 'number', default: '60', description: 'The starting level when uncontrolled.' },
      {
        name: 'onChange',
        type: '(value: number) => void',
        default: '-',
        description: 'The integer level on press, on each change while dragging, and on keys. Interactive only.'
      },
      {
        name: 'interactive',
        type: 'boolean',
        default: 'false',
        description: 'Press or drag the tank to set the level, arrows to step. Hold Shift for larger steps.'
      },
      {
        name: 'showValue',
        type: 'boolean',
        default: 'true',
        description: 'Shows the target level with tabular digits.'
      },
      {
        name: 'disabled',
        type: 'boolean',
        default: 'false',
        description: 'Dimmed and inert. Value changes still animate.'
      },
      {
        name: 'liquidColor',
        type: 'string',
        default: '"#566d89"',
        description: 'Liquid color in hex. The readout switches between dark and light for contrast.'
      },
      { name: 'glassColor', type: 'string', default: '"#1d1d20"', description: 'Background color in hex.' },
      { name: 'width', type: 'number', default: '112', description: 'Tank width in px. The readout scales with it.' },
      { name: 'height', type: 'number', default: '220', description: 'Tank height in px.' },
      {
        name: 'radius',
        type: 'number',
        default: '24',
        description: 'Corner radius in px, capped at half the smaller side.'
      },
      {
        name: 'ticks',
        type: 'number',
        default: '5',
        description: 'Major divisions on the scale. Each has five subdivisions. Set to 0 to hide the scale.'
      },
      {
        name: 'viscosity',
        type: 'number',
        default: '0.35',
        description: 'Controls how quickly the liquid settles. Set to 0 for an immediate response.'
      },
      {
        name: 'tilt',
        type: 'number',
        default: '0.3',
        description:
          'Sets the height of the rolling waves and how far the surface tilts when you drag. Set to 0 for a flat surface.'
      },
      {
        name: 'splash',
        type: 'number',
        default: '0.2',
        description: 'Sets the strength of the ripples and the rebound at either end.'
      },
      { name: 'unit', type: 'string', default: '"%"', description: 'Readout suffix.' },
      { name: 'ariaLabel', type: 'string', default: '"Level"', description: 'Accessible name of the meter or slider.' },
      { name: 'className', type: 'string', default: '""', description: 'Extra classes for the tank.' }
    ],
    []
  );

  return (
    <ComponentPropsProvider props={props} defaultProps={DEFAULT_PROPS} resetProps={resetProps} hasChanges={hasChanges}>
      <TabsLayout>
        <PreviewTab>
          <Box position="relative" className="demo-container" h={400} overflow="hidden">
            <Box mb="44px">
              <SloshGauge
                value={value}
                onChange={v => updateProp('value', v)}
                interactive={interactive}
                showValue={showValue}
                disabled={disabled}
                liquidColor={renderedLiquid}
                glassColor={renderedGlass}
                width={width}
                height={height}
                radius={radius}
                ticks={ticks}
                viscosity={viscosity}
                tilt={tilt}
                splash={splash}
              />
            </Box>
            <Flex
              position="absolute"
              bottom="22px"
              role="group"
              aria-label="Set level"
              left="50%"
              transform="translateX(-50%)"
              gap="3px"
              p="4px"
              bg="var(--bg-card)"
              borderRadius="14px"
            >
              {PRESETS.map(p => (
                <Button
                  key={p.label}
                  size="sm"
                  h="30px"
                  w="48px"
                  px="0"
                  fontVariantNumeric="tabular-nums"
                  variant="ghost"
                  fontSize="12px"
                  aria-pressed={p.value === value}
                  bg={p.value === value ? 'var(--bg-hover)' : 'transparent'}
                  color={p.value === value ? 'var(--text-primary)' : 'var(--text-muted)'}
                  _hover={{ bg: 'var(--bg-hover)', color: 'var(--text-primary)' }}
                  fontWeight={500}
                  rounded="10px"
                  onClick={() => updateProp('value', p.value)}
                >
                  {p.label}
                </Button>
              ))}
            </Flex>
          </Box>

          <Customize>
            <PreviewSlider
              title="Value"
              min={0}
              max={100}
              step={1}
              value={value}
              onChange={val => updateProp('value', val)}
            />
            <PreviewSwitch
              title="Interactive"
              isChecked={interactive}
              onChange={val => updateProp('interactive', val)}
            />
            <PreviewSwitch title="Show Value" isChecked={showValue} onChange={val => updateProp('showValue', val)} />
            <PreviewSwitch title="Disabled" isChecked={disabled} onChange={val => updateProp('disabled', val)} />
            <PreviewColorPickerCustom
              title="Liquid"
              color={renderedLiquid}
              onChange={val => updateProp('liquidColor', val)}
            />
            <PreviewColorPickerCustom
              title="Glass"
              color={renderedGlass}
              onChange={val => updateProp('glassColor', val)}
            />
            <PreviewSlider
              title="Width"
              min={56}
              max={160}
              step={4}
              value={width}
              valueUnit="px"
              onChange={val => updateProp('width', val)}
            />
            <PreviewSlider
              title="Height"
              min={120}
              max={300}
              step={4}
              value={height}
              valueUnit="px"
              onChange={val => updateProp('height', val)}
            />
            <PreviewSlider
              title="Radius"
              min={0}
              max={44}
              step={1}
              value={radius}
              valueUnit="px"
              onChange={val => updateProp('radius', val)}
            />
            <PreviewSlider
              title="Ticks"
              min={0}
              max={10}
              step={1}
              value={ticks}
              onChange={val => updateProp('ticks', val)}
            />
            <PreviewSlider
              title="Viscosity"
              min={0}
              max={1}
              step={0.05}
              value={viscosity}
              onChange={val => updateProp('viscosity', val)}
            />
            <PreviewSlider
              title="Tilt"
              min={0}
              max={1}
              step={0.05}
              value={tilt}
              onChange={val => updateProp('tilt', val)}
            />
            <PreviewSlider
              title="Splash"
              min={0}
              max={0.8}
              step={0.02}
              value={splash}
              onChange={val => updateProp('splash', val)}
            />
          </Customize>

          <PropTable data={propData} />
          <Dependencies dependencyList={[]} />
        </PreviewTab>

        <CodeTab>
          <CodeExample codeObject={sloshGauge} />
        </CodeTab>
      </TabsLayout>
    </ComponentPropsProvider>
  );
};

export default SloshGaugeDemo;

import { Box, Flex } from '@chakra-ui/react';

import { CodeTab, PreviewTab, TabsLayout } from '../../components/common/TabsLayout';
import Customize from '../../components/common/Preview/Customize';
import CodeExample from '../../components/code/CodeExample';
import PropTable from '../../components/common/Preview/PropTable';
import PreviewSlider from '../../components/common/Preview/PreviewSlider';
import PreviewSwitch from '../../components/common/Preview/PreviewSwitch';
import PreviewSelect from '../../components/common/Preview/PreviewSelect';
import PreviewColorPickerCustom from '../../components/common/Preview/PreviewColorPickerCustom';
import BackgroundContent from '../../components/common/Preview/BackgroundContent';
import OpenInStudioButton from '../../components/common/Preview/OpenInStudioButton';
import RefreshButton from '../../components/common/Preview/RefreshButton';

import useForceRerender from '../../hooks/useForceRerender';
import useComponentProps from '../../hooks/useComponentProps';
import { ComponentPropsProvider } from '../../components/context/ComponentPropsContext';

import ParticleRays from '../../content/Backgrounds/ParticleRays/ParticleRays';
import { particleRays } from '../../constants/code/Backgrounds/particleRaysCode';
import { DEFAULT_PROPS, PRESET_OPTIONS, presetProps } from './presets/ParticleRays';

const sliders = [
  ['intensity', 'Intensity', 0, 2, 0.05],
  ['spread', 'Spread', 0.25, 2.5, 0.05],
  ['length', 'Length', 0.25, 2.5, 0.05],
  ['originX', 'Origin X', 0, 1, 0.01],
  ['angle', 'Angle', -75, 75, 1, '°'],
  ['rayCount', 'Ray Count', 3, 32, 1],
  ['particleCount', 'Particle Count', 0, 30000, 500],
  ['particleSize', 'Particle Size', 0.25, 3, 0.05],
  ['speed', 'Speed', 0, 3, 0.05],
  ['sparkle', 'Sparkle', 0, 3, 0.05],
  ['hoverRadius', 'Hover Radius', 0.04, 0.5, 0.01],
  ['rippleStrength', 'Ripple Strength', 0, 3, 0.05],
  ['rippleSpeed', 'Ripple Speed', 0.25, 3, 0.05]
];

const propData = [
  { name: 'color', type: 'string', default: "'#ff4d3d'", description: 'Hex color of the rays.' },
  { name: 'particleColor', type: 'string', default: "'#ff9270'", description: 'Hex color of the drifting particles.' },
  { name: 'intensity', type: 'number', default: '1', description: 'Brightness of the light.' },
  { name: 'spread', type: 'number', default: '1', description: 'How wide the rays fan out from the source.' },
  { name: 'length', type: 'number', default: '1', description: 'How far the rays reach before fading.' },
  {
    name: 'originX',
    type: 'number',
    default: '0.5',
    description: 'Position of the source along the top edge, from 0 (left) to 1 (right).'
  },
  {
    name: 'angle',
    type: 'number',
    default: '0',
    description: 'Tilt in degrees from straight down. Positive values point to the right.'
  },
  { name: 'rayCount', type: 'number', default: '12', description: 'Number of rays that make up the beam.' },
  {
    name: 'particleCount',
    type: 'number',
    default: '16500',
    description: 'Number of particles. Set to 0 for rays alone.'
  },
  { name: 'particleSize', type: 'number', default: '1', description: 'Scale of individual particles.' },
  { name: 'speed', type: 'number', default: '1', description: 'Speed of the ambient motion. Set to 0 to pause it.' },
  {
    name: 'sparkle',
    type: 'number',
    default: '1',
    description: 'How brightly particles sparkle near the pointer. Set to 0 to disable the effect.'
  },
  {
    name: 'hoverRadius',
    type: 'number',
    default: '0.16',
    description: 'Radius of the sparkle effect as a fraction of the shorter side of the container.'
  },
  {
    name: 'rippleStrength',
    type: 'number',
    default: '1',
    description: 'Strength of the opening ripple and ripples from clicks or taps. Set to 0 to disable both.'
  },
  { name: 'rippleSpeed', type: 'number', default: '1', description: 'How fast ripples travel outward.' },
  {
    name: 'intro',
    type: 'boolean',
    default: 'true',
    description: 'Reveals the rays and particles from top to bottom and sends one ripple on mount.'
  },
  { name: 'introDuration', type: 'number', default: '1.6', description: 'Duration of the reveal in seconds.' },
  { name: 'lightMode', type: 'boolean', default: 'false', description: 'Adjusts contrast for light backgrounds.' },
  { name: 'className', type: 'string', default: "''", description: 'Extra class names for the container.' },
  { name: 'style', type: 'CSSProperties', default: '-', description: 'Inline styles for the container.' }
];

const ParticleRaysDemo = () => {
  const [key, forceRerender] = useForceRerender();
  const { props, defaultProps, updateProp, updateProps, resetProps, hasChanges } = useComponentProps(DEFAULT_PROPS);
  const { preset, ...settings } = props;

  const applyPreset = value => {
    updateProps({ ...presetProps(value, { light: settings.lightMode, defaults: defaultProps }), preset: value });
  };

  return (
    <ComponentPropsProvider
      props={props}
      defaultProps={DEFAULT_PROPS}
      resetProps={resetProps}
      hasChanges={hasChanges}
      demoOnlyProps={['preset']}
    >
      <TabsLayout>
        <PreviewTab>
          <Box position="relative" className="demo-container" h={500} p={0} overflow="hidden">
            <ParticleRays key={`${key}-${preset}-${settings.intro}`} {...settings} />
            <BackgroundContent headline="Light you can touch." />
            <RefreshButton onClick={forceRerender} />
          </Box>
          <Flex justify="flex-end" mt={2} mb={-2}>
            <OpenInStudioButton backgroundId="particle-rays" currentProps={settings} defaultProps={DEFAULT_PROPS} />
          </Flex>

          <Customize>
            <PreviewSelect title="Preset" options={PRESET_OPTIONS} value={preset} onChange={applyPreset} />
            <PreviewColorPickerCustom
              title="Ray Color"
              color={settings.color}
              onChange={value => updateProp('color', value)}
            />
            <PreviewColorPickerCustom
              title="Particle Color"
              color={settings.particleColor}
              onChange={value => updateProp('particleColor', value)}
            />
            {sliders.map(([name, title, min, max, step, unit]) => (
              <PreviewSlider
                key={name}
                title={title}
                min={min}
                max={max}
                step={step}
                value={settings[name]}
                valueUnit={unit}
                onChange={value => updateProp(name, value)}
              />
            ))}
            <PreviewSwitch title="Intro" isChecked={settings.intro} onChange={value => updateProp('intro', value)} />
            <PreviewSlider
              title="Intro Duration"
              min={0.5}
              max={5}
              step={0.1}
              value={settings.introDuration}
              valueUnit="s"
              isDisabled={!settings.intro}
              onChange={value => updateProp('introDuration', value)}
            />
            <PreviewSwitch
              title="Light Mode"
              isChecked={settings.lightMode}
              onChange={value => updateProp('lightMode', value)}
            />
          </Customize>

          <PropTable data={propData} />
        </PreviewTab>

        <CodeTab>
          <CodeExample codeObject={particleRays} componentName="ParticleRays" />
        </CodeTab>
      </TabsLayout>
    </ComponentPropsProvider>
  );
};

export default ParticleRaysDemo;

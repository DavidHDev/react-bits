import { Box, Flex } from '@chakra-ui/react';

import { CodeTab, PreviewTab, TabsLayout } from '../../components/common/TabsLayout';
import Customize from '../../components/common/Preview/Customize';
import CodeExample from '../../components/code/CodeExample';
import PropTable from '../../components/common/Preview/PropTable';
import PreviewSlider from '../../components/common/Preview/PreviewSlider';
import PreviewSwitch from '../../components/common/Preview/PreviewSwitch';
import PreviewSelect from '../../components/common/Preview/PreviewSelect';
import PreviewColorList from '../../components/common/Preview/PreviewColorList';
import BackgroundContent from '../../components/common/Preview/BackgroundContent';
import OpenInStudioButton from '../../components/common/Preview/OpenInStudioButton';
import RefreshButton from '../../components/common/Preview/RefreshButton';

import useForceRerender from '../../hooks/useForceRerender';
import useComponentProps from '../../hooks/useComponentProps';
import { ComponentPropsProvider } from '../../components/context/ComponentPropsContext';
import { useColorModeValue } from '../../components/setup/color-mode';

import Heatwave from '@/content/Backgrounds/Heatwave/Heatwave';
import { heatwave } from '../../constants/code/Backgrounds/heatwaveCode';
import { DEFAULT_PROPS, PRESET_OPTIONS, presetProps } from './presets/Heatwave';

const SOURCE_OPTIONS = [
  { value: 'bottom', label: 'Bottom' },
  { value: 'top', label: 'Top' },
  { value: 'left', label: 'Left' },
  { value: 'right', label: 'Right' },
  { value: 'center', label: 'Center' }
];

const propData = [
  {
    name: 'colors',
    type: 'string[]',
    default: "['#4a3a9c', '#8eb2ea', '#6e8c3c', '#d6f2ef', '#f2d48c']",
    description: 'Heat colors from the cool edge to the hottest crown, 1 to 8 colors.'
  },
  {
    name: 'backgroundColor',
    type: 'string',
    default: "'transparent'",
    description: 'Fills the canvas with a solid color. Leave it transparent to show the page behind the arcs.'
  },
  {
    name: 'source',
    type: "'bottom' | 'top' | 'left' | 'right' | 'center'",
    default: "'bottom'",
    description: 'Where the waves start. The arcs open away from it.'
  },
  {
    name: 'tilt',
    type: 'number',
    default: '0',
    description: 'Rotates the arcs in degrees.'
  },
  {
    name: 'spacing',
    type: 'number',
    default: '1',
    description: 'Gap between the arcs.'
  },
  {
    name: 'spread',
    type: 'number',
    default: '1',
    description: 'How far the arcs fan out to the sides. High values close them into full rings.'
  },
  {
    name: 'stretch',
    type: 'number',
    default: '1',
    description: 'How wide the arcs are compared to their height.'
  },
  {
    name: 'sharpness',
    type: 'number',
    default: '1',
    description: 'How thin and crisp each arc is.'
  },
  {
    name: 'heat',
    type: 'number',
    default: '1',
    description: 'Overall heat. Higher values push more of each arc toward the hottest color.'
  },
  {
    name: 'fill',
    type: 'number',
    default: '0.3',
    description: 'How much the gaps between the outer arcs stay lit.'
  },
  {
    name: 'haze',
    type: 'number',
    default: '0.25',
    description: 'A faint glow behind the arcs.'
  },
  {
    name: 'shimmer',
    type: 'number',
    default: '0',
    description: 'Rising heat haze that makes the arcs wobble.'
  },
  {
    name: 'speed',
    type: 'number',
    default: '1',
    description: 'How fast the arcs travel outward. Negative values pull them inward.'
  },
  {
    name: 'grain',
    type: 'number',
    default: '0.25',
    description: 'Amount of animated film grain. 0 turns it off.'
  },
  {
    name: 'fade',
    type: 'number',
    default: '0',
    description: 'Fades the edges into the page, from 0 to 1.'
  },
  {
    name: 'opacity',
    type: 'number',
    default: '1',
    description: 'Opacity of the whole effect.'
  },
  {
    name: 'intro',
    type: 'boolean',
    default: 'true',
    description: 'The arcs grow out of the source when the effect first appears.'
  },
  {
    name: 'mouseInteraction',
    type: 'boolean',
    default: 'true',
    description: 'Arcs near the cursor heat up and bend gently in its wake.'
  },
  {
    name: 'mouseStrength',
    type: 'number',
    default: '1',
    description: 'How strongly the arcs react to the cursor and to clicks.'
  },
  {
    name: 'clickWave',
    type: 'boolean',
    default: 'true',
    description: 'A click sends a wave of heat out from the source and briefly speeds up the arcs.'
  },
  {
    name: 'paused',
    type: 'boolean',
    default: 'false',
    description: 'Freezes the animation.'
  },
  {
    name: 'dpr',
    type: 'number',
    default: 'auto',
    description: 'Maximum device pixel ratio, capped at 2.'
  },
  {
    name: 'className',
    type: 'string',
    default: "''",
    description: 'Extra class names for the container.'
  }
];

const HeatwaveDemo = () => {
  const [key, forceRerender] = useForceRerender();
  const { props, defaultProps, updateProp, updateProps, resetProps, hasChanges } = useComponentProps(DEFAULT_PROPS);
  const { preset, ...settings } = props;
  const light = useColorModeValue(true, false);

  const applyPreset = value => {
    updateProps({ ...presetProps(value, { light, defaults: defaultProps }), preset: value });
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
            <Heatwave key={key} {...settings} />
            <BackgroundContent headline="Waves of heat rising from a single point." />
            <RefreshButton onClick={forceRerender} />
          </Box>
          <Flex justify="flex-end" mt={2} mb={-2}>
            <OpenInStudioButton backgroundId="heatwave" currentProps={settings} defaultProps={DEFAULT_PROPS} />
          </Flex>

          <Customize>
            <PreviewColorList
              title="Colors"
              colors={settings.colors}
              min={1}
              max={8}
              onChange={value => updateProp('colors', value)}
            />
            <PreviewSelect title="Preset" options={PRESET_OPTIONS} value={preset} onChange={applyPreset} />
            <PreviewSelect
              title="Source"
              options={SOURCE_OPTIONS}
              value={settings.source}
              onChange={value => updateProp('source', value)}
            />
            <PreviewSlider
              title="Tilt"
              min={-45}
              max={45}
              step={1}
              value={settings.tilt}
              onChange={value => updateProp('tilt', value)}
            />
            <PreviewSlider
              title="Spacing"
              min={0.4}
              max={2.5}
              step={0.05}
              value={settings.spacing}
              onChange={value => updateProp('spacing', value)}
            />
            <PreviewSlider
              title="Spread"
              min={0.3}
              max={4}
              step={0.05}
              value={settings.spread}
              onChange={value => updateProp('spread', value)}
            />
            <PreviewSlider
              title="Stretch"
              min={0.5}
              max={2}
              step={0.01}
              value={settings.stretch}
              onChange={value => updateProp('stretch', value)}
            />
            <PreviewSlider
              title="Sharpness"
              min={0.3}
              max={3}
              step={0.05}
              value={settings.sharpness}
              onChange={value => updateProp('sharpness', value)}
            />
            <PreviewSlider
              title="Heat"
              min={0.3}
              max={2}
              step={0.05}
              value={settings.heat}
              onChange={value => updateProp('heat', value)}
            />
            <PreviewSlider
              title="Fill"
              min={0}
              max={0.6}
              step={0.01}
              value={settings.fill}
              onChange={value => updateProp('fill', value)}
            />
            <PreviewSlider
              title="Haze"
              min={0}
              max={1}
              step={0.01}
              value={settings.haze}
              onChange={value => updateProp('haze', value)}
            />
            <PreviewSlider
              title="Shimmer"
              min={0}
              max={1.5}
              step={0.05}
              value={settings.shimmer}
              onChange={value => updateProp('shimmer', value)}
            />
            <PreviewSlider
              title="Speed"
              min={-2}
              max={3}
              step={0.05}
              value={settings.speed}
              onChange={value => updateProp('speed', value)}
            />
            <PreviewSlider
              title="Grain"
              min={0}
              max={0.5}
              step={0.01}
              value={settings.grain}
              onChange={value => updateProp('grain', value)}
            />
            <PreviewSlider
              title="Fade"
              min={0}
              max={1}
              step={0.01}
              value={settings.fade}
              onChange={value => updateProp('fade', value)}
            />
            <PreviewSlider
              title="Opacity"
              min={0}
              max={1}
              step={0.01}
              value={settings.opacity}
              onChange={value => updateProp('opacity', value)}
            />
            <PreviewSlider
              title="Mouse Strength"
              min={0}
              max={2}
              step={0.05}
              value={settings.mouseStrength}
              isDisabled={!settings.mouseInteraction}
              onChange={value => updateProp('mouseStrength', value)}
            />
            <PreviewSwitch
              title="Mouse Interaction"
              isChecked={settings.mouseInteraction}
              onChange={value => updateProp('mouseInteraction', value)}
            />
            <PreviewSwitch
              title="Click Wave"
              isChecked={settings.clickWave}
              isDisabled={!settings.mouseInteraction}
              onChange={value => updateProp('clickWave', value)}
            />
            <PreviewSwitch
              title="Intro"
              isChecked={settings.intro}
              onChange={value => {
                updateProp('intro', value);
                forceRerender();
              }}
            />
          </Customize>

          <PropTable data={propData} />
        </PreviewTab>

        <CodeTab>
          <CodeExample codeObject={heatwave} componentName="Heatwave" />
        </CodeTab>
      </TabsLayout>
    </ComponentPropsProvider>
  );
};

export default HeatwaveDemo;

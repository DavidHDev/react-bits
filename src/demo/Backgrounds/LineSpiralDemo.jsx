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

import LineSpiral from '@/content/Backgrounds/LineSpiral/LineSpiral';
import { lineSpiral } from '../../constants/code/Backgrounds/lineSpiralCode';
import { DEFAULT_PROPS, PRESET_OPTIONS, presetProps } from './presets/LineSpiral';

const DIRECTION_OPTIONS = [
  { value: 'clockwise', label: 'Clockwise' },
  { value: 'counterclockwise', label: 'Counterclockwise' }
];

const propData = [
  {
    name: 'colors',
    type: 'string[]',
    default: "['#f2f5ff', '#7fb2ff', '#2f6bff']",
    description: 'Line colors. They flow along the lines as the tunnel moves.'
  },
  {
    name: 'colorSpread',
    type: 'number',
    default: '1',
    description: 'How quickly the colors change along the depth of the tunnel.'
  },
  {
    name: 'colorSpeed',
    type: 'number',
    default: '0.15',
    description: 'How fast the colors cycle on their own.'
  },
  {
    name: 'lines',
    type: 'number',
    default: '5',
    description: 'Number of lines in each layer.'
  },
  {
    name: 'layers',
    type: 'number',
    default: '3',
    description: 'Number of line layers at different depths, from 1 to 4. Deeper layers are thinner and dimmer.'
  },
  {
    name: 'twist',
    type: 'number',
    default: '1',
    description: 'How tightly the lines wind around the center.'
  },
  {
    name: 'direction',
    type: "'clockwise' | 'counterclockwise'",
    default: "'clockwise'",
    description: 'Which way the lines curl and turn.'
  },
  {
    name: 'speed',
    type: 'number',
    default: '1',
    description: 'How fast you travel through the tunnel. Negative values travel backwards.'
  },
  {
    name: 'spin',
    type: 'number',
    default: '0.2',
    description: 'Rotation speed of the spiral. Inner layers turn faster than outer ones.'
  },
  {
    name: 'thickness',
    type: 'number',
    default: '1',
    description: 'Line thickness. Lines stay thicker near the edges and thinner toward the center.'
  },
  {
    name: 'warp',
    type: 'number',
    default: '0.5',
    description: 'How much the lines ripple as they wind inward.'
  },
  {
    name: 'streaks',
    type: 'number',
    default: '0.6',
    description: 'Strength of the bright streaks that race along the lines.'
  },
  {
    name: 'depth',
    type: 'number',
    default: '1',
    description: 'How far into the tunnel the lines stay visible before fading out.'
  },
  {
    name: 'blur',
    type: 'number',
    default: '0.35',
    description: 'Softens the lines closest to the viewer, like a shallow depth of field.'
  },
  {
    name: 'glow',
    type: 'number',
    default: '0.6',
    description: 'Strength of the bloom around the brightest lines.'
  },
  {
    name: 'brightness',
    type: 'number',
    default: '1',
    description: 'Overall brightness of the lines.'
  },
  {
    name: 'grain',
    type: 'number',
    default: '0',
    description: 'Amount of film grain.'
  },
  {
    name: 'fade',
    type: 'number',
    default: '0',
    description: 'Fades the edges into the page, from 0 to 1.'
  },
  {
    name: 'variation',
    type: 'number',
    default: '0',
    description: 'Picks a different arrangement of lines, colors and streaks.'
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
    description: 'Lines emerge from the center and rush outward when the effect first appears.'
  },
  {
    name: 'mouseInteraction',
    type: 'boolean',
    default: 'true',
    description: 'Lines near the cursor brighten and gently bend in its wake, then settle back.'
  },
  {
    name: 'mouseStrength',
    type: 'number',
    default: '1',
    description: 'How strongly the lines react to the cursor.'
  },
  {
    name: 'clickBurst',
    type: 'boolean',
    default: 'true',
    description: 'A click sends a wave of light out of the tunnel and briefly speeds everything up.'
  },
  {
    name: 'lightMode',
    type: 'boolean',
    default: 'false',
    description: 'Draws the lines as ink for light backgrounds.'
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

const LineSpiralDemo = () => {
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
            <LineSpiral key={key} {...settings} />
            <BackgroundContent headline="Glowing lines spiraling down an endless tunnel." />
            <RefreshButton onClick={forceRerender} />
          </Box>
          <Flex justify="flex-end" mt={2} mb={-2}>
            <OpenInStudioButton backgroundId="line-spiral" currentProps={settings} defaultProps={DEFAULT_PROPS} />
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
              title="Direction"
              options={DIRECTION_OPTIONS}
              value={settings.direction}
              onChange={value => updateProp('direction', value)}
            />
            <PreviewSlider
              title="Lines"
              min={1}
              max={12}
              step={1}
              value={settings.lines}
              onChange={value => updateProp('lines', value)}
            />
            <PreviewSlider
              title="Layers"
              min={1}
              max={4}
              step={1}
              value={settings.layers}
              onChange={value => updateProp('layers', value)}
            />
            <PreviewSlider
              title="Twist"
              min={0}
              max={3}
              step={0.05}
              value={settings.twist}
              onChange={value => updateProp('twist', value)}
            />
            <PreviewSlider
              title="Thickness"
              min={0.2}
              max={3}
              step={0.05}
              value={settings.thickness}
              onChange={value => updateProp('thickness', value)}
            />
            <PreviewSlider
              title="Speed"
              min={-3}
              max={3}
              step={0.05}
              value={settings.speed}
              onChange={value => updateProp('speed', value)}
            />
            <PreviewSlider
              title="Spin"
              min={-1}
              max={1}
              step={0.01}
              value={settings.spin}
              onChange={value => updateProp('spin', value)}
            />
            <PreviewSlider
              title="Warp"
              min={0}
              max={1.5}
              step={0.05}
              value={settings.warp}
              onChange={value => updateProp('warp', value)}
            />
            <PreviewSlider
              title="Streaks"
              min={0}
              max={1}
              step={0.01}
              value={settings.streaks}
              onChange={value => updateProp('streaks', value)}
            />
            <PreviewSlider
              title="Depth"
              min={0.3}
              max={3}
              step={0.05}
              value={settings.depth}
              onChange={value => updateProp('depth', value)}
            />
            <PreviewSlider
              title="Blur"
              min={0}
              max={1.5}
              step={0.05}
              value={settings.blur}
              onChange={value => updateProp('blur', value)}
            />
            <PreviewSlider
              title="Glow"
              min={0}
              max={2}
              step={0.05}
              value={settings.glow}
              onChange={value => updateProp('glow', value)}
            />
            <PreviewSlider
              title="Brightness"
              min={0.3}
              max={3}
              step={0.05}
              value={settings.brightness}
              onChange={value => updateProp('brightness', value)}
            />
            <PreviewSlider
              title="Color Spread"
              min={0}
              max={4}
              step={0.05}
              value={settings.colorSpread}
              onChange={value => updateProp('colorSpread', value)}
            />
            <PreviewSlider
              title="Color Speed"
              min={-1}
              max={1}
              step={0.01}
              value={settings.colorSpeed}
              onChange={value => updateProp('colorSpeed', value)}
            />
            <PreviewSlider
              title="Grain"
              min={0}
              max={0.3}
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
              title="Variation"
              min={0}
              max={20}
              step={1}
              value={settings.variation}
              onChange={value => updateProp('variation', value)}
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
              title="Click Burst"
              isChecked={settings.clickBurst}
              onChange={value => updateProp('clickBurst', value)}
            />
            <PreviewSwitch
              title="Intro"
              isChecked={settings.intro}
              onChange={value => {
                updateProp('intro', value);
                forceRerender();
              }}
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
          <CodeExample codeObject={lineSpiral} componentName="LineSpiral" />
        </CodeTab>
      </TabsLayout>
    </ComponentPropsProvider>
  );
};

export default LineSpiralDemo;

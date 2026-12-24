import { useMemo } from 'react';
import { Box } from '@chakra-ui/react';

import { CodeTab, PreviewTab, TabsLayout } from '../../components/common/TabsLayout';
import CodeExample from '../../components/code/CodeExample';
import Dependencies from '../../components/code/Dependencies';
import Customize from '../../components/common/Preview/Customize';
import PreviewColorList from '../../components/common/Preview/PreviewColorList';
import PreviewColorPickerCustom from '../../components/common/Preview/PreviewColorPickerCustom';
import PreviewInput from '../../components/common/Preview/PreviewInput';
import PreviewSelect from '../../components/common/Preview/PreviewSelect';
import PreviewSlider from '../../components/common/Preview/PreviewSlider';
import PreviewSwitch from '../../components/common/Preview/PreviewSwitch';
import PropTable from '../../components/common/Preview/PropTable';
import RefreshButton from '../../components/common/Preview/RefreshButton';
import { ComponentPropsProvider } from '../../components/context/ComponentPropsContext';
import { useColorModeValue } from '../../components/setup/color-mode';
import useComponentProps from '../../hooks/useComponentProps';
import useForceRerender from '../../hooks/useForceRerender';

import NeonText from '../../content/TextAnimations/NeonText/NeonText';
import { neonText } from '../../constants/code/TextAnimations/neonTextCode';

const FONTS = [
  'Sacramento',
  'Oooh Baby',
  'Meow Script',
  'Yellowtail',
  'Playwrite US Trad',
  'Monoton',
  'Righteous',
  'Tilt Neon'
];
const FONT_OPTIONS = FONTS.map(value => ({ value, label: value }));
const fontUrlOf = font => `https://fonts.googleapis.com/css2?family=${font.replace(/ /g, '+')}&display=swap`;

const LOOK = {
  fontFamily: 'Sacramento',
  colors: ['#b14dff'],
  tubes: 'single',
  letterSpacing: 0,
  thickness: 0.055,
  brightness: 1,
  core: 1,
  glow: 1,
  spread: 1,
  plasma: 0.3,
  grain: 0.3,
  flicker: 0.25,
  faultyLetters: 0,
  glass: false,
  glassShape: 'contour',
  glassPadding: 0.12,
  glassColor: '#ffffff',
  glassOpacity: 0.35
};

const PRESETS = {
  violet: { ...LOOK, letterSpacing: -0.09 },
  acrylic: { ...LOOK, fontFamily: 'Oooh Baby', colors: ['#1f8bff'], glass: true },
  ember: { ...LOOK, fontFamily: 'Monoton', thickness: 0.034, colors: ['#ff4a1c'], plasma: 0.5 },
  candle: {
    ...LOOK,
    fontFamily: 'Yellowtail',
    colors: ['#ffcf96'],
    glass: true,
    glassShape: 'panel',
    glassPadding: 0.16
  },
  arcade: {
    ...LOOK,
    fontFamily: 'Righteous',
    tubes: 'outline',
    thickness: 0.035,
    colors: ['#ff2f7d', '#35d6ff'],
    glow: 1.2
  },
  motel: { ...LOOK, fontFamily: 'Meow Script', colors: ['#35ff9a'], flicker: 0.6, faultyLetters: 1 }
};

const PRESET_OPTIONS = [
  { value: 'violet', label: 'Violet' },
  { value: 'acrylic', label: 'Acrylic' },
  { value: 'ember', label: 'Ember' },
  { value: 'candle', label: 'Candle' },
  { value: 'arcade', label: 'Arcade' },
  { value: 'motel', label: 'Motel' }
];

const TUBE_OPTIONS = [
  { value: 'single', label: 'Single' },
  { value: 'outline', label: 'Outline' }
];

const SHAPE_OPTIONS = [
  { value: 'contour', label: 'Contour' },
  { value: 'panel', label: 'Panel' }
];

const LIGHT_CORE = 0.5;

const DEFAULT_PROPS = {
  preset: 'violet',
  text: '2027',
  ...PRESETS.violet,
  scale: 0.7,
  tilt: 1,
  on: true,
  interactive: true,
  clickable: true
};

const propData = [
  {
    name: 'text',
    type: 'string',
    default: "'Neon'",
    description: 'What the sign says, in any language. Use \\n for more lines.'
  },
  {
    name: 'colors',
    type: 'string | string[]',
    default: "'#b14dff'",
    description: 'Color of the light. With several colors, each letter takes the next one.'
  },
  {
    name: 'fontFamily',
    type: 'string',
    default: "'Sacramento, cursive'",
    description: 'Any font. The tubes follow the middle of its strokes, so thin scripts look best.'
  },
  {
    name: 'fontUrl',
    type: 'string',
    default: "'https://fonts.googleapis.com/css2?family=Sacramento&display=swap'",
    description: 'Stylesheet to load the font from. Set it to an empty string when the page already has the font.'
  },
  { name: 'fontWeight', type: 'number | string', default: '400', description: 'Weight of the font being traced.' },
  { name: 'fontStyle', type: 'string', default: "'normal'", description: 'Style of the font, such as italic.' },
  { name: 'letterSpacing', type: 'number', default: '0', description: 'Extra space between letters, in ems.' },
  { name: 'lineHeight', type: 'number', default: '1', description: 'Distance between lines, in ems.' },
  {
    name: 'scale',
    type: 'number',
    default: '0.7',
    description: 'Share of the container the sign fills. It always fits both the width and the height.'
  },
  {
    name: 'tubes',
    type: "'single' | 'outline'",
    default: "'single'",
    description: 'Single runs one tube through each stroke. Outline traces the edges, which suits bold fonts.'
  },
  { name: 'thickness', type: 'number', default: '0.055', description: 'Diameter of the tubes, in ems.' },
  { name: 'brightness', type: 'number', default: '1', description: 'How hard the gas burns.' },
  {
    name: 'core',
    type: 'number',
    default: '1',
    description: 'How white the middle of the tubes gets. Lower values keep more color, which helps on light pages.'
  },
  { name: 'glow', type: 'number', default: '1', description: 'Strength of the halo around the tubes.' },
  { name: 'spread', type: 'number', default: '1', description: 'How far the halo reaches.' },
  {
    name: 'plasma',
    type: 'number',
    default: '0.3',
    description: 'How much the gas shimmers as it drifts through the tubes. At 0 the light is perfectly steady.'
  },
  { name: 'grain', type: 'number', default: '0.3', description: 'Film grain over the light. At 0 the image is clean.' },
  {
    name: 'flicker',
    type: 'number',
    default: '0.25',
    description: 'How often letters blink. Connected letters blink together. At 0 they never do.'
  },
  {
    name: 'faultyLetters',
    type: 'number',
    default: '0',
    description: 'Number of worn-out letters that keep stuttering, cutting out and lighting up again.'
  },
  {
    name: 'on',
    type: 'boolean',
    default: 'true',
    description: 'Switches the power. Turning it on makes every letter strike again.'
  },
  { name: 'intro', type: 'boolean', default: 'true', description: 'Lights the letters one by one on first load.' },
  { name: 'introDelay', type: 'number', default: '0', description: 'Seconds to wait before the first letter lights.' },
  { name: 'glass', type: 'boolean', default: 'false', description: 'Mounts the sign on a clear acrylic sheet.' },
  {
    name: 'glassShape',
    type: "'contour' | 'panel'",
    default: "'contour'",
    description: 'Contour cuts the sheet around the letters. Panel makes a rounded rectangle.'
  },
  {
    name: 'glassPadding',
    type: 'number',
    default: '0.12',
    description: 'Distance from the tubes to the edge of the sheet, in ems.'
  },
  { name: 'glassColor', type: 'string', default: "'#ffffff'", description: 'Tint of the sheet.' },
  { name: 'glassOpacity', type: 'number', default: '0.35', description: 'How visible the sheet is between its edges.' },
  {
    name: 'interactive',
    type: 'boolean',
    default: 'true',
    description: 'Turns the sign toward the cursor and makes the gas burn brighter near it.'
  },
  { name: 'tilt', type: 'number', default: '1', description: 'How far the sign turns.' },
  {
    name: 'clickable',
    type: 'boolean',
    default: 'true',
    description: 'A click or tap shorts out the nearest letter, which then lights up again.'
  },
  {
    name: 'dpr',
    type: 'number',
    default: '0',
    description: 'Highest pixel ratio to render at, up to 2. At 0 it follows the screen.'
  },
  { name: 'className', type: 'string', default: "''", description: 'Extra class names for the container.' },
  { name: 'style', type: 'CSSProperties', default: 'undefined', description: 'Inline styles for the container.' }
];

const NeonTextDemo = () => {
  const [key, forceRerender] = useForceRerender();
  const { props, updateProp, updateProps, resetProps, hasChanges } = useComponentProps(DEFAULT_PROPS);
  const light = useColorModeValue(true, false);
  const { preset } = props;

  const themed = useMemo(
    () => ({
      fontUrl: fontUrlOf(props.fontFamily),
      core: light && props.core === LOOK.core ? LIGHT_CORE : props.core
    }),
    [light, props.fontFamily, props.core]
  );

  const settings = { ...props, ...themed };
  delete settings.preset;

  return (
    <ComponentPropsProvider
      props={props}
      defaultProps={DEFAULT_PROPS}
      resetProps={resetProps}
      hasChanges={hasChanges}
      demoOnlyProps={['preset']}
      computedProps={themed}
    >
      <TabsLayout>
        <PreviewTab>
          <Box position="relative" className="demo-container" h={500} p={0} overflow="hidden">
            <Box position="absolute" inset={0}>
              <NeonText key={key} {...settings} />
            </Box>
            <RefreshButton onClick={forceRerender} />
          </Box>

          <Customize>
            <PreviewSelect
              title="Preset"
              options={PRESET_OPTIONS}
              value={preset}
              onChange={value => updateProps({ ...PRESETS[value], preset: value })}
            />
            <PreviewInput
              title="Text"
              value={props.text}
              placeholder="Your sign"
              maxLength={28}
              onChange={value => updateProp('text', value)}
            />
            <PreviewSelect
              title="Font"
              options={FONT_OPTIONS}
              value={props.fontFamily}
              onChange={value => updateProp('fontFamily', value)}
            />
            <PreviewColorList
              title="Colors"
              colors={props.colors}
              min={1}
              max={6}
              onChange={value => updateProp('colors', value)}
            />
            <PreviewSelect
              title="Tubes"
              options={TUBE_OPTIONS}
              value={props.tubes}
              onChange={value => updateProp('tubes', value)}
            />
            <PreviewSlider
              title="Letter Spacing"
              min={-0.15}
              max={0.3}
              step={0.01}
              value={props.letterSpacing}
              onChange={value => updateProp('letterSpacing', value)}
            />
            <PreviewSlider
              title="Thickness"
              min={0.02}
              max={0.11}
              step={0.001}
              value={props.thickness}
              onChange={value => updateProp('thickness', value)}
            />
            <PreviewSlider
              title="Scale"
              min={0.3}
              max={0.95}
              step={0.01}
              value={props.scale}
              onChange={value => updateProp('scale', value)}
            />
            <PreviewSlider
              title="Brightness"
              min={0.1}
              max={2.5}
              step={0.05}
              value={props.brightness}
              onChange={value => updateProp('brightness', value)}
            />
            <PreviewSlider
              title="Core"
              min={0}
              max={2}
              step={0.05}
              value={themed.core}
              onChange={value => updateProp('core', value)}
            />
            <PreviewSlider
              title="Glow"
              min={0}
              max={3}
              step={0.05}
              value={props.glow}
              onChange={value => updateProp('glow', value)}
            />
            <PreviewSlider
              title="Spread"
              min={0}
              max={3}
              step={0.05}
              value={props.spread}
              onChange={value => updateProp('spread', value)}
            />
            <PreviewSlider
              title="Plasma"
              min={0}
              max={1}
              step={0.01}
              value={props.plasma}
              onChange={value => updateProp('plasma', value)}
            />
            <PreviewSlider
              title="Grain"
              min={0}
              max={1}
              step={0.01}
              value={props.grain}
              onChange={value => updateProp('grain', value)}
            />
            <PreviewSlider
              title="Flicker"
              min={0}
              max={1}
              step={0.01}
              value={props.flicker}
              onChange={value => updateProp('flicker', value)}
            />
            <PreviewSlider
              title="Faulty Letters"
              min={0}
              max={4}
              step={1}
              value={props.faultyLetters}
              onChange={value => updateProp('faultyLetters', value)}
            />
            <PreviewSlider
              title="Tilt"
              min={0}
              max={3}
              step={0.05}
              isDisabled={!props.interactive}
              value={props.tilt}
              onChange={value => updateProp('tilt', value)}
            />
            <PreviewSwitch title="Glass" isChecked={props.glass} onChange={value => updateProp('glass', value)} />
            <PreviewSelect
              title="Glass Shape"
              options={SHAPE_OPTIONS}
              value={props.glassShape}
              isDisabled={!props.glass}
              onChange={value => updateProp('glassShape', value)}
            />
            <PreviewSlider
              title="Glass Padding"
              min={0.05}
              max={0.4}
              step={0.01}
              isDisabled={!props.glass}
              value={props.glassPadding}
              onChange={value => updateProp('glassPadding', value)}
            />
            <PreviewColorPickerCustom
              title="Glass Color"
              color={props.glassColor}
              onChange={value => updateProp('glassColor', value)}
            />
            <PreviewSlider
              title="Glass Opacity"
              min={0}
              max={1}
              step={0.01}
              isDisabled={!props.glass}
              value={props.glassOpacity}
              onChange={value => updateProp('glassOpacity', value)}
            />
            <PreviewSwitch title="Power" isChecked={props.on} onChange={value => updateProp('on', value)} />
            <PreviewSwitch
              title="Interactive"
              isChecked={props.interactive}
              onChange={value => updateProp('interactive', value)}
            />
            <PreviewSwitch
              title="Clickable"
              isChecked={props.clickable}
              onChange={value => updateProp('clickable', value)}
            />
          </Customize>

          <PropTable data={propData} />
          <Dependencies dependencyList={[]} />
        </PreviewTab>

        <CodeTab>
          <CodeExample codeObject={neonText} componentName="NeonText" />
        </CodeTab>
      </TabsLayout>
    </ComponentPropsProvider>
  );
};

export default NeonTextDemo;
